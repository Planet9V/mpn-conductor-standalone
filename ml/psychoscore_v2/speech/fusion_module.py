"""
Dual-Stream Fusion Module

Combines paralinguistic (audio) and linguistic (text) embeddings
into a unified psychometric profile.

Source: Protocol 06 - Multilingual Audio Speech Protocol
"""

from dataclasses import dataclass
from typing import Dict, Optional

import torch
import torch.nn as nn


@dataclass
class PsychometricProfile:
    """Complete psychometric profile from speech analysis."""
    
    # Core dimensions
    trauma: float  # τ: 0.0 to 1.0
    entropy: float  # H: 0.0 to 1.0
    
    # RSI (Lacanian registers)
    rsi_real: float
    rsi_symbolic: float
    rsi_imaginary: float
    
    # DISC
    disc_d: float
    disc_i: float
    disc_s: float
    disc_c: float
    
    # Big Five
    openness: float
    conscientiousness: float
    extraversion: float
    agreeableness: float
    neuroticism: float
    
    # Dark Triad
    machiavellianism: float
    narcissism: float
    psychopathy: float
    
    # Confidence
    confidence: float  # Model confidence in prediction


class FusionModule(nn.Module):
    """
    MLP that fuses audio and text embeddings into psychometric dimensions.
    
    Architecture (from Protocol 06):
        [E_audio (768D) || E_text (768D)] -> MLP -> Psychometric Profile
    
    The fusion is weighted to balance paralinguistic cues (HOW something
    is said) with semantic content (WHAT is said).
    
    Usage:
        fusion = FusionModule()
        profile = fusion.fuse(audio_embedding, text_embedding)
        print(f"Trauma: {profile.trauma:.2f}")
    """
    
    AUDIO_DIM = 768
    TEXT_DIM = 768
    FUSED_DIM = AUDIO_DIM + TEXT_DIM  # 1536
    
    # Output dimensions
    NUM_RSI = 3
    NUM_DISC = 4
    NUM_BIG_FIVE = 5
    NUM_DARK_TRIAD = 3
    NUM_CORE = 2  # trauma, entropy
    
    TOTAL_OUTPUT = NUM_RSI + NUM_DISC + NUM_BIG_FIVE + NUM_DARK_TRIAD + NUM_CORE  # 17
    
    def __init__(self, audio_weight: float = 0.6, device: str = "cpu"):
        """
        Initialize the fusion module.
        
        Args:
            audio_weight: Weight for audio features vs text (0.0-1.0)
            device: Target device
        """
        super().__init__()
        self.audio_weight = audio_weight
        self.text_weight = 1.0 - audio_weight
        self.device = device
        
        # Fusion MLP
        self.fusion_net = nn.Sequential(
            nn.Linear(self.FUSED_DIM, 512),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(512, 256),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(256, self.TOTAL_OUTPUT),
            nn.Sigmoid()  # All outputs in [0, 1]
        )
        
        # Confidence head (separate)
        self.confidence_head = nn.Sequential(
            nn.Linear(self.FUSED_DIM, 64),
            nn.ReLU(),
            nn.Linear(64, 1),
            nn.Sigmoid()
        )
        
        self.to(device)
    
    def forward(
        self,
        audio_embedding: torch.Tensor,
        text_embedding: torch.Tensor
    ) -> torch.Tensor:
        """
        Forward pass through fusion network.
        
        Args:
            audio_embedding: 768D from Wav2Vec encoder
            text_embedding: 768D from XLM-RoBERTa
            
        Returns:
            17D psychometric vector
        """
        # Apply weighting
        weighted_audio = audio_embedding * self.audio_weight
        weighted_text = text_embedding * self.text_weight
        
        # Concatenate
        fused = torch.cat([weighted_audio, weighted_text], dim=-1)
        
        # Transform
        output = self.fusion_net(fused)
        
        return output
    
    def fuse(
        self,
        audio_embedding: torch.Tensor,
        text_embedding: torch.Tensor,
        paralinguistic_features: Optional[Dict] = None
    ) -> PsychometricProfile:
        """
        Full fusion pipeline: embeddings -> psychometric profile.
        
        Args:
            audio_embedding: 768D from Wav2Vec encoder
            text_embedding: 768D from XLM-RoBERTa
            paralinguistic_features: Optional direct AVD values for trauma/entropy
            
        Returns:
            Complete PsychometricProfile
        """
        # Ensure batch dimension
        if audio_embedding.dim() == 1:
            audio_embedding = audio_embedding.unsqueeze(0)
        if text_embedding.dim() == 1:
            text_embedding = text_embedding.unsqueeze(0)
        
        # Forward pass
        output = self.forward(audio_embedding, text_embedding)
        
        # Compute confidence
        fused = torch.cat([audio_embedding * self.audio_weight, text_embedding * self.text_weight], dim=-1)
        confidence = self.confidence_head(fused).squeeze().item()
        
        # Unpack output tensor
        idx = 0
        trauma = output[0, idx].item(); idx += 1
        entropy = output[0, idx].item(); idx += 1
        
        rsi_real = output[0, idx].item(); idx += 1
        rsi_symbolic = output[0, idx].item(); idx += 1
        rsi_imaginary = output[0, idx].item(); idx += 1
        
        disc_d = output[0, idx].item(); idx += 1
        disc_i = output[0, idx].item(); idx += 1
        disc_s = output[0, idx].item(); idx += 1
        disc_c = output[0, idx].item(); idx += 1
        
        openness = output[0, idx].item(); idx += 1
        conscientiousness = output[0, idx].item(); idx += 1
        extraversion = output[0, idx].item(); idx += 1
        agreeableness = output[0, idx].item(); idx += 1
        neuroticism = output[0, idx].item(); idx += 1
        
        machiavellianism = output[0, idx].item(); idx += 1
        narcissism = output[0, idx].item(); idx += 1
        psychopathy = output[0, idx].item(); idx += 1
        
        # Override trauma/entropy with direct paralinguistic if provided
        if paralinguistic_features is not None:
            trauma = paralinguistic_features.get("arousal", trauma) * 0.9
            entropy = abs(0.5 - paralinguistic_features.get("valence", 0.5)) * 2
        
        return PsychometricProfile(
            trauma=trauma,
            entropy=entropy,
            rsi_real=rsi_real,
            rsi_symbolic=rsi_symbolic,
            rsi_imaginary=rsi_imaginary,
            disc_d=disc_d,
            disc_i=disc_i,
            disc_s=disc_s,
            disc_c=disc_c,
            openness=openness,
            conscientiousness=conscientiousness,
            extraversion=extraversion,
            agreeableness=agreeableness,
            neuroticism=neuroticism,
            machiavellianism=machiavellianism,
            narcissism=narcissism,
            psychopathy=psychopathy,
            confidence=confidence
        )
    
    def to_dict(self, profile: PsychometricProfile) -> Dict:
        """Convert profile to dictionary for JSON serialization."""
        return {
            "trauma": profile.trauma,
            "entropy": profile.entropy,
            "rsi": {
                "real": profile.rsi_real,
                "symbolic": profile.rsi_symbolic,
                "imaginary": profile.rsi_imaginary
            },
            "disc": {
                "D": profile.disc_d,
                "I": profile.disc_i,
                "S": profile.disc_s,
                "C": profile.disc_c
            },
            "big_five": {
                "openness": profile.openness,
                "conscientiousness": profile.conscientiousness,
                "extraversion": profile.extraversion,
                "agreeableness": profile.agreeableness,
                "neuroticism": profile.neuroticism
            },
            "dark_triad": {
                "machiavellianism": profile.machiavellianism,
                "narcissism": profile.narcissism,
                "psychopathy": profile.psychopathy
            },
            "confidence": profile.confidence
        }
