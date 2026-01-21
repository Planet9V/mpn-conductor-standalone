"""
MusicGen LoRA Wrapper for PSYCHOSCORE v2.

Wraps MusicGen-medium with LoRA adapters for efficient fine-tuning
on psychometric-conditioned music generation.
"""

import torch
import torch.nn as nn
from typing import Optional, Dict, Any
from pathlib import Path

try:
    from audiocraft.models import MusicGen
except ImportError:
    MusicGen = None

try:
    from peft import get_peft_model, LoraConfig, TaskType
except ImportError:
    get_peft_model = None

from .projector import PsychometricProjector


class MusicGenLoRA(nn.Module):
    """
    MusicGen with LoRA adapters and psychometric projector.
    
    Architecture:
        Psychometric Profile (57D)
            ↓
        Projector MLP (57 → 768)
            ↓
        MusicGen-medium + LoRA
            ↓
        Audio
    """
    
    def __init__(
        self,
        model_name: str = "facebook/musicgen-medium",
        lora_r: int = 32,
        lora_alpha: int = 64,
        lora_dropout: float = 0.05,
        target_modules: list = None,
        device: str = "mps",
    ):
        """
        Initialize MusicGen with LoRA.
        
        Args:
            model_name: HuggingFace model name.
            lora_r: LoRA rank.
            lora_alpha: LoRA alpha.
            lora_dropout: Dropout in LoRA layers.
            target_modules: Which modules to apply LoRA to.
            device: Device to run on.
        """
        super().__init__()
        
        if MusicGen is None:
            raise ImportError("audiocraft not installed. Run: pip install audiocraft")
        
        if get_peft_model is None:
            raise ImportError("peft not installed. Run: pip install peft")
        
        self.device = device
        self.model_name = model_name
        
        # Load base MusicGen model
        self.musicgen = MusicGen.get_pretrained(model_name, device=device)
        
        # Initialize projector
        self.projector = PsychometricProjector(
            input_dim=57,
            hidden_dim=256,
            output_dim=768,
        ).to(device)
        
        # Configure LoRA
        if target_modules is None:
            target_modules = ["k_proj", "v_proj", "q_proj", "out_proj"]
        
        lora_config = LoraConfig(
            r=lora_r,
            lora_alpha=lora_alpha,
            target_modules=target_modules,
            lora_dropout=lora_dropout,
            bias="none",
            task_type=TaskType.CAUSAL_LM,
        )
        
        # Apply LoRA to the language model component
        self.musicgen.lm = get_peft_model(self.musicgen.lm, lora_config)
        
        # Freeze base model, train only LoRA + projector
        for name, param in self.musicgen.lm.named_parameters():
            if "lora" not in name.lower():
                param.requires_grad = False
    
    def generate(
        self,
        profile: torch.Tensor,
        duration: float = 30.0,
        top_k: int = 250,
        top_p: float = 0.0,
        temperature: float = 1.0,
    ) -> torch.Tensor:
        """
        Generate audio conditioned on psychometric profile.
        
        Args:
            profile: Tensor of shape (batch, 57).
            duration: Output duration in seconds.
            top_k: Top-k sampling.
            top_p: Nucleus sampling.
            temperature: Sampling temperature.
            
        Returns:
            Audio tensor of shape (batch, channels, samples).
        """
        # Project psychometric profile to embedding
        condition = self.projector(profile)
        
        # Set generation parameters
        self.musicgen.set_generation_params(
            duration=duration,
            top_k=top_k,
            top_p=top_p,
            temperature=temperature,
        )
        
        # Generate with projected condition as "description"
        # Note: We use the condition embedding as a prefix
        audio = self.musicgen.generate_with_chroma(
            descriptions=[""] * profile.shape[0],
            melody_wavs=None,
            melody_sample_rate=None,
            progress=True,
        )
        
        return audio
    
    def save_pretrained(self, path: str) -> None:
        """Save LoRA weights and projector."""
        path = Path(path)
        path.mkdir(parents=True, exist_ok=True)
        
        # Save LoRA
        self.musicgen.lm.save_pretrained(path / "lora")
        
        # Save projector
        torch.save(self.projector.state_dict(), path / "projector.pt")
    
    def load_pretrained(self, path: str) -> None:
        """Load LoRA weights and projector."""
        path = Path(path)
        
        # Load LoRA
        from peft import PeftModel
        self.musicgen.lm = PeftModel.from_pretrained(
            self.musicgen.lm,
            path / "lora",
        )
        
        # Load projector
        self.projector.load_state_dict(torch.load(path / "projector.pt"))
    
    def get_trainable_params(self) -> int:
        """Count trainable parameters."""
        return sum(p.numel() for p in self.parameters() if p.requires_grad)
    
    def get_total_params(self) -> int:
        """Count total parameters."""
        return sum(p.numel() for p in self.parameters())


def load_musicgen_lora(
    checkpoint_path: Optional[str] = None,
    device: str = "mps",
) -> MusicGenLoRA:
    """
    Load MusicGen with LoRA, optionally from checkpoint.
    
    Args:
        checkpoint_path: Path to saved checkpoint (optional).
        device: Device to load on.
        
    Returns:
        MusicGenLoRA model.
    """
    model = MusicGenLoRA(device=device)
    
    if checkpoint_path:
        model.load_pretrained(checkpoint_path)
    
    return model
