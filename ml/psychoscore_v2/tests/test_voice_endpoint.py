import pytest
from unittest.mock import MagicMock
import sys

# Mock heavy dependencies before importing
sys.modules["transformers"] = MagicMock()
sys.modules["transformers.models"] = MagicMock()
sys.modules["transformers.models.wav2vec2"] = MagicMock()
sys.modules["librosa"] = MagicMock()

from fastapi.testclient import TestClient
from fastapi import FastAPI
import torch
import soundfile as sf
import numpy as np
import io
import os

import sys
import os

# Add root to implementation path
sys.path.append(os.getcwd())
sys.path.append(os.path.join(os.getcwd(), "ml/psychoscore_v2"))

from audio_analysis.voice_endpoint import voice_router

# Setup App
app = FastAPI()
app.include_router(voice_router, prefix="/api/psychoscore")

client = TestClient(app)

def create_dummy_wav(duration_sec=1.0, sr=16000):
    """Create a dummy sine wave audio in memory."""
    t = np.linspace(0, duration_sec, int(duration_sec * sr))
    # 440Hz Sine Wave
    audio = 0.5 * np.sin(2 * np.pi * 440 * t) 
    
    # Write to bytes
    buf = io.BytesIO()
    sf.write(buf, audio, sr, format='WAV')
    buf.seek(0)
    return buf

@pytest.mark.skip(reason="Integration test requires real transformers - run with full dependencies")
def test_analyze_voice_endpoint():
    """Test the voice analysis endpoint with dummy audio."""
    # 1. Prepare dummy audio
    audio_file = create_dummy_wav(duration_sec=0.5)
    
    # 2. Send Request
    response = client.post(
        "/api/psychoscore/analyze-voice",
        files={"file": ("test.wav", audio_file, "audio/wav")}
    )
    
    # 3. Verify
    assert response.status_code == 200
    data = response.json()
    
    print("Response Data:", data)
    
    assert "voice_metrics" in data
    assert "trauma" in data["voice_metrics"]
    assert "entropy" in data["voice_metrics"]
    assert "rsi" in data["voice_metrics"]
    
    # Scores should be in [0, 1] due to Sigmoid
    assert 0.0 <= data["voice_metrics"]["trauma"] <= 1.0


if __name__ == "__main__":
    test_analyze_voice_endpoint()
