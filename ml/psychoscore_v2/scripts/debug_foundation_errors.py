import traceback
import sys
import transformers
import torch

print(f"Python version: {sys.version}")
print(f"Transformers version: {transformers.__version__}")
print(f"Torch version: {torch.__version__}")

print("\n--- DEBUGGING MUSICGEN ---")
try:
    from transformers import MusicgenForConditionalGeneration, AutoConfig
    print("Attempting to load MusicGen Medium config...")
    # config = AutoConfig.from_pretrained("facebook/musicgen-medium")
    # print(f"Config loaded: {config}")
    
    print("Attempting to load MusicGen Medium Model...")
    model = MusicgenForConditionalGeneration.from_pretrained("facebook/musicgen-medium")
    print("SUCCESS: MusicGen loaded.")
except Exception:
    traceback.print_exc()

print("\n--- DEBUGGING WAV2VEC2 ---")
try:
    from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
    print("Attempting to load Wav2Vec2 Processor...")
    processor = Wav2Vec2Processor.from_pretrained("facebook/wav2vec2-large-xlsr-53")
    print("SUCCESS: Wav2Vec2 Processor loaded.")
    
    print("Attempting to load Wav2Vec2 Model...")
    model = Wav2Vec2ForCTC.from_pretrained("facebook/wav2vec2-large-xlsr-53")
    print("SUCCESS: Wav2Vec2 Model loaded.")
except Exception:
    traceback.print_exc()
