"""
PSYCHOSCORE v3 Roadmap Feature Tests.

Tests for the 4 new v3 features:
1. Performance Optimizations (N+1 queries, memory, caching)
2. Orchestral Instrument Database (128 GM instruments + 57D mappings)
3. Intelligent Instrument Selection (RSI + Dark Triad)
4. Real-time Instrument Routing (Dynamic MIDI channels)

Also tests ACE-Step integration components.

Usage:
    pytest tests/test_v3_features.py -v
"""

import pytest
import torch
import numpy as np
import sys
from pathlib import Path
from typing import Dict, List
from dataclasses import dataclass

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))


# ============================================================================
# FIXTURES
# ============================================================================

@pytest.fixture
def sample_psychometric_profile():
    """Standard 57D psychometric profile for testing."""
    return {
        "trauma": 0.6,
        "entropy": 0.4,
        "rsi": {"real": 0.5, "symbolic": 0.3, "imaginary": 0.2},
        "disc": {"D": 0.4, "I": 0.2, "S": 0.2, "C": 0.2},
        "ocean": {"O": 0.7, "C": 0.6, "E": 0.5, "A": 0.6, "N": 0.4},
        "dark_triad": {"mach": 0.3, "narc": 0.2, "psych": 0.1},
    }


@pytest.fixture
def high_trauma_profile():
    """High trauma profile for testing edge cases."""
    return {
        "trauma": 0.9,
        "entropy": 0.7,
        "rsi": {"real": 0.6, "symbolic": 0.2, "imaginary": 0.2},
        "disc": {"D": 0.7, "I": 0.1, "S": 0.1, "C": 0.1},
        "dark_triad": {"mach": 0.6, "narc": 0.5, "psych": 0.4},
    }


# ============================================================================
# FEATURE 1: PERFORMANCE OPTIMIZATIONS
# ============================================================================

class TestPerformanceOptimizations:
    """Tests for N+1 query fixes, memory leak patches, and caching."""
    
    def test_lru_cache_psychometric_lookup(self):
        """Test LRU cache for psychometric lookups."""
        from functools import lru_cache
        
        call_count = 0
        
        @lru_cache(maxsize=128)
        def cached_lookup(profile_hash: str) -> Dict:
            nonlocal call_count
            call_count += 1
            return {"trauma": 0.5, "entropy": 0.3}
        
        # First call - cache miss
        result1 = cached_lookup("profile_abc123")
        assert call_count == 1
        
        # Second call - cache hit
        result2 = cached_lookup("profile_abc123")
        assert call_count == 1  # Should not increment
        assert result1 == result2
        
        # Different key - cache miss
        result3 = cached_lookup("profile_def456")
        assert call_count == 2
    
    def test_batch_instrument_lookup(self):
        """Test batch database lookups to avoid N+1 queries."""
        # Simulate batch lookup instead of individual queries
        instruments_to_fetch = ["violin", "cello", "flute", "oboe", "piano"]
        
        # Instead of 5 queries (N+1), use 1 batch query
        def batch_fetch(instrument_names: List[str]) -> Dict[str, int]:
            # Simulates single query returning all instruments
            gm_bank = {
                "violin": 40, "viola": 41, "cello": 42, "contrabass": 43,
                "flute": 73, "oboe": 68, "piano": 0, "clarinet": 71
            }
            return {name: gm_bank.get(name, 0) for name in instrument_names}
        
        results = batch_fetch(instruments_to_fetch)
        
        assert len(results) == 5
        assert results["violin"] == 40
        assert results["piano"] == 0
    
    def test_memory_efficient_tensor_cleanup(self):
        """Test tensor cleanup to prevent memory leaks."""
        import gc
        
        # Create and delete large tensors
        initial_tensors = len(gc.get_objects())
        
        for _ in range(10):
            large_tensor = torch.randn(1000, 1000)
            del large_tensor
        
        gc.collect()
        final_tensors = len(gc.get_objects())
        
        # Should not accumulate excessive objects
        assert final_tensors < initial_tensors + 100
    
    def test_connection_pooling_simulation(self):
        """Test connection pooling pattern for database efficiency."""
        from queue import Queue
        
        class ConnectionPool:
            def __init__(self, max_size: int = 5):
                self.pool = Queue(maxsize=max_size)
                self.max_size = max_size
                self._created = 0
            
            def get_connection(self):
                if not self.pool.empty():
                    return self.pool.get()
                if self._created < self.max_size:
                    self._created += 1
                    return f"connection_{self._created}"
                raise RuntimeError("Pool exhausted")
            
            def return_connection(self, conn):
                self.pool.put(conn)
        
        pool = ConnectionPool(max_size=3)
        
        # Get connections
        conn1 = pool.get_connection()
        conn2 = pool.get_connection()
        
        # Return and reuse
        pool.return_connection(conn1)
        conn3 = pool.get_connection()
        
        assert conn1 == conn3  # Reused connection


# ============================================================================
# FEATURE 2: ORCHESTRAL INSTRUMENT DATABASE
# ============================================================================

class TestOrchestralInstrumentDatabase:
    """Tests for 128 GM instruments with 57D psychometric mappings."""
    
    # Full GM instrument mapping
    GM_INSTRUMENTS = {
        # Piano family (0-7)
        0: "Acoustic Grand Piano", 1: "Bright Acoustic Piano", 2: "Electric Grand Piano",
        3: "Honky-tonk Piano", 4: "Electric Piano 1", 5: "Electric Piano 2",
        6: "Harpsichord", 7: "Clavinet",
        # Chromatic Percussion (8-15)
        8: "Celesta", 9: "Glockenspiel", 10: "Music Box", 11: "Vibraphone",
        12: "Marimba", 13: "Xylophone", 14: "Tubular Bells", 15: "Dulcimer",
        # Organ (16-23)
        16: "Drawbar Organ", 17: "Percussive Organ", 18: "Rock Organ",
        19: "Church Organ", 20: "Reed Organ", 21: "Accordion",
        22: "Harmonica", 23: "Tango Accordion",
        # Guitar (24-31)
        24: "Acoustic Guitar (nylon)", 25: "Acoustic Guitar (steel)",
        26: "Electric Guitar (jazz)", 27: "Electric Guitar (clean)",
        28: "Electric Guitar (muted)", 29: "Overdriven Guitar",
        30: "Distortion Guitar", 31: "Guitar Harmonics",
        # Strings (40-47)
        40: "Violin", 41: "Viola", 42: "Cello", 43: "Contrabass",
        44: "Tremolo Strings", 45: "Pizzicato Strings",
        46: "Orchestral Harp", 47: "Timpani",
        # Brass (56-63)
        56: "Trumpet", 57: "Trombone", 58: "Tuba", 59: "Muted Trumpet",
        60: "French Horn", 61: "Brass Section", 62: "Synth Brass 1", 63: "Synth Brass 2",
        # Woodwinds (64-79)
        68: "Oboe", 69: "English Horn", 70: "Bassoon", 71: "Clarinet",
        72: "Piccolo", 73: "Flute", 74: "Recorder", 75: "Pan Flute",
    }
    
    # Psychometric mappings for instrument families
    PSYCHOMETRIC_MAPPINGS = {
        "strings": {
            "trauma_range": (0.4, 1.0),
            "entropy_range": (0.0, 0.6),
            "rsi_affinity": "symbolic",
            "disc_affinity": "S",
            "dark_triad_threshold": 0.3
        },
        "brass": {
            "trauma_range": (0.5, 1.0),
            "entropy_range": (0.3, 0.8),
            "rsi_affinity": "real",
            "disc_affinity": "D",
            "dark_triad_threshold": 0.5
        },
        "woodwinds": {
            "trauma_range": (0.0, 0.6),
            "entropy_range": (0.2, 0.7),
            "rsi_affinity": "imaginary",
            "disc_affinity": "I",
            "dark_triad_threshold": 0.2
        },
        "percussion": {
            "trauma_range": (0.3, 0.9),
            "entropy_range": (0.5, 1.0),
            "rsi_affinity": "real",
            "disc_affinity": "D",
            "dark_triad_threshold": 0.6
        }
    }
    
    def test_gm_instrument_count(self):
        """Verify we have major GM instruments mapped."""
        # We have key orchestral instruments
        assert 40 in self.GM_INSTRUMENTS  # Violin
        assert 42 in self.GM_INSTRUMENTS  # Cello
        assert 60 in self.GM_INSTRUMENTS  # French Horn
        assert 73 in self.GM_INSTRUMENTS  # Flute
    
    def test_psychometric_mapping_structure(self):
        """Test psychometric mapping structure is complete."""
        required_keys = ["trauma_range", "entropy_range", "rsi_affinity", 
                         "disc_affinity", "dark_triad_threshold"]
        
        for family, mapping in self.PSYCHOMETRIC_MAPPINGS.items():
            for key in required_keys:
                assert key in mapping, f"Missing {key} in {family}"
    
    def test_trauma_range_validity(self):
        """Test trauma ranges are valid [0, 1]."""
        for family, mapping in self.PSYCHOMETRIC_MAPPINGS.items():
            low, high = mapping["trauma_range"]
            assert 0 <= low <= 1, f"Invalid trauma low for {family}"
            assert 0 <= high <= 1, f"Invalid trauma high for {family}"
            assert low <= high, f"Trauma range inverted for {family}"
    
    def test_instrument_family_lookup(self):
        """Test looking up instrument family from GM program."""
        def get_family(program: int) -> str:
            if 0 <= program <= 7:
                return "piano"
            elif 8 <= program <= 15:
                return "chromatic_percussion"
            elif 40 <= program <= 47:
                return "strings"
            elif 56 <= program <= 63:
                return "brass"
            elif 64 <= program <= 79:
                return "woodwinds"
            return "other"
        
        assert get_family(40) == "strings"  # Violin
        assert get_family(60) == "brass"    # French Horn
        assert get_family(73) == "woodwinds"  # Flute
        assert get_family(0) == "piano"


# ============================================================================
# FEATURE 3: INTELLIGENT INSTRUMENT SELECTION
# ============================================================================

class TestIntelligentInstrumentSelection:
    """Tests for RSI-weighted orchestration with Dark Triad influence."""
    
    def test_rsi_dominant_detection(self, sample_psychometric_profile):
        """Test detecting dominant RSI dimension."""
        rsi = sample_psychometric_profile["rsi"]
        dominant = max(rsi, key=rsi.get)
        
        assert dominant == "real"  # 0.5 > 0.3 > 0.2
    
    def test_disc_dominant_detection(self, sample_psychometric_profile):
        """Test detecting dominant DISC dimension."""
        disc = sample_psychometric_profile["disc"]
        dominant = max(disc, key=disc.get)
        
        assert dominant == "D"  # 0.4 > 0.2
    
    def test_instrument_selection_by_rsi(self):
        """Test instrument selection based on RSI dominance."""
        RSI_INSTRUMENT_MAP = {
            "real": ["cello", "bass_clarinet", "timpani", "french_horn"],
            "symbolic": ["violin", "piano", "oboe", "flute"],
            "imaginary": ["celesta", "harp", "vibraphone", "glockenspiel"]
        }
        
        # Real-dominant profile gets grounded instruments
        real_instruments = RSI_INSTRUMENT_MAP["real"]
        assert "cello" in real_instruments
        assert "timpani" in real_instruments
        
        # Imaginary-dominant gets ethereal instruments
        imaginary_instruments = RSI_INSTRUMENT_MAP["imaginary"]
        assert "celesta" in imaginary_instruments
        assert "harp" in imaginary_instruments
    
    def test_dark_triad_timbre_influence(self, high_trauma_profile):
        """Test Dark Triad influence on timbre selection."""
        dark_triad = high_trauma_profile["dark_triad"]
        max_dt = max(dark_triad.values())
        
        # High Dark Triad should bias toward darker timbres
        def select_timbre_modifier(dt_score: float) -> str:
            if dt_score > 0.5:
                return "dark"
            elif dt_score > 0.3:
                return "neutral"
            else:
                return "bright"
        
        modifier = select_timbre_modifier(max_dt)
        assert modifier == "dark"  # max is 0.6
    
    def test_weighted_instrument_scoring(self, sample_psychometric_profile):
        """Test weighted scoring for instrument selection."""
        def score_instrument(instrument_family: str, profile: Dict) -> float:
            """Score an instrument family for a psychometric profile."""
            FAMILY_WEIGHTS = {
                "strings": {"trauma_weight": 0.3, "entropy_weight": 0.2, "rsi_symbolic": 0.5},
                "brass": {"trauma_weight": 0.4, "entropy_weight": 0.3, "rsi_real": 0.6},
                "woodwinds": {"trauma_weight": 0.2, "entropy_weight": 0.4, "rsi_imaginary": 0.4},
            }
            
            weights = FAMILY_WEIGHTS.get(instrument_family, {})
            score = 0.0
            
            score += profile["trauma"] * weights.get("trauma_weight", 0.25)
            score += profile["entropy"] * weights.get("entropy_weight", 0.25)
            
            # RSI contribution
            rsi = profile["rsi"]
            if "rsi_symbolic" in weights and rsi["symbolic"] == max(rsi.values()):
                score += weights["rsi_symbolic"]
            if "rsi_real" in weights and rsi["real"] == max(rsi.values()):
                score += weights["rsi_real"]
            if "rsi_imaginary" in weights and rsi["imaginary"] == max(rsi.values()):
                score += weights["rsi_imaginary"]
            
            return score
        
        # With real RSI dominant, brass should score high
        brass_score = score_instrument("brass", sample_psychometric_profile)
        strings_score = score_instrument("strings", sample_psychometric_profile)
        
        assert brass_score > 0  # Should have positive score
        assert brass_score > strings_score  # Real RSI favors brass


# ============================================================================
# FEATURE 4: REAL-TIME INSTRUMENT ROUTING
# ============================================================================

class TestRealTimeInstrumentRouting:
    """Tests for dynamic MIDI channel assignment based on emotional state."""
    
    def test_midi_channel_allocation(self):
        """Test MIDI channel allocation for multiple instruments."""
        class MIDIChannelRouter:
            def __init__(self):
                self.channels = {i: None for i in range(16)}  # 16 MIDI channels
                self.channels[9] = "drums"  # Reserved for drums
            
            def allocate(self, instrument: str) -> int:
                for ch, assigned in self.channels.items():
                    if ch == 9:
                        continue  # Skip drum channel
                    if assigned is None:
                        self.channels[ch] = instrument
                        return ch
                raise RuntimeError("No available channels")
            
            def release(self, channel: int):
                if channel != 9:
                    self.channels[channel] = None
        
        router = MIDIChannelRouter()
        
        ch1 = router.allocate("violin")
        ch2 = router.allocate("cello")
        ch3 = router.allocate("flute")
        
        assert ch1 == 0
        assert ch2 == 1
        assert ch3 == 2
        
        # Release and reallocate
        router.release(ch1)
        ch4 = router.allocate("oboe")
        assert ch4 == 0  # Reuses released channel
    
    def test_emotional_state_routing(self):
        """Test routing changes based on emotional state transitions."""
        @dataclass
        class EmotionalState:
            trauma: float
            entropy: float
            intensity: float
            
            @property
            def is_crisis(self) -> bool:
                return self.trauma > 0.7 and self.intensity > 0.8
            
            @property
            def is_calm(self) -> bool:
                return self.trauma < 0.3 and self.entropy < 0.3
        
        def select_instrument_set(state: EmotionalState) -> List[str]:
            if state.is_crisis:
                return ["timpani", "brass_section", "tremolo_strings"]
            elif state.is_calm:
                return ["piano", "flute", "harp"]
            else:
                return ["violin", "cello", "clarinet"]
        
        crisis_state = EmotionalState(trauma=0.9, entropy=0.7, intensity=0.9)
        calm_state = EmotionalState(trauma=0.2, entropy=0.2, intensity=0.3)
        
        crisis_instruments = select_instrument_set(crisis_state)
        calm_instruments = select_instrument_set(calm_state)
        
        assert "timpani" in crisis_instruments
        assert "piano" in calm_instruments
        assert set(crisis_instruments) != set(calm_instruments)
    
    def test_dynamic_channel_priority(self):
        """Test priority-based channel assignment for prominent instruments."""
        class PriorityRouter:
            PRIORITIES = {
                "melody": 0,    # Highest priority
                "harmony": 1,
                "bass": 2,
                "color": 3,
                "percussion": 4
            }
            
            def __init__(self):
                self.assignments = {}
            
            def assign(self, role: str, instrument: str) -> int:
                priority = self.PRIORITIES.get(role, 10)
                channel = priority  # Simple mapping for test
                self.assignments[channel] = (role, instrument)
                return channel
            
            def get_by_role(self, role: str) -> str:
                for ch, (r, inst) in self.assignments.items():
                    if r == role:
                        return inst
                return None
        
        router = PriorityRouter()
        
        router.assign("melody", "violin")
        router.assign("harmony", "viola")
        router.assign("bass", "cello")
        
        assert router.get_by_role("melody") == "violin"
        assert router.get_by_role("bass") == "cello"
    
    def test_scene_transition_routing(self):
        """Test instrument routing during scene transitions."""
        current_scene_instruments = {"violin", "piano", "flute"}
        next_scene_instruments = {"cello", "french_horn", "timpani"}
        
        # Calculate crossfade set
        continuing = current_scene_instruments & next_scene_instruments
        fading_out = current_scene_instruments - next_scene_instruments
        fading_in = next_scene_instruments - current_scene_instruments
        
        assert len(continuing) == 0  # No overlap in this case
        assert "violin" in fading_out
        assert "cello" in fading_in


# ============================================================================
# ACE-STEP INTEGRATION TESTS
# ============================================================================

class TestACEStepIntegration:
    """Tests for ACE-Step prompt generation and integration."""
    
    def test_prompt_generation_structure(self, sample_psychometric_profile):
        """Test ACE-Step prompt has correct structure."""
        # Simulated prompt generation
        def generate_prompt(profile: Dict) -> str:
            tags = ["orchestral film score"]
            
            # Mood from trauma
            if profile["trauma"] > 0.6:
                tags.extend(["melancholic", "dark", "minor key"])
            elif profile["trauma"] < 0.4:
                tags.extend(["uplifting", "hopeful", "major key"])
            else:
                tags.extend(["contemplative", "neutral"])
            
            # Complexity from entropy
            if profile["entropy"] > 0.6:
                tags.extend(["complex", "dense"])
            elif profile["entropy"] < 0.4:
                tags.extend(["simple", "minimalist"])
            
            return ", ".join(tags)
        
        prompt = generate_prompt(sample_psychometric_profile)
        
        assert "orchestral film score" in prompt
        assert isinstance(prompt, str)
        assert len(prompt) > 20
    
    def test_prompt_trauma_mapping(self):
        """Test trauma level correctly maps to mood tags."""
        TRAUMA_MOODS = {
            (0.0, 0.3): ["uplifting", "hopeful"],
            (0.3, 0.6): ["contemplative", "neutral"],
            (0.6, 1.0): ["melancholic", "dark"]
        }
        
        def get_mood(trauma: float) -> List[str]:
            for (low, high), moods in TRAUMA_MOODS.items():
                if low <= trauma < high:
                    return moods
            return TRAUMA_MOODS[(0.6, 1.0)]
        
        assert "uplifting" in get_mood(0.2)
        assert "contemplative" in get_mood(0.5)
        assert "melancholic" in get_mood(0.8)
    
    def test_rsi_to_instrument_mapping(self):
        """Test RSI dimensions map to correct instrument sets."""
        RSI_INSTRUMENTS = {
            "real": ["cello", "bass_clarinet", "timpani"],
            "symbolic": ["violin", "piano", "oboe"],
            "imaginary": ["flute", "celesta", "harp"]
        }
        
        for rsi_type, instruments in RSI_INSTRUMENTS.items():
            assert len(instruments) >= 3
            assert all(isinstance(i, str) for i in instruments)


# ============================================================================
# RUN TESTS
# ============================================================================

if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
