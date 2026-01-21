"""
MPN Prompt Builder for PSYCHOSCORE v2.

Translates psychometric profiles into detailed MusicGen text prompts
with specific instruments, styles, and timbres.

Based on:
- ProcessingWizard.tsx style presets
- psychometric_instrument_mapper.ts instruments
- mpn_reference_data.ts modes
"""

from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from enum import Enum


# ============================================================================
# INSTRUMENTS (from psychometric_instrument_mapper.ts)
# ============================================================================

class InstrumentFamily(Enum):
    STRINGS = "strings"
    BRASS = "brass"
    WOODWIND = "woodwind"
    KEYBOARD = "keyboard"
    PERCUSSION = "percussion"


@dataclass
class Instrument:
    name: str
    family: InstrumentFamily
    disc_weight: Dict[str, float]  # D, I, S, C weights
    register: str  # 'real', 'symbolic', 'imaginary'
    timbre_descriptor: str  # For text prompt


INSTRUMENTS = {
    # Strings (S - Steadiness, emotional foundation)
    "violin": Instrument("violin", InstrumentFamily.STRINGS, {"S": 0.9, "I": 0.3}, "imaginary", "soaring violin"),
    "viola": Instrument("viola", InstrumentFamily.STRINGS, {"S": 0.85, "C": 0.4}, "symbolic", "warm viola"),
    "cello": Instrument("cello", InstrumentFamily.STRINGS, {"S": 0.95, "D": 0.2}, "real", "deep cello"),
    "contrabass": Instrument("contrabass", InstrumentFamily.STRINGS, {"S": 0.8, "C": 0.5}, "real", "rumbling double bass"),
    "tremolo_strings": Instrument("tremolo_strings", InstrumentFamily.STRINGS, {"S": 0.7, "D": 0.5}, "imaginary", "trembling strings"),
    "pizzicato_strings": Instrument("pizzicato_strings", InstrumentFamily.STRINGS, {"I": 0.6, "C": 0.4}, "symbolic", "plucked strings"),
    "harp": Instrument("harp", InstrumentFamily.STRINGS, {"C": 0.8, "I": 0.5}, "imaginary", "ethereal harp"),
    
    # Brass (D - Dominance, commanding presence)
    "trumpet": Instrument("trumpet", InstrumentFamily.BRASS, {"D": 0.95, "I": 0.3}, "symbolic", "bright trumpet"),
    "trombone": Instrument("trombone", InstrumentFamily.BRASS, {"D": 0.9, "S": 0.2}, "real", "powerful trombone"),
    "french_horn": Instrument("french_horn", InstrumentFamily.BRASS, {"D": 0.8, "S": 0.4}, "imaginary", "noble french horn"),
    "tuba": Instrument("tuba", InstrumentFamily.BRASS, {"D": 0.85, "C": 0.3}, "real", "deep tuba"),
    
    # Woodwinds (I - Influence, expressive melodies)
    "flute": Instrument("flute", InstrumentFamily.WOODWIND, {"I": 0.95, "S": 0.2}, "imaginary", "airy flute"),
    "piccolo": Instrument("piccolo", InstrumentFamily.WOODWIND, {"I": 0.9, "D": 0.3}, "imaginary", "piercing piccolo"),
    "clarinet": Instrument("clarinet", InstrumentFamily.WOODWIND, {"I": 0.9, "C": 0.3}, "symbolic", "warm clarinet"),
    "oboe": Instrument("oboe", InstrumentFamily.WOODWIND, {"I": 0.85, "C": 0.4}, "symbolic", "plaintive oboe"),
    "english_horn": Instrument("english_horn", InstrumentFamily.WOODWIND, {"I": 0.8, "S": 0.4}, "real", "melancholic english horn"),
    "bassoon": Instrument("bassoon", InstrumentFamily.WOODWIND, {"I": 0.7, "S": 0.5}, "real", "dark bassoon"),
    
    # Keyboard (C - Conscientiousness, precision)
    "piano": Instrument("piano", InstrumentFamily.KEYBOARD, {"C": 0.95, "I": 0.2}, "symbolic", "expressive piano"),
    "harpsichord": Instrument("harpsichord", InstrumentFamily.KEYBOARD, {"C": 0.9, "D": 0.3}, "symbolic", "baroque harpsichord"),
    "celesta": Instrument("celesta", InstrumentFamily.KEYBOARD, {"C": 0.85, "I": 0.4}, "imaginary", "magical celesta"),
    
    # Pitched Percussion
    "timpani": Instrument("timpani", InstrumentFamily.PERCUSSION, {"D": 0.9, "S": 0.3}, "real", "thundering timpani"),
    "glockenspiel": Instrument("glockenspiel", InstrumentFamily.PERCUSSION, {"I": 0.7, "C": 0.5}, "imaginary", "sparkling glockenspiel"),
    "vibraphone": Instrument("vibraphone", InstrumentFamily.PERCUSSION, {"I": 0.8, "S": 0.4}, "imaginary", "shimmering vibraphone"),
    "marimba": Instrument("marimba", InstrumentFamily.PERCUSSION, {"I": 0.75, "S": 0.5}, "real", "warm marimba"),
}


# ============================================================================
# STYLES (from ProcessingWizard.tsx FALLBACK_STYLES)
# ============================================================================

@dataclass
class StylePreset:
    id: str
    name: str
    description: str
    orchestration_mode: str
    rhythm_descriptor: str
    harmony_descriptor: str
    texture_descriptor: str


STYLE_PRESETS = {
    "orchestral": StylePreset(
        id="orchestral",
        name="Full Orchestra",
        description="Grand, sweeping textures with functional harmony and dramatic dynamic range",
        orchestration_mode="FULL_ORCHESTRA",
        rhythm_descriptor="flowing, varied rhythms",
        harmony_descriptor="rich functional harmony",
        texture_descriptor="dense orchestral texture"
    ),
    "dark_ambient": StylePreset(
        id="dark_ambient",
        name="Dark Ambient",
        description="Atmospheric drones with sparse, haunting melodies",
        orchestration_mode="AMBIENT_PAD",
        rhythm_descriptor="slow, atmospheric pulsing",
        harmony_descriptor="dark, dissonant clusters",
        texture_descriptor="sparse, suspended textures"
    ),
    "jazz_noir": StylePreset(
        id="jazz_noir",
        name="Jazz Noir",
        description="Smoke-filled darkness with muted brass and walking bass",
        orchestration_mode="BRASS_ENSEMBLE",
        rhythm_descriptor="swing rhythms, syncopated",
        harmony_descriptor="extended jazz chords, diminished",
        texture_descriptor="smoky, intimate"
    ),
    "minimalist_void": StylePreset(
        id="minimalist_void",
        name="Minimalist Void",
        description="Extreme sparsity with sustained tones and vast silences",
        orchestration_mode="MINIMALIST_GLASS",
        rhythm_descriptor="glacial, sustained",
        harmony_descriptor="static, modal",
        texture_descriptor="extremely sparse"
    ),
    "romantic": StylePreset(
        id="romantic",
        name="Romantic",
        description="Lush, emotional strings with sweeping melodies",
        orchestration_mode="STRING_QUARTET",
        rhythm_descriptor="rubato, expressive",
        harmony_descriptor="chromatic, lush",
        texture_descriptor="warm, layered"
    ),
    "baroque": StylePreset(
        id="baroque",
        name="Baroque",
        description="Contrapuntal textures with harpsichord and period instruments",
        orchestration_mode="CHAMBER",
        rhythm_descriptor="steady, ornamental",
        harmony_descriptor="functional, contrapuntal",
        texture_descriptor="polyphonic, clear"
    ),
}


# ============================================================================
# MODES (from mpn_reference_data.ts)
# ============================================================================

MUSICAL_MODES = {
    "ionian": {"brightness": 1.0, "descriptor": "bright, major, uplifting"},
    "dorian": {"brightness": 0.7, "descriptor": "minor with raised 6th, jazzy"},
    "phrygian": {"brightness": 0.3, "descriptor": "dark, Spanish, exotic"},
    "lydian": {"brightness": 0.9, "descriptor": "dreamy, floating, augmented 4th"},
    "mixolydian": {"brightness": 0.8, "descriptor": "dominant, bluesy"},
    "aeolian": {"brightness": 0.4, "descriptor": "natural minor, melancholic"},
    "locrian": {"brightness": 0.1, "descriptor": "unstable, diminished, dark"},
}


# ============================================================================
# PROMPT BUILDER
# ============================================================================

class MPNPromptBuilder:
    """
    Builds MusicGen text prompts from psychometric profiles.
    
    Translates the 57D psychometric space into natural language
    descriptions that MusicGen can understand.
    """
    
    def __init__(self):
        self.instruments = INSTRUMENTS
        self.styles = STYLE_PRESETS
        self.modes = MUSICAL_MODES
    
    def select_instruments(
        self,
        disc: Dict[str, float],
        rsi: Dict[str, float],
        trauma: float,
        entropy: float,
    ) -> List[str]:
        """
        Select instruments based on psychometric profile.
        
        Returns list of instrument names suitable for prompt.
        """
        # Determine dominant DISC trait
        dominant_disc = max(disc, key=disc.get)
        
        # Determine dominant RSI register
        dominant_rsi = max(rsi, key=rsi.get)
        
        selected = []
        
        # Melody instrument (based on RSI)
        if dominant_rsi == "real":
            selected.append("cello" if trauma > 0.5 else "clarinet")
        elif dominant_rsi == "imaginary":
            selected.append("flute" if trauma < 0.5 else "english_horn")
        else:  # symbolic
            selected.append("violin" if trauma < 0.5 else "piano")
        
        # Harmony instrument (based on trauma)
        if trauma > 0.7:
            selected.append("trombone" if dominant_disc == "D" else "tremolo_strings")
        elif trauma > 0.4:
            selected.append("french_horn")
        else:
            selected.append("harp" if dominant_rsi == "imaginary" else "viola")
        
        # Bass instrument
        if trauma > 0.6:
            selected.append("tuba" if dominant_disc == "D" else "contrabass")
        else:
            selected.append("cello" if "cello" not in selected else "contrabass")
        
        # Extra color (based on entropy)
        if entropy > 0.6:
            selected.append("timpani" if trauma > 0.5 else "vibraphone")
        
        return selected
    
    def select_style(
        self,
        trauma: float,
        entropy: float,
        disc: Dict[str, float],
    ) -> StylePreset:
        """
        Select style preset based on psychometric profile.
        """
        # High trauma + high entropy → dark ambient
        if trauma > 0.7 and entropy > 0.6:
            return self.styles["dark_ambient"]
        
        # High trauma + low entropy → minimalist
        if trauma > 0.7 and entropy < 0.4:
            return self.styles["minimalist_void"]
        
        # High Influence + moderate trauma → jazz noir
        if disc.get("I", 0) > 0.7 and trauma > 0.4:
            return self.styles["jazz_noir"]
        
        # Low trauma, balanced → romantic
        if trauma < 0.4:
            return self.styles["romantic"]
        
        # Default → orchestral
        return self.styles["orchestral"]
    
    def select_mode(
        self,
        trauma: float,
        entropy: float,
    ) -> Tuple[str, Dict]:
        """
        Select musical mode based on psychometric profile.
        """
        if trauma > 0.8:
            return "locrian", self.modes["locrian"]
        elif trauma > 0.6:
            return "phrygian", self.modes["phrygian"]
        elif trauma > 0.4:
            return "aeolian", self.modes["aeolian"]
        elif entropy > 0.7:
            return "lydian", self.modes["lydian"]
        elif entropy > 0.5:
            return "dorian", self.modes["dorian"]
        else:
            return "ionian", self.modes["ionian"]
    
    def build_prompt(
        self,
        profile: Dict,
        duration: float = 30.0,
    ) -> str:
        """
        Build complete MusicGen prompt from psychometric profile.
        
        Args:
            profile: Dict with disc, ocean, rsi, trauma, entropy, etc.
            duration: Target duration in seconds.
            
        Returns:
            Natural language prompt for MusicGen.
        """
        # Extract values with defaults
        disc = profile.get("disc", {"D": 0.5, "I": 0.5, "S": 0.5, "C": 0.5})
        rsi = profile.get("rsi", {"real": 0.33, "symbolic": 0.34, "imaginary": 0.33})
        trauma = profile.get("trauma", 0.3)
        entropy = profile.get("entropy", 0.3)
        
        # Select components
        instruments = self.select_instruments(disc, rsi, trauma, entropy)
        style = self.select_style(trauma, entropy, disc)
        mode_name, mode_data = self.select_mode(trauma, entropy)
        
        # Build instrument string
        instrument_names = [self.instruments[i].timbre_descriptor for i in instruments if i in self.instruments]
        instrument_str = ", ".join(instrument_names)
        
        # Build emotional tone
        if trauma > 0.7:
            emotion = "dark, intense, dramatic, anguished"
        elif trauma > 0.5:
            emotion = "melancholic, emotional, bittersweet"
        elif trauma > 0.3:
            emotion = "contemplative, nuanced"
        else:
            emotion = "serene, peaceful, luminous"
        
        # Build complexity descriptor
        if entropy > 0.7:
            complexity = "complex, chaotic, unpredictable"
        elif entropy > 0.5:
            complexity = "moderately complex, varied"
        else:
            complexity = "simple, structured, clear"
        
        # Assemble prompt
        prompt_parts = [
            f"{style.description}.",
            f"Featuring {instrument_str}.",
            f"{emotion.capitalize()} mood.",
            f"{mode_data['descriptor'].capitalize()} tonality.",
            f"{complexity.capitalize()} arrangement.",
            f"{style.rhythm_descriptor.capitalize()}.",
        ]
        
        return " ".join(prompt_parts)
    
    def profile_to_training_text(self, profile: Dict) -> str:
        """
        Convert profile to training text for silver labeling.
        
        This is a more concise format for training data.
        """
        trauma = profile.get("trauma", 0.3)
        entropy = profile.get("entropy", 0.3)
        rsi = profile.get("rsi", {})
        
        dominant_rsi = max(rsi, key=rsi.get) if rsi else "symbolic"
        
        parts = []
        
        # Trauma level
        if trauma > 0.7:
            parts.append("high_trauma")
        elif trauma > 0.4:
            parts.append("moderate_trauma")
        else:
            parts.append("low_trauma")
        
        # Entropy level
        if entropy > 0.7:
            parts.append("chaotic")
        elif entropy > 0.4:
            parts.append("varied")
        else:
            parts.append("structured")
        
        # RSI register
        parts.append(f"{dominant_rsi}_register")
        
        return "_".join(parts)


# ============================================================================
# SINGLETON
# ============================================================================

_prompt_builder: Optional[MPNPromptBuilder] = None


def get_prompt_builder() -> MPNPromptBuilder:
    """Get or create prompt builder singleton."""
    global _prompt_builder
    if _prompt_builder is None:
        _prompt_builder = MPNPromptBuilder()
    return _prompt_builder


# ============================================================================
# CONVENIENCE FUNCTIONS
# ============================================================================

def build_musicgen_prompt(profile: Dict) -> str:
    """Build MusicGen prompt from psychometric profile."""
    return get_prompt_builder().build_prompt(profile)


def get_all_instruments() -> List[str]:
    """Get list of all available instruments."""
    return list(INSTRUMENTS.keys())


def get_all_styles() -> List[str]:
    """Get list of all available styles."""
    return list(STYLE_PRESETS.keys())


def get_all_modes() -> List[str]:
    """Get list of all available modes."""
    return list(MUSICAL_MODES.keys())
