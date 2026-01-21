from fastapi import APIRouter, UploadFile, File, HTTPException
from typing import Dict, Any
import torch
import torchaudio
import soundfile as sf
import io
import numpy as np
import tempfile
import os

# Import our new model
# Note: In a real app, we'd load this via a dependency injection or singleton pattern
# to avoid reloading on every request.
from models.speech_emotion import Wav2Vec2ForPsychometrics

voice_router = APIRouter()

# Global Model Cache (Simple)
# In production, use app.state or a proper model manager
MODEL = None

def get_model():
    global MODEL
    if MODEL is None:
        print("⏳ Loading Wav2Vec2 Model...")
        MODEL = Wav2Vec2ForPsychometrics()
        MODEL.eval()
        print("✅ Model Loaded.")
    return MODEL

@voice_router.post("/analyze-voice")
async def analyze_voice(file: UploadFile = File(...)) -> Dict[str, Any]:
    """
    Analyze generic voice audio to extract psychometric scores.
    
    Inputs:
        file: Audio file (WAV, MP3, etc. - anything soundfile can read)
        
    Outputs:
        JSON with 'trauma', 'entropy', 'rsi' scores.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
        
    try:
        # 1. Read File Bytes
        contents = await file.read()
        
        # 2. Process with Soundfile (Robust IO)
        # Use a temp file because soundfile.read usually expects a path or seekable buffer
        with tempfile.NamedTemporaryFile(delete=True, suffix=".wav") as tmp:
            tmp.write(contents)
            tmp.flush()
            
            # Read
            audio_data, sr = sf.read(tmp.name)
            
        # 3. Preprocess for Model
        # Ensure 16kHz (Wav2Vec2 standard usually 16k)
        # Our training data was 32k, but base Wav2Vec2 is 16k.
        # Since we are using the PRETRAINED base for now, we should ideally use 16k.
        # However, if we fine-tuned on 32k, we'd use 32k.
        # Let's standardize to 16k for the base model compatibility.
        TARGET_SR = 16000 
        
        # Convert to Tensor (Channels, Time)
        if audio_data.ndim == 1:
            audio_data = audio_data[:, np.newaxis] # Add channel dim
            
        audio_data = audio_data.transpose() # (C, T)
        waveform = torch.from_numpy(audio_data).float()
        
        # Mix to mono
        if waveform.shape[0] > 1:
            waveform = torch.mean(waveform, dim=0, keepdim=True)
            
        # Resample
        if sr != TARGET_SR:
            resampler = torchaudio.transforms.Resample(sr, TARGET_SR)
            waveform = resampler(waveform)
            
        # 4. Inference
        model = get_model()
        with torch.no_grad():
            # Wav2Vec2 expects (Batch, Time) -> Unsqueeze batch dim
            input_values = waveform # (1, Time)
            
            # Normalize input (important for Wav2Vec2)
            input_values = (input_values - input_values.mean()) / torch.sqrt(input_values.var() + 1e-7)
            
            scores = model(input_values)
            
        # 5. Format Output
        return {
            "filename": file.filename,
            "duration_sec": waveform.shape[1] / TARGET_SR,
            "voice_metrics": {
                "trauma": float(scores["trauma"].item()),
                "entropy": float(scores["entropy"].item()),
                "rsi": float(scores["rsi"].item())
            },
            "confidence": 0.85 # Placeholder until we have uncertainty estimation
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Voice analysis failed: {str(e)}")
