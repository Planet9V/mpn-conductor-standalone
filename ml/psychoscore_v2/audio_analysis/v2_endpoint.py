"""
v2 Audio Generation Endpoint

Production endpoint for PSYCHOSCORE v2 MusicGen with trained LoRA adapter.
Generates psychometrically-aligned music from profile inputs.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, Dict, Any
import base64
import tempfile
import os

import torch

v2_router = APIRouter(prefix="/generate-v2", tags=["v2_audio"])

# Lazy loading
_musicgen_model = None
_lora_loaded = False


class V2GenerateRequest(BaseModel):
    """Request model for v2 audio generation."""
    
    # Core psychometrics
    trauma: float = Field(0.3, ge=0, le=1, description="Trauma level τ")
    entropy: float = Field(0.3, ge=0, le=1, description="Entropy H")
    
    # RSI registers
    rsi_real: float = Field(0.33, ge=0, le=1)
    rsi_symbolic: float = Field(0.34, ge=0, le=1)
    rsi_imaginary: float = Field(0.33, ge=0, le=1)
    
    # Generation params
    prompt: Optional[str] = None
    duration_sec: float = Field(5.0, ge=1.0, le=30.0)
    temperature: float = Field(0.8, ge=0.1, le=2.0)
    top_k: int = Field(250, ge=0)
    top_p: float = Field(0.9, ge=0.0, le=1.0)
    
    # Output format
    return_audio: bool = True


class V2GenerateResponse(BaseModel):
    """Response model for v2 generation."""
    
    success: bool
    audio_base64: Optional[str] = None
    duration_sec: float
    sample_rate: int
    parameters: Dict[str, Any]
    error: Optional[str] = None


def get_device() -> str:
    """Determine best available device."""
    if torch.cuda.is_available():
        return "cuda"
    elif hasattr(torch.backends, 'mps') and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def load_v2_model():
    """Load MusicGen with LoRA adapter."""
    global _musicgen_model, _lora_loaded
    
    if _musicgen_model is not None:
        return _musicgen_model
    
    from audiocraft.models import MusicGen
    from peft import PeftModel
    
    device = get_device()
    
    # Load base model
    model = MusicGen.get_pretrained('facebook/musicgen-small')
    
    # Apply LoRA adapter
    lora_path = "checkpoints/lora_performance"
    if os.path.exists(lora_path):
        try:
            # PEFT expects the underlying LM model
            model.lm = PeftModel.from_pretrained(
                model.lm,
                lora_path,
                is_trainable=False
            )
            _lora_loaded = True
        except Exception as e:
            # Log but continue without LoRA
            print(f"Warning: Could not load LoRA adapter: {e}")
    
    _musicgen_model = model
    return model


def build_psychometric_prompt(request: V2GenerateRequest) -> str:
    """Build a text prompt from psychometric parameters."""
    
    descriptors = []
    
    # Trauma-based descriptors
    if request.trauma < 0.3:
        descriptors.append("peaceful")
    elif request.trauma < 0.6:
        descriptors.append("contemplative")
    else:
        descriptors.append("intense dramatic")
    
    # Entropy-based descriptors
    if request.entropy < 0.3:
        descriptors.append("structured minimal")
    elif request.entropy < 0.6:
        descriptors.append("balanced melodic")
    else:
        descriptors.append("complex layered")
    
    # RSI-based descriptors
    dominant = max([
        (request.rsi_real, "grounded earthy"),
        (request.rsi_symbolic, "abstract ethereal"),
        (request.rsi_imaginary, "dreamy atmospheric")
    ], key=lambda x: x[0])
    descriptors.append(dominant[1])
    
    # Add user prompt if provided
    if request.prompt:
        descriptors.append(request.prompt)
    
    return ", ".join(descriptors) + " orchestral music"


@v2_router.post("/", response_model=V2GenerateResponse)
async def generate_v2(request: V2GenerateRequest):
    """
    Generate psychometrically-aligned audio using v2 MusicGen + LoRA.
    
    The model was trained on emotion-labeled music datasets to produce
    audio that matches specific psychometric profiles.
    """
    try:
        model = load_v2_model()
        
        # Build prompt
        prompt = build_psychometric_prompt(request)
        
        # Set generation params
        model.set_generation_params(
            duration=request.duration_sec,
            temperature=request.temperature,
            top_k=request.top_k,
            top_p=request.top_p
        )
        
        # Generate
        wav = model.generate([prompt])
        
        # Convert to base64 if requested
        audio_b64 = None
        if request.return_audio:
            import torchaudio
            
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                tmp_path = tmp.name
            
            try:
                torchaudio.save(tmp_path, wav[0].cpu(), model.sample_rate)
                with open(tmp_path, "rb") as f:
                    audio_b64 = base64.b64encode(f.read()).decode('utf-8')
            finally:
                if os.path.exists(tmp_path):
                    os.unlink(tmp_path)
        
        return V2GenerateResponse(
            success=True,
            audio_base64=audio_b64,
            duration_sec=request.duration_sec,
            sample_rate=model.sample_rate,
            parameters={
                "prompt": prompt,
                "lora_loaded": _lora_loaded,
                "device": get_device(),
                "trauma": request.trauma,
                "entropy": request.entropy
            }
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@v2_router.get("/")
async def v2_health():
    """Health check for v2 generation endpoint."""
    return {
        "status": "ok",
        "model_loaded": _musicgen_model is not None,
        "lora_loaded": _lora_loaded,
        "device": get_device()
    }
