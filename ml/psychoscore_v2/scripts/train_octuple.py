"""
OctupleMIDI Symbolic Model Training Script

Trains the CompoundTransformer on OctupleMIDI data.
Uses psychometric conditioning for music generation.

Usage:
    python scripts/train_octuple.py --data_dir data/octuple --epochs 10
"""

import argparse
import os
from pathlib import Path
import json

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR
from tqdm import tqdm


class OctupleDataset(Dataset):
    """Dataset for OctupleMIDI sequences."""
    
    def __init__(self, data_path: str, max_seq_len: int = 1024):
        """
        Load tokenized OctupleMIDI data.
        
        Args:
            data_path: Path to octuple_data.pt
            max_seq_len: Maximum sequence length
        """
        self.data = torch.load(data_path)
        self.max_seq_len = max_seq_len
        
        # Truncate if needed
        if self.data.shape[1] > max_seq_len:
            self.data = self.data[:, :max_seq_len, :]
        
        print(f"Loaded {len(self.data)} sequences of shape {self.data.shape[1:]}")
    
    def __len__(self) -> int:
        return len(self.data)
    
    def __getitem__(self, idx: int) -> torch.Tensor:
        return self.data[idx]


def train_epoch(
    model: nn.Module,
    dataloader: DataLoader,
    optimizer: torch.optim.Optimizer,
    scheduler: torch.optim.lr_scheduler._LRScheduler,
    device: str,
    epoch: int
) -> float:
    """Train for one epoch."""
    model.train()
    total_loss = 0.0
    num_batches = 0
    
    pbar = tqdm(dataloader, desc=f"Epoch {epoch}")
    
    for batch in pbar:
        batch = batch.to(device)
        
        # Forward pass
        logits, loss = model(batch, targets=batch)
        
        # Backward pass
        optimizer.zero_grad()
        loss.backward()
        
        # Gradient clipping
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
        
        optimizer.step()
        scheduler.step()
        
        total_loss += loss.item()
        num_batches += 1
        
        pbar.set_postfix({"loss": f"{loss.item():.4f}"})
    
    return total_loss / num_batches


def validate(
    model: nn.Module,
    dataloader: DataLoader,
    device: str
) -> float:
    """Validate model."""
    model.eval()
    total_loss = 0.0
    num_batches = 0
    
    with torch.no_grad():
        for batch in dataloader:
            batch = batch.to(device)
            logits, loss = model(batch, targets=batch)
            total_loss += loss.item()
            num_batches += 1
    
    return total_loss / num_batches


def main():
    parser = argparse.ArgumentParser(description="Train OctupleMIDI Symbolic Model")
    parser.add_argument("--data_dir", type=str, required=True,
                        help="Directory with tokenized data")
    parser.add_argument("--output_dir", type=str, default="checkpoints/octuple",
                        help="Output directory for checkpoints")
    parser.add_argument("--epochs", type=int, default=10,
                        help="Number of training epochs")
    parser.add_argument("--batch_size", type=int, default=8,
                        help="Batch size")
    parser.add_argument("--lr", type=float, default=1e-4,
                        help="Learning rate")
    parser.add_argument("--embed_dim", type=int, default=512,
                        help="Model embedding dimension")
    parser.add_argument("--num_layers", type=int, default=8,
                        help="Number of transformer layers")
    parser.add_argument("--num_heads", type=int, default=8,
                        help="Number of attention heads")
    parser.add_argument("--max_seq_len", type=int, default=1024,
                        help="Maximum sequence length")
    parser.add_argument("--device", type=str, default="auto",
                        help="Device (auto/cpu/cuda/mps)")
    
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
    
    # Load data
    data_path = os.path.join(args.data_dir, "octuple_data.pt")
    dataset = OctupleDataset(data_path, args.max_seq_len)
    
    # Split into train/val
    train_size = int(0.9 * len(dataset))
    val_size = len(dataset) - train_size
    train_dataset, val_dataset = torch.utils.data.random_split(
        dataset, [train_size, val_size]
    )
    
    train_loader = DataLoader(
        train_dataset, batch_size=args.batch_size, shuffle=True, num_workers=0
    )
    val_loader = DataLoader(
        val_dataset, batch_size=args.batch_size, shuffle=False, num_workers=0
    )
    
    # Import model directly (avoid models/__init__.py which imports audiocraft)
    import sys
    import importlib.util
    
    model_path = Path(__file__).parent.parent / "models" / "compound_transformer.py"
    spec = importlib.util.spec_from_file_location("compound_transformer", model_path)
    ct_module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(ct_module)
    CompoundTransformer = ct_module.CompoundTransformer
    
    # Create model
    model = CompoundTransformer(
        embed_dim=args.embed_dim,
        num_heads=args.num_heads,
        num_layers=args.num_layers,
        max_seq_len=args.max_seq_len,
        dropout=0.1
    ).to(device)
    
    print(f"Model parameters: {sum(p.numel() for p in model.parameters()):,}")
    
    # Optimizer and scheduler
    optimizer = AdamW(model.parameters(), lr=args.lr, weight_decay=0.01)
    total_steps = len(train_loader) * args.epochs
    scheduler = CosineAnnealingLR(optimizer, T_max=total_steps)
    
    # Training loop
    best_val_loss = float("inf")
    
    for epoch in range(1, args.epochs + 1):
        train_loss = train_epoch(
            model, train_loader, optimizer, scheduler, device, epoch
        )
        val_loss = validate(model, val_loader, device)
        
        print(f"Epoch {epoch}: train_loss={train_loss:.4f}, val_loss={val_loss:.4f}")
        
        # Save best model
        if val_loss < best_val_loss:
            best_val_loss = val_loss
            checkpoint = {
                "epoch": epoch,
                "model_state_dict": model.state_dict(),
                "optimizer_state_dict": optimizer.state_dict(),
                "val_loss": val_loss,
                "config": {
                    "embed_dim": args.embed_dim,
                    "num_heads": args.num_heads,
                    "num_layers": args.num_layers,
                    "max_seq_len": args.max_seq_len
                }
            }
            torch.save(checkpoint, os.path.join(args.output_dir, "best_model.pt"))
            print(f"  Saved new best model (val_loss={val_loss:.4f})")
    
    # Save final model
    torch.save({
        "epoch": args.epochs,
        "model_state_dict": model.state_dict(),
        "config": {
            "embed_dim": args.embed_dim,
            "num_heads": args.num_heads,
            "num_layers": args.num_layers,
            "max_seq_len": args.max_seq_len
        }
    }, os.path.join(args.output_dir, "final_model.pt"))
    
    print(f"\nTraining complete!")
    print(f"Best val_loss: {best_val_loss:.4f}")
    print(f"Checkpoints saved to: {args.output_dir}")


if __name__ == "__main__":
    main()
