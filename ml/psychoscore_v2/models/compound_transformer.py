"""
Compound Transformer (Multi-Embedding GPT-2)

A GPT-2 architecture modified to handle OctupleMIDI tokens.
Each token has 8 parallel embeddings that are summed before transformer layers.

Source: Protocol 02 - Representation Protocol
"""

from typing import Optional, Tuple
import math

import torch
import torch.nn as nn
from torch.nn import functional as F


class MultiEmbedding(nn.Module):
    """
    Parallel embeddings for 8-dimensional OctupleMIDI tokens.
    
    Instead of one embedding table, we have 8 separate tables
    that are summed to produce the final token representation.
    """
    
    DIMENSIONS = ["bar", "position", "program", "pitch", 
                  "duration", "velocity", "time_sig", "tempo"]
    
    # Vocabulary sizes per dimension
    VOCAB_SIZES = {
        "bar": 256,
        "position": 48,
        "program": 128,
        "pitch": 128,
        "duration": 64,
        "velocity": 32,
        "time_sig": 16,
        "tempo": 64,
    }
    
    def __init__(self, embed_dim: int = 768):
        """
        Initialize multi-embedding layer.
        
        Args:
            embed_dim: Embedding dimension (same for all 8)
        """
        super().__init__()
        self.embed_dim = embed_dim
        
        # Create separate embedding table for each dimension
        self.embeddings = nn.ModuleDict({
            dim: nn.Embedding(self.VOCAB_SIZES[dim], embed_dim)
            for dim in self.DIMENSIONS
        })
        
        # Learnable dimension weights (optional)
        self.dim_weights = nn.Parameter(torch.ones(8))
    
    def forward(self, x: torch.Tensor) -> torch.Tensor:
        """
        Forward pass.
        
        Args:
            x: Input tensor of shape (batch, seq_len, 8)
               Each position has 8 vocab indices
            
        Returns:
            Embedded tensor of shape (batch, seq_len, embed_dim)
        """
        # Sum weighted embeddings from each dimension
        embedded = torch.zeros(
            x.shape[0], x.shape[1], self.embed_dim,
            device=x.device, dtype=torch.float32
        )
        
        for i, dim in enumerate(self.DIMENSIONS):
            dim_indices = x[:, :, i]  # (batch, seq_len)
            dim_embed = self.embeddings[dim](dim_indices)  # (batch, seq_len, embed_dim)
            embedded += dim_embed * self.dim_weights[i]
        
        return embedded


class CompoundTransformerBlock(nn.Module):
    """Standard transformer block with pre-norm architecture."""
    
    def __init__(
        self,
        embed_dim: int = 768,
        num_heads: int = 12,
        ff_dim: int = 3072,
        dropout: float = 0.1
    ):
        super().__init__()
        
        self.ln1 = nn.LayerNorm(embed_dim)
        self.attn = nn.MultiheadAttention(
            embed_dim, num_heads, 
            dropout=dropout, 
            batch_first=True
        )
        
        self.ln2 = nn.LayerNorm(embed_dim)
        self.ff = nn.Sequential(
            nn.Linear(embed_dim, ff_dim),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(ff_dim, embed_dim),
            nn.Dropout(dropout)
        )
    
    def forward(
        self, 
        x: torch.Tensor, 
        attn_mask: Optional[torch.Tensor] = None
    ) -> torch.Tensor:
        # Pre-norm attention
        normed = self.ln1(x)
        attn_out, _ = self.attn(normed, normed, normed, attn_mask=attn_mask)
        x = x + attn_out
        
        # Pre-norm FFN
        x = x + self.ff(self.ln2(x))
        
        return x


class CompoundTransformer(nn.Module):
    """
    GPT-2 style transformer for OctupleMIDI generation.
    
    Architecture:
        - MultiEmbedding: 8 parallel embeddings summed
        - Positional Embedding: Learned
        - N x TransformerBlock
        - 8 separate output heads (one per dimension)
    
    The model predicts all 8 dimensions simultaneously for each position.
    
    Usage:
        model = CompoundTransformer()
        logits = model(tokens)  # (batch, seq, 8, vocab)
    """
    
    def __init__(
        self,
        embed_dim: int = 768,
        num_heads: int = 12,
        num_layers: int = 12,
        ff_dim: int = 3072,
        max_seq_len: int = 1024,
        dropout: float = 0.1
    ):
        """
        Initialize the compound transformer.
        
        Args:
            embed_dim: Hidden dimension
            num_heads: Number of attention heads
            num_layers: Number of transformer blocks
            ff_dim: Feed-forward dimension
            max_seq_len: Maximum sequence length
            dropout: Dropout rate
        """
        super().__init__()
        
        self.embed_dim = embed_dim
        self.max_seq_len = max_seq_len
        
        # Multi-dimensional embedding
        self.multi_embed = MultiEmbedding(embed_dim)
        
        # Positional embedding
        self.pos_embed = nn.Embedding(max_seq_len, embed_dim)
        
        # Dropout
        self.dropout = nn.Dropout(dropout)
        
        # Transformer blocks
        self.blocks = nn.ModuleList([
            CompoundTransformerBlock(embed_dim, num_heads, ff_dim, dropout)
            for _ in range(num_layers)
        ])
        
        # Final layer norm
        self.ln_f = nn.LayerNorm(embed_dim)
        
        # Output heads (one per dimension)
        self.output_heads = nn.ModuleDict({
            dim: nn.Linear(embed_dim, MultiEmbedding.VOCAB_SIZES[dim])
            for dim in MultiEmbedding.DIMENSIONS
        })
        
        # Initialize weights
        self.apply(self._init_weights)
    
    def _init_weights(self, module):
        if isinstance(module, nn.Linear):
            torch.nn.init.normal_(module.weight, mean=0.0, std=0.02)
            if module.bias is not None:
                torch.nn.init.zeros_(module.bias)
        elif isinstance(module, nn.Embedding):
            torch.nn.init.normal_(module.weight, mean=0.0, std=0.02)
    
    def _create_causal_mask(self, seq_len: int, device: torch.device) -> torch.Tensor:
        """Create causal attention mask."""
        mask = torch.triu(torch.ones(seq_len, seq_len, device=device), diagonal=1)
        mask = mask.masked_fill(mask == 1, float('-inf'))
        return mask
    
    def forward(
        self,
        x: torch.Tensor,
        targets: Optional[torch.Tensor] = None
    ) -> Tuple[torch.Tensor, Optional[torch.Tensor]]:
        """
        Forward pass.
        
        Args:
            x: Input tokens of shape (batch, seq_len, 8)
            targets: Target tokens for loss computation (optional)
            
        Returns:
            Tuple of (logits, loss) where:
                - logits: Dict mapping dimension names to (batch, seq, vocab) tensors
                - loss: Cross-entropy loss if targets provided, else None
        """
        batch_size, seq_len, _ = x.shape
        device = x.device
        
        # Embed tokens
        token_embed = self.multi_embed(x)  # (batch, seq, embed)
        
        # Add positional embedding
        positions = torch.arange(seq_len, device=device).unsqueeze(0).expand(batch_size, -1)
        pos_embed = self.pos_embed(positions)
        
        hidden = self.dropout(token_embed + pos_embed)
        
        # Causal mask
        attn_mask = self._create_causal_mask(seq_len, device)
        
        # Transformer blocks
        for block in self.blocks:
            hidden = block(hidden, attn_mask)
        
        hidden = self.ln_f(hidden)
        
        # Output logits for each dimension
        logits = {}
        for dim in MultiEmbedding.DIMENSIONS:
            logits[dim] = self.output_heads[dim](hidden)
        
        # Compute loss if targets provided
        loss = None
        if targets is not None:
            total_loss = 0.0
            for i, dim in enumerate(MultiEmbedding.DIMENSIONS):
                dim_logits = logits[dim][:, :-1, :].contiguous()  # Shift for next-token prediction
                dim_targets = targets[:, 1:, i].contiguous()  # Target is next token
                
                dim_loss = F.cross_entropy(
                    dim_logits.view(-1, dim_logits.size(-1)),
                    dim_targets.view(-1),
                    ignore_index=0  # PAD token
                )
                total_loss += dim_loss
            
            loss = total_loss / len(MultiEmbedding.DIMENSIONS)
        
        return logits, loss
    
    @torch.no_grad()
    def generate(
        self,
        prefix: torch.Tensor,
        max_new_tokens: int = 256,
        temperature: float = 1.0,
        top_k: Optional[int] = 50
    ) -> torch.Tensor:
        """
        Autoregressive generation.
        
        Args:
            prefix: Starting tokens (batch, prefix_len, 8)
            max_new_tokens: Number of new tokens to generate
            temperature: Sampling temperature
            top_k: Top-k sampling (None for greedy)
            
        Returns:
            Generated sequence (batch, prefix_len + max_new_tokens, 8)
        """
        self.eval()
        
        generated = prefix.clone()
        
        for _ in range(max_new_tokens):
            # Truncate to max_seq_len
            if generated.shape[1] > self.max_seq_len:
                context = generated[:, -self.max_seq_len:, :]
            else:
                context = generated
            
            # Forward pass
            logits, _ = self.forward(context)
            
            # Sample next token for each dimension
            next_token = []
            for dim in MultiEmbedding.DIMENSIONS:
                dim_logits = logits[dim][:, -1, :] / temperature
                
                if top_k is not None:
                    # Top-k filtering
                    v, _ = torch.topk(dim_logits, min(top_k, dim_logits.size(-1)))
                    dim_logits[dim_logits < v[:, [-1]]] = float('-inf')
                
                probs = F.softmax(dim_logits, dim=-1)
                next_idx = torch.multinomial(probs, num_samples=1)
                next_token.append(next_idx)
            
            # Stack dimensions
            next_token = torch.cat(next_token, dim=-1).unsqueeze(1)  # (batch, 1, 8)
            generated = torch.cat([generated, next_token], dim=1)
        
        return generated
