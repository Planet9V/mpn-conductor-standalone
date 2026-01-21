"""
Cyborg Conductor Inference API
FastAPI server for Profile → Music generation
Supports multiple audio backends: audioldm, stable_audio
"""
import os
import json
import torch
from pathlib import Path
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import scipy.io.wavfile as wavfile
from transformers import AutoTokenizer, AutoModelForCausalLM
from diffusers import AudioLDMPipeline

# Configuration
PLANNER_PATH = os.environ.get("PLANNER_PATH", "ml/psychoscore_v2/models/dpo_planner")
OUTPUT_DIR = os.environ.get("OUTPUT_DIR", "ml/psychoscore_v2/output")
AUDIO_MODEL = os.environ.get("AUDIO_MODEL", "audioldm")  # audioldm | stable_audio

app = FastAPI(title="Cyborg Conductor API", version="1.0.0")

# Global models (lazy loaded)
_models = {}

class ProfileRequest(BaseModel):
    """Psychometric profile input."""
    trauma: float = 0.5
    entropy: float = 0.5
    rsi: Optional[dict] = None
    disc: Optional[dict] = None
    duration: float = 10.0

class GenerationResponse(BaseModel):
    """Generation output."""
    skeleton: str
    audio_url: str
    model_used: str

def get_device():
    """Detect best available device."""
    if torch.cuda.is_available():
        return "cuda"
    elif torch.backends.mps.is_available():
        return "mps"
    return "cpu"

def load_models():
    """Lazy load all models."""
    global _models
    if _models:
        return _models
    
    device = get_device()
    print(f"🚀 Loading models on {device}...")
    
    # Planner
    print("🧠 Loading Planner...")
    tokenizer = AutoTokenizer.from_pretrained(PLANNER_PATH)
    if not tokenizer.pad_token:
        tokenizer.pad_token = tokenizer.eos_token
    planner = AutoModelForCausalLM.from_pretrained(PLANNER_PATH)
    planner.to(device)
    planner.eval()
    
    _models["tokenizer"] = tokenizer
    _models["planner"] = planner
    _models["device"] = device
    
    # Audio Model
    if AUDIO_MODEL == "audioldm":
        print("🎻 Loading AudioLDM...")
        pipe = AudioLDMPipeline.from_pretrained(
            "cvssp/audioldm-l-full",
            torch_dtype=torch.float16 if device != "cpu" else torch.float32
        )
        pipe.to(device)
        _models["audio_pipe"] = pipe
    elif AUDIO_MODEL == "stable_audio":
        print("🎻 Loading Stable Audio Open...")
        # TODO: Implement Stable Audio Open integration
        raise NotImplementedError("Stable Audio backend not yet implemented")
    
    return _models

@app.on_event("startup")
async def startup():
    """Preload models on startup."""
    load_models()

@app.post("/generate", response_model=GenerationResponse)
async def generate_music(profile: ProfileRequest):
    """Generate music from psychometric profile."""
    models = load_models()
    device = models["device"]
    tokenizer = models["tokenizer"]
    planner = models["planner"]
    audio_pipe = models.get("audio_pipe")
    
    # Build profile dict
    profile_data = {
        "trauma": profile.trauma,
        "entropy": profile.entropy,
        "rsi": profile.rsi or {"real": 0.33, "symbolic": 0.33, "imaginary": 0.34},
        "disc": profile.disc or {"d": 0.25, "i": 0.25, "s": 0.25, "c": 0.25}
    }
    
    # Generate skeleton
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
    skeleton = decoded.split("Skeleton:")[-1].strip() if "Skeleton:" in decoded else decoded
    
    # Build audio prompt
    mood = "melancholic and introspective" if profile.trauma > 0.6 else "uplifting and hopeful"
    complexity = "complex and chaotic" if profile.entropy > 0.6 else "structured and orderly"
    audio_prompt = f"A {mood} piano composition that is {complexity}. Classical music, high quality."
    
    # Generate audio
    if audio_pipe:
        audio = audio_pipe(
            audio_prompt,
            num_inference_steps=50,
            audio_length_in_s=profile.duration
        ).audios[0]
        
        # Save
        output_path = Path(OUTPUT_DIR)
        output_path.mkdir(parents=True, exist_ok=True)
        audio_file = output_path / "cyborg_composition.wav"
        wavfile.write(audio_file, 16000, audio)
        
        return GenerationResponse(
            skeleton=skeleton[:200],
            audio_url=str(audio_file),
            model_used=AUDIO_MODEL
        )
    else:
        raise HTTPException(status_code=500, detail="Audio model not loaded")

@app.get("/health")
async def health():
    """Health check."""
    return {"status": "healthy", "audio_model": AUDIO_MODEL, "device": get_device()}
