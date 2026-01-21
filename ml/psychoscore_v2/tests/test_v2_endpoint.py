"""
Tests for v2 Audio Generation Endpoint
"""

import pytest
import sys
import os
from unittest.mock import MagicMock, patch
import torch

# Mock heavy dependencies before importing
sys.modules["audiocraft"] = MagicMock()
sys.modules["audiocraft.models"] = MagicMock()
sys.modules["peft"] = MagicMock()

sys.path.append(os.getcwd())
sys.path.append(os.path.join(os.getcwd(), "ml/psychoscore_v2"))

from audio_analysis.v2_endpoint import (
    v2_router, 
    V2GenerateRequest, 
    build_psychometric_prompt
)


def test_psychometric_prompt_low_trauma():
    """Test prompt building for low trauma profile."""
    request = V2GenerateRequest(
        trauma=0.1,
        entropy=0.2,
        rsi_real=0.6,
        rsi_symbolic=0.2,
        rsi_imaginary=0.2
    )
    prompt = build_psychometric_prompt(request)
    
    assert "peaceful" in prompt
    assert "structured" in prompt
    assert "grounded" in prompt
    assert "orchestral music" in prompt


def test_psychometric_prompt_high_trauma():
    """Test prompt building for high trauma profile."""
    request = V2GenerateRequest(
        trauma=0.9,
        entropy=0.8,
        rsi_real=0.2,
        rsi_symbolic=0.2,
        rsi_imaginary=0.6
    )
    prompt = build_psychometric_prompt(request)
    
    assert "intense" in prompt
    assert "complex" in prompt
    assert "dreamy" in prompt


def test_psychometric_prompt_with_user_input():
    """Test that user prompts are included."""
    request = V2GenerateRequest(
        trauma=0.5,
        entropy=0.5,
        prompt="piano solo"
    )
    prompt = build_psychometric_prompt(request)
    
    assert "piano solo" in prompt


def test_request_validation():
    """Test request model validation."""
    # Valid request
    req = V2GenerateRequest(trauma=0.5, entropy=0.5)
    assert req.duration_sec == 5.0
    
    # Test bounds
    with pytest.raises(ValueError):
        V2GenerateRequest(trauma=1.5)
    
    with pytest.raises(ValueError):
        V2GenerateRequest(duration_sec=100.0)


@patch("audio_analysis.v2_endpoint._musicgen_model")
@patch("audio_analysis.v2_endpoint.load_v2_model")
def test_v2_health_endpoint(mock_load, mock_model):
    """Test health endpoint structure."""
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    
    mock_model = MagicMock()
    
    app = FastAPI()
    app.include_router(v2_router)
    client = TestClient(app)
    
    response = client.get("/generate-v2/")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "device" in data
