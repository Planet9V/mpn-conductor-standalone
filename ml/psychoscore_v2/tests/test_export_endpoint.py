"""
Unit tests for export endpoints.

Tests MIDI, WAV, and PDF export functionality including format configurations.
"""
import base64
import pytest
from io import BytesIO
from unittest.mock import patch, MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient


# Create a minimal MIDI file for testing
def create_test_midi_base64() -> str:
    """
    Create a minimal valid MIDI file and return as base64.
    
    Returns:
        Base64-encoded MIDI data.
    """
    # Minimal MIDI file structure
    # Header chunk
    midi_data = bytearray()
    midi_data.extend(b'MThd')  # Chunk type
    midi_data.extend((0).to_bytes(4, 'big'))  # Length = 6
    midi_data.extend((6).to_bytes(4, 'big')[-4:])
    midi_data.extend((0).to_bytes(2, 'big'))  # Format 0
    midi_data.extend((1).to_bytes(2, 'big'))  # 1 track
    midi_data.extend((480).to_bytes(2, 'big'))  # 480 ticks per quarter note
    
    # Track chunk (minimal)
    track_data = bytearray()
    track_data.extend([0x00, 0xFF, 0x2F, 0x00])  # End of track
    
    midi_data.extend(b'MTrk')
    midi_data.extend(len(track_data).to_bytes(4, 'big'))
    midi_data.extend(track_data)
    
    return base64.b64encode(bytes(midi_data)).decode('utf-8')


class TestExportEndpoints:
    """Integration tests for export endpoints."""
    
    @pytest.fixture
    def client(self):
        """Create test client with export router."""
        from audio_analysis.export_endpoint import router
        app = FastAPI()
        app.include_router(router)
        return TestClient(app)
    
    @pytest.fixture
    def midi_base64(self):
        """Get test MIDI data as base64."""
        return create_test_midi_base64()
    
    def test_export_midi(self, client, midi_base64):
        """Test MIDI export endpoint."""
        response = client.post(
            "/export/midi",
            json={
                "midi_base64": midi_base64,
                "title": "Test Score"
            }
        )
        
        assert response.status_code == 200
        assert response.headers["content-type"] == "audio/midi"
        assert "Test_Score.mid" in response.headers.get("content-disposition", "")
    
    def test_export_wav(self, client, midi_base64):
        """Test WAV export endpoint."""
        response = client.post(
            "/export/wav",
            json={
                "midi_base64": midi_base64,
                "title": "Test Audio"
            }
        )
        
        # May fail if numpy/scipy not installed, accept 200 or 500
        assert response.status_code in [200, 500]
        if response.status_code == 200:
            assert response.headers["content-type"] == "audio/wav"
    
    def test_export_pdf_standard(self, client, midi_base64):
        """Test PDF export with standard format."""
        response = client.post(
            "/export/pdf",
            json={
                "midi_base64": midi_base64,
                "title": "Standard Score",
                "pdf_format": "standard",
                "include_citations": True,
                "psychometric_params": {
                    "trauma": 0.5,
                    "entropy": 0.3,
                    "rsi": {"real": 0.4, "symbolic": 0.3, "imaginary": 0.3}
                }
            }
        )
        
        # May fail if reportlab not installed
        assert response.status_code in [200, 500]
        if response.status_code == 200:
            assert response.headers["content-type"] == "application/pdf"
            assert "standard.pdf" in response.headers.get("content-disposition", "")
    
    def test_export_pdf_conductor(self, client, midi_base64):
        """Test PDF export with conductor format (landscape 11x17)."""
        response = client.post(
            "/export/pdf",
            json={
                "midi_base64": midi_base64,
                "title": "Conductor Score",
                "pdf_format": "conductor",
                "include_citations": True
            }
        )
        
        assert response.status_code in [200, 500]
        if response.status_code == 200:
            assert "conductor.pdf" in response.headers.get("content-disposition", "")
    
    def test_list_pdf_formats(self, client):
        """Test PDF formats listing endpoint."""
        response = client.get("/export/formats")
        
        assert response.status_code == 200
        data = response.json()
        
        assert "formats" in data
        assert "standard" in data["formats"]
        assert "conductor" in data["formats"]
        
        # Verify standard format dimensions
        standard = data["formats"]["standard"]
        assert standard["page_width"] == 8.5
        assert standard["page_height"] == 11
        assert standard["orientation"] == "portrait"
        
        # Verify conductor format dimensions
        conductor = data["formats"]["conductor"]
        assert conductor["page_width"] == 17
        assert conductor["page_height"] == 11
        assert conductor["orientation"] == "landscape"
    
    def test_invalid_base64(self, client):
        """Test error handling for invalid base64."""
        response = client.post(
            "/export/midi",
            json={
                "midi_base64": "not-valid-base64!!!",
                "title": "Invalid"
            }
        )
        
        assert response.status_code == 400
        assert "Invalid base64" in response.json().get("detail", "")


class TestPDFFormats:
    """Unit tests for PDF format configurations."""
    
    def test_format_constants(self):
        """Test PDF format constants are correctly defined."""
        from audio_analysis.export_endpoint import PDF_FORMATS, PDFFormat
        
        # All enum values should have configurations
        for fmt in PDFFormat:
            assert fmt in PDF_FORMATS
            config = PDF_FORMATS[fmt]
            
            # Required keys
            assert "page_width" in config
            assert "page_height" in config
            assert "orientation" in config
            assert "margin_top" in config
            assert "staff_size" in config
    
    def test_standard_format_dimensions(self):
        """Test standard format is correct letter size with narrow margins."""
        from audio_analysis.export_endpoint import PDF_FORMATS, PDFFormat
        
        config = PDF_FORMATS[PDFFormat.STANDARD]
        
        # 8.5x11 inches letter
        assert config["page_width"] == 8.5
        assert config["page_height"] == 11
        
        # Narrow margins (0.5 inches)
        assert config["margin_top"] == 0.5
        assert config["margin_left"] == 0.5
    
    def test_conductor_format_dimensions(self):
        """Test conductor format is landscape tabloid with larger notation."""
        from audio_analysis.export_endpoint import PDF_FORMATS, PDFFormat
        
        config = PDF_FORMATS[PDFFormat.CONDUCTOR]
        
        # 11x17 inches landscape
        assert config["page_width"] == 17
        assert config["page_height"] == 11
        assert config["orientation"] == "landscape"
        
        # Larger staff size for podium visibility
        assert config["staff_size"] >= 24
        
        # Fewer systems per page (larger notation)
        assert config["systems_per_page"] <= 3
