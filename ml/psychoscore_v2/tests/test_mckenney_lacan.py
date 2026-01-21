"""
McKenney-Lacan Calculus Tests

Tests for the theoretical psychometric calculus engine that implements
the McKenney-Lacan framework for mapping psychological states to music.
"""

import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

# Import actual exports from the module
from models.mckenney_lacan_calculus import (
    PsychometricVector,
    trauma_to_velocity,
    trauma_to_dynamic,
    entropy_to_tempo,
    entropy_to_stability,
    entropy_to_time_signature,
    entropy_to_syncopation,
    rsi_to_mode,
    rsi_to_neo_riemannian,
    disc_to_instrument_family,
    disc_to_articulation,
    StabilityBand,
)


class TestPsychometricVector:
    """Tests for PsychometricVector dataclass."""
    
    def test_default_values(self):
        """Test default psychometric vector."""
        pv = PsychometricVector()
        assert pv.tau == 0.3
        assert pv.H == 0.3
        assert abs(pv.r + pv.s + pv.i - 1.0) < 0.01
    
    def test_dominant_disc(self):
        """Test DISC dominance detection."""
        pv = PsychometricVector(D=0.9, I_d=0.1, S_d=0.1, C=0.1)
        assert pv.dominant_disc == 'D'  # Property, not method
    
    def test_dominant_rsi(self):
        """Test RSI dominance detection."""
        pv = PsychometricVector(r=0.7, s=0.15, i=0.15)
        assert pv.dominant_rsi == 'real'  # Property returns lowercase


class TestTraumaFunctions:
    """Tests for trauma → dynamic mapping."""
    
    def test_velocity_range(self):
        """Velocity should be in MIDI range [20, 127]."""
        for tau in [0.0, 0.25, 0.5, 0.75, 1.0]:
            velocity = trauma_to_velocity(tau)
            assert 20 <= velocity <= 127
    
    def test_low_trauma_soft(self):
        """Low trauma → low velocity."""
        velocity = trauma_to_velocity(0.1)
        assert velocity < 50
    
    def test_high_trauma_loud(self):
        """High trauma → high velocity."""
        velocity = trauma_to_velocity(0.9)
        assert velocity > 100
    
    def test_dynamic_labels(self):
        """Test dynamic label discretization."""
        low_dynamic = trauma_to_dynamic(0.1)
        high_dynamic = trauma_to_dynamic(0.9)
        
        assert low_dynamic in ['ppp', 'pp', 'p', 'mp']
        assert high_dynamic in ['f', 'ff', 'fff']


class TestEntropyFunctions:
    """Tests for entropy → rhythm mapping."""
    
    def test_stability_bands(self):
        """Test entropy → stability band mapping."""
        strategic = entropy_to_stability(0.1)
        crisis = entropy_to_stability(0.9)
        
        assert strategic == StabilityBand.STRATEGIC
        assert crisis == StabilityBand.CRISIS
    
    def test_tempo_range(self):
        """Tempo should be in reasonable BPM range."""
        for H in [0.0, 0.5, 1.0]:
            tempo = entropy_to_tempo(H)
            assert 30 <= tempo <= 200
    
    def test_time_signature_valid(self):
        """Time signatures should be valid."""
        ts = entropy_to_time_signature(0.5)
        assert '/' in ts
        
        num, denom = ts.split('/')
        assert int(num) > 0
        assert int(denom) in [1, 2, 4, 8, 16]
    
    def test_syncopation_levels(self):
        """Syncopation should be 0-4."""
        for H in [0.0, 0.5, 1.0]:
            sync = entropy_to_syncopation(H)
            assert 0 <= sync <= 4


class TestRSIFunctions:
    """Tests for RSI → modal mapping."""
    
    def test_valid_modes(self):
        """All returned modes should be valid."""
        valid_modes = ['ionian', 'dorian', 'phrygian', 'lydian', 
                       'mixolydian', 'aeolian', 'locrian']
        
        test_cases = [
            (0.6, 0.2, 0.2),
            (0.2, 0.6, 0.2),
            (0.2, 0.2, 0.6),
            (0.33, 0.34, 0.33),
        ]
        
        for r, s, i in test_cases:
            mode = rsi_to_mode(r, s, i)
            assert mode.lower() in valid_modes
    
    def test_neo_riemannian_operators(self):
        """Test Neo-Riemannian operator selection."""
        nro = rsi_to_neo_riemannian(0.6, 0.2, 0.2)
        assert nro.value in ['P', 'R', 'L', 'PLP']  # Enum.value is string


class TestDISCFunctions:
    """Tests for DISC → instrument mapping."""
    
    def test_instrument_families(self):
        """Test instrument family selection."""
        brass = disc_to_instrument_family(0.9, 0.1, 0.1, 0.1)
        assert 'brass' in brass.lower() or 'trumpet' in brass.lower()
    
    def test_articulation_styles(self):
        """Test articulation selection."""
        art = disc_to_articulation(0.5, 0.5, 0.5, 0.5)
        assert art is not None
        assert isinstance(art, str)


class TestEdgeCases:
    """Tests for boundary conditions."""
    
    def test_zero_trauma(self):
        """Zero trauma should work."""
        vel = trauma_to_velocity(0.0)
        assert vel == 20  # Minimum
    
    def test_max_trauma(self):
        """Maximum trauma should work."""
        vel = trauma_to_velocity(1.0)
        assert vel == 127  # Maximum
    
    def test_zero_entropy(self):
        """Zero entropy should work."""
        tempo = entropy_to_tempo(0.0)
        assert tempo > 0
    
    def test_balanced_rsi(self):
        """Balanced RSI should work."""
        mode = rsi_to_mode(0.33, 0.34, 0.33)
        assert mode is not None


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
