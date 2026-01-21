"""
Comprehensive Test Suite for PSYCHOSCORE v2 Modules.

Tests all major components:
- Speech Emotion Recognition
- Audio Analysis (CLAP, Features)
- OctupleMIDI Tokenization
- v2 Infrastructure
- Compound Transformer
- Integration pipelines

Usage:
    pytest tests/test_all_modules.py -v
"""

import pytest
import torch
import numpy as np
import os
from pathlib import Path
import sys

# Add parent to path for imports
sys.path.insert(0, str(Path(__file__).parent.parent))


# ============================================================================
# FIXTURES
# ============================================================================

@pytest.fixture
def sample_waveform():
    """Generate 1 second of synthetic audio at 16kHz."""
    sample_rate = 16000
    duration = 1.0
    t = np.linspace(0, duration, int(sample_rate * duration))
    # Mix of frequencies to simulate speech/music
    waveform = 0.5 * np.sin(2 * np.pi * 440 * t) + 0.3 * np.sin(2 * np.pi * 880 * t)
    return torch.tensor(waveform, dtype=torch.float32)


@pytest.fixture
def sample_text():
    """Sample text for NLP testing."""
    return "I feel really stressed about this deadline but also excited about the project."


@pytest.fixture
def sample_octuple_tokens():
    """Sample OctupleMIDI tokens for testing."""
    # BOS + 3 notes + EOS
    return [
        (1, 1, 1, 1, 1, 1, 1, 1),  # BOS
        (4, 12, 0, 60, 3, 20, 0, 30),  # Note: C4, bar 4, position 12
        (4, 24, 0, 64, 3, 20, 0, 30),  # Note: E4
        (4, 36, 0, 67, 3, 20, 0, 30),  # Note: G4
        (2, 2, 2, 2, 2, 2, 2, 2),  # EOS
    ]


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def generate_valid_octuple_tokens(batch: int, seq_len: int) -> torch.Tensor:
    """Generate random OctupleMIDI tokens respecting per-dimension vocab sizes."""
    # Vocab sizes from MultiEmbedding.VOCAB_SIZES
    vocab_sizes = [256, 48, 128, 128, 64, 32, 16, 64]  # bar, pos, prog, pitch, dur, vel, ts, tempo
    tokens = torch.zeros((batch, seq_len, 8), dtype=torch.long)
    for i, vocab_size in enumerate(vocab_sizes):
        tokens[:, :, i] = torch.randint(0, vocab_size, (batch, seq_len))
    return tokens


# ============================================================================
# PHASE 15: SPEECH EMOTION RECOGNITION TESTS
# ============================================================================

class TestWav2VecEncoder:
    """Tests for speech/wav2vec_encoder.py"""
    
    def test_paralinguistic_features_dataclass(self):
        """Test ParalinguisticFeatures dataclass."""
        from speech.wav2vec_encoder import ParalinguisticFeatures
        
        features = ParalinguisticFeatures(
            arousal=0.7,
            valence=0.4,
            dominance=0.6,
            embedding=torch.randn(768)
        )
        
        assert features.arousal == 0.7
        assert features.valence == 0.4
        assert features.dominance == 0.6
        assert features.embedding.shape == (768,)
    
    def test_encoder_initialization_no_pretrained(self):
        """Test Wav2VecEncoder without loading pretrained."""
        from speech.wav2vec_encoder import Wav2VecEncoder
        
        encoder = Wav2VecEncoder(device="cpu", load_pretrained=False)
        assert encoder.device == "cpu"
        assert encoder._model is None
    
    def test_regression_head_output_shape(self):
        """Test regression head produces correct output shape."""
        from speech.wav2vec_encoder import Wav2VecEncoder
        
        encoder = Wav2VecEncoder(device="cpu", load_pretrained=False)
        dummy_input = torch.randn(1, 768)
        output = encoder.regression_head(dummy_input)
        
        assert output.shape == (1, 3)  # arousal, valence, dominance
        assert (output >= 0).all() and (output <= 1).all()  # Sigmoid output


class TestWhisperTranscriber:
    """Tests for speech/whisper_transcriber.py"""
    
    def test_transcription_result_dataclass(self):
        """Test TranscriptionResult dataclass."""
        from speech.whisper_transcriber import TranscriptionResult
        
        result = TranscriptionResult(
            text="Hello world",
            language="en",
            segments=[],
            confidence=0.95
        )
        
        assert result.text == "Hello world"
        assert result.language == "en"
        assert result.confidence == 0.95
    
    def test_transcriber_initialization_no_pretrained(self):
        """Test WhisperTranscriber without loading pretrained."""
        from speech.whisper_transcriber import WhisperTranscriber
        
        transcriber = WhisperTranscriber(device="cpu", load_pretrained=False)
        assert transcriber.device == "cpu"
        assert transcriber._model is None


class TestPersonalityDetector:
    """Tests for speech/personality_detector.py"""
    
    def test_personality_profile_dataclass(self):
        """Test PersonalityProfile dataclass."""
        from speech.personality_detector import PersonalityProfile
        
        profile = PersonalityProfile(
            openness=0.7,
            conscientiousness=0.6,
            extraversion=0.5,
            agreeableness=0.8,
            neuroticism=0.3,
            machiavellianism=0.2,
            narcissism=0.1,
            psychopathy=0.1,
            disc_d=0.25,
            disc_i=0.25,
            disc_s=0.25,
            disc_c=0.25,
            embedding=torch.randn(768)
        )
        
        # Big Five in valid range
        assert 0 <= profile.openness <= 1
        assert 0 <= profile.neuroticism <= 1
        
        # DISC sums to ~1 (with tolerance)
        disc_sum = profile.disc_d + profile.disc_i + profile.disc_s + profile.disc_c
        assert abs(disc_sum - 1.0) < 0.01
    
    def test_detector_initialization_no_pretrained(self):
        """Test PersonalityDetector without loading pretrained."""
        from speech.personality_detector import PersonalityDetector
        
        detector = PersonalityDetector(device="cpu", load_pretrained=False)
        assert detector.device == "cpu"


class TestFusionModule:
    """Tests for speech/fusion_module.py"""
    
    def test_psychometric_profile_dataclass(self):
        """Test PsychometricProfile dataclass."""
        from speech.fusion_module import PsychometricProfile
        
        profile = PsychometricProfile(
            trauma=0.3, entropy=0.5,
            rsi_real=0.4, rsi_symbolic=0.3, rsi_imaginary=0.3,
            disc_d=0.25, disc_i=0.25, disc_s=0.25, disc_c=0.25,
            openness=0.7, conscientiousness=0.6, extraversion=0.5,
            agreeableness=0.8, neuroticism=0.3,
            machiavellianism=0.2, narcissism=0.1, psychopathy=0.1,
            confidence=0.9
        )
        
        assert profile.trauma == 0.3
        assert profile.confidence == 0.9
    
    def test_fusion_forward_shape(self):
        """Test FusionModule forward pass output shape."""
        from speech.fusion_module import FusionModule
        
        module = FusionModule(device="cpu")
        audio_emb = torch.randn(1, 768)
        text_emb = torch.randn(1, 768)
        
        output = module.forward(audio_emb, text_emb)
        assert output.shape == (1, 17)  # 17 psychometric dimensions
    
    def test_fusion_to_dict(self):
        """Test PsychometricProfile to_dict conversion."""
        from speech.fusion_module import FusionModule, PsychometricProfile
        
        module = FusionModule(device="cpu")
        profile = PsychometricProfile(
            trauma=0.3, entropy=0.5,
            rsi_real=0.4, rsi_symbolic=0.3, rsi_imaginary=0.3,
            disc_d=0.25, disc_i=0.25, disc_s=0.25, disc_c=0.25,
            openness=0.7, conscientiousness=0.6, extraversion=0.5,
            agreeableness=0.8, neuroticism=0.3,
            machiavellianism=0.2, narcissism=0.1, psychopathy=0.1,
            confidence=0.9
        )
        
        d = module.to_dict(profile)
        assert "trauma" in d
        assert "rsi" in d
        assert "disc" in d
        assert "big_five" in d


# ============================================================================
# PHASE 16: MUSIC AUDIO ANALYSIS TESTS
# ============================================================================

class TestCLAPEmbedder:
    """Tests for audio_analysis/clap_embedder.py"""
    
    def test_audio_embedding_dataclass(self):
        """Test AudioEmbedding dataclass."""
        from audio_analysis.clap_embedder import AudioEmbedding
        
        embedding = AudioEmbedding(
            embedding=torch.randn(512),
            duration_sec=3.5,
            sample_rate=48000
        )
        
        assert embedding.embedding.shape == (512,)
        assert embedding.duration_sec == 3.5
        assert embedding.sample_rate == 48000
    
    def test_embedder_initialization_no_pretrained(self):
        """Test CLAPEmbedder without loading pretrained."""
        from audio_analysis.clap_embedder import CLAPEmbedder
        
        embedder = CLAPEmbedder(device="cpu", load_pretrained=False)
        assert embedder.device == "cpu"
        assert embedder._model is None


class TestPsychometricRegressor:
    """Tests for audio_analysis/psychometric_regressor.py"""
    
    def test_audio_psychometrics_dataclass(self):
        """Test AudioPsychometrics dataclass."""
        from audio_analysis.psychometric_regressor import AudioPsychometrics
        
        psychometrics = AudioPsychometrics(
            trauma=0.4, entropy=0.6,
            rsi_real=0.5, rsi_symbolic=0.3, rsi_imaginary=0.2,
            estimated_tempo_class="medium",
            estimated_mode="minor",
            estimated_dynamics="moderate",
            confidence=0.85
        )
        
        assert psychometrics.trauma == 0.4
        assert psychometrics.estimated_mode == "minor"
    
    def test_regressor_forward_shape(self):
        """Test PsychometricRegressor forward pass."""
        from audio_analysis.psychometric_regressor import PsychometricRegressor
        
        regressor = PsychometricRegressor(device="cpu")
        clap_embedding = torch.randn(1, 512)
        
        output = regressor.forward(clap_embedding)
        assert output.shape == (1, 5)  # trauma, entropy, rsi_real, rsi_symbolic, rsi_imaginary
    
    def test_regressor_predict(self):
        """Test PsychometricRegressor predict method."""
        from audio_analysis.psychometric_regressor import PsychometricRegressor
        
        regressor = PsychometricRegressor(device="cpu")
        clap_embedding = torch.randn(512)
        
        profile = regressor.predict(clap_embedding)
        assert 0 <= profile.trauma <= 1
        assert profile.estimated_tempo_class in ["slow", "medium", "fast"]


class TestFeatureExtractor:
    """Tests for audio_analysis/feature_extractor.py"""
    
    def test_audio_features_dataclass(self):
        """Test AudioFeatures dataclass."""
        from audio_analysis.feature_extractor import AudioFeatures
        
        features = AudioFeatures(
            tempo=120.0, tempo_confidence=0.9, beat_regularity=0.8,
            estimated_key="C major", key_confidence=0.85, mode="major",
            rms_mean=0.1, rms_std=0.05, dynamics_class="moderate",
            spectral_centroid_mean=2000.0, spectral_rolloff_mean=4000.0,
            timbre_class="neutral", duration_sec=30.0
        )
        
        assert features.tempo == 120.0
        assert features.mode == "major"
        assert features.dynamics_class == "moderate"
    
    def test_map_to_psychometrics(self):
        """Test feature to psychometric mapping."""
        from audio_analysis.feature_extractor import FeatureExtractor, AudioFeatures
        
        extractor = FeatureExtractor()
        features = AudioFeatures(
            tempo=120.0, tempo_confidence=0.9, beat_regularity=0.8,
            estimated_key="A minor", key_confidence=0.85, mode="minor",
            rms_mean=0.15, rms_std=0.05, dynamics_class="moderate",
            spectral_centroid_mean=2000.0, spectral_rolloff_mean=4000.0,
            timbre_class="neutral", duration_sec=30.0
        )
        
        psycho = extractor.map_to_psychometrics(features)
        assert "trauma_estimate" in psycho
        assert "entropy_estimate" in psycho
        assert "rsi" in psycho


# ============================================================================
# PHASE 17: OCTUPLEMIDI TESTS
# ============================================================================

class TestOctupleTokenizer:
    """Tests for tokenizer/octuple_tokenizer.py"""
    
    def test_octuple_token_dataclass(self):
        """Test OctupleToken dataclass."""
        from tokenizer.octuple_tokenizer import OctupleToken
        
        token = OctupleToken(
            bar=4, position=12, program=0, pitch=60,
            duration=3, velocity=20, time_sig=0, tempo=30
        )
        
        assert token.bar == 4
        assert token.pitch == 60
        
        # Test tuple conversion
        t = token.to_tuple()
        assert len(t) == 8
        assert t == (4, 12, 0, 60, 3, 20, 0, 30)
    
    def test_tokenizer_initialization(self):
        """Test OctupleTokenizer initialization."""
        from tokenizer.octuple_tokenizer import OctupleTokenizer
        
        tokenizer = OctupleTokenizer(ticks_per_beat=480)
        assert tokenizer.ticks_per_beat == 480
        assert tokenizer.ticks_per_bar == 1920
    
    def test_quantize_duration(self):
        """Test duration quantization."""
        from tokenizer.octuple_tokenizer import OctupleTokenizer
        
        tokenizer = OctupleTokenizer()
        
        # Short duration
        bucket = tokenizer._quantize_duration(50)
        assert bucket == 1  # 60 bucket
        
        # Long duration
        bucket = tokenizer._quantize_duration(3000)
        assert bucket == len(tokenizer.DURATION_BUCKETS) - 1
    
    def test_to_tensor_shape(self, sample_octuple_tokens):
        """Test tensor conversion."""
        from tokenizer.octuple_tokenizer import OctupleTokenizer, OctupleToken
        
        tokenizer = OctupleTokenizer()
        tokens = [OctupleToken(*t) for t in sample_octuple_tokens]
        
        tensor = tokenizer.to_tensor(tokens)
        assert tensor.shape == (5, 8)  # 5 tokens, 8 dimensions
        assert tensor.dtype == torch.long


class TestCompoundTransformer:
    """Tests for models/compound_transformer.py"""
    
    def test_multi_embedding_initialization(self):
        """Test MultiEmbedding layer."""
        # Direct import to avoid models/__init__.py which loads audiocraft
        import sys
        from pathlib import Path
        sys.path.insert(0, str(Path(__file__).parent.parent))
        
        # Import directly from file
        import importlib.util
        spec = importlib.util.spec_from_file_location(
            "compound_transformer",
            Path(__file__).parent.parent / "models" / "compound_transformer.py"
        )
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        MultiEmbedding = module.MultiEmbedding
        
        multi_emb = MultiEmbedding(embed_dim=512)
        
        # Check all dimension embeddings exist
        assert len(multi_emb.embeddings) == 8
        assert "bar" in multi_emb.embeddings
        assert "pitch" in multi_emb.embeddings
    
    def test_multi_embedding_forward(self):
        """Test MultiEmbedding forward pass."""
        import importlib.util
        from pathlib import Path
        
        try:
            spec = importlib.util.spec_from_file_location(
                "compound_transformer",
                Path(__file__).parent.parent / "models" / "compound_transformer.py"
            )
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            MultiEmbedding = module.MultiEmbedding
        except Exception as e:
            pytest.skip(f"Cannot import CompoundTransformer: {e}")
        
        multi_emb = MultiEmbedding(embed_dim=512)
        x = generate_valid_octuple_tokens(2, 16)  # batch=2, seq=16, dims=8
        
        output = multi_emb(x)
        assert output.shape == (2, 16, 512)
    
    def test_transformer_initialization(self):
        """Test CompoundTransformer initialization."""
        import importlib.util
        from pathlib import Path
        
        spec = importlib.util.spec_from_file_location(
            "compound_transformer",
            Path(__file__).parent.parent / "models" / "compound_transformer.py"
        )
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        CompoundTransformer = module.CompoundTransformer
        
        model = CompoundTransformer(
            embed_dim=256, num_heads=4, num_layers=2,
            max_seq_len=128
        )
        
        # Count parameters
        num_params = sum(p.numel() for p in model.parameters())
        assert num_params > 0
        print(f"CompoundTransformer params: {num_params:,}")
    
    def test_transformer_forward(self):
        """Test CompoundTransformer forward pass."""
        import importlib.util
        from pathlib import Path
        
        try:
            spec = importlib.util.spec_from_file_location(
                "compound_transformer",
                Path(__file__).parent.parent / "models" / "compound_transformer.py"
            )
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            CompoundTransformer = module.CompoundTransformer
        except Exception as e:
            pytest.skip(f"Cannot import CompoundTransformer: {e}")
        
        model = CompoundTransformer(
            embed_dim=256, num_heads=4, num_layers=2,
            max_seq_len=64
        )
        
        x = generate_valid_octuple_tokens(2, 16)  # batch=2, seq=16, dims=8
        logits, loss = model(x)
        
        # Check output structure
        assert isinstance(logits, dict)
        assert "bar" in logits
        assert "pitch" in logits
        
        # Check logit shapes
        assert logits["bar"].shape == (2, 16, 256)  # bar vocab size
        assert logits["pitch"].shape == (2, 16, 128)  # pitch vocab size
    
    def test_transformer_with_targets(self):
        """Test CompoundTransformer with loss computation."""
        import importlib.util
        from pathlib import Path
        
        try:
            spec = importlib.util.spec_from_file_location(
                "compound_transformer",
                Path(__file__).parent.parent / "models" / "compound_transformer.py"
            )
            module = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(module)
            CompoundTransformer = module.CompoundTransformer
        except Exception as e:
            pytest.skip(f"Cannot import CompoundTransformer: {e}")
        
        model = CompoundTransformer(
            embed_dim=256, num_heads=4, num_layers=2,
            max_seq_len=64
        )
        
        x = generate_valid_octuple_tokens(2, 16)
        logits, loss = model(x, targets=x)
        
        assert loss is not None
        assert loss.item() > 0


# ============================================================================
# CORE v2 MODEL TESTS
# ============================================================================

class TestProjector:
    """Tests for models/projector.py"""
    
    def test_projector_forward(self):
        """Test Projector forward pass."""
        try:
            from models.projector import PsychometricProjector
            
            projector = PsychometricProjector(input_dim=57, output_dim=768)
            x = torch.randn(4, 57)  # batch of 4 psychometric vectors
            
            output = projector(x)
            assert output.shape == (4, 1, 768)  # Model adds seq dim for prefix use
        except ImportError:
            pytest.skip("Projector not found")


class TestPromptBuilder:
    """Tests for models/prompt_builder.py"""
    
    def test_build_prompt(self):
        """Test prompt construction."""
        try:
            from models.prompt_builder import PromptBuilder
            
            builder = PromptBuilder()
            
            psychometrics = {
                "trauma": 0.3,
                "entropy": 0.5,
                "rsi_real": 0.4,
                "rsi_symbolic": 0.3,
                "rsi_imaginary": 0.3
            }
            
            prompt = builder.build(psychometrics)
            assert isinstance(prompt, str)
            assert len(prompt) > 0
        except ImportError:
            pytest.skip("PromptBuilder not found")


# ============================================================================
# INTEGRATION TESTS
# ============================================================================

class TestEndToEndPipelines:
    """End-to-end integration tests."""
    
    def test_speech_to_psychometric_pipeline(self):
        """Test full speech → psychometric pipeline (mock)."""
        from speech.fusion_module import FusionModule
        
        # Mock embeddings
        audio_emb = torch.randn(1, 768)
        text_emb = torch.randn(1, 768)
        
        fusion = FusionModule(device="cpu")
        profile = fusion.fuse(audio_emb, text_emb)
        
        # Validate output range
        assert 0 <= profile.trauma <= 1
        assert 0 <= profile.entropy <= 1
        assert 0 <= profile.confidence <= 1
    
    def test_audio_to_psychometric_pipeline(self):
        """Test full audio → psychometric pipeline (mock)."""
        from audio_analysis.psychometric_regressor import PsychometricRegressor
        
        # Mock CLAP embedding
        clap_emb = torch.randn(512)
        
        regressor = PsychometricRegressor(device="cpu")
        profile = regressor.predict(clap_emb)
        
        # Validate output
        assert 0 <= profile.trauma <= 1
        assert profile.estimated_mode in ["major", "minor", "modal"]
    
    def test_octuple_roundtrip(self):
        """Test OctupleMIDI tokenize → tensor → tokens roundtrip."""
        from tokenizer.octuple_tokenizer import OctupleTokenizer, OctupleToken
        
        tokenizer = OctupleTokenizer()
        
        # Create tokens
        original = [
            OctupleToken(4, 12, 0, 60, 3, 20, 0, 30),
            OctupleToken(4, 24, 0, 64, 3, 20, 0, 30),
        ]
        
        # To tensor and back
        tensor = tokenizer.to_tensor(original)
        recovered = tokenizer.from_tensor(tensor)
        
        # Should match
        for orig, rec in zip(original, recovered):
            assert orig.to_tuple() == rec.to_tuple()


# ============================================================================
# RUN TESTS
# ============================================================================

if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
