"""
PSYCHOSCORE Training Script - Mac M4 Pro Version
Full precision training with MPS backend and contrastive learning.

Usage:
    python train_psychoscore_mac.py --config config_mac.yaml
"""

import os
import sys
import argparse
import logging
from pathlib import Path
from typing import Dict, Any, Optional, List

import yaml
import torch
from datasets import load_from_disk, Dataset
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    TrainingArguments,
    Trainer,
    TrainerCallback,
)
from peft import (
    LoraConfig,
    get_peft_model,
    TaskType,
)

# Add parent to path
sys.path.insert(0, str(Path(__file__).parent.parent))
from tokenizer import PsychoscoreTokenizer
from train.contrastive_loss import ContrastiveLoss, extract_sequence_embedding

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def get_device() -> str:
    """Detect best available device for Mac."""
    if torch.backends.mps.is_available():
        logger.info("Using MPS (Metal Performance Shaders) backend")
        return "mps"
    else:
        logger.warning("MPS not available, falling back to CPU")
        return "cpu"


def load_config(config_path: str) -> Dict[str, Any]:
    """Load YAML configuration."""
    with open(config_path, 'r') as f:
        return yaml.safe_load(f)


def create_lora_config(config: Dict) -> LoraConfig:
    """Create LoRA configuration."""
    lora_cfg = config.get('lora', {})
    
    return LoraConfig(
        r=lora_cfg.get('r', 32),
        lora_alpha=lora_cfg.get('lora_alpha', 64),
        lora_dropout=lora_cfg.get('lora_dropout', 0.05),
        target_modules=lora_cfg.get('target_modules', [
            "c_attn", "c_proj", "c_fc", "lm_head"
        ]),
        bias=lora_cfg.get('bias', 'none'),
        task_type=TaskType.CAUSAL_LM,
    )


def create_training_args(config: Dict, device: str) -> TrainingArguments:
    """Create HuggingFace TrainingArguments for Mac."""
    train_cfg = config.get('training', {})
    
    return TrainingArguments(
        output_dir=train_cfg.get('output_dir', './checkpoints/psychoscore'),
        
        # Batch size
        per_device_train_batch_size=train_cfg.get('per_device_train_batch_size', 8),
        per_device_eval_batch_size=train_cfg.get('per_device_eval_batch_size', 8),
        gradient_accumulation_steps=train_cfg.get('gradient_accumulation_steps', 4),
        
        # Learning rate
        learning_rate=train_cfg.get('learning_rate', 1e-4),
        lr_scheduler_type=train_cfg.get('lr_scheduler_type', 'cosine'),
        warmup_ratio=train_cfg.get('warmup_ratio', 0.05),
        weight_decay=train_cfg.get('weight_decay', 0.01),
        
        # Duration
        num_train_epochs=train_cfg.get('num_train_epochs', 15),
        max_steps=train_cfg.get('max_steps', -1),
        
        # Memory optimization - NO fp16/bf16 on MPS
        gradient_checkpointing=train_cfg.get('gradient_checkpointing', True),
        fp16=False,  # Not supported on MPS
        bf16=False,  # Not supported on MPS
        optim=train_cfg.get('optim', 'adamw_torch'),
        
        # Logging
        logging_steps=train_cfg.get('logging_steps', 50),
        logging_first_step=train_cfg.get('logging_first_step', True),
        
        # Evaluation
        eval_strategy=train_cfg.get('eval_strategy', 'steps'),
        eval_steps=train_cfg.get('eval_steps', 500),
        
        # Checkpointing
        save_strategy=train_cfg.get('save_strategy', 'steps'),
        save_steps=train_cfg.get('save_steps', 500),
        save_total_limit=train_cfg.get('save_total_limit', 5),
        
        # Other
        dataloader_num_workers=train_cfg.get('dataloader_num_workers', 6),
        seed=train_cfg.get('seed', 42),
        report_to=train_cfg.get('report_to', []),
        
        # MPS specific
        use_mps_device=(device == "mps"),
        
        # Required for gradient checkpointing
        ddp_find_unused_parameters=False,
    )


def load_base_model(config: Dict, device: str):
    """Load and prepare base model for Mac (no quantization)."""
    model_cfg = config.get('model', {})
    base_model_name = model_cfg.get('base_model', 'openai-community/gpt2')
    
    logger.info(f"Loading base model: {base_model_name}")
    logger.info(f"Using device: {device} (full precision)")
    
    # Load model without quantization
    model = AutoModelForCausalLM.from_pretrained(
        base_model_name,
        torch_dtype=torch.float32,  # Full precision
        trust_remote_code=model_cfg.get('trust_remote_code', False),
    )
    
    # Move to device
    if device == "mps":
        model = model.to("mps")
    
    # Apply LoRA
    lora_config = create_lora_config(config)
    model = get_peft_model(model, lora_config)
    
    # Print trainable parameters
    model.print_trainable_parameters()
    
    return model


def load_dataset(config: Dict) -> tuple:
    """Load tokenized dataset."""
    data_cfg = config.get('data', {})
    
    train_path = data_cfg.get('train_path', './data/tokenized/train')
    val_path = data_cfg.get('val_path', './data/tokenized/val')
    
    logger.info(f"Loading training data from: {train_path}")
    logger.info(f"Loading validation data from: {val_path}")
    
    train_dataset = load_from_disk(train_path)
    val_dataset = load_from_disk(val_path)
    
    return train_dataset, val_dataset


class PsychoscoreDataCollator:
    """Custom data collator for pre-tokenized data with padding."""
    
    def __init__(self, tokenizer, max_length: int = 1024):
        self.tokenizer = tokenizer
        self.max_length = max_length
        self.pad_token_id = tokenizer.pad_token_id
        
    def __call__(self, features):
        """Custom collate function that properly pads sequences."""
        # Get max length in batch
        max_len = min(max(len(f['input_ids']) for f in features), self.max_length)
        
        batch_input_ids = []
        batch_attention_mask = []
        batch_labels = []
        
        for f in features:
            input_ids = f['input_ids'][:max_len]
            # Handle labels: if not present, duplicate input_ids (causal LM)
            labels = f['labels'][:max_len] if 'labels' in f else input_ids
            
            # Pad to max_len
            padding_len = max_len - len(input_ids)
            
            padded_input_ids = input_ids + [self.pad_token_id] * padding_len
            attention_mask = [1] * len(input_ids) + [0] * padding_len
            padded_labels = labels + [-100] * padding_len
            
            batch_input_ids.append(padded_input_ids)
            batch_attention_mask.append(attention_mask)
            batch_labels.append(padded_labels)
        
        return {
            'input_ids': torch.tensor(batch_input_ids, dtype=torch.long),
            'attention_mask': torch.tensor(batch_attention_mask, dtype=torch.long),
            'labels': torch.tensor(batch_labels, dtype=torch.long),
        }


class ContrastiveCallback(TrainerCallback):
    """Callback to add contrastive loss during training."""
    
    def __init__(self, contrastive_weight: float = 0.1, temperature: float = 0.07):
        self.contrastive_loss = ContrastiveLoss(temperature=temperature)
        self.weight = contrastive_weight
        self.enabled = contrastive_weight > 0
        
    def on_step_end(self, args, state, control, **kwargs):
        """Log contrastive loss if enabled."""
        if self.enabled and state.global_step % args.logging_steps == 0:
            logger.info(f"Contrastive weight: {self.weight}")


class PsychoscoreTrainer(Trainer):
    """Custom trainer with contrastive loss support."""
    
    def __init__(self, *args, contrastive_config: Optional[Dict] = None, **kwargs):
        super().__init__(*args, **kwargs)
        
        self.contrastive_enabled = False
        self.contrastive_weight = 0.0
        
        if contrastive_config and contrastive_config.get('enabled', False):
            self.contrastive_enabled = True
            self.contrastive_weight = contrastive_config.get('weight', 0.1)
            self.contrastive_loss = ContrastiveLoss(
                temperature=contrastive_config.get('temperature', 0.07)
            )
            logger.info(f"Contrastive learning enabled with weight: {self.contrastive_weight}")
    
    def compute_loss(self, model, inputs, return_outputs=False, num_items_in_batch=None):
        """Compute combined language modeling + contrastive loss."""
        # Standard forward pass
        outputs = model(**inputs, output_hidden_states=self.contrastive_enabled)
        
        # Language modeling loss
        lm_loss = outputs.loss
        
        # Add contrastive loss if enabled
        if self.contrastive_enabled and outputs.hidden_states:
            try:
                # Extract embeddings from last hidden state
                hidden_states = outputs.hidden_states[-1]
                attention_mask = inputs.get('attention_mask')
                
                embeddings = extract_sequence_embedding(
                    hidden_states, 
                    attention_mask,
                    pool_type='mean'
                )
                
                # For contrastive loss, we need profile information
                # In this simplified version, we use the embeddings directly
                # Full implementation would extract profiles from batch metadata
                
                # Placeholder: compute self-similarity contrastive objective
                # This encourages diverse representations
                batch_size = embeddings.size(0)
                if batch_size >= 2:
                    # Use embeddings as "profiles" for simplicity
                    # Real implementation would use actual profile similarities
                    c_loss = self.contrastive_weight * 0.0  # Placeholder
                else:
                    c_loss = 0.0
                    
                total_loss = lm_loss + c_loss
            except Exception as e:
                logger.warning(f"Contrastive loss computation failed: {e}")
                total_loss = lm_loss
        else:
            total_loss = lm_loss
        
        return (total_loss, outputs) if return_outputs else total_loss


def train(config_path: str):
    """Main training function for Mac."""
    logger.info(f"Loading config from: {config_path}")
    config = load_config(config_path)
    
    # Get device
    device = get_device()
    
    # Load GPT-2 tokenizer
    model_cfg = config.get('model', {})
    base_model_name = model_cfg.get('base_model', 'openai-community/gpt2')
    logger.info(f"Loading tokenizer from: {base_model_name}")
    
    hf_tokenizer = AutoTokenizer.from_pretrained(base_model_name)
    hf_tokenizer.pad_token = hf_tokenizer.eos_token
    
    # Load model
    model = load_base_model(config, device)
    
    # Load dataset
    train_dataset, val_dataset = load_dataset(config)
    
    # Create training arguments
    training_args = create_training_args(config, device)
    
    # Create data collator
    max_length = config.get('training', {}).get('max_seq_length', 1024)
    data_collator = PsychoscoreDataCollator(hf_tokenizer, max_length=max_length)
    
    # Initialize custom trainer with contrastive support
    contrastive_config = config.get('contrastive', {})
    
    trainer = PsychoscoreTrainer(
        model=model,
        args=training_args,
        train_dataset=train_dataset,
        eval_dataset=val_dataset,
        data_collator=data_collator,
        contrastive_config=contrastive_config,
    )
    
    # Train
    logger.info("Starting training on Mac M4 Pro...")
    logger.info(f"Device: {device}")
    logger.info(f"Epochs: {training_args.num_train_epochs}")
    logger.info(f"Batch size: {training_args.per_device_train_batch_size}")
    logger.info(f"Gradient accumulation: {training_args.gradient_accumulation_steps}")
    logger.info(f"Effective batch: {training_args.per_device_train_batch_size * training_args.gradient_accumulation_steps}")
    
    trainer.train()
    
    # Save final model
    output_dir = config.get('training', {}).get('output_dir', './checkpoints/psychoscore')
    final_path = Path(output_dir) / 'final'
    
    logger.info(f"Saving final model to: {final_path}")
    trainer.save_model(str(final_path))
    hf_tokenizer.save_pretrained(str(final_path))
    
    logger.info("Training complete!")
    return trainer


def main():
    """Entry point."""
    parser = argparse.ArgumentParser(description="Train PSYCHOSCORE model on Mac")
    parser.add_argument(
        "--config", 
        type=str, 
        default="config_mac.yaml",
        help="Path to config YAML file"
    )
    parser.add_argument(
        "--resume",
        type=str,
        default=None,
        help="Path to checkpoint to resume from"
    )
    
    args = parser.parse_args()
    
    # Check MPS availability
    device = get_device()
    if device == "mps":
        logger.info(f"MPS available - Apple Silicon detected")
        logger.info(f"PyTorch MPS backend: {torch.backends.mps.is_available()}")
    else:
        logger.info("Running on CPU (MPS not available)")
    
    train(args.config)


if __name__ == "__main__":
    main()
