"""
OctupleMIDI Sample Data Generator

Creates synthetic training data for OctupleMIDI model training.
Generates MIDI files with psychometric conditioning.

Usage:
    python scripts/create_octuple_training_data.py --output_dir data/octuple --samples 1000
"""

import argparse
import os
import json
import random
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np


def generate_psychometric_profile() -> Dict[str, float]:
    """Generate a random psychometric profile."""
    # Core dimensions
    trauma = random.random()
    entropy = random.random()
    
    # RSI (must sum to 1)
    rsi_raw = [random.random() for _ in range(3)]
    rsi_sum = sum(rsi_raw)
    rsi = [r / rsi_sum for r in rsi_raw]
    
    # Normalize entropy based on trauma (correlated)
    if trauma > 0.7:
        entropy = min(0.9, entropy + 0.2)
    
    return {
        "trauma": round(trauma, 3),
        "entropy": round(entropy, 3),
        "rsi_real": round(rsi[0], 3),
        "rsi_symbolic": round(rsi[1], 3),
        "rsi_imaginary": round(rsi[2], 3)
    }


def profile_to_musical_params(profile: Dict[str, float]) -> Dict:
    """Convert psychometric profile to musical parameters."""
    trauma = profile["trauma"]
    entropy = profile["entropy"]
    rsi_r = profile["rsi_real"]
    rsi_s = profile["rsi_symbolic"]
    rsi_i = profile["rsi_imaginary"]
    
    # Tempo: High trauma = faster, high entropy = variable
    base_tempo = 80 + int(trauma * 80)  # 80-160 BPM
    tempo_variance = int(entropy * 20)   # 0-20 BPM variance
    
    # Mode: Minor for high trauma, major for low
    if trauma > 0.6:
        mode = "minor"
        key_root = random.choice([9, 2, 7, 4])  # A, D, G, E minor
    else:
        mode = "major"
        key_root = random.choice([0, 5, 7])  # C, F, G major
    
    # Instruments based on RSI
    instruments = []
    if rsi_r > 0.4:
        instruments.extend([0, 32, 24])  # Piano, acoustic bass, guitar
    if rsi_s > 0.4:
        instruments.extend([40, 41, 42])  # Strings
    if rsi_i > 0.4:
        instruments.extend([88, 89, 90])  # Pads, synths
    
    if not instruments:
        instruments = [0]  # Default piano
    
    # Dynamics
    if trauma > 0.7:
        velocity_range = (80, 127)  # Louder
    elif trauma < 0.3:
        velocity_range = (40, 80)   # Softer
    else:
        velocity_range = (60, 100)  # Medium
    
    # Density (notes per bar)
    base_density = 4 + int(entropy * 12)  # 4-16 notes/bar
    
    return {
        "tempo": base_tempo,
        "tempo_variance": tempo_variance,
        "mode": mode,
        "key_root": key_root,
        "instruments": instruments,
        "velocity_range": velocity_range,
        "density": base_density
    }


def generate_octuple_sequence(
    params: Dict,
    num_bars: int = 8
) -> List[Tuple[int, ...]]:
    """
    Generate OctupleMIDI sequence from musical parameters.
    
    Returns list of 8-tuples: (bar, position, program, pitch, duration, velocity, time_sig, tempo)
    """
    tokens = []
    
    tempo_bucket = min(63, max(0, (params["tempo"] - 40) // 3))
    time_sig = 0  # 4/4
    
    # Scale based on mode
    if params["mode"] == "minor":
        scale = [0, 2, 3, 5, 7, 8, 10]  # Natural minor
    else:
        scale = [0, 2, 4, 5, 7, 9, 11]  # Major
    
    key_root = params["key_root"]
    
    for bar in range(num_bars):
        bar_tempo = tempo_bucket + random.randint(-2, 2)
        bar_tempo = max(0, min(63, bar_tempo))
        
        # How many notes in this bar
        num_notes = params["density"] + random.randint(-2, 2)
        num_notes = max(2, min(16, num_notes))
        
        # Generate positions (quantized to 48ths)
        positions = sorted(random.sample(range(48), min(num_notes, 48)))
        
        for pos in positions:
            # Choose instrument
            program = random.choice(params["instruments"])
            
            # Choose pitch from scale
            octave = random.choice([3, 4, 5])  # MIDI octaves
            scale_degree = random.choice(scale)
            pitch = 12 * octave + key_root + scale_degree
            pitch = max(21, min(108, pitch))  # Piano range
            
            # Duration (quantized buckets)
            duration = random.choice([2, 3, 4, 5, 6])  # Short to medium
            
            # Velocity
            vel_min, vel_max = params["velocity_range"]
            velocity = random.randint(vel_min, vel_max) // 4
            velocity = max(0, min(31, velocity))
            
            token = (bar, pos, program, pitch, duration, velocity, time_sig, bar_tempo)
            tokens.append(token)
    
    return tokens


def save_jsonl(data: List[Dict], output_path: str):
    """Save data as JSONL."""
    with open(output_path, 'w') as f:
        for item in data:
            f.write(json.dumps(item) + '\n')


def main():
    parser = argparse.ArgumentParser(description="Generate OctupleMIDI training data")
    parser.add_argument("--output_dir", type=str, default="data/octuple_training",
                        help="Output directory")
    parser.add_argument("--samples", type=int, default=1000,
                        help="Number of samples to generate")
    parser.add_argument("--bars_per_sample", type=int, default=16,
                        help="Bars per sample")
    parser.add_argument("--seed", type=int, default=42,
                        help="Random seed")
    
    args = parser.parse_args()
    
    random.seed(args.seed)
    np.random.seed(args.seed)
    
    # Create output directory
    os.makedirs(args.output_dir, exist_ok=True)
    
    print(f"Generating {args.samples} OctupleMIDI training samples...")
    
    # Generate samples
    samples = []
    for i in range(args.samples):
        # Generate profile
        profile = generate_psychometric_profile()
        
        # Convert to musical params
        params = profile_to_musical_params(profile)
        
        # Generate sequence
        tokens = generate_octuple_sequence(params, num_bars=args.bars_per_sample)
        
        sample = {
            "id": i,
            "psychometrics": profile,
            "musical_params": {
                "tempo": params["tempo"],
                "mode": params["mode"],
                "instruments": params["instruments"]
            },
            "tokens": tokens
        }
        samples.append(sample)
        
        if (i + 1) % 100 == 0:
            print(f"  Generated {i + 1}/{args.samples}")
    
    # Save as JSONL
    output_path = os.path.join(args.output_dir, "train_octuple.jsonl")
    save_jsonl(samples, output_path)
    print(f"\nSaved to: {output_path}")
    
    # Also create tensor file for fast loading
    import torch
    
    # Pad all sequences to same length
    max_len = max(len(s["tokens"]) for s in samples)
    
    # Add BOS/EOS tokens
    all_tensors = []
    for sample in samples:
        tokens = sample["tokens"]
        # BOS token
        seq = [(1, 1, 1, 1, 1, 1, 1, 1)]
        seq.extend(tokens)
        # EOS token
        seq.append((2, 2, 2, 2, 2, 2, 2, 2))
        
        # Pad
        while len(seq) < max_len + 2:
            seq.append((0, 0, 0, 0, 0, 0, 0, 0))
        
        all_tensors.append(seq)
    
    tensor = torch.tensor(all_tensors, dtype=torch.long)
    torch.save(tensor, os.path.join(args.output_dir, "octuple_data.pt"))
    print(f"Saved tensor: {tensor.shape}")
    
    # Save psychometrics separately
    profiles = [s["psychometrics"] for s in samples]
    with open(os.path.join(args.output_dir, "psychometrics.json"), 'w') as f:
        json.dump(profiles, f)
    
    # Stats
    print(f"\nStats:")
    print(f"  Samples: {len(samples)}")
    print(f"  Max sequence length: {max_len}")
    print(f"  Tensor shape: {tensor.shape}")
    print(f"  Files created:")
    print(f"    - train_octuple.jsonl")
    print(f"    - octuple_data.pt")
    print(f"    - psychometrics.json")


if __name__ == "__main__":
    main()
