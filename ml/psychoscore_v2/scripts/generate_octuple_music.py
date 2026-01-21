"""
OctupleMIDI Music Generation Script

Generates music from psychometric profiles using the trained
CompoundTransformer model (v2-lite).

This is the macOS-compatible alternative to v2 audio generation.
Output is MIDI, which can be synthesized to audio via FluidSynth.

Usage:
    python scripts/generate_octuple_music.py \
        --checkpoint checkpoints/octuple/best_model.pt \
        --trauma 0.7 --entropy 0.4
"""

import argparse
import os
import json
from pathlib import Path
from typing import Dict, Optional

import torch


def load_model(checkpoint_path: str, device: str = "cpu"):
    """Load trained CompoundTransformer."""
    import sys
    sys.path.insert(0, str(Path(__file__).parent.parent))
    
    from models.compound_transformer import CompoundTransformer
    
    checkpoint = torch.load(checkpoint_path, map_location=device)
    config = checkpoint.get("config", {})
    
    model = CompoundTransformer(
        embed_dim=config.get("embed_dim", 512),
        num_heads=config.get("num_heads", 8),
        num_layers=config.get("num_layers", 8),
        max_seq_len=config.get("max_seq_len", 1024)
    )
    
    model.load_state_dict(checkpoint["model_state_dict"])
    model.to(device)
    model.eval()
    
    return model


def psychometrics_to_seed_tokens(
    trauma: float,
    entropy: float,
    rsi_real: float = 0.33,
    rsi_symbolic: float = 0.34,
    rsi_imaginary: float = 0.33
) -> torch.Tensor:
    """
    Convert psychometric profile to seed tokens for generation.
    
    The seed encodes the profile into the first few tokens,
    guiding generation style.
    """
    # Map psychometrics to musical parameters
    tempo_bucket = int(30 + trauma * 30)  # 30-60 range
    tempo_bucket = max(0, min(63, tempo_bucket))
    
    # Mode: Minor for high trauma
    if trauma > 0.5:
        key = 9  # A minor
        mode_positions = [0, 2, 3, 5, 7, 8, 10]  # Minor scale
    else:
        key = 0  # C major
        mode_positions = [0, 2, 4, 5, 7, 9, 11]  # Major scale
    
    # Select starting pitch based on RSI
    if rsi_real > rsi_symbolic and rsi_real > rsi_imaginary:
        base_pitch = 60  # Middle C - grounded
    elif rsi_symbolic > rsi_imaginary:
        base_pitch = 67  # G - structured
    else:
        base_pitch = 64  # E - ethereal
    
    # Velocity based on entropy
    velocity = int(15 + entropy * 16)  # 15-31 range
    
    # Create seed sequence: BOS + 4 seed notes
    # (bar, position, program, pitch, duration, velocity, time_sig, tempo)
    tokens = [
        [1, 1, 1, 1, 1, 1, 1, 1],  # BOS
        [0, 0, 0, base_pitch, 4, velocity, 0, tempo_bucket],
        [0, 12, 0, base_pitch + mode_positions[2], 3, velocity, 0, tempo_bucket],
        [0, 24, 0, base_pitch + mode_positions[4], 4, velocity, 0, tempo_bucket],
        [0, 36, 0, base_pitch + mode_positions[0], 5, velocity, 0, tempo_bucket],
    ]
    
    return torch.tensor([tokens], dtype=torch.long)


def tokens_to_midi(
    tokens: torch.Tensor,
    output_path: str,
    ticks_per_beat: int = 480
):
    """
    Convert generated tokens to MIDI file.
    
    Args:
        tokens: Generated token tensor (1, seq_len, 8)
        output_path: Path to save MIDI
        ticks_per_beat: MIDI PPQ
    """
    import sys
    sys.path.insert(0, str(Path(__file__).parent.parent))
    
    from tokenizer.octuple_tokenizer import OctupleTokenizer, OctupleToken
    
    tokenizer = OctupleTokenizer(ticks_per_beat=ticks_per_beat)
    
    # Convert tensor to token list
    token_list = []
    for row in tokens[0].tolist():
        token_list.append(OctupleToken(*row))
    
    # Detokenize to MIDI
    midi = tokenizer.detokenize(token_list, output_path)
    
    return midi


def generate_music(
    model,
    psychometrics: Dict[str, float],
    max_tokens: int = 256,
    temperature: float = 0.9,
    top_k: int = 50,
    device: str = "cpu"
) -> torch.Tensor:
    """
    Generate music tokens from psychometric profile.
    
    Args:
        model: Trained CompoundTransformer
        psychometrics: Dict with trauma, entropy, RSI values
        max_tokens: Maximum tokens to generate
        temperature: Sampling temperature
        top_k: Top-k sampling
        device: Target device
        
    Returns:
        Generated tokens tensor
    """
    # Create seed from psychometrics
    seed = psychometrics_to_seed_tokens(
        trauma=psychometrics.get("trauma", 0.5),
        entropy=psychometrics.get("entropy", 0.5),
        rsi_real=psychometrics.get("rsi_real", 0.33),
        rsi_symbolic=psychometrics.get("rsi_symbolic", 0.34),
        rsi_imaginary=psychometrics.get("rsi_imaginary", 0.33)
    ).to(device)
    
    # Generate
    generated = model.generate(
        prefix=seed,
        max_new_tokens=max_tokens,
        temperature=temperature,
        top_k=top_k
    )
    
    return generated


def main():
    parser = argparse.ArgumentParser(description="Generate music from psychometrics (v2-lite)")
    parser.add_argument("--checkpoint", type=str, default="checkpoints/octuple/best_model.pt",
                        help="Path to trained model checkpoint")
    parser.add_argument("--output", type=str, default="output/generated.mid",
                        help="Output MIDI path")
    parser.add_argument("--trauma", type=float, default=0.5,
                        help="Trauma level (0-1)")
    parser.add_argument("--entropy", type=float, default=0.5,
                        help="Entropy level (0-1)")
    parser.add_argument("--rsi_real", type=float, default=0.33,
                        help="RSI Real (0-1)")
    parser.add_argument("--rsi_symbolic", type=float, default=0.34,
                        help="RSI Symbolic (0-1)")
    parser.add_argument("--rsi_imaginary", type=float, default=0.33,
                        help="RSI Imaginary (0-1)")
    parser.add_argument("--max_tokens", type=int, default=256,
                        help="Maximum tokens to generate")
    parser.add_argument("--temperature", type=float, default=0.9,
                        help="Sampling temperature")
    parser.add_argument("--device", type=str, default="auto",
                        help="Device (auto/cpu/mps/cuda)")
    parser.add_argument("--synthesize", action="store_true",
                        help="Synthesize MIDI to WAV (requires FluidSynth)")
    
    args = parser.parse_args()
    
    # Determine device
    if args.device == "auto":
        if torch.backends.mps.is_available():
            device = "mps"
        elif torch.cuda.is_available():
            device = "cuda"
        else:
            device = "cpu"
    else:
        device = args.device
    
    print(f"🎵 OctupleMIDI Music Generator (v2-lite)")
    print(f"   Device: {device}")
    
    # Create output directory
    os.makedirs(os.path.dirname(args.output) or ".", exist_ok=True)
    
    # Load model
    print(f"\n📦 Loading model from: {args.checkpoint}")
    
    if not os.path.exists(args.checkpoint):
        print(f"⚠️ Checkpoint not found. Using untrained model for testing.")
        
        import sys
        sys.path.insert(0, str(Path(__file__).parent.parent))
        from models.compound_transformer import CompoundTransformer
        
        model = CompoundTransformer(
            embed_dim=256, num_heads=4, num_layers=4, max_seq_len=512
        ).to(device)
    else:
        model = load_model(args.checkpoint, device)
    
    print(f"   Parameters: {sum(p.numel() for p in model.parameters()):,}")
    
    # Psychometric profile
    psychometrics = {
        "trauma": args.trauma,
        "entropy": args.entropy,
        "rsi_real": args.rsi_real,
        "rsi_symbolic": args.rsi_symbolic,
        "rsi_imaginary": args.rsi_imaginary
    }
    
    print(f"\n🧠 Psychometric Profile:")
    print(f"   Trauma:  {args.trauma:.2f}")
    print(f"   Entropy: {args.entropy:.2f}")
    print(f"   RSI:     R={args.rsi_real:.2f} S={args.rsi_symbolic:.2f} I={args.rsi_imaginary:.2f}")
    
    # Generate
    print(f"\n🎹 Generating {args.max_tokens} tokens...")
    
    tokens = generate_music(
        model,
        psychometrics,
        max_tokens=args.max_tokens,
        temperature=args.temperature,
        device=device
    )
    
    print(f"   Generated: {tokens.shape}")
    
    # Convert to MIDI
    print(f"\n💾 Saving MIDI to: {args.output}")
    tokens_to_midi(tokens, args.output)
    
    # Optionally synthesize
    if args.synthesize:
        wav_path = args.output.replace(".mid", ".wav")
        print(f"\n🔊 Synthesizing to: {wav_path}")
        
        try:
            import subprocess
            result = subprocess.run([
                "fluidsynth",
                "-ni",
                "/usr/share/soundfonts/FluidR3_GM.sf2",  # Common path
                args.output,
                "-F", wav_path,
                "-r", "44100"
            ], capture_output=True, text=True)
            
            if result.returncode == 0:
                print(f"   ✓ Synthesized successfully")
            else:
                print(f"   ✗ FluidSynth failed: {result.stderr}")
        except FileNotFoundError:
            print(f"   ✗ FluidSynth not installed. Install with: brew install fluid-synth")
    
    print(f"\n✅ Generation complete!")
    print(f"   Output: {args.output}")


if __name__ == "__main__":
    main()
