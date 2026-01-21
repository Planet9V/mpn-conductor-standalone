import pytest
import torch
import numpy as np
from unittest.mock import MagicMock, patch
import sys
import os

# Ensure clean imports
sys.modules["librosa"] = MagicMock()
sys.modules["laion_clap"] = MagicMock()

# Add root to implementation path
sys.path.append(os.getcwd())
sys.path.append(os.path.join(os.getcwd(), "ml/psychoscore_v2"))

from audio_analysis.feature_extractor import FeatureExtractor, AudioFeatures
from audio_analysis.psychometric_regressor import PsychometricRegressor, AudioPsychometrics
from audio_analysis.music_endpoint import music_router

def test_feature_extractor_logic():
    """Test feature extractor mapping logic (mocking librosa)."""
    extractor = FeatureExtractor()
    
    # Mock internal librosa behavior via the extract method's logic
    # Since we can't easily mock the internal librosa calls which are complex,
    # we'll unit test the `map_to_psychometrics` method which contains the core heuristic logic.
    
    features = AudioFeatures(
        tempo=120.0,
        tempo_confidence=0.8,
        beat_regularity=0.9,
        estimated_key="C major",
        key_confidence=0.9,
        mode="major",
        rms_mean=0.2,
        rms_std=0.05,
        dynamics_class="loud",
        spectral_centroid_mean=2000.0,
        spectral_rolloff_mean=4000.0,
        timbre_class="bright",
        duration_sec=30.0
    )
    
    result = extractor.map_to_psychometrics(features)
    
    # Verify heuristics
    # Fast (120bpm is mid-fast) + Major + Bright + Loud
    assert result["entropy_estimate"] > 0.4  # Mid-high entropy due to tempo
    assert result["trauma_estimate"] < 0.5   # Major key reduces trauma
    assert result["rsi"]["symbolic"] > 0.6   # Bright timbre -> High Symbolic
    assert result["rsi"]["real"] > 0.6       # Loud dynamics -> High Real

def test_psychometric_regressor_shape():
    """Test that regressor produces correct output shape."""
    regressor = PsychometricRegressor(device="cpu")
    dummy_embedding = torch.randn(1, 512)
    
    output = regressor.predict(dummy_embedding)
    
    assert isinstance(output, AudioPsychometrics)
    assert 0.0 <= output.trauma <= 1.0
    assert 0.0 <= output.entropy <= 1.0
    assert output.estimated_mode in ["major", "minor", "modal"]

@patch("audio_analysis.music_endpoint._clap_embedder")
@patch("audio_analysis.music_endpoint._feature_extractor")
@patch("audio_analysis.music_endpoint._psychometric_regressor")
def test_music_endpoint_structure(mock_regressor, mock_extractor, mock_clap):
    """Test API endpoint response structure logic."""
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    
    app = FastAPI()
    app.include_router(music_router)
    client = TestClient(app)
    
    # Setup Mocks
    mock_emb = MagicMock()
    mock_emb.embedding = torch.randn(512)
    mock_clap.embed_file.return_value = mock_emb
    mock_clap.text_embed.return_value = torch.randn(512)
    mock_clap.similarity.return_value = 0.85
    
    mock_feats = AudioFeatures(
        tempo=100.0, tempo_confidence=1.0, beat_regularity=1.0,
        estimated_key="A minor", key_confidence=0.9, mode="minor",
        rms_mean=0.1, rms_std=0.01, dynamics_class="moderate",
        spectral_centroid_mean=1000, spectral_rolloff_mean=2000, timbre_class="neutral",
        duration_sec=10.0
    )
    mock_extractor.extract_file.return_value = mock_feats
    mock_extractor.map_to_psychometrics.return_value = {
        "trauma_estimate": 0.6, "entropy_estimate": 0.5,
        "rsi": {"real": 0.5, "symbolic": 0.5, "imaginary": 0.5}
    }
    
    mock_psycho = AudioPsychometrics(
        trauma=0.7, entropy=0.4, rsi_real=0.6, rsi_symbolic=0.4, rsi_imaginary=0.5,
        estimated_tempo_class="medium", estimated_mode="minor", estimated_dynamics="medium",
        confidence=0.8
    )
    mock_regressor.predict.return_value = mock_psycho
    
    # Create dummy wav
    with open("test_music.wav", "wb") as f:
        f.write(b"RIFF" + b"\x00" * 32)
        
    try:
        response = client.post("/analyze-music/", files={"audio": ("test_music.wav", b"fake_wav", "audio/wav")})
        
        # Verify
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "trauma" in data
        assert "rsi" in data
        assert data["estimated_key"] == "A minor"
        assert data["semantic_similarity"] is not None
        
    finally:
        if os.path.exists("test_music.wav"):
            os.remove("test_music.wav")
