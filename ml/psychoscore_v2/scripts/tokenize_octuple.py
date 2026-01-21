"""
OctupleMIDI Tokenization Script

Pre-processes MIDI files into OctupleMIDI format for training.
Saves tokenized data as PyTorch tensors for efficient loading.

Usage:
    python scripts/tokenize_octuple.py --input_dir data/midi --output_dir data/octuple
"""

import argparse
import os
from pathlib import Path
from typing import List
import json

import torch
from tqdm import tqdm


def tokenize_dataset(
    input_dir: str,
    output_dir: str,
    max_seq_len: int = 1024,
    min_notes: int = 10
) -> dict:
    """
    Tokenize all MIDI files in a directory to OctupleMIDI format.
    
    Args:
        input_dir: Directory containing MIDI files
        output_dir: Directory to save tokenized data
        max_seq_len: Maximum sequence length (truncate longer)
        min_notes: Minimum notes to include a file
        
    Returns:
        Statistics dictionary
    """
    # Import here to avoid circular imports
    import sys
    sys.path.insert(0, str(Path(__file__).parent.parent))
    from tokenizer.octuple_tokenizer import OctupleTokenizer
    
    tokenizer = OctupleTokenizer()
    
    # Create output directory
    os.makedirs(output_dir, exist_ok=True)
    
    # Find all MIDI files
    midi_files = []
    for ext in ['*.mid', '*.midi', '*.MID', '*.MIDI']:
        midi_files.extend(Path(input_dir).rglob(ext))
    
    print(f"Found {len(midi_files)} MIDI files")
    
    # Statistics
    stats = {
        "total_files": len(midi_files),
        "processed": 0,
        "skipped_empty": 0,
        "skipped_short": 0,
        "skipped_error": 0,
        "total_tokens": 0,
        "avg_seq_len": 0.0
    }
    
    all_sequences = []
    
    for midi_path in tqdm(midi_files, desc="Tokenizing"):
        try:
            tokens = tokenizer.tokenize_midi(str(midi_path))
            
            # Skip empty files
            if len(tokens) <= 2:  # Only BOS/EOS
                stats["skipped_empty"] += 1
                continue
            
            # Skip files with too few notes
            if len(tokens) < min_notes + 2:
                stats["skipped_short"] += 1
                continue
            
            # Truncate if too long
            if len(tokens) > max_seq_len:
                tokens = tokens[:max_seq_len]
            
            # Convert to tensor
            tensor = tokenizer.to_tensor(tokens)
            all_sequences.append(tensor)
            
            stats["processed"] += 1
            stats["total_tokens"] += len(tokens)
            
        except Exception as e:
            stats["skipped_error"] += 1
            continue
    
    # Calculate average sequence length
    if stats["processed"] > 0:
        stats["avg_seq_len"] = stats["total_tokens"] / stats["processed"]
    
    # Save sequences
    print(f"\nProcessed {stats['processed']} files")
    print(f"Total tokens: {stats['total_tokens']}")
    print(f"Average sequence length: {stats['avg_seq_len']:.1f}")
    
    # Pad sequences to max length and stack
    max_len = max(seq.shape[0] for seq in all_sequences)
    padded = []
    
    for seq in all_sequences:
        if seq.shape[0] < max_len:
            padding = torch.zeros(max_len - seq.shape[0], 8, dtype=torch.long)
            seq = torch.cat([seq, padding], dim=0)
        padded.append(seq)
    
    # Stack into single tensor
    data_tensor = torch.stack(padded, dim=0)  # (num_samples, max_len, 8)
    
    # Save
    torch.save(data_tensor, os.path.join(output_dir, "octuple_data.pt"))
    
    # Save tokenizer vocab
    tokenizer.save_vocab(os.path.join(output_dir, "vocab.json"))
    
    # Save stats
    with open(os.path.join(output_dir, "stats.json"), "w") as f:
        json.dump(stats, f, indent=2)
    
    print(f"\nSaved to {output_dir}")
    print(f"  - octuple_data.pt: {data_tensor.shape}")
    print(f"  - vocab.json")
    print(f"  - stats.json")
    
    return stats


def main():
    parser = argparse.ArgumentParser(description="Tokenize MIDI to OctupleMIDI")
    parser.add_argument("--input_dir", type=str, required=True,
                        help="Input directory with MIDI files")
    parser.add_argument("--output_dir", type=str, required=True,
                        help="Output directory for tokenized data")
    parser.add_argument("--max_seq_len", type=int, default=1024,
                        help="Maximum sequence length")
    parser.add_argument("--min_notes", type=int, default=10,
                        help="Minimum notes per file")
    
    args = parser.parse_args()
    
    tokenize_dataset(
        args.input_dir,
        args.output_dir,
        args.max_seq_len,
        args.min_notes
    )


if __name__ == "__main__":
    main()
