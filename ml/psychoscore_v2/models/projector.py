"""
Continuous Psychometric Projector for PSYCHOSCORE v2.

This module implements an MLP that projects the 57-dimensional psychometric
profile directly into the MusicGen embedding space, replacing discrete tokens.

Architecture:
    Input (57D) → Linear(256) → ReLU → Linear(768) → Output

The output is used as a "soft prompt" prefix to the MusicGen decoder.
"""

import torch
import torch.nn as nn
from typing import Optional


class PsychometricProjector(nn.Module):
    """
    Projects continuous psychometric values into MusicGen embedding space.
    
    This enables "infinite resolution" for sliders like Trauma (0.34 vs 0.35),
    unlike discrete tokens which bucket values.
    """
    
    def __init__(
        self,
        input_dim: int = 57,
        hidden_dim: int = 256,
        output_dim: int = 768,
        dropout: float = 0.1,
    ):
        """
        Initialize the projector.
        
        Args:
            input_dim: Dimension of psychometric profile (default 57).
            hidden_dim: Hidden layer dimension.
            output_dim: MusicGen embedding dimension (768 for medium).
            dropout: Dropout probability.
        """
        super().__init__()
        
        self.input_dim = input_dim
        self.output_dim = output_dim
        
        self.projector = nn.Sequential(
            nn.Linear(input_dim, hidden_dim),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(hidden_dim, output_dim),
        )
        
        # Initialize with small weights for stable training
        self._init_weights()
    
    def _init_weights(self) -> None:
        """Initialize weights with Xavier initialization."""
        for module in self.projector:
            if isinstance(module, nn.Linear):
                nn.init.xavier_uniform_(module.weight)
                if module.bias is not None:
                    nn.init.zeros_(module.bias)
    
    def forward(self, profile: torch.Tensor) -> torch.Tensor:
        """
        Project psychometric profile into embedding space.
        
        Args:
            profile: Tensor of shape (batch_size, 57) with values in [0, 1].
            
        Returns:
            Tensor of shape (batch_size, 1, 768) for use as prefix embedding.
        """
        # Project to embedding space
        embedding = self.projector(profile)  # (batch, 768)
        
        # Add sequence dimension for prefix use
        return embedding.unsqueeze(1)  # (batch, 1, 768)
    
    @staticmethod
    def from_psychometric_state(state: dict) -> torch.Tensor:
        """
        Convert a psychometric state dict to a 57D tensor.
        
        Args:
            state: Dict with keys like 'disc', 'ocean', 'rsi', 'trauma', etc.
            
        Returns:
            Tensor of shape (57,) with normalized values.
        """
        # Initialize with zeros
        profile = torch.zeros(57)
        
        # DISC (4D) - indices 0-3
        if 'disc' in state and state['disc']:
            profile[0] = state['disc'].get('D', 0.5)
            profile[1] = state['disc'].get('I', 0.5)
            profile[2] = state['disc'].get('S', 0.5)
            profile[3] = state['disc'].get('C', 0.5)
        
        # OCEAN (5D) - indices 4-8
        if 'ocean' in state and state['ocean']:
            profile[4] = state['ocean'].get('O', 0.5)
            profile[5] = state['ocean'].get('C', 0.5)
            profile[6] = state['ocean'].get('E', 0.5)
            profile[7] = state['ocean'].get('A', 0.5)
            profile[8] = state['ocean'].get('N', 0.5)
        
        # RSI (3D) - indices 9-11
        if 'rsi' in state and state['rsi']:
            profile[9] = state['rsi'].get('real', 0.33)
            profile[10] = state['rsi'].get('symbolic', 0.34)
            profile[11] = state['rsi'].get('imaginary', 0.33)
        
        # Trauma & Entropy (2D) - indices 12-13
        profile[12] = state.get('trauma', 0.3)
        profile[13] = state.get('entropy', 0.3)
        
        # Dark Triad (3D) - indices 14-16
        if 'dark_triad' in state and state['dark_triad']:
            profile[14] = state['dark_triad'].get('machiavellianism', 0.1)
            profile[15] = state['dark_triad'].get('narcissism', 0.1)
            profile[16] = state['dark_triad'].get('psychopathy', 0.1)
        
        # Physics State (4D) - indices 17-20
        if 'physics' in state and state['physics']:
            profile[17] = state['physics'].get('hamiltonian_energy', 0.5)
            profile[18] = 1.0 if state['physics'].get('ising_spin', '+') == '+' else 0.0
            profile[19] = state['physics'].get('granovetter_threshold', 0.5)
            profile[20] = (state['physics'].get('lyapunov_exponent', 0.0) + 0.5)  # Normalize from [-0.5, 0.5] to [0, 1]
        
        # Cognitive Biases (one-hot or embedding) - indices 21-56 (36D for common biases)
        # This is a placeholder - in production, use learned bias embeddings
        if 'cognitive_biases' in state and state['cognitive_biases']:
            bias_names = [
                'confirmation', 'anchoring', 'availability', 'dunning_kruger',
                'sunk_cost', 'bandwagon', 'halo', 'projection', 'hindsight',
                'self_serving', 'negativity', 'optimism', 'framing', 'status_quo',
                'authority', 'in_group', 'out_group', 'attribution', 'actor_observer',
                'fundamental_attribution', 'just_world', 'spotlight', 'illusion_control',
                'planning_fallacy', 'normalcy', 'recency', 'primacy', 'peak_end',
                'representativeness', 'gambler', 'hot_hand', 'conjunction', 'base_rate',
                'regression', 'survivorship', 'texas_sharpshooter'
            ]
            for i, bias in enumerate(bias_names):
                if bias in state['cognitive_biases']:
                    profile[21 + i] = 1.0
        
        return profile
