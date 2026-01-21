import os
import argparse
from pathlib import Path
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForCausalLM
from peft import PeftModel
from trl import DPOTrainer, DPOConfig

DATA_FILE = "ml/psychoscore_v2/data/train_dpo_symbolic.jsonl"
ADAPTER_PATH = "ml/psychoscore_v2/models/lora_planner"
OUTPUT_DIR = "ml/psychoscore_v2/models/dpo_planner"

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=3)
    args = parser.parse_args()
    
    # ... (Load dataset and tokenizer same as before) ...
    dataset = load_dataset("json", data_files=DATA_FILE, split="train")
    
    base_model_name = "distilgpt2"
    tokenizer = AutoTokenizer.from_pretrained(base_model_name)
    if not tokenizer.pad_token:
        tokenizer.pad_token = tokenizer.eos_token
        
    # Load Model (Base + Adapter)
    base_model_name = "distilgpt2" 
    model = AutoModelForCausalLM.from_pretrained(base_model_name)
    model = PeftModel.from_pretrained(model, ADAPTER_PATH, is_trainable=True)
    model = model.merge_and_unload()
    
    # DPO Config
    dpo_config = DPOConfig(
        output_dir=OUTPUT_DIR,
        num_train_epochs=args.epochs,
        per_device_train_batch_size=2,
        save_steps=100,
        learning_rate=1e-5,
        logging_steps=10,
        remove_unused_columns=False,
        report_to="none",
        max_prompt_length=512,
        max_length=1024
    )
    
    trainer = DPOTrainer(
        model=model,
        ref_model=None, 
        args=dpo_config,
        train_dataset=dataset,
        processing_class=tokenizer,
    )
    
    print("🚀 Starting DPO Training...")
    trainer.train()
    
    # Save
    trainer.save_model(OUTPUT_DIR)
    print(f"✅ DPO Planner saved to {OUTPUT_DIR}")

if __name__ == "__main__":
    main()
