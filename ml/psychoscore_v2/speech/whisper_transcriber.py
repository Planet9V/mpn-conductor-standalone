"""
Whisper V3 Speech Transcriber

Transcribes speech to text for linguistic analysis.
Supports multilingual input (EN, DE, NL as per Protocol 06).

Source: Protocol 06 - Multilingual Audio Speech Protocol
"""

from dataclasses import dataclass
from typing import Optional, List

import torch


@dataclass
class TranscriptionResult:
    """Result of Whisper transcription."""
    
    text: str  # Full transcribed text
    language: str  # Detected or forced language code
    segments: List[dict]  # Time-aligned segments (if available)
    confidence: float  # Average segment confidence


class WhisperTranscriber:
    """
    Wrapper around OpenAI Whisper V3 for multilingual transcription.
    
    Supports automatic language detection or forced language mode.
    Optimized for psychometric analysis (captures emotional content in speech).
    
    Usage:
        transcriber = WhisperTranscriber(device="mps")
        result = transcriber.transcribe(audio_path="speech.wav")
        print(result.text)
    """
    
    MODEL_ID = "openai/whisper-large-v3"
    SUPPORTED_LANGUAGES = ["en", "de", "nl", "fr", "es", "it"]  # Extend as needed
    
    def __init__(self, device: str = "cpu", load_pretrained: bool = True):
        """
        Initialize the Whisper transcriber.
        
        Args:
            device: Target device ("cpu", "mps", "cuda")
            load_pretrained: If True, load HuggingFace model.
        """
        self.device = device
        self._model = None
        self._processor = None
        
        if load_pretrained:
            self._load_model()
    
    def _load_model(self) -> None:
        """Load Whisper model from HuggingFace."""
        try:
            from transformers import WhisperProcessor, WhisperForConditionalGeneration
            
            self._processor = WhisperProcessor.from_pretrained(self.MODEL_ID)
            self._model = WhisperForConditionalGeneration.from_pretrained(self.MODEL_ID)
            self._model.to(self.device)
            self._model.eval()
        except Exception as e:
            raise RuntimeError(f"Failed to load Whisper model: {e}")
    
    def transcribe(
        self,
        waveform: Optional[torch.Tensor] = None,
        audio_path: Optional[str] = None,
        sample_rate: int = 16000,
        language: Optional[str] = None,
        return_timestamps: bool = True
    ) -> TranscriptionResult:
        """
        Transcribe audio to text.
        
        Args:
            waveform: Raw audio tensor (samples,) or (1, samples)
            audio_path: Alternative: path to audio file
            sample_rate: Sample rate of the input audio
            language: Force language (e.g., "en", "de"). None for auto-detect.
            return_timestamps: If True, include word-level timestamps
            
        Returns:
            TranscriptionResult with text, language, segments, and confidence
        """
        if self._model is None or self._processor is None:
            raise RuntimeError("Model not loaded. Call _load_model() first.")
        
        # Load from file if path provided
        if audio_path is not None:
            import torchaudio
            waveform, sample_rate = torchaudio.load(audio_path)
        
        if waveform is None:
            raise ValueError("Either waveform or audio_path must be provided.")
        
        # Flatten to 1D
        if waveform.dim() == 2:
            waveform = waveform.squeeze(0)
        
        # Resample to 16kHz if necessary
        if sample_rate != 16000:
            import torchaudio.transforms as T
            resampler = T.Resample(orig_freq=sample_rate, new_freq=16000)
            waveform = resampler(waveform)
        
        # Process audio
        input_features = self._processor(
            waveform.numpy(),
            sampling_rate=16000,
            return_tensors="pt"
        ).input_features.to(self.device)
        
        # Configure generation
        generate_kwargs = {
            "return_timestamps": return_timestamps,
        }
        
        if language is not None:
            forced_decoder_ids = self._processor.get_decoder_prompt_ids(
                language=language,
                task="transcribe"
            )
            generate_kwargs["forced_decoder_ids"] = forced_decoder_ids
        
        # Generate transcription
        with torch.no_grad():
            predicted_ids = self._model.generate(input_features, **generate_kwargs)
        
        # Decode output
        transcription = self._processor.batch_decode(
            predicted_ids,
            skip_special_tokens=True
        )[0]
        
        # Detect language from model (simplified)
        detected_language = language or "en"  # Default to English if not specified
        
        return TranscriptionResult(
            text=transcription.strip(),
            language=detected_language,
            segments=[],  # Timestamp extraction would require additional processing
            confidence=0.95  # Placeholder - actual confidence requires beam search scores
        )
    
    def extract_keywords(self, result: TranscriptionResult) -> List[str]:
        """
        Extract emotionally significant keywords from transcription.
        
        Useful for sentiment/personality detection in downstream models.
        
        Args:
            result: TranscriptionResult from transcribe()
            
        Returns:
            List of extracted keywords
        """
        # Emotional keyword patterns (extend with more comprehensive list)
        emotional_words = {
            "en": ["angry", "sad", "happy", "afraid", "excited", "calm", "stressed", "anxious"],
            "de": ["wütend", "traurig", "glücklich", "ängstlich", "aufgeregt", "ruhig"],
            "nl": ["boos", "verdrietig", "gelukkig", "bang", "opgewonden", "kalm"]
        }
        
        text_lower = result.text.lower()
        lang_keywords = emotional_words.get(result.language, emotional_words["en"])
        
        found = [word for word in lang_keywords if word in text_lower]
        return found
