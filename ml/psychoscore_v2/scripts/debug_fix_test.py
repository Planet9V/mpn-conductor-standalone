import traceback
import sys
import torch
from transformers import (
    MusicgenForConditionalGeneration, 
    MusicgenConfig,
    AutoConfig,
    Wav2Vec2Model,
    Wav2Vec2FeatureExtractor
)

print("\n--- FIXING MUSICGEN ---")
try:
    print("Loading Config explicitly...")
    config = MusicgenConfig.from_pretrained("facebook/musicgen-medium")
    print(f"Config loaded. Type: {type(config)}")
    
    # Force decoder config check?
    # debug structure
    print(f"Has decoder? {hasattr(config, 'decoder')}")
    
    print("Loading Model with explicit config...")
    model = MusicgenForConditionalGeneration.from_pretrained(
        "facebook/musicgen-medium", 
        config=config
    )
    print("SUCCESS: MusicGen loaded with explicit config.")
except Exception:
    print("Explicit config load failed. Traceback:")
    traceback.print_exc()

print("\n--- FIXING WAV2VEC2 ---")
try:
    print("Loading Feature Extractor (no tokenizer)...")
    feature_extractor = Wav2Vec2FeatureExtractor.from_pretrained("facebook/wav2vec2-large-xlsr-53")
    print("Feature Extractor loaded.")
    
    print("Loading Base Model (no CTC head)...")
    model = Wav2Vec2Model.from_pretrained("facebook/wav2vec2-large-xlsr-53")
    print("SUCCESS: Wav2Vec2 Base Model loaded.")
except Exception:
    traceback.print_exc()
