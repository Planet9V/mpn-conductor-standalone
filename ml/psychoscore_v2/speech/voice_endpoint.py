"""
Voice Analysis Endpoint for FastAPI Server

Adds /analyze-voice endpoint to the existing server_v2.py infrastructure.
Integrates the speech/ module for end-to-end voice → psychometric analysis.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Dict, Any
import tempfile
import os

import torch
import torchaudio


# Router for speech endpoints
speech_router = APIRouter(prefix="/analyze-voice", tags=["speech"])


class VoiceAnalysisResponse(BaseModel):
    """Response model for voice analysis."""
    
    success: bool
    trauma: float
    entropy: float
    rsi: Dict[str, float]
    disc: Dict[str, float]
    big_five: Dict[str, float]
    dark_triad: Dict[str, float]
    transcription: str
    language: str
    confidence: float


# Lazy loading of models (expensive to load)
_wav2vec_encoder = None
_whisper_transcriber = None
_personality_detector = None
_fusion_module = None


def get_device() -> str:
    """Determine best available device."""
    if torch.cuda.is_available():
        return "cuda"
    elif torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def load_speech_models():
    """Load speech analysis models (lazy initialization)."""
    global _wav2vec_encoder, _whisper_transcriber, _personality_detector, _fusion_module
    
    device = get_device()
    
    if _wav2vec_encoder is None:
        from speech.wav2vec_encoder import Wav2VecEncoder
        _wav2vec_encoder = Wav2VecEncoder(device=device)
    
    if _whisper_transcriber is None:
        from speech.whisper_transcriber import WhisperTranscriber
        _whisper_transcriber = WhisperTranscriber(device=device)
    
    if _personality_detector is None:
        from speech.personality_detector import PersonalityDetector
        _personality_detector = PersonalityDetector(device=device)
    
    if _fusion_module is None:
        from speech.fusion_module import FusionModule
        _fusion_module = FusionModule(device=device)
    
    return _wav2vec_encoder, _whisper_transcriber, _personality_detector, _fusion_module


@speech_router.post("/", response_model=VoiceAnalysisResponse)
async def analyze_voice(audio: UploadFile = File(...)):
    """
    Analyze uploaded audio file for psychometric profile.
    
    Supports WAV and MP3 formats, any sample rate (will be resampled).
    Multilingual: EN, DE, NL, FR, ES, IT
    
    Returns complete psychometric profile from speech analysis.
    """
    # Validate file type
    if not audio.filename:
        raise HTTPException(status_code=400, detail="Missing filename")
    
    ext = os.path.splitext(audio.filename)[1].lower()
    if ext not in ['.wav', '.mp3', '.m4a', '.ogg']:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {ext}")
    
    try:
        # Save to temp file
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            content = await audio.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        # Load audio
        waveform, sample_rate = torchaudio.load(tmp_path)
        
        # Load models
        wav2vec, whisper, personality, fusion = load_speech_models()
        
        # Stream A: Paralinguistic analysis
        para_features = wav2vec.extract(waveform, sample_rate)
        
        # Stream B: Linguistic analysis
        transcription = whisper.transcribe(waveform=waveform, sample_rate=sample_rate)
        personality_profile = personality.analyze(transcription.text)
        
        # Fusion
        psychometric = fusion.fuse(
            audio_embedding=para_features.embedding,
            text_embedding=personality_profile.embedding,
            paralinguistic_features={
                "arousal": para_features.arousal,
                "valence": para_features.valence,
                "dominance": para_features.dominance
            }
        )
        
        # Clean up
        os.unlink(tmp_path)
        
        return VoiceAnalysisResponse(
            success=True,
            trauma=psychometric.trauma,
            entropy=psychometric.entropy,
            rsi={
                "real": psychometric.rsi_real,
                "symbolic": psychometric.rsi_symbolic,
                "imaginary": psychometric.rsi_imaginary
            },
            disc={
                "D": psychometric.disc_d,
                "I": psychometric.disc_i,
                "S": psychometric.disc_s,
                "C": psychometric.disc_c
            },
            big_five={
                "openness": psychometric.openness,
                "conscientiousness": psychometric.conscientiousness,
                "extraversion": psychometric.extraversion,
                "agreeableness": psychometric.agreeableness,
                "neuroticism": psychometric.neuroticism
            },
            dark_triad={
                "machiavellianism": psychometric.machiavellianism,
                "narcissism": psychometric.narcissism,
                "psychopathy": psychometric.psychopathy
            },
            transcription=transcription.text,
            language=transcription.language,
            confidence=psychometric.confidence
        )
        
    except Exception as e:
        # Clean up on error
        if 'tmp_path' in locals():
            try:
                os.unlink(tmp_path)
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=str(e))


@speech_router.get("/")
async def voice_health():
    """Health check for voice analysis endpoint."""
    return {
        "status": "ok",
        "models": {
            "wav2vec": _wav2vec_encoder is not None,
            "whisper": _whisper_transcriber is not None,
            "personality": _personality_detector is not None,
            "fusion": _fusion_module is not None
        },
        "device": get_device()
    }
