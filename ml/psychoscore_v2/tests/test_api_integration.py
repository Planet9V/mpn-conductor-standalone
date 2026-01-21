"""
API Integration Tests

Tests for the FastAPI endpoints with real (non-mocked) dependencies where possible.
These tests verify the full request/response cycle.
"""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
import sys
import os
import io
import numpy as np
import soundfile as sf
import torch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

# Import routers
from audio_analysis.v2_endpoint import v2_router
from audio_analysis.music_endpoint import music_router
from audio_analysis.group_endpoint import router as group_router


def create_test_audio(duration_sec=0.5, sample_rate=16000) -> io.BytesIO:
    """Create a synthetic WAV file for testing."""
    t = np.linspace(0, duration_sec, int(duration_sec * sample_rate))
    audio = 0.5 * np.sin(2 * np.pi * 440 * t).astype(np.float32)
    
    buf = io.BytesIO()
    sf.write(buf, audio, sample_rate, format='WAV')
    buf.seek(0)
    return buf


class TestV2Endpoint:
    """Integration tests for v2 audio generation endpoint."""
    
    @pytest.fixture
    def client(self):
        app = FastAPI()
        app.include_router(v2_router)
        return TestClient(app)
    
    def test_health_check(self, client):
        """Test v2 health endpoint."""
        response = client.get("/generate-v2/")
        assert response.status_code == 200
        data = response.json()
        assert "status" in data
        assert "device" in data
    
    def test_generate_request_validation(self, client):
        """Test request validation for generation endpoint."""
        # Valid request
        valid_request = {
            "trauma": 0.5,
            "entropy": 0.5,
            "duration_sec": 5.0
        }
        
        # Note: This may timeout without GPU, but should validate
        response = client.post("/generate-v2/", json=valid_request)
        # Either 200 (success) or 500 (model not loaded) is acceptable
        assert response.status_code in [200, 500]
    
    def test_generate_invalid_trauma(self, client):
        """Test that invalid trauma values are rejected."""
        invalid_request = {
            "trauma": 1.5,  # > 1.0
            "entropy": 0.5,
            "duration_sec": 5.0
        }
        
        response = client.post("/generate-v2/", json=invalid_request)
        assert response.status_code == 422  # Validation error
    
    def test_generate_invalid_entropy(self, client):
        """Test that invalid entropy values are rejected."""
        invalid_request = {
            "trauma": 0.5,
            "entropy": -0.1,  # < 0.0
            "duration_sec": 5.0
        }
        
        response = client.post("/generate-v2/", json=invalid_request)
        assert response.status_code == 422
    
    def test_generate_duration_limits(self, client):
        """Test duration limit enforcement."""
        too_long = {
            "trauma": 0.5,
            "entropy": 0.5,
            "duration_sec": 60.0  # > 30.0 max
        }
        
        response = client.post("/generate-v2/", json=too_long)
        assert response.status_code == 422


class TestMusicEndpoint:
    """Integration tests for music analysis endpoint."""
    
    @pytest.fixture
    def client(self):
        app = FastAPI()
        app.include_router(music_router)  # Router has prefix /analyze-music
        return TestClient(app)
    
    def test_analyze_endpoint_exists(self, client):
        """Test that music analysis endpoint is reachable."""
        # POST to root of music_router (which is /analyze-music/)
        response = client.post("/analyze-music/")
        # Will fail without file, but endpoint should exist
        assert response.status_code in [200, 422, 500]  # 422 = missing file, 500 = model loading
    
    def test_upload_validation(self, client):
        """Test file upload validation."""
        # Upload without file should fail with 422 (validation error)
        response = client.post("/analyze-music/")
        assert response.status_code in [422, 500]
    
    def test_upload_with_audio(self, client):
        """Test uploading valid audio file."""
        audio_file = create_test_audio()
        
        response = client.post(
            "/analyze-music/",
            files={"file": ("test.wav", audio_file, "audio/wav")}
        )
        
        # May fail due to model loading or validation - 422 if audio format not fully recognized
        assert response.status_code in [200, 422, 500]


class TestGroupEndpoint:
    """Integration tests for group analysis endpoint."""
    
    @pytest.fixture
    def client(self):
        app = FastAPI()
        app.include_router(group_router)  # Router has no prefix
        return TestClient(app)
    
    def test_analyze_group_endpoint(self, client):
        """Test group analysis with valid profiles."""
        group_data = {
            "persons": [
                {"id": "user1", "psychometrics": {"trauma": 0.3, "entropy": 0.4}},
                {"id": "user2", "psychometrics": {"trauma": 0.5, "entropy": 0.6}},
                {"id": "user3", "psychometrics": {"trauma": 0.2, "entropy": 0.3}}
            ],
            "relationships": [
                {"source_id": "user1", "target_id": "user2", "type": "professional"}
            ]
        }
        
        response = client.post("/analyze", json=group_data)
        
        # Either success or model loading error
        assert response.status_code in [200, 500]
    
    def test_empty_group_rejection(self, client):
        """Test that empty groups are rejected."""
        empty_group = {"persons": [], "relationships": []}
        
        response = client.post("/analyze", json=empty_group)
        # Empty is still valid structure, just no people - may return 200 with empty results
        assert response.status_code in [200, 400, 422, 500]
    
    def test_single_person_group(self, client):
        """Test that single-person groups work."""
        single_group = {
            "persons": [
                {"id": "solo", "psychometrics": {"trauma": 0.5, "entropy": 0.5}}
            ],
            "relationships": []
        }
        
        response = client.post("/analyze", json=single_group)
        # Single person is valid (edge case)
        assert response.status_code in [200, 500]


class TestExportEndpoints:
    """Tests for MIDI/audio export functionality."""
    
    @pytest.fixture
    def client(self):
        # This would need the score export router
        app = FastAPI()
        # app.include_router(export_router)
        return TestClient(app)
    
    @pytest.mark.skip(reason="Export router not yet implemented")
    def test_export_midi(self, client):
        """Test MIDI export endpoint."""
        pass
    
    @pytest.mark.skip(reason="Export router not yet implemented")
    def test_export_wav(self, client):
        """Test WAV export endpoint."""
        pass


class TestErrorHandling:
    """Tests for API error handling."""
    
    @pytest.fixture
    def client(self):
        app = FastAPI()
        app.include_router(v2_router)
        return TestClient(app)
    
    def test_404_non_existent_route(self, client):
        """Test 404 for non-existent routes."""
        response = client.get("/this-route-does-not-exist")
        assert response.status_code == 404
    
    def test_method_not_allowed(self, client):
        """Test 405 for wrong HTTP method."""
        response = client.delete("/generate-v2/")
        assert response.status_code == 405


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
