"""
CLAP-based Audio Ranker for PSYCHOSCORE v2.

Uses LAION-CLAP to rank generated audio samples by their alignment
with text descriptions of the target psychometric profile.
This enables automatic preference pair generation for DPO training.
"""

import torch
import torch.nn.functional as F
from typing import List, Tuple, Optional
import numpy as np

try:
    import laion_clap
except ImportError:
    laion_clap = None


class CLAPRanker:
    """
    Ranks audio samples by text-audio similarity using CLAP.
    
    Used in the DPO pipeline to automatically generate preference pairs:
    - Generate N audio samples for a profile
    - Rank by CLAP similarity to profile description
    - Take top as "winner", bottom as "loser"
    """
    
    def __init__(
        self,
        model_name: str = "music_audioset_epoch_15_esc_90.14.pt",
        device: str = "mps",
    ):
        """
        Initialize the CLAP ranker.
        
        Args:
            model_name: CLAP checkpoint name.
            device: Device to run on ('mps', 'cuda', 'cpu').
        """
        self.device = device
        
        if laion_clap is None:
            raise ImportError("laion-clap not installed. Run: pip install laion-clap")
        
        # Load CLAP model
        self.model = laion_clap.CLAP_Module(enable_fusion=False)
        self.model.load_ckpt(model_name)
        self.model.eval()
    
    def profile_to_text(self, profile: dict) -> str:
        """
        Convert psychometric profile to text description for CLAP.
        
        Args:
            profile: Dict with trauma, entropy, rsi, etc.
            
        Returns:
            Natural language description of the target music.
        """
        trauma = profile.get('trauma', 0.3)
        entropy = profile.get('entropy', 0.3)
        rsi = profile.get('rsi', {})
        
        # Determine dominant RSI register
        rsi_dominant = max(rsi, key=rsi.get) if rsi else 'symbolic'
        
        # Build description
        parts = []
        
        # Emotional tone
        if trauma > 0.7:
            parts.append("dark, intense, dramatic")
        elif trauma > 0.4:
            parts.append("melancholic, emotional")
        else:
            parts.append("calm, peaceful, serene")
        
        # Complexity
        if entropy > 0.7:
            parts.append("complex, chaotic, unpredictable")
        elif entropy > 0.4:
            parts.append("moderately complex")
        else:
            parts.append("simple, structured, predictable")
        
        # Register
        if rsi_dominant == 'real':
            parts.append("grounded, earthy, rhythmic")
        elif rsi_dominant == 'imaginary':
            parts.append("dreamy, fantasy-like, ethereal")
        else:
            parts.append("narrative, structured, logical")
        
        # Genre hint
        parts.append("orchestral music")
        
        return ", ".join(parts)
    
    @torch.no_grad()
    def get_text_embedding(self, text: str) -> torch.Tensor:
        """Get CLAP embedding for text description."""
        return self.model.get_text_embedding([text], use_tensor=True)
    
    @torch.no_grad()
    def get_audio_embeddings(self, audio_paths: List[str]) -> torch.Tensor:
        """Get CLAP embeddings for audio files."""
        return self.model.get_audio_embedding_from_filelist(audio_paths, use_tensor=True)
    
    def rank_samples(
        self,
        audio_paths: List[str],
        profile: dict,
    ) -> List[Tuple[str, float]]:
        """
        Rank audio samples by alignment with profile.
        
        Args:
            audio_paths: List of paths to audio files.
            profile: Psychometric profile dict.
            
        Returns:
            List of (path, score) tuples, sorted descending by score.
        """
        # Get embeddings
        text = self.profile_to_text(profile)
        text_emb = self.get_text_embedding(text)
        audio_embs = self.get_audio_embeddings(audio_paths)
        
        # Compute cosine similarity
        text_emb = F.normalize(text_emb, dim=-1)
        audio_embs = F.normalize(audio_embs, dim=-1)
        similarities = (audio_embs @ text_emb.T).squeeze(-1)
        
        # Sort by similarity
        scores = similarities.cpu().numpy()
        ranked = sorted(zip(audio_paths, scores), key=lambda x: x[1], reverse=True)
        
        return ranked
    
    def create_preference_pair(
        self,
        audio_paths: List[str],
        profile: dict,
    ) -> Tuple[str, str]:
        """
        Create a (winner, loser) preference pair for DPO.
        
        Args:
            audio_paths: List of generated audio file paths.
            profile: Target psychometric profile.
            
        Returns:
            Tuple of (winner_path, loser_path).
        """
        ranked = self.rank_samples(audio_paths, profile)
        winner = ranked[0][0]  # Best
        loser = ranked[-1][0]  # Worst
        return winner, loser


# Singleton instance
_ranker: Optional[CLAPRanker] = None


def get_clap_ranker(device: str = "mps") -> CLAPRanker:
    """Get or create CLAP ranker singleton."""
    global _ranker
    if _ranker is None:
        _ranker = CLAPRanker(device=device)
    return _ranker
