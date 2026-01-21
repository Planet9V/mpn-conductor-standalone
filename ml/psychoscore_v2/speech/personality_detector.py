"""
XLM-RoBERTa Personality Detector

Extracts personality traits (Big Five, Dark Triad) from transcribed text.
Uses multilingual transformer for cross-lingual personality detection.

Source: Protocol 06 - Multilingual Audio Speech Protocol
"""

from dataclasses import dataclass
from typing import Dict, Optional

import torch
import torch.nn as nn


@dataclass
class PersonalityProfile:
    """Personality traits extracted from text."""
    
    # Big Five (OCEAN)
    openness: float
    conscientiousness: float
    extraversion: float
    agreeableness: float
    neuroticism: float
    
    # Dark Triad
    machiavellianism: float
    narcissism: float
    psychopathy: float
    
    # DISC (derived)
    disc_d: float  # Dominance
    disc_i: float  # Influence
    disc_s: float  # Steadiness
    disc_c: float  # Conscientiousness
    
    # Raw embedding
    embedding: torch.Tensor


class PersonalityDetector(nn.Module):
    """
    Text-based personality detection using XLM-RoBERTa.
    
    Maps transcribed speech to Big Five, Dark Triad, and DISC profiles.
    Supports multilingual input (EN, DE, NL, FR, ES, IT, etc.).
    
    Usage:
        detector = PersonalityDetector(device="mps")
        profile = detector.analyze("I feel really stressed about this deadline.")
        print(f"Neuroticism: {profile.neuroticism:.2f}")
    """
    
    MODEL_ID = "xlm-roberta-base"
    HIDDEN_DIM = 768
    
    def __init__(self, device: str = "cpu", load_pretrained: bool = True):
        """
        Initialize the personality detector.
        
        Args:
            device: Target device ("cpu", "mps", "cuda")
            load_pretrained: If True, load HuggingFace model.
        """
        super().__init__()
        self.device = device
        self._model = None
        self._tokenizer = None
        
        # Big Five regression head
        self.big_five_head = nn.Sequential(
            nn.Linear(self.HIDDEN_DIM, 256),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(256, 5),
            nn.Sigmoid()
        )
        
        # Dark Triad regression head
        self.dark_triad_head = nn.Sequential(
            nn.Linear(self.HIDDEN_DIM, 128),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(128, 3),
            nn.Sigmoid()
        )
        
        if load_pretrained:
            self._load_model()
    
    def _load_model(self) -> None:
        """Load XLM-RoBERTa from HuggingFace."""
        try:
            from transformers import XLMRobertaModel, XLMRobertaTokenizer
            
            self._tokenizer = XLMRobertaTokenizer.from_pretrained(self.MODEL_ID)
            self._model = XLMRobertaModel.from_pretrained(self.MODEL_ID)
            self._model.to(self.device)
            self._model.eval()
        except Exception as e:
            raise RuntimeError(f"Failed to load XLM-RoBERTa: {e}")
    
    def encode(self, text: str) -> torch.Tensor:
        """
        Encode text to a 768D embedding.
        
        Args:
            text: Input text (any supported language)
            
        Returns:
            768D tensor embedding
        """
        if self._tokenizer is None or self._model is None:
            raise RuntimeError("Model not loaded.")
        
        inputs = self._tokenizer(
            text,
            return_tensors="pt",
            padding=True,
            truncation=True,
            max_length=512
        ).to(self.device)
        
        with torch.no_grad():
            outputs = self._model(**inputs)
            # Use [CLS] token embedding
            embedding = outputs.last_hidden_state[:, 0, :]
        
        return embedding
    
    def forward(self, embedding: torch.Tensor) -> Dict[str, torch.Tensor]:
        """
        Forward pass through personality heads.
        
        Args:
            embedding: 768D text embedding
            
        Returns:
            Dictionary with 'big_five' and 'dark_triad' tensors
        """
        big_five = self.big_five_head(embedding)
        dark_triad = self.dark_triad_head(embedding)
        
        return {
            "big_five": big_five,
            "dark_triad": dark_triad
        }
    
    def analyze(self, text: str) -> PersonalityProfile:
        """
        Full pipeline: text -> personality profile.
        
        Args:
            text: Input text (transcribed speech)
            
        Returns:
            PersonalityProfile with all traits
        """
        embedding = self.encode(text)
        scores = self.forward(embedding)
        
        big_five = scores["big_five"].squeeze(0)
        dark_triad = scores["dark_triad"].squeeze(0)
        
        # DISC derived from Big Five (simplified mapping)
        # D: Low Agreeableness + High Extraversion
        # I: High Extraversion + High Openness
        # S: High Agreeableness + Low Neuroticism
        # C: High Conscientiousness + Low Openness
        
        disc_d = (1.0 - big_five[3].item() + big_five[2].item()) / 2
        disc_i = (big_five[2].item() + big_five[0].item()) / 2
        disc_s = (big_five[3].item() + (1.0 - big_five[4].item())) / 2
        disc_c = (big_five[1].item() + (1.0 - big_five[0].item())) / 2
        
        # Normalize DISC to sum to 1
        disc_sum = disc_d + disc_i + disc_s + disc_c
        
        return PersonalityProfile(
            # Big Five
            openness=big_five[0].item(),
            conscientiousness=big_five[1].item(),
            extraversion=big_five[2].item(),
            agreeableness=big_five[3].item(),
            neuroticism=big_five[4].item(),
            # Dark Triad
            machiavellianism=dark_triad[0].item(),
            narcissism=dark_triad[1].item(),
            psychopathy=dark_triad[2].item(),
            # DISC
            disc_d=disc_d / disc_sum,
            disc_i=disc_i / disc_sum,
            disc_s=disc_s / disc_sum,
            disc_c=disc_c / disc_sum,
            # Raw embedding
            embedding=embedding.squeeze(0)
        )
