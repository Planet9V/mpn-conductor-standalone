"""
Audio Feature Extractor

Extracts low-level audio features (tempo, key, mode, dynamics) using librosa.
These complement the high-level CLAP embeddings for more accurate psychometric mapping.

Source: Protocol 00 - Critical Gap Analysis
"""

from dataclasses import dataclass
from typing import Optional, Tuple

import numpy as np


@dataclass
class AudioFeatures:
    """Low-level audio features extracted from music."""
    
    # Rhythm
    tempo: float  # BPM
    tempo_confidence: float  # 0.0 to 1.0
    beat_regularity: float  # 0.0 (irregular) to 1.0 (regular)
    
    # Pitch/Harmony
    estimated_key: str  # e.g., "C major", "A minor"
    key_confidence: float  # 0.0 to 1.0
    mode: str  # "major", "minor", "ambiguous"
    
    # Dynamics
    rms_mean: float  # Root mean square energy
    rms_std: float  # Dynamic range indicator
    dynamics_class: str  # "quiet", "moderate", "loud"
    
    # Timbre
    spectral_centroid_mean: float  # Brightness indicator
    spectral_rolloff_mean: float  # Frequency concentration
    timbre_class: str  # "dark", "neutral", "bright"
    
    # Duration
    duration_sec: float


class FeatureExtractor:
    """
    Audio feature extractor using librosa.
    
    Provides low-level audio analysis to complement CLAP's semantic embeddings.
    Features are mapped to psychometric dimensions via heuristic rules.
    
    Usage:
        extractor = FeatureExtractor()
        features = extractor.extract(waveform, sample_rate=44100)
        print(f"Tempo: {features.tempo:.1f} BPM")
    """
    
    def __init__(self):
        """Initialize the feature extractor."""
        try:
            import librosa
            self._librosa = librosa
        except ImportError:
            raise RuntimeError("librosa not installed. Run: pip install librosa")
    
    def extract(
        self,
        waveform: np.ndarray,
        sample_rate: int = 22050
    ) -> AudioFeatures:
        """
        Extract audio features from waveform.
        
        Args:
            waveform: Audio numpy array (mono)
            sample_rate: Sample rate of the audio
            
        Returns:
            AudioFeatures dataclass
        """
        librosa = self._librosa
        
        # Ensure 1D mono
        if waveform.ndim > 1:
            waveform = np.mean(waveform, axis=0)
        
        duration_sec = len(waveform) / sample_rate
        
        # Tempo and beat tracking
        tempo, beats = librosa.beat.beat_track(y=waveform, sr=sample_rate)
        tempo = float(tempo) if not hasattr(tempo, '__len__') else float(tempo[0])
        
        # Beat regularity (std of inter-beat intervals)
        if len(beats) > 1:
            beat_times = librosa.frames_to_time(beats, sr=sample_rate)
            intervals = np.diff(beat_times)
            beat_regularity = 1.0 / (1.0 + np.std(intervals))
        else:
            beat_regularity = 0.5
        
        # Key detection (using chromagram)
        chroma = librosa.feature.chroma_cqt(y=waveform, sr=sample_rate)
        chroma_mean = np.mean(chroma, axis=1)
        
        # Simple key estimation
        key_idx = np.argmax(chroma_mean)
        key_names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
        estimated_key_note = key_names[key_idx]
        
        # Mode detection (major vs minor)
        # Compare major and minor chord templates
        major_template = np.array([1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0])  # Major triad
        minor_template = np.array([1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0])  # Minor triad
        
        # Rotate to detected key
        major_rotated = np.roll(major_template, key_idx)
        minor_rotated = np.roll(minor_template, key_idx)
        
        major_corr = np.corrcoef(chroma_mean, major_rotated)[0, 1]
        minor_corr = np.corrcoef(chroma_mean, minor_rotated)[0, 1]
        
        if major_corr > minor_corr + 0.1:
            mode = "major"
            estimated_key = f"{estimated_key_note} major"
        elif minor_corr > major_corr + 0.1:
            mode = "minor"
            estimated_key = f"{estimated_key_note} minor"
        else:
            mode = "ambiguous"
            estimated_key = f"{estimated_key_note} (ambiguous)"
        
        key_confidence = max(major_corr, minor_corr)
        
        # Dynamics (RMS energy)
        rms = librosa.feature.rms(y=waveform)[0]
        rms_mean = float(np.mean(rms))
        rms_std = float(np.std(rms))
        
        if rms_mean < 0.05:
            dynamics_class = "quiet"
        elif rms_mean < 0.15:
            dynamics_class = "moderate"
        else:
            dynamics_class = "loud"
        
        # Timbre (spectral features)
        spectral_centroid = librosa.feature.spectral_centroid(y=waveform, sr=sample_rate)[0]
        spectral_rolloff = librosa.feature.spectral_rolloff(y=waveform, sr=sample_rate)[0]
        
        spectral_centroid_mean = float(np.mean(spectral_centroid))
        spectral_rolloff_mean = float(np.mean(spectral_rolloff))
        
        # Normalize centroid for brightness classification
        normalized_centroid = spectral_centroid_mean / (sample_rate / 2)
        if normalized_centroid < 0.15:
            timbre_class = "dark"
        elif normalized_centroid < 0.3:
            timbre_class = "neutral"
        else:
            timbre_class = "bright"
        
        return AudioFeatures(
            tempo=tempo,
            tempo_confidence=min(beat_regularity + 0.3, 1.0),
            beat_regularity=beat_regularity,
            estimated_key=estimated_key,
            key_confidence=key_confidence,
            mode=mode,
            rms_mean=rms_mean,
            rms_std=rms_std,
            dynamics_class=dynamics_class,
            spectral_centroid_mean=spectral_centroid_mean,
            spectral_rolloff_mean=spectral_rolloff_mean,
            timbre_class=timbre_class,
            duration_sec=duration_sec
        )
    
    def extract_file(self, audio_path: str) -> AudioFeatures:
        """
        Extract features from audio file.
        
        Args:
            audio_path: Path to audio file
            
        Returns:
            AudioFeatures dataclass
        """
        waveform, sr = self._librosa.load(audio_path, sr=22050)
        return self.extract(waveform, sr)
    
    def map_to_psychometrics(self, features: AudioFeatures) -> dict:
        """
        Map low-level features to psychometric estimates.
        
        Heuristic mapping based on music-emotion research:
            - Fast tempo, major key -> Low trauma, high entropy
            - Slow tempo, minor key -> High trauma (melancholy)
            - Loud dynamics -> High RSI.real (grounded)
            - Bright timbre -> High RSI.symbolic
        
        Args:
            features: AudioFeatures from extract()
            
        Returns:
            Dictionary with psychometric estimates
        """
        # Tempo -> Entropy
        tempo_norm = min(max((features.tempo - 60) / 120, 0), 1)  # 60-180 BPM range
        
        # Mode -> Trauma/RSI
        mode_trauma = 0.3 if features.mode == "major" else 0.6 if features.mode == "minor" else 0.5
        
        # Dynamics -> RSI.real
        dynamics_real = {"quiet": 0.3, "moderate": 0.5, "loud": 0.7}[features.dynamics_class]
        
        # Timbre -> RSI.symbolic/imaginary
        timbre_symbolic = {"dark": 0.3, "neutral": 0.5, "bright": 0.7}[features.timbre_class]
        
        return {
            "trauma_estimate": mode_trauma * (1 - tempo_norm * 0.3),
            "entropy_estimate": tempo_norm,
            "rsi": {
                "real": dynamics_real,
                "symbolic": timbre_symbolic,
                "imaginary": 1.0 - dynamics_real  # Inverse of grounded
            }
        }
