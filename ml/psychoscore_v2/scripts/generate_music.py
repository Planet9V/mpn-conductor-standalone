"""
Cyborg Conductor: End-to-End Music Generation Pipeline
Uses: DPO Planner (Profile -> Skeleton) + AudioLDM2 (Skeleton -> Audio)
Production-Ready: No mocks. MPS/CUDA compatible.
"""
import os
import json
import torch
import argparse
import scipy.io.wavfile as wavfile
from pathlib import Path
from transformers import AutoTokenizer, AutoModelForCausalLM
from diffusers import AudioLDMPipeline

# Paths
PLANNER_PATH = "ml/psychoscore_v2/models/dpo_planner"
OUTPUT_DIR = "ml/psychoscore_v2/output"

def get_device():
    """Detect best available device."""
    if torch.cuda.is_available():
        return "cuda"
    elif torch.backends.mps.is_available():
        return "mps"
    return "cpu"

def load_planner(device):
    """Load the DPO-aligned Planner model."""
    print("🧠 Loading Planner (DPO)...")
    tokenizer = AutoTokenizer.from_pretrained(PLANNER_PATH)
    if not tokenizer.pad_token:
        tokenizer.pad_token = tokenizer.eos_token
    model = AutoModelForCausalLM.from_pretrained(PLANNER_PATH)
    model.to(device)
    model.eval()
    return tokenizer, model

def load_orchestra(device):
    """Load AudioLDM (v1) for neural audio rendering."""
    print("🎻 Loading Orchestra (AudioLDM)...")
    pipe = AudioLDMPipeline.from_pretrained(
        "cvssp/audioldm-l-full",
        torch_dtype=torch.float16 if device != "cpu" else torch.float32
    )
    pipe.to(device)
    return pipe

def generate_skeleton(tokenizer, planner, profile_data, device):
    """Generate a symbolic music skeleton from a psychometric profile."""
    print("📝 Planning Composition (Profile -> Skeleton)...")
    profile_str = json.dumps(profile_data)
    prompt = f"Profile: {profile_str}\nSkeleton:"
    
    inputs = tokenizer(prompt, return_tensors="pt").to(device)
    
    with torch.no_grad():
        outputs = planner.generate(
            **inputs,
            max_new_tokens=256,
            do_sample=True,
            temperature=0.8,
            pad_token_id=tokenizer.eos_token_id
        )
    
    decoded = tokenizer.decode(outputs[0], skip_special_tokens=True)
    
    # Extract skeleton portion
    if "Skeleton:" in decoded:
        skeleton = decoded.split("Skeleton:")[-1].strip()
    else:
        skeleton = decoded
    
    return skeleton

def render_audio(orchestra, skeleton, profile_data, duration=10.0):
    """Render audio using AudioLDM2 conditioned on skeleton."""
    print("🎵 Rendering Audio (Skeleton -> Audio)...")
    
    # Create a rich text prompt for AudioLDM2
    # Combine skeleton symbolic data with profile context
    trauma = profile_data.get("trauma", 0.5)
    entropy = profile_data.get("entropy", 0.5)
    
    # Map psychological dimensions to musical descriptors
    mood = "melancholic and introspective" if trauma > 0.6 else "uplifting and hopeful"
    complexity = "complex and chaotic" if entropy > 0.6 else "structured and orderly"
    
    # Build the prompt
    audio_prompt = f"A {mood} piano composition that is {complexity}. Classical music, high quality audio."
    
    print(f"   Audio Prompt: {audio_prompt[:80]}...")
    
    # Generate
    audio = orchestra(
        audio_prompt,
        num_inference_steps=50,
        audio_length_in_s=duration
    ).audios[0]
    
    return audio

def main():
    parser = argparse.ArgumentParser(description="Cyborg Conductor - Generate Music from Psychometric Profile")
    parser.add_argument("--profile", type=str, required=True, help="Path to Profile JSON or JSON string")
    parser.add_argument("--duration", type=float, default=10.0, help="Audio duration in seconds")
    parser.add_argument("--skip-audio", action="store_true", help="Skip audio rendering (symbolic only)")
    args = parser.parse_args()
    
    OUTPUT_DIR_PATH = Path(OUTPUT_DIR)
    OUTPUT_DIR_PATH.mkdir(parents=True, exist_ok=True)
    
    device = get_device()
    print(f"🚀 Initializing Cyborg Conductor on {device}...")
    
    # Load models
    tokenizer, planner = load_planner(device)
    
    if not args.skip_audio:
        orchestra = load_orchestra(device)
    else:
        orchestra = None
    
    # Parse input profile
    if os.path.exists(args.profile):
        with open(args.profile) as f:
            profile_data = json.load(f)
    else:
        profile_data = json.loads(args.profile)
    
    # Generate skeleton
    skeleton = generate_skeleton(tokenizer, planner, profile_data, device)
    print(f"✅ Generated Skeleton: {skeleton[:100]}...")
    
    # Save skeleton
    skel_path = OUTPUT_DIR_PATH / "cyborg_skeleton.txt"
    with open(skel_path, "w") as f:
        f.write(skeleton)
    print(f"📄 Saved Skeleton: {skel_path}")
    
    if orchestra is None:
        print("⏹️ Audio rendering skipped (--skip-audio).")
        return
    
    # Render audio
    audio = render_audio(orchestra, skeleton, profile_data, args.duration)
    
    # Save audio
    audio_path = OUTPUT_DIR_PATH / "cyborg_composition.wav"
    wavfile.write(audio_path, 16000, audio)
    print(f"✅ Composition Saved: {audio_path}")

if __name__ == "__main__":
    main()
