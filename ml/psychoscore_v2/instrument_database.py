"""
Comprehensive Instrument Database for PSYCHOSCORE v3.

Provides:
- Full 128 GM instrument mapping with psychometric profiles
- Genre presets (Orchestral, Jazz, Rock, Electronic, Solo, Chamber)
- Voice types with emotional characteristics
- Psychometric-to-instrument matching algorithms

Usage:
    from instrument_database import InstrumentDatabase, GenrePreset
    
    db = InstrumentDatabase()
    instruments = db.select_for_profile(trauma=0.7, entropy=0.4, genre="jazz")
"""

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple
from enum import Enum
import random


# ============================================================================
# ENUMS AND DATA CLASSES
# ============================================================================

class InstrumentFamily(Enum):
    PIANO = "piano"
    CHROMATIC_PERCUSSION = "chromatic_percussion"
    ORGAN = "organ"
    GUITAR = "guitar"
    BASS = "bass"
    STRINGS = "strings"
    ENSEMBLE = "ensemble"
    BRASS = "brass"
    REED = "reed"
    PIPE = "pipe"
    SYNTH_LEAD = "synth_lead"
    SYNTH_PAD = "synth_pad"
    SYNTH_EFFECTS = "synth_effects"
    ETHNIC = "ethnic"
    PERCUSSIVE = "percussive"
    SOUND_EFFECTS = "sound_effects"


class Genre(Enum):
    ORCHESTRAL = "orchestral"
    JAZZ = "jazz"
    ROCK = "rock"
    ELECTRONIC = "electronic"
    SOLO = "solo"
    CHAMBER = "chamber"
    CINEMATIC = "cinematic"
    AMBIENT = "ambient"


@dataclass
class InstrumentProfile:
    """Psychometric profile for an instrument."""
    gm_number: int
    name: str
    family: InstrumentFamily
    # Psychometric affinities (0-1)
    trauma_affinity: Tuple[float, float]  # (min, max) trauma range
    entropy_affinity: Tuple[float, float]  # (min, max) entropy range
    rsi_affinity: str  # "real", "symbolic", "imaginary"
    disc_affinity: str  # "D", "I", "S", "C"
    dark_triad_threshold: float  # Above this, instrument gains "dark" quality
    # Musical characteristics
    register: str  # "bass", "tenor", "alto", "soprano"
    dynamics_range: str  # "narrow", "medium", "wide"
    articulations: List[str] = field(default_factory=list)
    genres: List[Genre] = field(default_factory=list)


@dataclass
class VoiceProfile:
    """Vocal characteristics for TTS/singing synthesis."""
    name: str
    type: str  # "soprano", "alto", "tenor", "bass", "narrator"
    gender: str
    age_range: Tuple[int, int]
    trauma_affinity: Tuple[float, float]
    emotional_range: List[str]
    languages: List[str] = field(default_factory=list)


# ============================================================================
# FULL 128 GM INSTRUMENT DATABASE
# ============================================================================

GM_INSTRUMENTS: Dict[int, InstrumentProfile] = {
    # === PIANO (0-7) ===
    0: InstrumentProfile(0, "Acoustic Grand Piano", InstrumentFamily.PIANO,
        (0.0, 1.0), (0.0, 0.8), "symbolic", "C", 0.4, "wide", "wide",
        ["legato", "staccato", "pedal"], [Genre.ORCHESTRAL, Genre.JAZZ, Genre.SOLO, Genre.CINEMATIC]),
    1: InstrumentProfile(1, "Bright Acoustic Piano", InstrumentFamily.PIANO,
        (0.0, 0.5), (0.0, 0.6), "symbolic", "I", 0.3, "wide", "wide",
        ["staccato", "bright"], [Genre.JAZZ, Genre.SOLO]),
    2: InstrumentProfile(2, "Electric Grand Piano", InstrumentFamily.PIANO,
        (0.2, 0.6), (0.3, 0.7), "symbolic", "I", 0.4, "wide", "medium",
        ["sustain"], [Genre.JAZZ, Genre.ROCK]),
    3: InstrumentProfile(3, "Honky-tonk Piano", InstrumentFamily.PIANO,
        (0.1, 0.4), (0.4, 0.8), "real", "I", 0.2, "wide", "medium",
        ["detuned"], [Genre.JAZZ]),
    4: InstrumentProfile(4, "Electric Piano 1", InstrumentFamily.PIANO,
        (0.2, 0.5), (0.2, 0.6), "imaginary", "I", 0.3, "wide", "medium",
        ["tremolo"], [Genre.JAZZ, Genre.ELECTRONIC]),
    5: InstrumentProfile(5, "Electric Piano 2", InstrumentFamily.PIANO,
        (0.3, 0.6), (0.3, 0.7), "imaginary", "S", 0.4, "wide", "medium",
        ["chorus"], [Genre.JAZZ, Genre.ELECTRONIC]),
    6: InstrumentProfile(6, "Harpsichord", InstrumentFamily.PIANO,
        (0.3, 0.7), (0.2, 0.5), "symbolic", "C", 0.5, "wide", "narrow",
        ["plucked"], [Genre.ORCHESTRAL, Genre.CHAMBER]),
    7: InstrumentProfile(7, "Clavinet", InstrumentFamily.PIANO,
        (0.2, 0.5), (0.5, 0.8), "real", "D", 0.3, "wide", "medium",
        ["funky"], [Genre.ROCK, Genre.JAZZ]),
    
    # === CHROMATIC PERCUSSION (8-15) ===
    8: InstrumentProfile(8, "Celesta", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.0, 0.4), (0.1, 0.5), "imaginary", "S", 0.2, "soprano", "narrow",
        ["ethereal"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    9: InstrumentProfile(9, "Glockenspiel", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.0, 0.3), (0.2, 0.5), "imaginary", "I", 0.2, "soprano", "narrow",
        ["bright", "bell"], [Genre.ORCHESTRAL]),
    10: InstrumentProfile(10, "Music Box", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.3, 0.7), (0.0, 0.3), "imaginary", "S", 0.5, "soprano", "narrow",
        ["delicate"], [Genre.CINEMATIC, Genre.AMBIENT]),
    11: InstrumentProfile(11, "Vibraphone", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.2, 0.5), (0.2, 0.5), "imaginary", "I", 0.3, "alto", "medium",
        ["tremolo", "smooth"], [Genre.JAZZ, Genre.ORCHESTRAL]),
    12: InstrumentProfile(12, "Marimba", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.1, 0.4), (0.3, 0.6), "real", "I", 0.3, "tenor", "medium",
        ["warm", "wooden"], [Genre.ORCHESTRAL, Genre.JAZZ]),
    13: InstrumentProfile(13, "Xylophone", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.2, 0.5), (0.4, 0.7), "real", "D", 0.3, "soprano", "narrow",
        ["percussive", "bright"], [Genre.ORCHESTRAL]),
    14: InstrumentProfile(14, "Tubular Bells", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.4, 0.8), (0.1, 0.4), "symbolic", "S", 0.6, "tenor", "narrow",
        ["resonant", "solemn"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    15: InstrumentProfile(15, "Dulcimer", InstrumentFamily.CHROMATIC_PERCUSSION,
        (0.2, 0.5), (0.2, 0.5), "imaginary", "S", 0.3, "alto", "medium",
        ["ethereal", "folk"], [Genre.AMBIENT, Genre.CHAMBER]),
    
    # === ORGAN (16-23) ===
    16: InstrumentProfile(16, "Drawbar Organ", InstrumentFamily.ORGAN,
        (0.2, 0.5), (0.3, 0.6), "symbolic", "I", 0.3, "wide", "wide",
        ["sustained"], [Genre.JAZZ, Genre.ROCK]),
    17: InstrumentProfile(17, "Percussive Organ", InstrumentFamily.ORGAN,
        (0.2, 0.5), (0.4, 0.7), "real", "D", 0.3, "wide", "medium",
        ["percussive"], [Genre.ROCK, Genre.JAZZ]),
    18: InstrumentProfile(18, "Rock Organ", InstrumentFamily.ORGAN,
        (0.3, 0.6), (0.5, 0.8), "real", "D", 0.4, "wide", "wide",
        ["distorted", "powerful"], [Genre.ROCK]),
    19: InstrumentProfile(19, "Church Organ", InstrumentFamily.ORGAN,
        (0.4, 0.9), (0.1, 0.4), "symbolic", "S", 0.6, "wide", "wide",
        ["majestic", "solemn"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    20: InstrumentProfile(20, "Reed Organ", InstrumentFamily.ORGAN,
        (0.3, 0.6), (0.2, 0.5), "symbolic", "S", 0.4, "wide", "medium",
        ["vintage"], [Genre.CHAMBER]),
    21: InstrumentProfile(21, "Accordion", InstrumentFamily.ORGAN,
        (0.2, 0.5), (0.3, 0.6), "real", "I", 0.3, "wide", "medium",
        ["expressive", "folk"], [Genre.CHAMBER, Genre.JAZZ]),
    22: InstrumentProfile(22, "Harmonica", InstrumentFamily.ORGAN,
        (0.3, 0.7), (0.3, 0.7), "real", "I", 0.4, "alto", "medium",
        ["bluesy", "expressive"], [Genre.JAZZ, Genre.ROCK]),
    23: InstrumentProfile(23, "Tango Accordion", InstrumentFamily.ORGAN,
        (0.4, 0.7), (0.4, 0.7), "real", "D", 0.5, "wide", "wide",
        ["passionate"], [Genre.CHAMBER]),
    
    # === GUITAR (24-31) ===
    24: InstrumentProfile(24, "Acoustic Guitar (nylon)", InstrumentFamily.GUITAR,
        (0.1, 0.5), (0.1, 0.5), "symbolic", "S", 0.3, "tenor", "medium",
        ["fingerpicked", "warm"], [Genre.CHAMBER, Genre.SOLO, Genre.JAZZ]),
    25: InstrumentProfile(25, "Acoustic Guitar (steel)", InstrumentFamily.GUITAR,
        (0.2, 0.5), (0.2, 0.6), "real", "I", 0.3, "tenor", "medium",
        ["strummed", "bright"], [Genre.ROCK, Genre.JAZZ]),
    26: InstrumentProfile(26, "Electric Guitar (jazz)", InstrumentFamily.GUITAR,
        (0.2, 0.5), (0.2, 0.5), "symbolic", "I", 0.3, "tenor", "medium",
        ["smooth", "clean"], [Genre.JAZZ]),
    27: InstrumentProfile(27, "Electric Guitar (clean)", InstrumentFamily.GUITAR,
        (0.1, 0.4), (0.2, 0.5), "symbolic", "S", 0.3, "tenor", "medium",
        ["clean", "chorus"], [Genre.ROCK, Genre.JAZZ]),
    28: InstrumentProfile(28, "Electric Guitar (muted)", InstrumentFamily.GUITAR,
        (0.3, 0.6), (0.4, 0.7), "real", "D", 0.4, "tenor", "narrow",
        ["muted", "rhythmic"], [Genre.ROCK]),
    29: InstrumentProfile(29, "Overdriven Guitar", InstrumentFamily.GUITAR,
        (0.4, 0.7), (0.5, 0.8), "real", "D", 0.5, "tenor", "wide",
        ["crunchy", "powerful"], [Genre.ROCK]),
    30: InstrumentProfile(30, "Distortion Guitar", InstrumentFamily.GUITAR,
        (0.5, 0.9), (0.6, 0.9), "real", "D", 0.7, "tenor", "wide",
        ["heavy", "aggressive"], [Genre.ROCK]),
    31: InstrumentProfile(31, "Guitar Harmonics", InstrumentFamily.GUITAR,
        (0.2, 0.5), (0.2, 0.5), "imaginary", "S", 0.3, "soprano", "narrow",
        ["ethereal", "bell-like"], [Genre.AMBIENT, Genre.ROCK]),
    
    # === BASS (32-39) ===
    32: InstrumentProfile(32, "Acoustic Bass", InstrumentFamily.BASS,
        (0.3, 0.6), (0.2, 0.5), "real", "S", 0.4, "bass", "medium",
        ["warm", "woody"], [Genre.JAZZ, Genre.ORCHESTRAL]),
    33: InstrumentProfile(33, "Electric Bass (finger)", InstrumentFamily.BASS,
        (0.2, 0.5), (0.3, 0.6), "real", "S", 0.3, "bass", "medium",
        ["smooth", "groovy"], [Genre.JAZZ, Genre.ROCK]),
    34: InstrumentProfile(34, "Electric Bass (pick)", InstrumentFamily.BASS,
        (0.3, 0.6), (0.4, 0.7), "real", "D", 0.4, "bass", "medium",
        ["punchy", "bright"], [Genre.ROCK]),
    35: InstrumentProfile(35, "Fretless Bass", InstrumentFamily.BASS,
        (0.3, 0.6), (0.2, 0.5), "symbolic", "S", 0.4, "bass", "medium",
        ["smooth", "expressive"], [Genre.JAZZ]),
    36: InstrumentProfile(36, "Slap Bass 1", InstrumentFamily.BASS,
        (0.2, 0.5), (0.5, 0.8), "real", "D", 0.3, "bass", "wide",
        ["funky", "percussive"], [Genre.JAZZ, Genre.ROCK]),
    37: InstrumentProfile(37, "Slap Bass 2", InstrumentFamily.BASS,
        (0.2, 0.5), (0.5, 0.8), "real", "D", 0.3, "bass", "wide",
        ["bright", "funky"], [Genre.JAZZ, Genre.ROCK]),
    38: InstrumentProfile(38, "Synth Bass 1", InstrumentFamily.BASS,
        (0.3, 0.6), (0.5, 0.8), "imaginary", "D", 0.5, "bass", "wide",
        ["electronic", "punchy"], [Genre.ELECTRONIC, Genre.ROCK]),
    39: InstrumentProfile(39, "Synth Bass 2", InstrumentFamily.BASS,
        (0.4, 0.7), (0.5, 0.9), "imaginary", "D", 0.6, "bass", "wide",
        ["deep", "resonant"], [Genre.ELECTRONIC]),
    
    # === STRINGS (40-47) ===
    40: InstrumentProfile(40, "Violin", InstrumentFamily.STRINGS,
        (0.3, 0.8), (0.2, 0.6), "symbolic", "I", 0.5, "soprano", "wide",
        ["legato", "tremolo", "pizzicato", "spiccato"], [Genre.ORCHESTRAL, Genre.CHAMBER, Genre.CINEMATIC]),
    41: InstrumentProfile(41, "Viola", InstrumentFamily.STRINGS,
        (0.4, 0.8), (0.2, 0.5), "symbolic", "S", 0.5, "alto", "wide",
        ["legato", "warm"], [Genre.ORCHESTRAL, Genre.CHAMBER]),
    42: InstrumentProfile(42, "Cello", InstrumentFamily.STRINGS,
        (0.4, 0.9), (0.2, 0.5), "real", "S", 0.6, "tenor", "wide",
        ["legato", "espressivo", "pizzicato"], [Genre.ORCHESTRAL, Genre.CHAMBER, Genre.CINEMATIC]),
    43: InstrumentProfile(43, "Contrabass", InstrumentFamily.STRINGS,
        (0.5, 0.9), (0.1, 0.4), "real", "S", 0.6, "bass", "medium",
        ["arco", "pizzicato"], [Genre.ORCHESTRAL, Genre.JAZZ]),
    44: InstrumentProfile(44, "Tremolo Strings", InstrumentFamily.STRINGS,
        (0.5, 0.9), (0.4, 0.7), "symbolic", "S", 0.7, "wide", "medium",
        ["tremolo", "tense"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    45: InstrumentProfile(45, "Pizzicato Strings", InstrumentFamily.STRINGS,
        (0.2, 0.5), (0.3, 0.6), "real", "I", 0.3, "wide", "narrow",
        ["plucked", "playful"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    46: InstrumentProfile(46, "Orchestral Harp", InstrumentFamily.STRINGS,
        (0.2, 0.6), (0.1, 0.4), "imaginary", "S", 0.4, "wide", "medium",
        ["glissando", "arpeggiated"], [Genre.ORCHESTRAL, Genre.CINEMATIC, Genre.AMBIENT]),
    47: InstrumentProfile(47, "Timpani", InstrumentFamily.PERCUSSIVE,
        (0.5, 1.0), (0.3, 0.7), "real", "D", 0.7, "bass", "wide",
        ["roll", "accent"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    
    # === ENSEMBLE (48-55) ===
    48: InstrumentProfile(48, "String Ensemble 1", InstrumentFamily.ENSEMBLE,
        (0.3, 0.8), (0.2, 0.5), "symbolic", "S", 0.5, "wide", "wide",
        ["legato", "sustained"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    49: InstrumentProfile(49, "String Ensemble 2", InstrumentFamily.ENSEMBLE,
        (0.4, 0.9), (0.2, 0.5), "symbolic", "S", 0.6, "wide", "wide",
        ["slow attack"], [Genre.CINEMATIC, Genre.AMBIENT]),
    50: InstrumentProfile(50, "Synth Strings 1", InstrumentFamily.ENSEMBLE,
        (0.3, 0.6), (0.3, 0.6), "imaginary", "S", 0.4, "wide", "medium",
        ["pad", "lush"], [Genre.ELECTRONIC, Genre.AMBIENT]),
    51: InstrumentProfile(51, "Synth Strings 2", InstrumentFamily.ENSEMBLE,
        (0.4, 0.7), (0.3, 0.6), "imaginary", "S", 0.5, "wide", "medium",
        ["ethereal"], [Genre.ELECTRONIC, Genre.AMBIENT]),
    52: InstrumentProfile(52, "Choir Aahs", InstrumentFamily.ENSEMBLE,
        (0.3, 0.8), (0.2, 0.5), "imaginary", "S", 0.5, "wide", "wide",
        ["legato", "ethereal"], [Genre.ORCHESTRAL, Genre.CINEMATIC, Genre.AMBIENT]),
    53: InstrumentProfile(53, "Voice Oohs", InstrumentFamily.ENSEMBLE,
        (0.4, 0.8), (0.2, 0.4), "imaginary", "S", 0.6, "wide", "medium",
        ["soft", "mysterious"], [Genre.CINEMATIC, Genre.AMBIENT]),
    54: InstrumentProfile(54, "Synth Voice", InstrumentFamily.ENSEMBLE,
        (0.4, 0.7), (0.4, 0.7), "imaginary", "I", 0.5, "alto", "medium",
        ["synthetic", "ethereal"], [Genre.ELECTRONIC, Genre.AMBIENT]),
    55: InstrumentProfile(55, "Orchestra Hit", InstrumentFamily.ENSEMBLE,
        (0.5, 0.9), (0.6, 0.9), "real", "D", 0.7, "wide", "narrow",
        ["accent", "dramatic"], [Genre.CINEMATIC]),
    
    # === BRASS (56-63) ===
    56: InstrumentProfile(56, "Trumpet", InstrumentFamily.BRASS,
        (0.3, 0.7), (0.3, 0.7), "real", "D", 0.5, "soprano", "wide",
        ["staccato", "legato", "muted"], [Genre.ORCHESTRAL, Genre.JAZZ, Genre.CINEMATIC]),
    57: InstrumentProfile(57, "Trombone", InstrumentFamily.BRASS,
        (0.4, 0.8), (0.3, 0.6), "real", "D", 0.5, "tenor", "wide",
        ["glissando", "legato"], [Genre.ORCHESTRAL, Genre.JAZZ]),
    58: InstrumentProfile(58, "Tuba", InstrumentFamily.BRASS,
        (0.5, 0.9), (0.2, 0.5), "real", "S", 0.6, "bass", "medium",
        ["sustained", "marcato"], [Genre.ORCHESTRAL]),
    59: InstrumentProfile(59, "Muted Trumpet", InstrumentFamily.BRASS,
        (0.4, 0.7), (0.3, 0.6), "symbolic", "I", 0.5, "soprano", "medium",
        ["muted", "expressive"], [Genre.JAZZ]),
    60: InstrumentProfile(60, "French Horn", InstrumentFamily.BRASS,
        (0.4, 0.9), (0.2, 0.5), "symbolic", "S", 0.6, "tenor", "wide",
        ["legato", "stopped", "heroic"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    61: InstrumentProfile(61, "Brass Section", InstrumentFamily.BRASS,
        (0.4, 0.8), (0.4, 0.7), "real", "D", 0.6, "wide", "wide",
        ["stabs", "sustained"], [Genre.ORCHESTRAL, Genre.JAZZ, Genre.ROCK]),
    62: InstrumentProfile(62, "Synth Brass 1", InstrumentFamily.BRASS,
        (0.3, 0.6), (0.5, 0.8), "imaginary", "D", 0.4, "wide", "medium",
        ["bright", "punchy"], [Genre.ELECTRONIC, Genre.ROCK]),
    63: InstrumentProfile(63, "Synth Brass 2", InstrumentFamily.BRASS,
        (0.4, 0.7), (0.5, 0.8), "imaginary", "D", 0.5, "wide", "medium",
        ["soft", "warm"], [Genre.ELECTRONIC]),
    
    # === REED (64-71) ===
    64: InstrumentProfile(64, "Soprano Sax", InstrumentFamily.REED,
        (0.3, 0.6), (0.3, 0.7), "symbolic", "I", 0.4, "soprano", "wide",
        ["expressive", "bright"], [Genre.JAZZ]),
    65: InstrumentProfile(65, "Alto Sax", InstrumentFamily.REED,
        (0.3, 0.6), (0.3, 0.7), "symbolic", "I", 0.4, "alto", "wide",
        ["smooth", "expressive"], [Genre.JAZZ, Genre.ROCK]),
    66: InstrumentProfile(66, "Tenor Sax", InstrumentFamily.REED,
        (0.4, 0.7), (0.3, 0.6), "real", "I", 0.5, "tenor", "wide",
        ["warm", "bluesy"], [Genre.JAZZ]),
    67: InstrumentProfile(67, "Baritone Sax", InstrumentFamily.REED,
        (0.5, 0.8), (0.3, 0.6), "real", "S", 0.5, "bass", "medium",
        ["deep", "powerful"], [Genre.JAZZ, Genre.ROCK]),
    68: InstrumentProfile(68, "Oboe", InstrumentFamily.REED,
        (0.4, 0.8), (0.2, 0.5), "symbolic", "S", 0.5, "soprano", "medium",
        ["legato", "plaintive"], [Genre.ORCHESTRAL, Genre.CHAMBER]),
    69: InstrumentProfile(69, "English Horn", InstrumentFamily.REED,
        (0.5, 0.9), (0.2, 0.4), "symbolic", "S", 0.6, "alto", "medium",
        ["melancholic", "warm"], [Genre.ORCHESTRAL, Genre.CINEMATIC]),
    70: InstrumentProfile(70, "Bassoon", InstrumentFamily.REED,
        (0.4, 0.8), (0.2, 0.5), "real", "S", 0.5, "tenor", "medium",
        ["staccato", "legato"], [Genre.ORCHESTRAL, Genre.CHAMBER]),
    71: InstrumentProfile(71, "Clarinet", InstrumentFamily.REED,
        (0.3, 0.7), (0.2, 0.6), "symbolic", "I", 0.4, "wide", "wide",
        ["legato", "staccato", "glissando"], [Genre.ORCHESTRAL, Genre.JAZZ, Genre.CHAMBER]),
    
    # === PIPE (72-79) ===
    72: InstrumentProfile(72, "Piccolo", InstrumentFamily.PIPE,
        (0.2, 0.5), (0.4, 0.7), "imaginary", "I", 0.3, "soprano", "medium",
        ["bright", "piercing"], [Genre.ORCHESTRAL]),
    73: InstrumentProfile(73, "Flute", InstrumentFamily.PIPE,
        (0.1, 0.5), (0.2, 0.5), "imaginary", "I", 0.3, "soprano", "wide",
        ["legato", "breathy", "flutter"], [Genre.ORCHESTRAL, Genre.CHAMBER, Genre.JAZZ]),
    74: InstrumentProfile(74, "Recorder", InstrumentFamily.PIPE,
        (0.1, 0.4), (0.2, 0.5), "imaginary", "S", 0.3, "soprano", "narrow",
        ["gentle", "folk"], [Genre.CHAMBER]),
    75: InstrumentProfile(75, "Pan Flute", InstrumentFamily.PIPE,
        (0.2, 0.5), (0.1, 0.4), "imaginary", "S", 0.4, "soprano", "medium",
        ["ethereal", "folk"], [Genre.AMBIENT, Genre.CINEMATIC]),
    76: InstrumentProfile(76, "Blown Bottle", InstrumentFamily.PIPE,
        (0.3, 0.6), (0.2, 0.5), "imaginary", "S", 0.5, "soprano", "narrow",
        ["hollow", "airy"], [Genre.AMBIENT]),
    77: InstrumentProfile(77, "Shakuhachi", InstrumentFamily.PIPE,
        (0.5, 0.9), (0.1, 0.4), "imaginary", "S", 0.6, "tenor", "medium",
        ["meditative", "breathy"], [Genre.AMBIENT, Genre.CINEMATIC]),
    78: InstrumentProfile(78, "Whistle", InstrumentFamily.PIPE,
        (0.1, 0.4), (0.3, 0.6), "imaginary", "I", 0.2, "soprano", "narrow",
        ["folk", "bright"], [Genre.CHAMBER]),
    79: InstrumentProfile(79, "Ocarina", InstrumentFamily.PIPE,
        (0.3, 0.6), (0.1, 0.4), "imaginary", "S", 0.4, "soprano", "narrow",
        ["pure", "folk"], [Genre.AMBIENT]),
    
    # === SYNTH LEAD (80-87) ===
    80: InstrumentProfile(80, "Lead 1 (square)", InstrumentFamily.SYNTH_LEAD,
        (0.3, 0.6), (0.5, 0.8), "imaginary", "D", 0.4, "soprano", "medium",
        ["retro", "bright"], [Genre.ELECTRONIC]),
    81: InstrumentProfile(81, "Lead 2 (sawtooth)", InstrumentFamily.SYNTH_LEAD,
        (0.4, 0.7), (0.5, 0.8), "imaginary", "D", 0.5, "soprano", "wide",
        ["aggressive", "bright"], [Genre.ELECTRONIC, Genre.ROCK]),
    82: InstrumentProfile(82, "Lead 3 (calliope)", InstrumentFamily.SYNTH_LEAD,
        (0.2, 0.5), (0.4, 0.7), "imaginary", "I", 0.3, "soprano", "medium",
        ["carnival", "playful"], [Genre.ELECTRONIC]),
    83: InstrumentProfile(83, "Lead 4 (chiff)", InstrumentFamily.SYNTH_LEAD,
        (0.3, 0.6), (0.4, 0.7), "imaginary", "I", 0.4, "soprano", "medium",
        ["breathy", "light"], [Genre.ELECTRONIC]),
    84: InstrumentProfile(84, "Lead 5 (charang)", InstrumentFamily.SYNTH_LEAD,
        (0.4, 0.7), (0.5, 0.8), "real", "D", 0.5, "soprano", "wide",
        ["distorted", "aggressive"], [Genre.ELECTRONIC, Genre.ROCK]),
    85: InstrumentProfile(85, "Lead 6 (voice)", InstrumentFamily.SYNTH_LEAD,
        (0.4, 0.7), (0.3, 0.6), "imaginary", "S", 0.5, "soprano", "medium",
        ["vocal", "ethereal"], [Genre.ELECTRONIC, Genre.AMBIENT]),
    86: InstrumentProfile(86, "Lead 7 (fifths)", InstrumentFamily.SYNTH_LEAD,
        (0.3, 0.6), (0.4, 0.7), "symbolic", "S", 0.4, "wide", "medium",
        ["hollow", "power"], [Genre.ELECTRONIC, Genre.ROCK]),
    87: InstrumentProfile(87, "Lead 8 (bass + lead)", InstrumentFamily.SYNTH_LEAD,
        (0.4, 0.7), (0.5, 0.8), "real", "D", 0.5, "wide", "wide",
        ["thick", "powerful"], [Genre.ELECTRONIC, Genre.ROCK]),
    
    # === SYNTH PAD (88-95) ===
    88: InstrumentProfile(88, "Pad 1 (new age)", InstrumentFamily.SYNTH_PAD,
        (0.2, 0.5), (0.1, 0.4), "imaginary", "S", 0.3, "wide", "medium",
        ["soft", "warm"], [Genre.AMBIENT, Genre.CINEMATIC]),
    89: InstrumentProfile(89, "Pad 2 (warm)", InstrumentFamily.SYNTH_PAD,
        (0.3, 0.6), (0.2, 0.5), "imaginary", "S", 0.4, "wide", "medium",
        ["analog", "lush"], [Genre.AMBIENT, Genre.ELECTRONIC]),
    90: InstrumentProfile(90, "Pad 3 (polysynth)", InstrumentFamily.SYNTH_PAD,
        (0.3, 0.6), (0.4, 0.7), "imaginary", "I", 0.4, "wide", "medium",
        ["shimmering", "bright"], [Genre.ELECTRONIC]),
    91: InstrumentProfile(91, "Pad 4 (choir)", InstrumentFamily.SYNTH_PAD,
        (0.4, 0.8), (0.2, 0.5), "imaginary", "S", 0.5, "wide", "wide",
        ["vocal", "ethereal"], [Genre.AMBIENT, Genre.CINEMATIC]),
    92: InstrumentProfile(92, "Pad 5 (bowed)", InstrumentFamily.SYNTH_PAD,
        (0.5, 0.8), (0.2, 0.5), "symbolic", "S", 0.6, "wide", "medium",
        ["string-like", "slow"], [Genre.AMBIENT, Genre.CINEMATIC]),
    93: InstrumentProfile(93, "Pad 6 (metallic)", InstrumentFamily.SYNTH_PAD,
        (0.5, 0.8), (0.4, 0.7), "imaginary", "D", 0.6, "wide", "medium",
        ["cold", "industrial"], [Genre.ELECTRONIC]),
    94: InstrumentProfile(94, "Pad 7 (halo)", InstrumentFamily.SYNTH_PAD,
        (0.3, 0.6), (0.1, 0.4), "imaginary", "S", 0.4, "wide", "medium",
        ["angelic", "soft"], [Genre.AMBIENT, Genre.CINEMATIC]),
    95: InstrumentProfile(95, "Pad 8 (sweep)", InstrumentFamily.SYNTH_PAD,
        (0.4, 0.7), (0.5, 0.8), "imaginary", "I", 0.5, "wide", "wide",
        ["evolving", "dramatic"], [Genre.ELECTRONIC, Genre.CINEMATIC]),
    
    # === SYNTH EFFECTS (96-103) ===
    96: InstrumentProfile(96, "FX 1 (rain)", InstrumentFamily.SYNTH_EFFECTS,
        (0.4, 0.7), (0.3, 0.6), "imaginary", "S", 0.5, "wide", "narrow",
        ["atmospheric"], [Genre.AMBIENT]),
    97: InstrumentProfile(97, "FX 2 (soundtrack)", InstrumentFamily.SYNTH_EFFECTS,
        (0.5, 0.8), (0.4, 0.7), "imaginary", "S", 0.6, "wide", "medium",
        ["cinematic"], [Genre.CINEMATIC]),
    98: InstrumentProfile(98, "FX 3 (crystal)", InstrumentFamily.SYNTH_EFFECTS,
        (0.2, 0.5), (0.2, 0.5), "imaginary", "I", 0.3, "soprano", "narrow",
        ["sparkling"], [Genre.AMBIENT]),
    99: InstrumentProfile(99, "FX 4 (atmosphere)", InstrumentFamily.SYNTH_EFFECTS,
        (0.5, 0.9), (0.3, 0.6), "imaginary", "S", 0.6, "wide", "medium",
        ["dark", "ambient"], [Genre.AMBIENT, Genre.CINEMATIC]),
    100: InstrumentProfile(100, "FX 5 (brightness)", InstrumentFamily.SYNTH_EFFECTS,
        (0.1, 0.4), (0.3, 0.6), "imaginary", "I", 0.2, "soprano", "narrow",
        ["shimmering"], [Genre.AMBIENT]),
    101: InstrumentProfile(101, "FX 6 (goblins)", InstrumentFamily.SYNTH_EFFECTS,
        (0.6, 0.9), (0.5, 0.8), "imaginary", "D", 0.7, "wide", "medium",
        ["creepy", "unsettling"], [Genre.CINEMATIC]),
    102: InstrumentProfile(102, "FX 7 (echoes)", InstrumentFamily.SYNTH_EFFECTS,
        (0.4, 0.7), (0.4, 0.7), "imaginary", "S", 0.5, "wide", "medium",
        ["spacious"], [Genre.AMBIENT]),
    103: InstrumentProfile(103, "FX 8 (sci-fi)", InstrumentFamily.SYNTH_EFFECTS,
        (0.5, 0.8), (0.6, 0.9), "imaginary", "D", 0.6, "wide", "wide",
        ["futuristic"], [Genre.ELECTRONIC, Genre.CINEMATIC]),
    
    # === ETHNIC (104-111) ===
    104: InstrumentProfile(104, "Sitar", InstrumentFamily.ETHNIC,
        (0.4, 0.7), (0.3, 0.6), "imaginary", "S", 0.5, "wide", "medium",
        ["drone", "ornamental"], [Genre.AMBIENT]),
    105: InstrumentProfile(105, "Banjo", InstrumentFamily.ETHNIC,
        (0.1, 0.4), (0.4, 0.7), "real", "I", 0.2, "alto", "narrow",
        ["plucked", "bright"], [Genre.CHAMBER]),
    106: InstrumentProfile(106, "Shamisen", InstrumentFamily.ETHNIC,
        (0.4, 0.7), (0.4, 0.7), "real", "D", 0.5, "alto", "medium",
        ["percussive", "sharp"], [Genre.CHAMBER]),
    107: InstrumentProfile(107, "Koto", InstrumentFamily.ETHNIC,
        (0.3, 0.6), (0.2, 0.5), "imaginary", "S", 0.4, "alto", "medium",
        ["glissando", "delicate"], [Genre.AMBIENT, Genre.CHAMBER]),
    108: InstrumentProfile(108, "Kalimba", InstrumentFamily.ETHNIC,
        (0.1, 0.4), (0.2, 0.5), "imaginary", "I", 0.2, "soprano", "narrow",
        ["bell-like", "gentle"], [Genre.AMBIENT]),
    109: InstrumentProfile(109, "Bagpipe", InstrumentFamily.ETHNIC,
        (0.5, 0.8), (0.3, 0.6), "real", "D", 0.6, "wide", "narrow",
        ["drone", "powerful"], [Genre.CHAMBER]),
    110: InstrumentProfile(110, "Fiddle", InstrumentFamily.ETHNIC,
        (0.2, 0.5), (0.4, 0.7), "real", "I", 0.3, "soprano", "wide",
        ["folk", "lively"], [Genre.CHAMBER]),
    111: InstrumentProfile(111, "Shanai", InstrumentFamily.ETHNIC,
        (0.5, 0.8), (0.3, 0.6), "imaginary", "D", 0.6, "soprano", "medium",
        ["nasal", "exotic"], [Genre.AMBIENT]),
    
    # === PERCUSSIVE (112-119) ===
    112: InstrumentProfile(112, "Tinkle Bell", InstrumentFamily.PERCUSSIVE,
        (0.1, 0.4), (0.3, 0.6), "imaginary", "I", 0.2, "soprano", "narrow",
        ["delicate"], [Genre.AMBIENT]),
    113: InstrumentProfile(113, "Agogo", InstrumentFamily.PERCUSSIVE,
        (0.2, 0.5), (0.5, 0.8), "real", "D", 0.3, "soprano", "narrow",
        ["latin"], [Genre.JAZZ]),
    114: InstrumentProfile(114, "Steel Drums", InstrumentFamily.PERCUSSIVE,
        (0.1, 0.4), (0.5, 0.8), "real", "I", 0.2, "alto", "medium",
        ["tropical", "bright"], [Genre.JAZZ]),
    115: InstrumentProfile(115, "Woodblock", InstrumentFamily.PERCUSSIVE,
        (0.3, 0.6), (0.5, 0.8), "real", "D", 0.4, "soprano", "narrow",
        ["rhythmic"], [Genre.ORCHESTRAL]),
    116: InstrumentProfile(116, "Taiko Drum", InstrumentFamily.PERCUSSIVE,
        (0.6, 1.0), (0.5, 0.9), "real", "D", 0.8, "bass", "wide",
        ["powerful", "dramatic"], [Genre.CINEMATIC]),
    117: InstrumentProfile(117, "Melodic Tom", InstrumentFamily.PERCUSSIVE,
        (0.4, 0.7), (0.5, 0.8), "real", "D", 0.5, "tenor", "medium",
        ["tribal"], [Genre.ROCK, Genre.CINEMATIC]),
    118: InstrumentProfile(118, "Synth Drum", InstrumentFamily.PERCUSSIVE,
        (0.3, 0.6), (0.6, 0.9), "imaginary", "D", 0.4, "wide", "medium",
        ["electronic"], [Genre.ELECTRONIC]),
    119: InstrumentProfile(119, "Reverse Cymbal", InstrumentFamily.PERCUSSIVE,
        (0.5, 0.8), (0.5, 0.8), "imaginary", "D", 0.6, "soprano", "wide",
        ["transition", "build"], [Genre.CINEMATIC, Genre.ELECTRONIC]),
    
    # === SOUND EFFECTS (120-127) ===
    120: InstrumentProfile(120, "Guitar Fret Noise", InstrumentFamily.SOUND_EFFECTS,
        (0.2, 0.5), (0.3, 0.6), "real", "S", 0.3, "soprano", "narrow",
        ["texture"], [Genre.ROCK, Genre.JAZZ]),
    121: InstrumentProfile(121, "Breath Noise", InstrumentFamily.SOUND_EFFECTS,
        (0.4, 0.7), (0.2, 0.5), "real", "S", 0.4, "wide", "narrow",
        ["human", "intimate"], [Genre.AMBIENT]),
    122: InstrumentProfile(122, "Seashore", InstrumentFamily.SOUND_EFFECTS,
        (0.3, 0.6), (0.1, 0.3), "imaginary", "S", 0.4, "wide", "narrow",
        ["ambient", "nature"], [Genre.AMBIENT]),
    123: InstrumentProfile(123, "Bird Tweet", InstrumentFamily.SOUND_EFFECTS,
        (0.1, 0.4), (0.3, 0.6), "imaginary", "I", 0.2, "soprano", "narrow",
        ["nature"], [Genre.AMBIENT]),
    124: InstrumentProfile(124, "Telephone Ring", InstrumentFamily.SOUND_EFFECTS,
        (0.3, 0.6), (0.6, 0.9), "real", "D", 0.4, "soprano", "narrow",
        ["industrial"], [Genre.ELECTRONIC]),
    125: InstrumentProfile(125, "Helicopter", InstrumentFamily.SOUND_EFFECTS,
        (0.5, 0.8), (0.7, 1.0), "real", "D", 0.6, "wide", "medium",
        ["industrial", "dramatic"], [Genre.CINEMATIC]),
    126: InstrumentProfile(126, "Applause", InstrumentFamily.SOUND_EFFECTS,
        (0.1, 0.4), (0.5, 0.8), "real", "I", 0.2, "wide", "narrow",
        ["crowd"], [Genre.JAZZ]),
    127: InstrumentProfile(127, "Gunshot", InstrumentFamily.SOUND_EFFECTS,
        (0.7, 1.0), (0.8, 1.0), "real", "D", 0.9, "wide", "narrow",
        ["impact", "dramatic"], [Genre.CINEMATIC]),
}


# ============================================================================
# VOICE DATABASE
# ============================================================================

VOICE_PROFILES: List[VoiceProfile] = [
    # Female voices
    VoiceProfile("Soprano Soloist", "soprano", "female", (18, 40),
        (0.3, 0.8), ["ethereal", "powerful", "delicate", "dramatic"], ["en", "it", "de", "fr"]),
    VoiceProfile("Mezzo-Soprano", "mezzo", "female", (25, 50),
        (0.4, 0.8), ["warm", "rich", "dramatic", "expressive"], ["en", "it", "de", "fr"]),
    VoiceProfile("Alto Singer", "alto", "female", (25, 55),
        (0.5, 0.9), ["deep", "soulful", "melancholic", "grounded"], ["en", "it", "de", "fr"]),
    VoiceProfile("Female Pop", "alto", "female", (18, 35),
        (0.2, 0.6), ["contemporary", "bright", "emotional"], ["en"]),
    VoiceProfile("Female Jazz", "alto", "female", (25, 50),
        (0.3, 0.7), ["smoky", "intimate", "sophisticated"], ["en"]),
    
    # Male voices
    VoiceProfile("Tenor Soloist", "tenor", "male", (25, 50),
        (0.3, 0.8), ["heroic", "romantic", "powerful", "lyrical"], ["en", "it", "de", "fr"]),
    VoiceProfile("Baritone", "baritone", "male", (30, 55),
        (0.4, 0.8), ["warm", "authoritative", "rich", "dramatic"], ["en", "it", "de", "fr"]),
    VoiceProfile("Bass Singer", "bass", "male", (30, 60),
        (0.5, 0.9), ["deep", "powerful", "ominous", "grounding"], ["en", "it", "de", "ru"]),
    VoiceProfile("Male Pop", "tenor", "male", (18, 40),
        (0.2, 0.6), ["contemporary", "smooth", "emotional"], ["en"]),
    VoiceProfile("Male Rock", "baritone", "male", (20, 45),
        (0.4, 0.8), ["raw", "powerful", "gritty", "intense"], ["en"]),
    
    # Narrators
    VoiceProfile("Epic Narrator", "narrator", "male", (35, 60),
        (0.5, 0.9), ["dramatic", "authoritative", "cinematic"], ["en"]),
    VoiceProfile("Intimate Narrator", "narrator", "female", (25, 45),
        (0.3, 0.6), ["warm", "personal", "storytelling"], ["en"]),
    VoiceProfile("Documentary Voice", "narrator", "male", (30, 55),
        (0.2, 0.5), ["neutral", "informative", "calm"], ["en"]),
    
    # Choir types
    VoiceProfile("Children's Choir", "choir", "mixed", (8, 14),
        (0.1, 0.5), ["innocent", "pure", "angelic"], ["en", "la"]),
    VoiceProfile("Gospel Choir", "choir", "mixed", (20, 60),
        (0.3, 0.7), ["powerful", "spiritual", "joyful", "soulful"], ["en"]),
    VoiceProfile("Chamber Choir", "choir", "mixed", (20, 50),
        (0.4, 0.8), ["refined", "precise", "ethereal", "classical"], ["en", "la", "de"]),
]


# ============================================================================
# GENRE PRESETS
# ============================================================================

GENRE_PRESETS: Dict[Genre, Dict] = {
    Genre.ORCHESTRAL: {
        "name": "Full Orchestra",
        "instrument_families": [
            InstrumentFamily.STRINGS, InstrumentFamily.BRASS, 
            InstrumentFamily.REED, InstrumentFamily.PIPE,
            InstrumentFamily.CHROMATIC_PERCUSSION
        ],
        "typical_instruments": [40, 41, 42, 43, 47, 56, 57, 58, 60, 68, 70, 71, 73],
        "max_simultaneous": 12,
        "voice_types": ["soprano", "alto", "tenor", "bass", "choir"],
    },
    Genre.JAZZ: {
        "name": "Jazz Ensemble",
        "instrument_families": [
            InstrumentFamily.PIANO, InstrumentFamily.BASS,
            InstrumentFamily.REED, InstrumentFamily.BRASS
        ],
        "typical_instruments": [0, 32, 33, 56, 59, 64, 65, 66, 67, 71, 11],
        "max_simultaneous": 6,
        "voice_types": ["alto", "tenor", "jazz"],
    },
    Genre.ROCK: {
        "name": "Rock Band",
        "instrument_families": [
            InstrumentFamily.GUITAR, InstrumentFamily.BASS,
            InstrumentFamily.ORGAN, InstrumentFamily.PERCUSSIVE
        ],
        "typical_instruments": [25, 27, 29, 30, 33, 34, 18, 38],
        "max_simultaneous": 5,
        "voice_types": ["rock", "tenor", "baritone"],
    },
    Genre.ELECTRONIC: {
        "name": "Electronic",
        "instrument_families": [
            InstrumentFamily.SYNTH_LEAD, InstrumentFamily.SYNTH_PAD,
            InstrumentFamily.SYNTH_EFFECTS, InstrumentFamily.BASS
        ],
        "typical_instruments": [38, 39, 80, 81, 88, 89, 90, 95, 103, 118],
        "max_simultaneous": 8,
        "voice_types": ["synth", "narrator"],
    },
    Genre.SOLO: {
        "name": "Solo Instrument",
        "instrument_families": [
            InstrumentFamily.PIANO, InstrumentFamily.STRINGS,
            InstrumentFamily.GUITAR
        ],
        "typical_instruments": [0, 24, 40, 42, 73],
        "max_simultaneous": 1,
        "voice_types": ["soprano", "tenor"],
    },
    Genre.CHAMBER: {
        "name": "Chamber Ensemble",
        "instrument_families": [
            InstrumentFamily.STRINGS, InstrumentFamily.PIPE,
            InstrumentFamily.REED
        ],
        "typical_instruments": [40, 41, 42, 43, 68, 71, 73, 0],
        "max_simultaneous": 6,
        "voice_types": ["soprano", "alto", "tenor", "bass"],
    },
    Genre.CINEMATIC: {
        "name": "Film Score",
        "instrument_families": [
            InstrumentFamily.STRINGS, InstrumentFamily.BRASS,
            InstrumentFamily.ENSEMBLE, InstrumentFamily.SYNTH_PAD,
            InstrumentFamily.PERCUSSIVE
        ],
        "typical_instruments": [40, 42, 44, 47, 48, 52, 55, 60, 91, 92, 116],
        "max_simultaneous": 16,
        "voice_types": ["soprano", "choir", "narrator"],
    },
    Genre.AMBIENT: {
        "name": "Ambient/Atmospheric",
        "instrument_families": [
            InstrumentFamily.SYNTH_PAD, InstrumentFamily.SYNTH_EFFECTS,
            InstrumentFamily.PIPE, InstrumentFamily.ETHNIC
        ],
        "typical_instruments": [46, 75, 77, 88, 89, 91, 94, 96, 98, 99, 104, 107],
        "max_simultaneous": 6,
        "voice_types": ["choir", "narrator"],
    },
}


# ============================================================================
# INSTRUMENT DATABASE CLASS
# ============================================================================

class InstrumentDatabase:
    """Main interface for instrument selection and management."""
    
    def __init__(self):
        self.instruments = GM_INSTRUMENTS
        self.voices = VOICE_PROFILES
        self.genres = GENRE_PRESETS
    
    def get_instrument(self, gm_number: int) -> Optional[InstrumentProfile]:
        """Get instrument by GM number."""
        return self.instruments.get(gm_number)
    
    def get_instruments_by_family(self, family: InstrumentFamily) -> List[InstrumentProfile]:
        """Get all instruments in a family."""
        return [inst for inst in self.instruments.values() if inst.family == family]
    
    def get_instruments_for_genre(self, genre: Genre) -> List[InstrumentProfile]:
        """Get typical instruments for a genre."""
        preset = self.genres.get(genre)
        if not preset:
            return []
        return [self.instruments[gm] for gm in preset["typical_instruments"] if gm in self.instruments]
    
    def select_for_profile(
        self,
        trauma: float,
        entropy: float,
        rsi_dominant: str = "symbolic",
        disc_dominant: str = "S",
        dark_triad_max: float = 0.3,
        genre: Genre = Genre.ORCHESTRAL,
        count: int = 6
    ) -> List[InstrumentProfile]:
        """Select instruments matching a psychometric profile."""
        candidates = []
        preset = self.genres.get(genre, self.genres[Genre.ORCHESTRAL])
        
        for gm_num in preset["typical_instruments"]:
            inst = self.instruments.get(gm_num)
            if not inst:
                continue
            
            # Score based on psychometric match
            score = 0.0
            
            # Trauma match
            if inst.trauma_affinity[0] <= trauma <= inst.trauma_affinity[1]:
                score += 1.0
            
            # Entropy match
            if inst.entropy_affinity[0] <= entropy <= inst.entropy_affinity[1]:
                score += 1.0
            
            # RSI match
            if inst.rsi_affinity == rsi_dominant:
                score += 0.5
            
            # DISC match
            if inst.disc_affinity == disc_dominant:
                score += 0.5
            
            # Dark Triad influence
            if dark_triad_max > inst.dark_triad_threshold:
                score += 0.3  # Prefer "darker" instruments
            
            candidates.append((score, inst))
        
        # Sort by score, select top
        candidates.sort(key=lambda x: x[0], reverse=True)
        return [inst for _, inst in candidates[:count]]
    
    def get_voice_for_profile(
        self,
        trauma: float,
        genre: Genre = Genre.ORCHESTRAL
    ) -> Optional[VoiceProfile]:
        """Select voice matching profile and genre."""
        preset = self.genres.get(genre)
        if not preset:
            return None
        
        matching = []
        for voice in self.voices:
            if voice.type in preset["voice_types"]:
                if voice.trauma_affinity[0] <= trauma <= voice.trauma_affinity[1]:
                    matching.append(voice)
        
        return random.choice(matching) if matching else None
    
    def get_all_instruments_count(self) -> int:
        """Return total instrument count."""
        return len(self.instruments)
    
    def get_all_voices_count(self) -> int:
        """Return total voice count."""
        return len(self.voices)


# ============================================================================
# USAGE EXAMPLE
# ============================================================================

if __name__ == "__main__":
    db = InstrumentDatabase()
    
    print(f"Total Instruments: {db.get_all_instruments_count()}")
    print(f"Total Voices: {db.get_all_voices_count()}")
    print()
    
    # Example: High trauma, medium entropy, jazz
    instruments = db.select_for_profile(
        trauma=0.7, entropy=0.5, 
        rsi_dominant="real", disc_dominant="D",
        genre=Genre.JAZZ, count=5
    )
    print("Selected for Jazz (trauma=0.7):")
    for inst in instruments:
        print(f"  {inst.gm_number}: {inst.name} ({inst.family.value})")
    
    print()
    
    # Example: Cinematic
    instruments = db.select_for_profile(
        trauma=0.8, entropy=0.6,
        genre=Genre.CINEMATIC, count=8
    )
    print("Selected for Cinematic (trauma=0.8):")
    for inst in instruments:
        print(f"  {inst.gm_number}: {inst.name}")
