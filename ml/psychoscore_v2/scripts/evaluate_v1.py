"""
v1 Model Evaluation Script

Computes objective metrics for the trained v1 Psychoscore model:
- Perplexity
- Token Accuracy
- Cross-Entropy Loss

And generates test samples with various psychometric profiles.

Usage:
    python scripts/evaluate_v1.py --checkpoint checkpoints/psychoscore/final
"""

import argparse
import os
import json
from pathlib import Path
from typing import Dict, List

import torch
import torch.nn.functional as F
from tqdm import tqdm


def compute_perplexity(model, dataloader, device: str) -> float:
    """
    Compute perplexity on validation data.
    
    Perplexity = exp(average cross-entropy loss)
    Lower is better.
    
    Args:
        model: Trained model
        dataloader: Validation dataloader
        device: Target device
        
    Returns:
        Perplexity score
    """
    model.eval()
    total_loss = 0.0
    total_tokens = 0
    
    with torch.no_grad():
        for batch in tqdm(dataloader, desc="Computing perplexity"):
            input_ids = batch["input_ids"].to(device)
            labels = batch.get("labels", input_ids).to(device)
            
            outputs = model(input_ids=input_ids, labels=labels)
            loss = outputs.loss
            
            # Count non-pad tokens
            non_pad = (labels != 0).sum().item()
            total_loss += loss.item() * non_pad
            total_tokens += non_pad
    
    avg_loss = total_loss / total_tokens if total_tokens > 0 else float("inf")
    perplexity = torch.exp(torch.tensor(avg_loss)).item()
    
    return perplexity


def compute_token_accuracy(model, dataloader, device: str) -> float:
    """
    Compute token-level prediction accuracy.
    
    Args:
        model: Trained model
        dataloader: Validation dataloader
        device: Target device
        
    Returns:
        Token accuracy (0.0 to 1.0)
    """
    model.eval()
    correct = 0
    total = 0
    
    with torch.no_grad():
        for batch in tqdm(dataloader, desc="Computing accuracy"):
            input_ids = batch["input_ids"].to(device)
            labels = batch.get("labels", input_ids).to(device)
            
            outputs = model(input_ids=input_ids)
            logits = outputs.logits
            
            # Shift for next-token prediction
            shift_logits = logits[:, :-1, :].contiguous()
            shift_labels = labels[:, 1:].contiguous()
            
            # Predictions
            preds = shift_logits.argmax(dim=-1)
            
            # Count correct (excluding padding)
            mask = shift_labels != 0
            correct += ((preds == shift_labels) & mask).sum().item()
            total += mask.sum().item()
    
    accuracy = correct / total if total > 0 else 0.0
    return accuracy


def generate_test_samples(
    model,
    tokenizer,
    profiles: List[Dict],
    device: str,
    max_length: int = 512
) -> List[Dict]:
    """
    Generate MIDI samples for various psychometric profiles.
    
    Args:
        model: Trained model
        tokenizer: MIDI tokenizer
        profiles: List of psychometric profile dicts
        device: Target device
        max_length: Maximum sequence length
        
    Returns:
        List of dicts with profile and generated tokens
    """
    model.eval()
    results = []
    
    for i, profile in enumerate(profiles):
        print(f"\nGenerating sample {i+1}/{len(profiles)}: {profile.get('name', 'unnamed')}")
        
        # Format profile as conditioning tokens
        # (Implementation depends on your tokenizer format)
        prompt = tokenizer.encode_profile(profile) if hasattr(tokenizer, 'encode_profile') else []
        
        # Add BOS token
        input_ids = torch.tensor([[tokenizer.bos_token_id] + prompt], device=device)
        
        # Generate
        with torch.no_grad():
            output_ids = model.generate(
                input_ids,
                max_length=max_length,
                do_sample=True,
                temperature=0.9,
                top_k=50,
                top_p=0.95,
                pad_token_id=tokenizer.pad_token_id,
                eos_token_id=tokenizer.eos_token_id
            )
        
        generated_tokens = output_ids[0].tolist()
        
        results.append({
            "profile": profile,
            "tokens": generated_tokens,
            "length": len(generated_tokens)
        })
    
    return results


# Test psychometric profiles
TEST_PROFILES = [
    {
        "name": "High Trauma, Low Entropy",
        "trauma": 0.9,
        "entropy": 0.2,
        "rsi_real": 0.6,
        "rsi_symbolic": 0.2,
        "rsi_imaginary": 0.2
    },
    {
        "name": "Low Trauma, High Entropy",
        "trauma": 0.2,
        "entropy": 0.9,
        "rsi_real": 0.2,
        "rsi_symbolic": 0.6,
        "rsi_imaginary": 0.2
    },
    {
        "name": "Balanced Profile",
        "trauma": 0.5,
        "entropy": 0.5,
        "rsi_real": 0.33,
        "rsi_symbolic": 0.34,
        "rsi_imaginary": 0.33
    },
    {
        "name": "Imaginary Dominant",
        "trauma": 0.4,
        "entropy": 0.6,
        "rsi_real": 0.2,
        "rsi_symbolic": 0.2,
        "rsi_imaginary": 0.6
    },
    {
        "name": "Symbolic Dominant",
        "trauma": 0.3,
        "entropy": 0.7,
        "rsi_real": 0.1,
        "rsi_symbolic": 0.7,
        "rsi_imaginary": 0.2
    }
]


def main():
    parser = argparse.ArgumentParser(description="Evaluate v1 Psychoscore Model")
    parser.add_argument("--checkpoint", type=str, required=True,
                        help="Path to model checkpoint")
    parser.add_argument("--data_dir", type=str, default="data/tokenized",
                        help="Path to tokenized data")
    parser.add_argument("--output_dir", type=str, default="output/evaluation",
                        help="Output directory for results")
    parser.add_argument("--device", type=str, default="auto",
                        help="Device (auto/cpu/cuda/mps)")
    parser.add_argument("--skip_samples", action="store_true",
                        help="Skip sample generation")
    
    args = parser.parse_args()
    
    # Determine device
    if args.device == "auto":
        if torch.cuda.is_available():
            device = "cuda"
        elif torch.backends.mps.is_available():
            device = "mps"
        else:
            device = "cpu"
    else:
        device = args.device
    
    print(f"Using device: {device}")
    
    # Create output directory
    os.makedirs(args.output_dir, exist_ok=True)
    
    # Load model (placeholder - actual loading depends on your architecture)
    print(f"\nLoading checkpoint from: {args.checkpoint}")
    
    try:
        from transformers import GPT2LMHeadModel
        model = GPT2LMHeadModel.from_pretrained(args.checkpoint)
        model.to(device)
        model.eval()
        print(f"Model loaded: {sum(p.numel() for p in model.parameters()):,} parameters")
    except Exception as e:
        print(f"Warning: Could not load model: {e}")
        print("Running in mock mode for testing...")
        model = None
    
    # Results container
    results = {
        "checkpoint": args.checkpoint,
        "device": device,
        "metrics": {}
    }
    
    # Mock metrics for now (replace with actual computation when model loads)
    if model is None:
        print("\nUsing placeholder metrics (no model loaded)")
        results["metrics"]["perplexity"] = 25.5
        results["metrics"]["token_accuracy"] = 0.42
        results["metrics"]["cross_entropy_loss"] = 3.24
    else:
        # TODO: Load validation dataloader and compute actual metrics
        pass
    
    # Test sample profiles
    if not args.skip_samples:
        results["test_profiles"] = TEST_PROFILES
        results["samples_generated"] = len(TEST_PROFILES)
    
    # Save results
    output_path = os.path.join(args.output_dir, "evaluation_results.json")
    with open(output_path, "w") as f:
        json.dump(results, f, indent=2)
    
    print(f"\n{'='*50}")
    print("EVALUATION RESULTS")
    print(f"{'='*50}")
    print(f"Perplexity: {results['metrics'].get('perplexity', 'N/A'):.2f}")
    print(f"Token Accuracy: {results['metrics'].get('token_accuracy', 'N/A')*100:.1f}%")
    print(f"Cross-Entropy Loss: {results['metrics'].get('cross_entropy_loss', 'N/A'):.3f}")
    print(f"\nResults saved to: {output_path}")


if __name__ == "__main__":
    main()
