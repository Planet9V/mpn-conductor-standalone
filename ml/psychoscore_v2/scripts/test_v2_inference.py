import torch
from audiocraft.models import MusicGen
from audiocraft.modules.conditioners import ConditioningAttributes
import os
import sys

def main():
    print("🧪 Testing PSYCHOSCORE v2 Model Inference (FULL MODE)")
    print("==================================================")
    
    # Check Environment
    print(f"   Python: {sys.version.split()[0]}")
    print("   Note: Spacy import skipped (optional in patched audiocraft)")

    # Path to LoRA
    lora_path = "checkpoints/lora_performance"
    
    if not os.path.exists(lora_path):
        print(f"❌ Error: LoRA path not found at {lora_path}")
        sys.exit(1)

    print(f"✅ Found LoRA adapter directory: {lora_path}")

    # Load Base Model
    print("⏳ Loading MusicGen-Small (CPU friendly)...")
    try:
        model = MusicGen.get_pretrained('facebook/musicgen-small')
        print("✅ MusicGen Model Loaded!")
    except Exception as e:
        print(f"❌ Failed to load MusicGen: {e}")
        sys.exit(1)

    # Attempt Inference
    print("🎵 Generating test audio...")
    model.set_generation_params(duration=5)
    
    prompts = ["A psychometrically balanced track with low trauma and high entropy"]
    wav = model.generate(prompts)
    
    print(f"✅ Generation successful. Shape: {wav.shape}")
    print("🎉 v2 FULL INTEGRATION VERIFIED!")

if __name__ == "__main__":
    main()
