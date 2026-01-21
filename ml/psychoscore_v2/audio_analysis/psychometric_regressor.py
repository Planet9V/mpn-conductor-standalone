"""
Psychometric Regressor

MLP that maps CLAP audio embeddings (512D) to psychometric dimensions.
Trained on labeled music-psychometric pairs.

Source: Protocol 00 - Critical Gap Analysis
"""

from dataclasses import dataclass
from typing import Dict, Optional

import torch
import torch.nn as nn


@dataclass
class AudioPsychometrics:
    """Psychometric profile extracted from audio."""
    
    # Core dimensions
    trauma: float  # τ: 0.0 to 1.0
    entropy: float  # H: 0.0 to 1.0
    
    # RSI (Lacanian registers)
    rsi_real: float
    rsi_symbolic: float
    rsi_imaginary: float
    
    # Musical features (inferred)
    estimated_tempo_class: str  # "slow", "medium", "fast"
    estimated_mode: str  # "major", "minor", "modal"
    estimated_dynamics: str  # "soft", "medium", "loud"
    
    # Confidence
    confidence: float


class PsychometricRegressor(nn.Module):
    """
    MLP that regresses CLAP embeddings to psychometric dimensions.
    
    Architecture:
        CLAP (512D) -> MLP -> [trauma, entropy, RSI.real, RSI.symbolic, RSI.imaginary]
    
    The model learns mappings like:
        - High energy, major key -> Low trauma
        - Minor key, slow tempo -> High RSI.real
        - Complex texture -> High entropy
    
    Usage:
        regressor = PsychometricRegressor()
        profile = regressor.predict(clap_embedding)
        print(f"Trauma: {profile.trauma:.2f}")
    """
    
    INPUT_DIM = 512  # CLAP embedding size
    OUTPUT_DIM = 5  # trauma, entropy, rsi_real, rsi_symbolic, rsi_imaginary
    
    def __init__(self, hidden_dims: list = [256, 128], device: str = "cpu"):
        """
        Initialize the regressor.
        
        Args:
            hidden_dims: Hidden layer dimensions
            device: Target device
        """
        super().__init__()
        self.device = device
        
        # Build MLP
        layers = []
        in_dim = self.INPUT_DIM
        
        for hidden_dim in hidden_dims:
            layers.extend([
                nn.Linear(in_dim, hidden_dim),
                nn.ReLU(),
                nn.Dropout(0.1)
            ])
            in_dim = hidden_dim
        
        layers.append(nn.Linear(in_dim, self.OUTPUT_DIM))
        layers.append(nn.Sigmoid())  # Constrain to [0, 1]
        
        self.mlp = nn.Sequential(*layers)
        self.to(device)
    
    def forward(self, embedding: torch.Tensor) -> torch.Tensor:
        """
        Forward pass.
        
        Args:
            embedding: CLAP embedding of shape (batch, 512) or (512,)
            
        Returns:
            Psychometric vector of shape (batch, 5) or (5,)
        """
        if embedding.dim() == 1:
            embedding = embedding.unsqueeze(0)
        
        return self.mlp(embedding.to(self.device))
    
    def predict(self, embedding: torch.Tensor) -> AudioPsychometrics:
        """
        Predict psychometric profile from CLAP embedding.
        
        Args:
            embedding: 512D CLAP embedding
            
        Returns:
            AudioPsychometrics dataclass
        """
        with torch.no_grad():
            output = self.forward(embedding)
        
        if output.dim() == 2:
            output = output.squeeze(0)
        
        trauma = output[0].item()
        entropy = output[1].item()
        rsi_real = output[2].item()
        rsi_symbolic = output[3].item()
        rsi_imaginary = output[4].item()
        
        # Infer musical features from psychometrics
        tempo_class = self._infer_tempo_class(entropy)
        mode = self._infer_mode(rsi_real, rsi_symbolic, rsi_imaginary)
        dynamics = self._infer_dynamics(trauma)
        
        # Confidence based on output spread (more decisive = higher confidence)
        spread = max(output.max().item() - output.min().item(), 0.01)
        confidence = min(spread * 2, 1.0)
        
        return AudioPsychometrics(
            trauma=trauma,
            entropy=entropy,
            rsi_real=rsi_real,
            rsi_symbolic=rsi_symbolic,
            rsi_imaginary=rsi_imaginary,
            estimated_tempo_class=tempo_class,
            estimated_mode=mode,
            estimated_dynamics=dynamics,
            confidence=confidence
        )
    
    def _infer_tempo_class(self, entropy: float) -> str:
        """Infer tempo class from entropy."""
        if entropy < 0.33:
            return "slow"
        elif entropy < 0.66:
            return "medium"
        return "fast"
    
    def _infer_mode(self, real: float, symbolic: float, imaginary: float) -> str:
        """Infer musical mode from RSI registers."""
        dominant = max(real, symbolic, imaginary)
        if dominant == symbolic:
            return "major"
        elif dominant == real:
            return "minor"
        return "modal"
    
    def _infer_dynamics(self, trauma: float) -> str:
        """Infer dynamics from trauma."""
        if trauma < 0.33:
            return "soft"
        elif trauma < 0.66:
            return "medium"
        return "loud"
    
    def to_dict(self, profile: AudioPsychometrics) -> Dict:
        """Convert profile to dictionary for JSON serialization."""
        return {
            "trauma": profile.trauma,
            "entropy": profile.entropy,
            "rsi": {
                "real": profile.rsi_real,
                "symbolic": profile.rsi_symbolic,
                "imaginary": profile.rsi_imaginary
            },
            "inferred_features": {
                "tempo_class": profile.estimated_tempo_class,
                "mode": profile.estimated_mode,
                "dynamics": profile.estimated_dynamics
            },
            "confidence": profile.confidence
        }
