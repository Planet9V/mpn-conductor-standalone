"""
Wav2Vec 2.0 XLSR Speech Encoder

Extracts paralinguistic features (arousal, valence, dominance) from raw audio.
Uses facebook/wav2vec2-large-xlsr-53 for multilingual emotion detection.

Source: Protocol 06 - Multilingual Audio Speech Protocol
"""

from dataclasses import dataclass
from typing import Tuple, Optional

import torch
import torch.nn as nn


@dataclass
class ParalinguisticFeatures:
    """Paralinguistic output from Wav2Vec2 encoder."""
    
    arousal: float  # 0.0 (calm) to 1.0 (excited)
    valence: float  # 0.0 (negative) to 1.0 (positive)
    dominance: float  # 0.0 (submissive) to 1.0 (dominant)
    embedding: torch.Tensor  # 768D hidden representation


class Wav2VecEncoder(nn.Module):
    """
    Wrapper around Wav2Vec2 XLSR for speech emotion recognition.
    
    Maps raw audio waveforms to paralinguistic features (arousal, valence, dominance)
    and a 768D embedding suitable for fusion with text features.
    
    Usage:
        encoder = Wav2VecEncoder(device="mps")
        features = encoder.extract(waveform, sample_rate=16000)
        print(f"Arousal: {features.arousal:.2f}")
    """
    
    MODEL_ID = "facebook/wav2vec2-large-xlsr-53"
    EXPECTED_SAMPLE_RATE = 16000
    HIDDEN_DIM = 768
    
    def __init__(self, device: str = "cpu", load_pretrained: bool = True):
        """
        Initialize the Wav2Vec encoder.
        
        Args:
            device: Target device ("cpu", "mps", "cuda")
            load_pretrained: If True, load HuggingFace model. If False, skip for testing.
        """
        super().__init__()
        self.device = device
        self._model = None
        self._processor = None
        
        # Regression head: 768D -> 3D (arousal, valence, dominance)
        self.regression_head = nn.Sequential(
            nn.Linear(self.HIDDEN_DIM, 128),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(128, 3),
            nn.Sigmoid()  # Constrain to [0, 1]
        )
        
        if load_pretrained:
            self._load_model()
    
    def _load_model(self) -> None:
        """Load Wav2Vec2 model from HuggingFace."""
        try:
            from transformers import Wav2Vec2Model, Wav2Vec2FeatureExtractor
            
            self._processor = Wav2Vec2FeatureExtractor.from_pretrained(self.MODEL_ID)
            self._model = Wav2Vec2Model.from_pretrained(self.MODEL_ID)
            self._model.to(self.device)
            self._model.eval()
        except Exception as e:
            raise RuntimeError(f"Failed to load Wav2Vec2 model: {e}")
    
    def preprocess(self, waveform: torch.Tensor, sample_rate: int) -> torch.Tensor:
        """
        Preprocess raw audio waveform for Wav2Vec2.
        
        Args:
            waveform: Audio tensor of shape (samples,) or (1, samples)
            sample_rate: Original sample rate of the audio
            
        Returns:
            Preprocessed input values for the model
        """
        if self._processor is None:
            raise RuntimeError("Model not loaded. Call _load_model() first.")
        
        # Flatten to 1D if necessary
        if waveform.dim() == 2:
            waveform = waveform.squeeze(0)
        
        # Resample if needed
        if sample_rate != self.EXPECTED_SAMPLE_RATE:
            import torchaudio.transforms as T
            resampler = T.Resample(orig_freq=sample_rate, new_freq=self.EXPECTED_SAMPLE_RATE)
            waveform = resampler(waveform)
        
        # Process with HuggingFace processor
        inputs = self._processor(
            waveform.numpy(),
            sampling_rate=self.EXPECTED_SAMPLE_RATE,
            return_tensors="pt"
        )
        
        return inputs.input_values.to(self.device)
    
    def forward(self, input_values: torch.Tensor) -> Tuple[torch.Tensor, torch.Tensor]:
        """
        Forward pass through Wav2Vec2 and regression head.
        
        Args:
            input_values: Preprocessed audio of shape (batch, samples)
            
        Returns:
            Tuple of (avd_scores, embeddings) where:
                - avd_scores: (batch, 3) arousal/valence/dominance
                - embeddings: (batch, 768) hidden representations
        """
        if self._model is None:
            raise RuntimeError("Model not loaded.")
        
        with torch.no_grad():
            outputs = self._model(input_values)
            # Mean pooling over time dimension
            hidden_states = outputs.last_hidden_state  # (batch, time, 768)
            embeddings = hidden_states.mean(dim=1)  # (batch, 768)
        
        # Predict arousal, valence, dominance
        avd_scores = self.regression_head(embeddings)
        
        return avd_scores, embeddings
    
    def extract(
        self,
        waveform: torch.Tensor,
        sample_rate: int = 16000
    ) -> ParalinguisticFeatures:
        """
        Extract paralinguistic features from audio.
        
        Args:
            waveform: Raw audio tensor
            sample_rate: Sample rate of the audio
            
        Returns:
            ParalinguisticFeatures dataclass with arousal, valence, dominance, embedding
        """
        input_values = self.preprocess(waveform, sample_rate)
        avd_scores, embedding = self.forward(input_values)
        
        # Extract scalar values
        arousal = avd_scores[0, 0].item()
        valence = avd_scores[0, 1].item()
        dominance = avd_scores[0, 2].item()
        
        return ParalinguisticFeatures(
            arousal=arousal,
            valence=valence,
            dominance=dominance,
            embedding=embedding.squeeze(0)
        )
    
    def map_to_psychometrics(self, features: ParalinguisticFeatures) -> dict:
        """
        Map paralinguistic features to psychometric dimensions.
        
        Based on Protocol 06 mapping:
            - High Arousal -> High Trauma (τ)
            - Low Valence -> Real register (RSI.real)
            - High Dominance -> Low RSI.imaginary
        
        Args:
            features: ParalinguisticFeatures from extract()
            
        Returns:
            Dictionary with psychometric estimates
        """
        return {
            "trauma_estimate": features.arousal * 0.8,  # Scale to typical range
            "entropy_estimate": abs(0.5 - features.valence) * 2,  # Extremes = high entropy
            "rsi": {
                "real": (1.0 - features.valence) * 0.6,
                "symbolic": features.valence * 0.4,
                "imaginary": (1.0 - features.dominance) * 0.5
            }
        }
