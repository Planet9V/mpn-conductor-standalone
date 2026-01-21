"""
Music Analysis Endpoint for FastAPI Server

Adds /analyze-music endpoint to the existing server_v2.py infrastructure.
Integrates the audio_analysis/ module for end-to-end music → psychometric analysis.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Dict, Any, Optional
import tempfile
import os

import torch
import numpy as np


# Router for music analysis endpoints
music_router = APIRouter(prefix="/analyze-music", tags=["audio_analysis"])


class MusicAnalysisResponse(BaseModel):
    """Response model for music analysis."""
    
    success: bool
    trauma: float
    entropy: float
    rsi: Dict[str, float]
    
    # Extracted features
    tempo: float
    estimated_key: str
    mode: str
    dynamics: str
    timbre: str
    
    # CLAP semantic info
    semantic_similarity: Optional[Dict[str, float]] = None
    
    duration_sec: float
    confidence: float


# Lazy loading
_clap_embedder = None
_psychometric_regressor = None
_feature_extractor = None


def get_device() -> str:
    """Determine best available device."""
    if torch.cuda.is_available():
        return "cuda"
    elif torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def load_audio_models():
    """Load audio analysis models (lazy initialization)."""
    global _clap_embedder, _psychometric_regressor, _feature_extractor
    
    device = get_device()
    
    if _clap_embedder is None:
        from audio_analysis.clap_embedder import CLAPEmbedder
        _clap_embedder = CLAPEmbedder(device=device)
    
    if _psychometric_regressor is None:
        from audio_analysis.psychometric_regressor import PsychometricRegressor
        _psychometric_regressor = PsychometricRegressor(device=device)
    
    if _feature_extractor is None:
        from audio_analysis.feature_extractor import FeatureExtractor
        _feature_extractor = FeatureExtractor()
    
    return _clap_embedder, _psychometric_regressor, _feature_extractor


@music_router.post("/", response_model=MusicAnalysisResponse)
async def analyze_music(
    audio: UploadFile = File(...),
    compute_similarity: bool = True
):
    """
    Analyze uploaded audio file for psychometric profile.
    
    Combines:
    1. CLAP semantic embedding (high-level)
    2. Librosa feature extraction (low-level)
    3. Psychometric regression
    
    Returns complete psychometric profile from music analysis.
    """
    # Validate file type
    if not audio.filename:
        raise HTTPException(status_code=400, detail="Missing filename")
    
    ext = os.path.splitext(audio.filename)[1].lower()
    if ext not in ['.wav', '.mp3', '.m4a', '.ogg', '.flac']:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {ext}")
    
    try:
        # Save to temp file
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as tmp:
            content = await audio.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        # Load models
        clap, regressor, extractor = load_audio_models()
        
        # Extract CLAP embedding
        clap_result = clap.embed_file(tmp_path)
        
        # Extract low-level features
        features = extractor.extract_file(tmp_path)
        
        # Predict psychometrics from CLAP embedding
        psychometrics = regressor.predict(clap_result.embedding)
        
        # Compute semantic similarities (optional)
        semantic_similarity = None
        if compute_similarity:
            descriptors = [
                "melancholic sad music",
                "happy upbeat music",
                "intense dramatic music",
                "calm peaceful music"
            ]
            similarities = {}
            for desc in descriptors:
                text_emb = clap.text_embed(desc)
                sim = clap.similarity(clap_result.embedding, text_emb)
                similarities[desc] = round(sim, 3)
            semantic_similarity = similarities
        
        # Blend CLAP-based and feature-based psychometrics
        feature_psycho = extractor.map_to_psychometrics(features)
        
        # Weight: 60% CLAP (semantic), 40% features (acoustic)
        trauma = psychometrics.trauma * 0.6 + feature_psycho["trauma_estimate"] * 0.4
        entropy = psychometrics.entropy * 0.6 + feature_psycho["entropy_estimate"] * 0.4
        
        # Clean up
        os.unlink(tmp_path)
        
        return MusicAnalysisResponse(
            success=True,
            trauma=round(trauma, 3),
            entropy=round(entropy, 3),
            rsi={
                "real": round((psychometrics.rsi_real * 0.6 + feature_psycho["rsi"]["real"] * 0.4), 3),
                "symbolic": round((psychometrics.rsi_symbolic * 0.6 + feature_psycho["rsi"]["symbolic"] * 0.4), 3),
                "imaginary": round((psychometrics.rsi_imaginary * 0.6 + feature_psycho["rsi"]["imaginary"] * 0.4), 3)
            },
            tempo=round(features.tempo, 1),
            estimated_key=features.estimated_key,
            mode=features.mode,
            dynamics=features.dynamics_class,
            timbre=features.timbre_class,
            semantic_similarity=semantic_similarity,
            duration_sec=round(features.duration_sec, 2),
            confidence=round(psychometrics.confidence, 3)
        )
        
    except Exception as e:
        # Clean up on error
        if 'tmp_path' in locals():
            try:
                os.unlink(tmp_path)
            except Exception:
                pass
        raise HTTPException(status_code=500, detail=str(e))


@music_router.get("/")
async def music_health():
    """Health check for music analysis endpoint."""
    return {
        "status": "ok",
        "models": {
            "clap": _clap_embedder is not None,
            "regressor": _psychometric_regressor is not None,
            "extractor": _feature_extractor is not None
        },
        "device": get_device()
    }
