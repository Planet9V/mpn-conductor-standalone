"""
PSYCHOSCORE Inference Server
FastAPI server for generating MIDI from psychometric profiles.

Usage:
    uvicorn server:app --host 0.0.0.0 --port 8001
"""

import os
import io
import random
import logging
from pathlib import Path
from typing import Dict, List, Any, Optional

import torch
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field
from transformers import AutoModelForCausalLM
from peft import PeftModel

# Add parent to path
import sys
sys.path.insert(0, str(Path(__file__).parent.parent))
from tokenizer import PsychoscoreTokenizer, PsychometricProfile

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="PSYCHOSCORE Inference API",
    description="Generate MIDI from psychometric profiles using trained PSYCHOSCORE model",
    version="1.0.0"
)


# === REQUEST/RESPONSE MODELS ===

class DISCProfile(BaseModel):
    D: float = Field(0.5, ge=0, le=1, description="Dominance")
    I: float = Field(0.5, ge=0, le=1, description="Influence") 
    S: float = Field(0.5, ge=0, le=1, description="Steadiness")
    C: float = Field(0.5, ge=0, le=1, description="Compliance")


class OCEANProfile(BaseModel):
    O: float = Field(0.5, ge=0, le=1, description="Openness")
    C: float = Field(0.5, ge=0, le=1, description="Conscientiousness")
    E: float = Field(0.5, ge=0, le=1, description="Extraversion")
    A: float = Field(0.5, ge=0, le=1, description="Agreeableness")
    N: float = Field(0.5, ge=0, le=1, description="Neuroticism")


class RSIProfile(BaseModel):
    real: float = Field(0.33, ge=0, le=1, description="Real register")
    symbolic: float = Field(0.34, ge=0, le=1, description="Symbolic register")
    imaginary: float = Field(0.33, ge=0, le=1, description="Imaginary register")


class DarkTriadProfile(BaseModel):
    machiavellianism: float = Field(0.1, ge=0, le=1)
    narcissism: float = Field(0.1, ge=0, le=1)
    psychopathy: float = Field(0.1, ge=0, le=1)


class PhysicsState(BaseModel):
    hamiltonian_energy: float = Field(0.5, ge=0, le=1)
    ising_spin: str = Field('+', pattern='^[+-]$')
    granovetter_threshold: float = Field(0.5, ge=0, le=1)
    lyapunov_exponent: float = Field(0.0, ge=-0.5, le=0.5)


class GenerateRequest(BaseModel):
    disc: Optional[DISCProfile] = None
    ocean: Optional[OCEANProfile] = None
    rsi: Optional[RSIProfile] = None
    trauma: float = Field(0.3, ge=0, le=1)
    entropy: float = Field(0.3, ge=0, le=1)
    dark_triad: Optional[DarkTriadProfile] = None
    cognitive_biases: List[str] = Field(default_factory=list)
    physics: Optional[PhysicsState] = None
    
    # Musical context
    key: Optional[str] = None
    mode: Optional[str] = None
    tempo: Optional[int] = Field(None, ge=40, le=200)
    
    # Generation settings
    max_bars: int = Field(32, ge=1, le=128)
    temperature: Optional[float] = Field(None, ge=0.1, le=2.0, description="If None, use dynamic temperature")
    top_p: float = Field(0.9, ge=0.1, le=1.0)
    use_dynamic_temperature: bool = Field(True, description="Calculate temperature from profile if temperature is None")


class GenerateResponse(BaseModel):
    success: bool
    midi_base64: Optional[str] = None
    parameters: Dict[str, Any] = {}
    error: Optional[str] = None


# === DYNAMIC TEMPERATURE SCHEDULING ===

def calculate_dynamic_temperature(
    trauma: float,
    entropy: float, 
    rsi: Optional[Dict[str, float]] = None,
) -> float:
    """
    Calculate generation temperature from psychometric profile.
    
    Temperature Schedule:
    - Base: 0.7
    - High entropy → more variation (+ up to 0.5)
    - High trauma → less variation (- up to 0.3)
    - Imaginary RSI dominant → slightly higher (+0.1)
    
    Returns value in [0.4, 1.5] range.
    """
    base_temp = 0.7
    
    # Entropy factor: high entropy = more creative/unpredictable
    entropy_bonus = entropy * 0.5  # +0.0 to +0.5
    
    # Trauma factor: high trauma = more constrained/consistent
    trauma_penalty = trauma * 0.3  # -0.0 to -0.3
    
    # RSI factor: imaginary dominant = dreamier/more variation
    rsi_bonus = 0.0
    if rsi:
        imaginary = rsi.get('imaginary', 0.33)
        if imaginary > 0.5:
            rsi_bonus = 0.1
    
    # Calculate final temperature
    temp = base_temp + entropy_bonus - trauma_penalty + rsi_bonus
    
    # Clamp to valid range
    return max(0.4, min(1.5, temp))


# === MODEL LOADER ===


class PsychoscoreInference:
    """Handles model loading and generation"""
    
    def __init__(self, model_path: str):
        self.model_path = Path(model_path)
        self.model = None
        self.tokenizer = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        self.using_fallback = False
        
    def load(self):
        """Load model and tokenizer"""
        logger.info(f"Loading model from {self.model_path}")
        
        try:
            # Check if path exists
            if not self.model_path.exists():
                logger.warning(f"Model path {self.model_path} does not exist. Using rule-based fallback.")
                self.using_fallback = True
                return

            # Load tokenizer
            self.tokenizer = PsychoscoreTokenizer.from_pretrained(str(self.model_path))
            
            # Load base model
            # For Mac CPU (MPS not supported in Docker), ensure float32 or compatible type
            torch_dtype = torch.float16 if self.device == "cuda" else torch.float32
            
            base_model = AutoModelForCausalLM.from_pretrained(
                str(self.model_path),
                device_map="auto" if self.device == "cuda" else None, # auto often fails on CPU
                torch_dtype=torch_dtype,
                trust_remote_code=True,
            )
            
            if self.device == "cpu":
                base_model = base_model.to("cpu")
            
            # Check if LoRA adapters exist (support both .bin and .safetensors)
            adapter_path_bin = self.model_path / "adapter_model.bin"
            adapter_path_st = self.model_path / "adapter_model.safetensors"
            
            if adapter_path_bin.exists() or adapter_path_st.exists():
                logger.info("Loading LoRA adapters")
                self.model = PeftModel.from_pretrained(base_model, str(self.model_path))
            else:
                self.model = base_model
            
            self.model.eval()
            logger.info(f"Model loaded on {self.device}")
            
        except Exception as e:
            logger.error(f"Failed to load model: {e}")
            logger.warning("Falling back to rule-based engine.")
            self.using_fallback = True
    
    def generate(
        self,
        profile: PsychometricProfile,
        max_bars: int = 32,
        temperature: float = 0.8,
        top_p: float = 0.9,
    ) -> bytes:
        """Generate orchestral MIDI from psychometric profile.
        
        Creates multi-track MIDI with proper instrument assignments based on
        MPN theory rules. Includes melody, harmony, bass, and accompaniment
        voices with real GM instrument programs.
        """
        from midiutil import MIDIFile
        import random
        
        # === DERIVE MUSICAL PARAMETERS FROM PSYCHOMETRIC PROFILE ===
        
        rsi = profile.rsi if profile.rsi else {'real': 0.33, 'symbolic': 0.34, 'imaginary': 0.33}
        dominant = max(rsi.items(), key=lambda x: x[1])[0]
        
        trauma = getattr(profile, 'trauma', 0.3)
        entropy = getattr(profile, 'entropy', 0.3)
        disc = getattr(profile, 'disc', {'D': 0.5, 'I': 0.5, 'S': 0.5, 'C': 0.5})
        ocean = getattr(profile, 'ocean', {'O': 0.5, 'C': 0.5, 'E': 0.5, 'A': 0.5, 'N': 0.5})
        
        # === MODE SELECTION (MPN Theory) ===
        trauma_level = 'high' if trauma > 0.6 else 'low'
        mode_rules = {
            ('real', 'low'): ([0, 2, 3, 5, 7, 9, 10], 'Dorian'),      # D Dorian
            ('real', 'high'): ([0, 2, 3, 5, 7, 8, 10], 'Aeolian'),    # A natural minor
            ('symbolic', 'low'): ([0, 2, 4, 6, 7, 9, 11], 'Lydian'),  # F Lydian
            ('symbolic', 'high'): ([0, 2, 4, 5, 7, 9, 10], 'Mixolydian'), # G Mixolydian
            ('imaginary', 'low'): ([0, 1, 3, 5, 7, 8, 10], 'Phrygian'),   # E Phrygian
            ('imaginary', 'high'): ([0, 1, 3, 5, 6, 8, 10], 'Locrian'),   # B Locrian
        }
        scale, mode_name = mode_rules.get((dominant, trauma_level), ([0, 2, 4, 5, 7, 9, 11], 'Ionian'))
        
        # === KEY SELECTION (OCEAN Openness) ===
        key_map = {0: 60, 1: 65, 2: 58, 3: 63, 4: 68, 5: 61, 6: 66, 7: 59, 8: 64, 9: 57, 10: 62}
        root = key_map.get(int(ocean.get('O', 0.5) * 10), 60)  # C4 default
        
        # === TEMPO (Entropy + DISC) ===
        base_tempo = 80
        tempo = int(base_tempo + (entropy * 60) - (trauma * 30) + (disc.get('D', 0.5) * 20))
        tempo = max(50, min(180, tempo))
        
        # === DYNAMICS (DISC) ===
        base_velocity = int(50 + (disc.get('D', 0.5) * 40) + (trauma * 20))
        base_velocity = max(40, min(100, base_velocity))
        
        # === INSTRUMENT SELECTION (RSI + Trauma + Entropy) ===
        instruments = self._select_orchestral_instruments(dominant, trauma, entropy, disc)
        
        # === CREATE MULTI-TRACK MIDI ===
        num_tracks = len(instruments)
        midi = MIDIFile(num_tracks, deinterleave=False)
        
        # Set tempo on all tracks
        for track in range(num_tracks):
            midi.addTempo(track, 0, tempo)
            midi.addProgramChange(track, track, 0, instruments[track]['program'])
        
        # === GENERATE ORCHESTRAL CONTENT ===
        time = 0.0
        beats_per_bar = 4
        
        for bar in range(max_bars):
            # Determine phrase direction and contour
            phrase_direction = 1 if random.random() > 0.5 else -1
            phrase_start = random.choice(range(len(scale)))
            
            for beat in range(beats_per_bar):
                beat_time = time + beat
                
                # === MELODY TRACK (Track 0) ===
                if num_tracks > 0:
                    melody_inst = instruments[0]
                    # Create melodic line with trauma-influenced intervals
                    if trauma > 0.6:  # High tension - larger intervals
                        interval_choices = [0, 3, 4, 5, 7]
                    else:  # Low tension - stepwise motion
                        interval_choices = [0, 1, 2]
                    
                    step = random.choice(interval_choices) * phrase_direction
                    phrase_start = (phrase_start + step) % len(scale)
                    pitch = root + scale[phrase_start] + 12  # Melody octave up
                    
                    duration = 0.5 + random.random() * 0.5 * (1 - entropy)
                    velocity = base_velocity + random.randint(-10, 15)
                    velocity = max(40, min(127, velocity))
                    
                    midi.addNote(0, 0, pitch, beat_time, duration, velocity)
                
                # === HARMONY TRACK (Track 1) ===
                if num_tracks > 1:
                    # Add chord tones on beats 1 and 3
                    if beat % 2 == 0:
                        chord_root = root + scale[phrase_start % len(scale)]
                        chord_third = root + scale[(phrase_start + 2) % len(scale)]
                        chord_fifth = root + scale[(phrase_start + 4) % len(scale)]
                        
                        chord_duration = 1.5 + random.random() * 0.5
                        chord_velocity = base_velocity - 15
                        
                        midi.addNote(1, 1, chord_root, beat_time, chord_duration, chord_velocity)
                        midi.addNote(1, 1, chord_third, beat_time, chord_duration, chord_velocity - 5)
                        if random.random() > 0.3:  # Sometimes add fifth
                            midi.addNote(1, 1, chord_fifth, beat_time, chord_duration, chord_velocity - 10)
                
                # === BASS TRACK (Track 2) ===
                if num_tracks > 2:
                    if beat == 0 or (beat == 2 and random.random() > 0.5):
                        bass_note = root + scale[phrase_start % len(scale)] - 24  # Two octaves down
                        bass_duration = 1.0 if beat == 0 else 0.5
                        bass_velocity = base_velocity + 10
                        
                        midi.addNote(2, 2, max(28, bass_note), beat_time, bass_duration, bass_velocity)
                
                # === ACCOMPANIMENT TRACK (Track 3+) ===
                for track_idx in range(3, min(num_tracks, 6)):
                    if random.random() > 0.6:  # Sparse accompaniment
                        acc_pitch = root + scale[random.randint(0, len(scale)-1)] + random.choice([0, 12])
                        acc_duration = 0.25 + random.random() * 0.5
                        acc_velocity = base_velocity - 20 + random.randint(-5, 5)
                        
                        midi.addNote(track_idx, track_idx, acc_pitch, beat_time + random.random() * 0.25, 
                                   acc_duration, max(30, acc_velocity))
            
            time += beats_per_bar
        
        # Write to bytes
        midi_bytes = io.BytesIO()
        midi.writeFile(midi_bytes)
        return midi_bytes.getvalue()
    
    def _select_orchestral_instruments(self, rsi_dominant: str, trauma: float, 
                                       entropy: float, disc: dict) -> list:
        """Select orchestral instruments based on psychometric profile.
        
        Returns list of dicts with 'name' and 'program' (GM program number).
        """
        # General MIDI Orchestral Program Numbers
        GM_INSTRUMENTS = {
            # Strings
            'violin': 40, 'viola': 41, 'cello': 42, 'contrabass': 43, 
            'tremolo_strings': 44, 'pizzicato_strings': 45, 'harp': 46, 'timpani': 47,
            # Winds
            'flute': 73, 'oboe': 68, 'clarinet': 71, 'bassoon': 70,
            'english_horn': 69, 'piccolo': 72,
            # Brass
            'french_horn': 60, 'trumpet': 56, 'trombone': 57, 'tuba': 58,
            # Pitched Percussion
            'celesta': 8, 'glockenspiel': 9, 'vibraphone': 11, 'marimba': 12,
            # Piano/Keyboard
            'piano': 0, 'harpsichord': 6,
        }
        
        instruments = []
        
        # === MELODY VOICE (RSI-based) ===
        if rsi_dominant == 'real':
            # Grounded, physical - lower strings/winds
            melody = random.choice(['cello', 'clarinet', 'english_horn', 'viola'])
        elif rsi_dominant == 'imaginary':
            # Ethereal, dreamy - high winds/pitched perc
            melody = random.choice(['flute', 'celesta', 'vibraphone', 'piccolo'])
        else:  # symbolic
            # Balanced, articulate - piano/strings
            melody = random.choice(['violin', 'piano', 'oboe', 'flute'])
        instruments.append({'name': melody, 'program': GM_INSTRUMENTS[melody]})
        
        # === HARMONY VOICE ===
        if trauma > 0.6:
            # High tension - brass for drama
            harmony = random.choice(['french_horn', 'trombone', 'tremolo_strings'])
        else:
            # Low tension - warm strings
            harmony = random.choice(['viola', 'violin', 'harp'])
        instruments.append({'name': harmony, 'program': GM_INSTRUMENTS[harmony]})
        
        # === BASS VOICE ===
        bass = random.choice(['contrabass', 'cello', 'bassoon', 'tuba'] if trauma > 0.5 
                            else ['contrabass', 'cello', 'harp'])
        instruments.append({'name': bass, 'program': GM_INSTRUMENTS[bass]})
        
        # === ADDITIONAL VOICES (based on entropy - more chaos = more instruments) ===
        if entropy > 0.5:
            # Add woodwind color
            color1 = random.choice(['oboe', 'clarinet', 'flute'])
            if color1 not in [i['name'] for i in instruments]:
                instruments.append({'name': color1, 'program': GM_INSTRUMENTS[color1]})
        
        if entropy > 0.7:
            # Add percussion/pitched perc
            color2 = random.choice(['timpani', 'glockenspiel', 'celesta', 'vibraphone'])
            instruments.append({'name': color2, 'program': GM_INSTRUMENTS[color2]})
        
        if disc.get('D', 0.5) > 0.7:
            # High dominance - add brass punch
            brass = random.choice(['trumpet', 'french_horn'])
            if brass not in [i['name'] for i in instruments]:
                instruments.append({'name': brass, 'program': GM_INSTRUMENTS[brass]})
        
        logger.info(f"Selected orchestra: {[i['name'] for i in instruments]}")
        return instruments[:6]  # Max 6 tracks



# === GLOBAL MODEL INSTANCE ===
inference: Optional[PsychoscoreInference] = None


@app.on_event("startup")
async def load_model():
    """Load model on startup"""
    global inference
    
    model_path = os.environ.get("MODEL_PATH", "./checkpoints/psychoscore/final")
    inference = PsychoscoreInference(model_path)
    
    try:
        inference.load()
    except Exception as e:
        logger.error(f"Failed to load model: {e}")
        logger.warning("Server running without model - generate endpoint will fail")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": inference is not None and inference.model is not None,
        "using_fallback": inference.using_fallback if inference else False,
        "device": inference.device if inference else None,
    }


@app.post("/generate", response_model=GenerateResponse)
async def generate_midi(request: GenerateRequest):
    """Generate MIDI from psychometric profile"""
    
    if inference is None:
        raise HTTPException(status_code=503, detail="Server not initialized")
        
    if inference.model is None and not inference.using_fallback:
         raise HTTPException(status_code=503, detail="Model not loaded and fallback disabled")
    
    try:
        # Build RSI dict for temperature calculation
        rsi_dict = request.rsi.model_dump() if request.rsi else {'real': 0.33, 'symbolic': 0.34, 'imaginary': 0.33}
        
        # Calculate temperature: use explicit value, or dynamic based on profile
        if request.temperature is not None:
            temperature = request.temperature
        elif request.use_dynamic_temperature:
            temperature = calculate_dynamic_temperature(
                trauma=request.trauma,
                entropy=request.entropy,
                rsi=rsi_dict,
            )
            logger.info(f"Dynamic temperature: {temperature:.2f} (trauma={request.trauma:.2f}, entropy={request.entropy:.2f})")
        else:
            temperature = 0.8  # Default fallback
        
        # Build psychometric profile
        profile = PsychometricProfile(
            disc=request.disc.model_dump() if request.disc else {'D': 0.5, 'I': 0.5, 'S': 0.5, 'C': 0.5},
            ocean=request.ocean.model_dump() if request.ocean else {'O': 0.5, 'C': 0.5, 'E': 0.5, 'A': 0.5, 'N': 0.5},
            rsi=rsi_dict,
            trauma=request.trauma,
            entropy=request.entropy,
            dark_triad=request.dark_triad.model_dump() if request.dark_triad else {'machiavellianism': 0.1, 'narcissism': 0.1, 'psychopathy': 0.1},
            cognitive_biases=request.cognitive_biases,
            physics=request.physics.model_dump() if request.physics else {'hamiltonian_energy': 0.5, 'ising_spin': '+', 'granovetter_threshold': 0.5, 'lyapunov_exponent': 0.0},
            key=request.key,
            mode=request.mode,
            tempo=request.tempo,
        )
        
        # Generate MIDI
        midi_bytes = inference.generate(
            profile,
            max_bars=request.max_bars,
            temperature=temperature,
            top_p=request.top_p,
        )
        
        # Encode to base64
        import base64
        midi_b64 = base64.b64encode(midi_bytes).decode('utf-8')

        
        return GenerateResponse(
            success=True,
            midi_base64=midi_b64,
            parameters={
                "bars": request.max_bars,
                "temperature": temperature,
                "dynamic_temperature_used": request.temperature is None and request.use_dynamic_temperature,
                "rsi_dominant": profile.get_rsi_dominant(),
            }
        )
        
    except Exception as e:
        logger.error(f"Generation failed: {e}")
        return GenerateResponse(
            success=False,
            error=str(e)
        )


@app.post("/generate/midi")
async def generate_midi_file(request: GenerateRequest):
    """Generate MIDI and return as downloadable file"""
    
    result = await generate_midi(request)
    
    if not result.success:
        raise HTTPException(status_code=500, detail=result.error)
    
    import base64
    midi_bytes = base64.b64decode(result.midi_base64)
    
    return Response(
        content=midi_bytes,
        media_type="audio/midi",
        headers={"Content-Disposition": "attachment; filename=psychoscore_output.mid"}
    )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
