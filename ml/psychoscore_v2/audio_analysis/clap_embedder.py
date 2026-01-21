"""
CLAP Audio Embedder

Extracts semantic embeddings from audio using LAION-CLAP.
These embeddings capture high-level musical concepts (mood, genre, instrumentation)
suitable for psychometric regression.

Source: Protocol 00 - Critical Gap Analysis
"""

from dataclasses import dataclass
from typing import Optional, List, Tuple

import torch
import torch.nn as nn
import numpy as np


@dataclass
class AudioEmbedding:
    """Result of CLAP embedding extraction."""
    
    embedding: torch.Tensor  # 512D CLAP embedding
    duration_sec: float  # Audio duration in seconds
    sample_rate: int  # Original sample rate


class CLAPEmbedder:
    """
    Wrapper around LAION-CLAP for music audio embedding.
    
    CLAP (Contrastive Language-Audio Pretraining) provides a shared 
    embedding space for audio and text, enabling zero-shot audio classification
    and semantic similarity computation.
    
    Usage:
        embedder = CLAPEmbedder(device="mps")
        result = embedder.embed(waveform)
        print(f"Embedding shape: {result.embedding.shape}")  # [512]
    """
    
    MODEL_NAME = "laion/larger_clap_music"
    EMBEDDING_DIM = 512
    EXPECTED_SAMPLE_RATE = 48000
    
    def __init__(self, device: str = "cpu", load_pretrained: bool = True):
        """
        Initialize the CLAP embedder.
        
        Args:
            device: Target device ("cpu", "mps", "cuda")
            load_pretrained: If True, load model from HuggingFace.
        """
        self.device = device
        self._model = None
        
        if load_pretrained:
            self._load_model()
    
    def _load_model(self) -> None:
        """Load CLAP model."""
        try:
            import laion_clap
            
            self._model = laion_clap.CLAP_Module(enable_fusion=False)
            self._model.load_ckpt()  # Downloads if needed
            self._model.eval()
            
            # Move to device if possible (CLAP may have limitations)
            if self.device != "cpu":
                try:
                    self._model = self._model.to(self.device)
                except Exception:
                    print(f"Warning: Could not move CLAP to {self.device}, using CPU")
                    self.device = "cpu"
                    
        except ImportError:
            raise RuntimeError("laion_clap not installed. Run: pip install laion-clap")
        except Exception as e:
            raise RuntimeError(f"Failed to load CLAP model: {e}")
    
    def embed(
        self,
        waveform: torch.Tensor,
        sample_rate: int = 48000
    ) -> AudioEmbedding:
        """
        Extract CLAP embedding from audio waveform.
        
        Args:
            waveform: Audio tensor of shape (samples,) or (1, samples)
            sample_rate: Sample rate of the input audio
            
        Returns:
            AudioEmbedding with 512D embedding
        """
        if self._model is None:
            raise RuntimeError("Model not loaded.")
        
        # Flatten to 1D numpy
        if isinstance(waveform, torch.Tensor):
            if waveform.dim() == 2:
                waveform = waveform.squeeze(0)
            audio_np = waveform.cpu().numpy()
        else:
            audio_np = waveform
        
        # Resample if needed
        if sample_rate != self.EXPECTED_SAMPLE_RATE:
            import librosa
            audio_np = librosa.resample(
                audio_np,
                orig_sr=sample_rate,
                target_sr=self.EXPECTED_SAMPLE_RATE
            )
        
        # Get embedding
        with torch.no_grad():
            embedding = self._model.get_audio_embedding_from_data(
                x=[audio_np],
                use_tensor=False
            )
        
        embedding_tensor = torch.from_numpy(embedding[0]).float()
        
        duration_sec = len(audio_np) / self.EXPECTED_SAMPLE_RATE
        
        return AudioEmbedding(
            embedding=embedding_tensor,
            duration_sec=duration_sec,
            sample_rate=self.EXPECTED_SAMPLE_RATE
        )
    
    def embed_file(self, audio_path: str) -> AudioEmbedding:
        """
        Extract CLAP embedding from audio file.
        
        Args:
            audio_path: Path to audio file (WAV, MP3, etc.)
            
        Returns:
            AudioEmbedding with 512D embedding
        """
        import torchaudio
        waveform, sample_rate = torchaudio.load(audio_path)
        return self.embed(waveform, sample_rate)
    
    def text_embed(self, text: str) -> torch.Tensor:
        """
        Get text embedding for semantic comparison.
        
        Args:
            text: Description like "melancholic piano in minor key"
            
        Returns:
            512D text embedding
        """
        if self._model is None:
            raise RuntimeError("Model not loaded.")
        
        with torch.no_grad():
            embedding = self._model.get_text_embedding([text], use_tensor=False)
        
        return torch.from_numpy(embedding[0]).float()
    
    def similarity(
        self,
        audio_embedding: torch.Tensor,
        text_embedding: torch.Tensor
    ) -> float:
        """
        Compute cosine similarity between audio and text embeddings.
        
        Args:
            audio_embedding: 512D audio embedding
            text_embedding: 512D text embedding
            
        Returns:
            Cosine similarity in [-1, 1]
        """
        audio_norm = audio_embedding / audio_embedding.norm()
        text_norm = text_embedding / text_embedding.norm()
        return (audio_norm @ text_norm).item()
