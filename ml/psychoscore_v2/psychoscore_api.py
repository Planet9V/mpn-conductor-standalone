"""
Psychoscore API - ACE-Step Integration

FastAPI server that wraps ACE-Step for programmatic music generation
from McKenney-Lacan psychometric profiles.

Endpoints:
    POST /generate - Generate music from psychometric profile
    POST /generate-from-prompt - Raw text-to-music generation
    GET /health - Health check
    GET /models - List available models
"""

import os
import logging
from typing import Optional, List
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field
import torch

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Psychoscore API",
    description="McKenney-Lacan psychometric music generation via ACE-Step",
    version="2.0.0"
)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
CHECKPOINT_PATH = os.environ.get("CHECKPOINT_PATH", os.path.expanduser("~/.cache/ace-step/checkpoints"))
OUTPUT_DIR = os.environ.get("OUTPUT_DIR", "/app/output")
DEVICE = os.environ.get("DEVICE", "mps")  # mps for Mac, cuda for NVIDIA
USE_BF16 = os.environ.get("BF16", "false").lower() == "true"

# Ensure output directory exists
os.makedirs(OUTPUT_DIR, exist_ok=True)

# ---------------------------------------------------------------------------
# ACE-Step Model Loading (lazy initialization)
# ---------------------------------------------------------------------------
_ace_step_pipeline = None

def get_ace_step():
    """Lazy load ACE-Step pipeline."""
    global _ace_step_pipeline
    if _ace_step_pipeline is None:
        try:
            from acestep import ACEStepPipeline
            logger.info(f"Loading ACE-Step model from {CHECKPOINT_PATH}")
            logger.info(f"Device: {DEVICE}, BF16: {USE_BF16}")
            
            _ace_step_pipeline = ACEStepPipeline(
                checkpoint_path=CHECKPOINT_PATH,
                device=DEVICE,
                bf16=USE_BF16
            )
            logger.info("ACE-Step model loaded successfully")
        except ImportError:
            logger.warning("ACE-Step not installed. Using mock generation.")
            _ace_step_pipeline = "mock"
        except Exception as e:
            logger.error(f"Failed to load ACE-Step: {e}")
            _ace_step_pipeline = "mock"
    return _ace_step_pipeline

# ---------------------------------------------------------------------------
# Request/Response Models
# ---------------------------------------------------------------------------
class DISCProfile(BaseModel):
    dominance: float = Field(0.5, ge=0, le=1)
    influence: float = Field(0.5, ge=0, le=1)
    steadiness: float = Field(0.5, ge=0, le=1)
    compliance: float = Field(0.5, ge=0, le=1)

class OCEANProfile(BaseModel):
    openness: float = Field(0.5, ge=0, le=1)
    conscientiousness: float = Field(0.5, ge=0, le=1)
    extraversion: float = Field(0.5, ge=0, le=1)
    agreeableness: float = Field(0.5, ge=0, le=1)
    neuroticism: float = Field(0.5, ge=0, le=1)

class DarkTriadProfile(BaseModel):
    machiavellianism: float = Field(0.3, ge=0, le=1)
    narcissism: float = Field(0.3, ge=0, le=1)
    psychopathy: float = Field(0.3, ge=0, le=1)

class RSIProfile(BaseModel):
    real: float = Field(0.33, ge=0, le=1)
    symbolic: float = Field(0.33, ge=0, le=1)
    imaginary: float = Field(0.34, ge=0, le=1)

class FullPsychometrics(BaseModel):
    disc: DISCProfile = Field(default_factory=DISCProfile)
    ocean: OCEANProfile = Field(default_factory=OCEANProfile)
    darkTriad: DarkTriadProfile = Field(default_factory=DarkTriadProfile)
    rsi: RSIProfile = Field(default_factory=RSIProfile)
    trauma: float = Field(0.3, ge=0, le=1)
    entropy: float = Field(0.3, ge=0, le=1)

class GenerateRequest(BaseModel):
    """Generate music from McKenney-Lacan psychometric profile."""
    psychometrics: FullPsychometrics
    character_name: Optional[str] = "Character"
    duration_seconds: int = Field(30, ge=5, le=180)
    genre: Optional[str] = "orchestral"
    tempo_bpm: Optional[int] = Field(None, ge=40, le=200)
    key_signature: Optional[str] = None
    instruments: Optional[List[str]] = None

class PromptGenerateRequest(BaseModel):
    """Generate music from raw text prompt."""
    prompt: str
    duration_seconds: int = Field(30, ge=5, le=180)
    style_tags: Optional[List[str]] = None
    negative_tags: Optional[List[str]] = None
    seed: Optional[int] = None

class GenerateResponse(BaseModel):
    audio_path: str
    duration_seconds: float
    prompt_used: str
    generation_time_ms: int

# ---------------------------------------------------------------------------
# Psychometric → Prompt Mapping (McKenney-Lacan Calculus)
# ---------------------------------------------------------------------------
def psychometrics_to_prompt(psych: FullPsychometrics, genre: str, character: str) -> str:
    """
    Convert McKenney-Lacan psychometric dimensions into ACE-Step style tags.
    
    DISC → Rhythmic and dynamic qualities
    OCEAN → Harmonic and melodic tendencies
    Dark Triad → Dissonance and tension
    RSI → Structural and timbral characteristics
    Trauma/Entropy → Intensity modulation
    """
    tags = []
    
    # Genre base
    tags.append(f"[Genre: {genre}]")
    
    # DISC → Dynamics and Rhythm
    if psych.disc.dominance > 0.7:
        tags.append("powerful, driving, fortissimo")
    elif psych.disc.dominance < 0.3:
        tags.append("gentle, subdued, pianissimo")
    
    if psych.disc.influence > 0.7:
        tags.append("bright, energetic, playful")
    elif psych.disc.influence < 0.3:
        tags.append("introspective, reserved")
    
    if psych.disc.steadiness > 0.7:
        tags.append("legato, flowing, sustained")
    else:
        tags.append("staccato, rhythmic, punctuated")
    
    if psych.disc.compliance > 0.7:
        tags.append("structured, precise, ordered")
    else:
        tags.append("free, improvisational")
    
    # OCEAN → Harmonic Complexity
    if psych.ocean.openness > 0.7:
        tags.append("chromatic, adventurous, modal")
    else:
        tags.append("diatonic, traditional")
    
    if psych.ocean.neuroticism > 0.7:
        tags.append("tense, anxious, minor key, dissonant")
    elif psych.ocean.neuroticism < 0.3:
        tags.append("serene, calm, major key, consonant")
    
    if psych.ocean.extraversion > 0.7:
        tags.append("full orchestra, tutti, loud")
    else:
        tags.append("chamber, solo, intimate")
    
    # Dark Triad → Tension and Shadow
    dark_avg = (psych.darkTriad.machiavellianism + psych.darkTriad.narcissism + psych.darkTriad.psychopathy) / 3
    if dark_avg > 0.6:
        tags.append("menacing, dramatic, dark, ominous")
        if psych.darkTriad.narcissism > 0.7:
            tags.append("grandiose, triumphant, fanfare")
        if psych.darkTriad.psychopathy > 0.7:
            tags.append("cold, mechanical, unsettling")
    
    # RSI → Structural Qualities
    if psych.rsi.real > psych.rsi.symbolic and psych.rsi.real > psych.rsi.imaginary:
        tags.append("raw, visceral, primal")
    elif psych.rsi.symbolic > psych.rsi.imaginary:
        tags.append("formal, mathematical, baroque")
    else:
        tags.append("dreamy, ethereal, impressionistic")
    
    # Trauma → Intensity
    if psych.trauma > 0.7:
        tags.append("tragic, mournful, lamenting")
    
    # Entropy → Chaos vs Order
    if psych.entropy > 0.7:
        tags.append("chaotic, fragmented, atonal")
    elif psych.entropy < 0.3:
        tags.append("predictable, repetitive, minimalist")
    
    # Character context
    tags.append(f"[Character theme for: {character}]")
    
    return ", ".join(tags)

# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------
@app.get("/health")
async def health_check():
    """Health check endpoint."""
    pipeline = get_ace_step()
    return {
        "status": "healthy",
        "model_loaded": pipeline != "mock",
        "device": DEVICE,
        "bf16": USE_BF16
    }

@app.get("/models")
async def list_models():
    """List available model configurations."""
    return {
        "primary": "ACE-Step v1",
        "checkpoint_path": CHECKPOINT_PATH,
        "capabilities": [
            "text-to-music",
            "psychometric-to-music",
            "instrumental",
            "orchestral",
            "genre-specific"
        ]
    }

@app.post("/generate", response_model=GenerateResponse)
async def generate_from_psychometrics(request: GenerateRequest):
    """
    Generate music from McKenney-Lacan psychometric profile.
    
    Converts DISC, OCEAN, Dark Triad, RSI, Trauma, and Entropy dimensions
    into ACE-Step style tags and generates corresponding music.
    """
    import time
    start = time.time()
    
    # Convert psychometrics to prompt
    prompt = psychometrics_to_prompt(
        request.psychometrics, 
        request.genre or "orchestral",
        request.character_name or "Character"
    )
    
    pipeline = get_ace_step()
    
    if pipeline == "mock":
        # Mock response for testing
        output_path = os.path.join(OUTPUT_DIR, f"mock_{int(time.time())}.wav")
        # Create a silent placeholder
        import wave
        import struct
        with wave.open(output_path, 'w') as wav:
            wav.setnchannels(2)
            wav.setsampwidth(2)
            wav.setframerate(44100)
            for _ in range(44100 * request.duration_seconds):
                wav.writeframes(struct.pack('hh', 0, 0))
        
        return GenerateResponse(
            audio_path=output_path,
            duration_seconds=request.duration_seconds,
            prompt_used=prompt,
            generation_time_ms=int((time.time() - start) * 1000)
        )
    
    # Real ACE-Step generation
    try:
        output_path = os.path.join(OUTPUT_DIR, f"psych_{int(time.time())}.wav")
        
        result = pipeline.generate(
            prompt=prompt,
            duration=request.duration_seconds,
            output_path=output_path
        )
        
        return GenerateResponse(
            audio_path=result.get("path", output_path),
            duration_seconds=result.get("duration", request.duration_seconds),
            prompt_used=prompt,
            generation_time_ms=int((time.time() - start) * 1000)
        )
    except Exception as e:
        logger.error(f"Generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate-from-prompt", response_model=GenerateResponse)
async def generate_from_prompt(request: PromptGenerateRequest):
    """Generate music from raw text prompt."""
    import time
    start = time.time()
    
    pipeline = get_ace_step()
    
    full_prompt = request.prompt
    if request.style_tags:
        full_prompt += ", " + ", ".join(request.style_tags)
    
    if pipeline == "mock":
        output_path = os.path.join(OUTPUT_DIR, f"prompt_{int(time.time())}.wav")
        # Create silent placeholder
        import wave
        import struct
        with wave.open(output_path, 'w') as wav:
            wav.setnchannels(2)
            wav.setsampwidth(2)
            wav.setframerate(44100)
            for _ in range(44100 * request.duration_seconds):
                wav.writeframes(struct.pack('hh', 0, 0))
        
        return GenerateResponse(
            audio_path=output_path,
            duration_seconds=request.duration_seconds,
            prompt_used=full_prompt,
            generation_time_ms=int((time.time() - start) * 1000)
        )
    
    try:
        output_path = os.path.join(OUTPUT_DIR, f"gen_{int(time.time())}.wav")
        
        result = pipeline.generate(
            prompt=full_prompt,
            duration=request.duration_seconds,
            output_path=output_path,
            seed=request.seed
        )
        
        return GenerateResponse(
            audio_path=result.get("path", output_path),
            duration_seconds=result.get("duration", request.duration_seconds),
            prompt_used=full_prompt,
            generation_time_ms=int((time.time() - start) * 1000)
        )
    except Exception as e:
        logger.error(f"Generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/audio/{filename}")
async def get_audio(filename: str):
    """Retrieve generated audio file."""
    path = os.path.join(OUTPUT_DIR, filename)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    return FileResponse(path, media_type="audio/wav")

# ---------------------------------------------------------------------------
# Startup
# ---------------------------------------------------------------------------
@app.on_event("startup")
async def startup_event():
    """Pre-load model on startup."""
    logger.info("Starting Psychoscore API v2.0 with ACE-Step")
    logger.info(f"Device: {DEVICE}, BF16: {USE_BF16}")
    logger.info(f"Output directory: {OUTPUT_DIR}")
    # Lazy loading - don't block startup
    # get_ace_step()
