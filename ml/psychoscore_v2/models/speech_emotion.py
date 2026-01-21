from typing import Dict, Optional
import torch
import torch.nn as nn
from transformers import Wav2Vec2Model, Wav2Vec2Config

class Wav2Vec2ForPsychometrics(nn.Module):
    """
    Wav2Vec2-based model for predicting psychometric scores from speech.
    
    Architecture:
    1. Wav2Vec2 Base (Pretrained)
    2. Mean Pooling
    3. Regression Head -> {Trauma, Entropy, RSI}
    """
    
    def __init__(self, model_name: str = "facebook/wav2vec2-base-960h", freeze_feature_extractor: bool = True):
        super().__init__()
        
        # Load backbone
        self.config = Wav2Vec2Config.from_pretrained(model_name)
        self.wav2vec2 = Wav2Vec2Model.from_pretrained(model_name)
        
        # Freeze feature extractor to save memory/compute
        if freeze_feature_extractor:
            self.wav2vec2.freeze_feature_extractor()
            
        # Projection Head
        # Hidden size (768 for base) -> 256 -> 3 (Trauma, Entropy, RSI)
        self.hidden_size = self.config.hidden_size
        
        self.head = nn.Sequential(
            nn.Linear(self.hidden_size, 256),
            nn.ReLU(),
            nn.Dropout(0.1),
            nn.Linear(256, 3), 
            nn.Sigmoid() # Normalize to [0, 1] for psychometrics
        )
        
    def forward(self, input_values: torch.Tensor, attention_mask: Optional[torch.Tensor] = None) -> Dict[str, torch.Tensor]:
        """
        Args:
            input_values: (Batch, Time) raw waveform (normalized)
            attention_mask: (Batch, Time) optional mask
            
        Returns:
            Dict containing 'trauma', 'entropy', 'rsi' scores (Batch, 1)
        """
        # 1. Backbone
        outputs = self.wav2vec2(input_values, attention_mask=attention_mask)
        
        # 2. Pooling (Mean over time dimension)
        # last_hidden_state: (Batch, Time, Hidden)
        hidden_states = outputs.last_hidden_state
        
        if attention_mask is not None:
            # Mask out padding before pooling
            # attention_mask is (Batch, Time) -> expand to (Batch, Time, Hidden)
            mask_expanded = attention_mask.unsqueeze(-1).expand(hidden_states.size())
            sum_embeddings = torch.sum(hidden_states * mask_expanded, 1)
            sum_mask = torch.clamp(mask_expanded.sum(1), min=1e-9)
            pooled_output = sum_embeddings / sum_mask
        else:
            pooled_output = torch.mean(hidden_states, dim=1)
            
        # 3. Head
        # scores: (Batch, 3) -> [Trauma, Entropy, RSI]
        scores = self.head(pooled_output)
        
        return {
            "trauma": scores[:, 0],
            "entropy": scores[:, 1],
            "rsi": scores[:, 2]
        }

if __name__ == "__main__":
    # Smoke Test
    model = Wav2Vec2ForPsychometrics()
    dummy_input = torch.randn(2, 16000) # 1 sec of 16kHz audio
    output = model(dummy_input)
    print("Smoke Test Output:", output)
