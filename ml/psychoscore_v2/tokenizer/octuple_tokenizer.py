"""
OctupleMIDI Tokenizer

Implements the 8-tuple compound token representation for MIDI.
This provides 75% efficiency gain over linear REMI tokenization.

Source: Protocol 02 - Representation Protocol

Each note is represented as an 8-element tuple:
    (Bar, Position, Program, Pitch, Duration, Velocity, TimeSig, Tempo)

Instead of 6-8 sequential tokens per note, we use 1 compound token.
"""

from dataclasses import dataclass
from typing import List, Tuple, Optional, Dict
from enum import IntEnum
import json


class OctupleVocab(IntEnum):
    """Vocabulary indices for each dimension."""
    PAD = 0
    BOS = 1  # Beginning of sequence
    EOS = 2  # End of sequence
    UNK = 3  # Unknown


@dataclass
class OctupleToken:
    """
    A single OctupleMIDI token representing one note event.
    
    All values are vocabulary indices, not raw MIDI values.
    """
    bar: int  # Bar number (0-255)
    position: int  # Position within bar (0-47 for 48 subdivisions)
    program: int  # MIDI program / instrument (0-127)
    pitch: int  # MIDI pitch (0-127)
    duration: int  # Duration bucket (0-63)
    velocity: int  # Velocity bucket (0-31)
    time_sig: int  # Time signature index (0-15)
    tempo: int  # Tempo bucket (0-63)
    
    def to_tuple(self) -> Tuple[int, ...]:
        """Convert to 8-element tuple."""
        return (
            self.bar, self.position, self.program, self.pitch,
            self.duration, self.velocity, self.time_sig, self.tempo
        )
    
    def to_list(self) -> List[int]:
        """Convert to list for JSON serialization."""
        return list(self.to_tuple())


class OctupleTokenizer:
    """
    Tokenizer that converts MIDI files to OctupleMIDI representation.
    
    Key Features:
    - 8 parallel embedding dimensions
    - 75% context efficiency vs REMI
    - Full orchestral support (128 programs)
    - Tempo/time signature aware
    
    Usage:
        tokenizer = OctupleTokenizer()
        tokens = tokenizer.tokenize_midi(midi_path)
        midi = tokenizer.detokenize(tokens)
    """
    
    # Vocabulary sizes for each dimension
    VOCAB_SIZES = {
        "bar": 256,  # 0-255 bars
        "position": 48,  # 48ths of a bar (supports 4/4, 3/4, 6/8)
        "program": 128,  # MIDI programs
        "pitch": 128,  # MIDI pitches
        "duration": 64,  # Duration buckets
        "velocity": 32,  # Velocity buckets
        "time_sig": 16,  # Time signature variants
        "tempo": 64,  # Tempo buckets
    }
    
    # Special tokens
    PAD_TOKEN = OctupleToken(0, 0, 0, 0, 0, 0, 0, 0)
    BOS_TOKEN = OctupleToken(1, 1, 1, 1, 1, 1, 1, 1)
    EOS_TOKEN = OctupleToken(2, 2, 2, 2, 2, 2, 2, 2)
    
    # Duration buckets (in ticks at 480 PPQ)
    DURATION_BUCKETS = [
        30, 60, 120, 180, 240, 360, 480, 720, 960, 1440, 1920, 2880, 3840
    ]
    
    # Tempo buckets (BPM)
    TEMPO_BUCKETS = list(range(40, 240, 4))  # 40-236 BPM in steps of 4
    
    def __init__(self, ticks_per_beat: int = 480):
        """
        Initialize the tokenizer.
        
        Args:
            ticks_per_beat: MIDI PPQ (pulses per quarter note)
        """
        self.ticks_per_beat = ticks_per_beat
        self.ticks_per_bar = ticks_per_beat * 4  # Assuming 4/4
    
    def _quantize_duration(self, duration_ticks: int) -> int:
        """Quantize duration to bucket index."""
        for i, bucket in enumerate(self.DURATION_BUCKETS):
            if duration_ticks <= bucket:
                return i
        return len(self.DURATION_BUCKETS) - 1
    
    def _quantize_velocity(self, velocity: int) -> int:
        """Quantize velocity (0-127) to bucket (0-31)."""
        return min(velocity // 4, 31)
    
    def _quantize_tempo(self, bpm: float) -> int:
        """Quantize tempo to bucket index."""
        for i, bucket in enumerate(self.TEMPO_BUCKETS):
            if bpm <= bucket:
                return i
        return len(self.TEMPO_BUCKETS) - 1
    
    def tokenize_midi(self, midi_path: str) -> List[OctupleToken]:
        """
        Tokenize a MIDI file to OctupleMIDI tokens.
        
        Args:
            midi_path: Path to MIDI file
            
        Returns:
            List of OctupleToken objects
        """
        try:
            import pretty_midi
        except ImportError:
            raise RuntimeError("pretty_midi not installed. Run: pip install pretty_midi")
        
        midi = pretty_midi.PrettyMIDI(midi_path)
        tokens = [self.BOS_TOKEN]
        
        # Get tempo
        tempos = midi.get_tempo_changes()
        default_tempo = tempos[1][0] if len(tempos[1]) > 0 else 120.0
        tempo_bucket = self._quantize_tempo(default_tempo)
        
        # Default time signature
        time_sig_bucket = 0  # 4/4
        
        # Collect all notes with their instrument
        all_notes = []
        for instrument in midi.instruments:
            if instrument.is_drum:
                program = 128  # Special drum program
            else:
                program = instrument.program
            
            for note in instrument.notes:
                all_notes.append((note.start, note, program))
        
        # Sort by start time
        all_notes.sort(key=lambda x: x[0])
        
        # Convert to tokens
        for start_time, note, program in all_notes:
            # Calculate bar and position
            bar = int(start_time * self.ticks_per_beat / self.ticks_per_bar)
            bar = min(bar, 255)  # Clamp to vocab size
            
            position_in_bar = (start_time * self.ticks_per_beat) % self.ticks_per_bar
            position = int((position_in_bar / self.ticks_per_bar) * 48)
            position = min(position, 47)
            
            # Duration
            duration_ticks = int((note.end - note.start) * self.ticks_per_beat)
            duration_bucket = self._quantize_duration(duration_ticks)
            
            # Velocity
            velocity_bucket = self._quantize_velocity(note.velocity)
            
            token = OctupleToken(
                bar=bar,
                position=position,
                program=min(program, 127),
                pitch=note.pitch,
                duration=duration_bucket,
                velocity=velocity_bucket,
                time_sig=time_sig_bucket,
                tempo=tempo_bucket
            )
            tokens.append(token)
        
        tokens.append(self.EOS_TOKEN)
        return tokens
    
    def detokenize(
        self,
        tokens: List[OctupleToken],
        output_path: Optional[str] = None
    ) -> "pretty_midi.PrettyMIDI":
        """
        Convert OctupleMIDI tokens back to MIDI.
        
        Args:
            tokens: List of OctupleToken objects
            output_path: Optional path to save MIDI file
            
        Returns:
            PrettyMIDI object
        """
        try:
            import pretty_midi
        except ImportError:
            raise RuntimeError("pretty_midi not installed")
        
        midi = pretty_midi.PrettyMIDI(initial_tempo=120.0)
        
        # Group notes by program
        programs: Dict[int, List] = {}
        
        for token in tokens:
            # Skip special tokens
            if token.bar <= 2 and token.position <= 2:
                continue
            
            if token.program not in programs:
                programs[token.program] = []
            
            # Calculate timing
            bar_start = token.bar * (self.ticks_per_bar / self.ticks_per_beat)
            position_offset = (token.position / 48) * (self.ticks_per_bar / self.ticks_per_beat)
            start_time = bar_start + position_offset
            
            # Duration (reverse quantization)
            if token.duration < len(self.DURATION_BUCKETS):
                duration_ticks = self.DURATION_BUCKETS[token.duration]
            else:
                duration_ticks = self.DURATION_BUCKETS[-1]
            duration_sec = duration_ticks / self.ticks_per_beat
            
            # Velocity
            velocity = min(token.velocity * 4 + 2, 127)
            
            note = pretty_midi.Note(
                velocity=velocity,
                pitch=token.pitch,
                start=start_time,
                end=start_time + duration_sec
            )
            programs[token.program].append(note)
        
        # Create instruments
        for program, notes in programs.items():
            instrument = pretty_midi.Instrument(program=min(program, 127))
            instrument.notes = notes
            midi.instruments.append(instrument)
        
        if output_path:
            midi.write(output_path)
        
        return midi
    
    def to_tensor(self, tokens: List[OctupleToken]) -> "torch.Tensor":
        """
        Convert tokens to tensor of shape (seq_len, 8).
        
        Args:
            tokens: List of OctupleToken objects
            
        Returns:
            Long tensor of shape (seq_len, 8)
        """
        import torch
        
        data = [token.to_list() for token in tokens]
        return torch.tensor(data, dtype=torch.long)
    
    def from_tensor(self, tensor: "torch.Tensor") -> List[OctupleToken]:
        """
        Convert tensor back to OctupleToken list.
        
        Args:
            tensor: Tensor of shape (seq_len, 8)
            
        Returns:
            List of OctupleToken objects
        """
        tokens = []
        for row in tensor.tolist():
            tokens.append(OctupleToken(*row))
        return tokens
    
    def save_vocab(self, path: str) -> None:
        """Save vocabulary configuration to JSON."""
        config = {
            "vocab_sizes": self.VOCAB_SIZES,
            "ticks_per_beat": self.ticks_per_beat,
            "duration_buckets": self.DURATION_BUCKETS,
            "tempo_buckets": self.TEMPO_BUCKETS
        }
        with open(path, "w") as f:
            json.dump(config, f, indent=2)
    
    @classmethod
    def load_vocab(cls, path: str) -> "OctupleTokenizer":
        """Load tokenizer from vocabulary config."""
        with open(path, "r") as f:
            config = json.load(f)
        
        tokenizer = cls(ticks_per_beat=config.get("ticks_per_beat", 480))
        return tokenizer
