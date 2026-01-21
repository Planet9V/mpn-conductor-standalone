
import os
import torch
from transformers import AutoProcessor, MusicgenForConditionalGeneration, AutoModel
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from transformers import ClapModel, ClapProcessor

def download_models():
    print("🚀 Starting v2 Foundation Model Downloads...")
    
    # 1. MusicGen Medium (Audio Generation)
    print("\n⬇️ Downloading MusicGen Medium...")
    try:
        from huggingface_hub import hf_hub_download
        from transformers import AutoProcessor
        
        # Download weights directly (bypassing from_pretrained version bugs)
        print("Ensuring weights are cached (pytorch_model.bin)...")
        hf_hub_download("facebook/musicgen-medium", filename="pytorch_model.bin")
        hf_hub_download("facebook/musicgen-medium", filename="config.json")
        hf_hub_download("facebook/musicgen-medium", filename="generation_config.json")
        
        # Processor should load fine
        AutoProcessor.from_pretrained("facebook/musicgen-medium")
        
        print("✅ MusicGen Medium downloaded (Direct Hub verified).")
    except Exception as e:
        print(f"❌ Failed MusicGen: {e}")
        import traceback
        traceback.print_exc()

    # 2. CLAP (Text-Audio Alignment)
    print("\n⬇️ Downloading LAION CLAP...")
    try:
        ClapModel.from_pretrained("laion/clap-htsat-unfused")
        ClapProcessor.from_pretrained("laion/clap-htsat-unfused")
        print("✅ LAION CLAP downloaded.")
    except Exception as e:
        print(f"❌ Failed LAION CLAP: {e}")

    # 3. Wav2Vec 2.0 (Speech/Audio Representation)
    print("\n⬇️ Downloading Wav2Vec 2.0 XLSR...")
    try:
        # Use Base Model + FeatureExtractor (Audio only, no tokenizer)
        # This avoids the "vocab_file not found" error for XLSR-53
        from transformers import Wav2Vec2Model, Wav2Vec2FeatureExtractor
        Wav2Vec2Model.from_pretrained("facebook/wav2vec2-large-xlsr-53")
        Wav2Vec2FeatureExtractor.from_pretrained("facebook/wav2vec2-large-xlsr-53")
        print("✅ Wav2Vec 2.0 XLSR downloaded.")
    except Exception as e:
        print(f"❌ Failed Wav2Vec2: {e}")
        import traceback
        traceback.print_exc()

    # 4. Whisper V3 (Speech Transcription)
    print("\n⬇️ Downloading Whisper V3...")
    try:
        WhisperForConditionalGeneration.from_pretrained("openai/whisper-large-v3")
        AutoProcessor.from_pretrained("openai/whisper-large-v3")
        print("✅ Whisper V3 downloaded.")
    except Exception as e:
        print(f"❌ Failed Whisper V3: {e}")

    print("\n🎉 All downloads attempted. Check logs for any failures.")

if __name__ == "__main__":
    download_models()
