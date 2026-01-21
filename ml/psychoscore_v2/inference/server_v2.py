"""
PSYCHOSCORE v2 Inference Server.

FastAPI server that maintains ALL v1 capabilities plus v2 enhancements:
- Dynamic Temperature (from psychometrics)
- GM Instrument Mapping (RSI/trauma-based orchestration)
- Tempo/Mode/Key controls
- Multi-track Orchestra Encoding
- Chain-of-Thought Musical Planning
- Continuous Embeddings (Psychometric Projector)
- MIDI + Audio output options

This is a HYBRID model that can output both MIDI (symbolic) and Audio.
"""

import os
import io
import random
import logging
import base64
import sys
import tempfile
from pathlib import Path
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel, Field

import torch
from transformers import AutoModelForCausalLM
from peft import PeftModel

# Add project root to path for imports
PROJECT_ROOT = Path(__file__).parent.parent.parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

try:
    from ml.psychoscore.tokenizer import PsychoscoreTokenizer, PsychometricProfile
except ImportError:
    # Fallback if running from different cwd
    sys.path.append(str(Path.cwd()))
    from ml.psychoscore.tokenizer import PsychoscoreTokenizer, PsychometricProfile

# MIDI generation utils
from midiutil import MIDIFile

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)

app = FastAPI(
    title="PSYCHOSCORE v2 Inference API",
    description="Generates MIDI/Audio from psychometric profiles using Chain-of-Thought planning and Hybrid AI/Rule-based engine",
    version="2.0.1"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register v2 audio generation router
try:
    from audio_analysis.v2_endpoint import v2_router
    app.include_router(v2_router)
    logger.info("v2 audio generation endpoint registered")
except ImportError as e:
    logger.warning(f"v2 endpoint not available: {e}")

# Register export endpoints
try:
    from audio_analysis.export_endpoint import router as export_router
    app.include_router(export_router)
    logger.info("Export endpoints registered (/export/midi, /export/wav, /export/pdf)")
except ImportError as e:
    logger.warning(f"Export endpoints not available: {e}")


# ============================================================================
# HEALTH ENDPOINT
# ============================================================================

@app.get("/health")
async def health_check():
    """
    Health check endpoint for Phase 6.6 verification.
    
    Returns model status, available engines, and system info.
    """
    v2_available = False
    try:
        from audio_analysis.v2_endpoint import v2_router
        v2_available = True
    except ImportError:
        pass
    
    return {
        "status": "healthy",
        "version": "2.0.1",
        "model_path": os.environ.get("MODEL_PATH", "ml/psychoscore/checkpoints/psychoscore/final"),
        "v1_engine": "rule-based",  # Always available as fallback
        "v2_audio_available": v2_available,
        "device": "cuda" if torch.cuda.is_available() else ("mps" if hasattr(torch.backends, "mps") and torch.backends.mps.is_available() else "cpu"),
        "endpoints": [
            "/health",
            "/generate",
            "/generate/midi",
            "/generate-v2/" if v2_available else None
        ]
    }


# ============================================================================
# REQUEST/RESPONSE MODELS
# ============================================================================

class DISCProfile(BaseModel):
    D: float = Field(0.5, ge=0, le=1)
    I: float = Field(0.5, ge=0, le=1)
    S: float = Field(0.5, ge=0, le=1)
    C: float = Field(0.5, ge=0, le=1)

class OCEANProfile(BaseModel):
    O: float = Field(0.5, ge=0, le=1)
    C: float = Field(0.5, ge=0, le=1)
    E: float = Field(0.5, ge=0, le=1)
    A: float = Field(0.5, ge=0, le=1)
    N: float = Field(0.5, ge=0, le=1)

class RSIProfile(BaseModel):
    real: float = Field(0.33, ge=0, le=1)
    symbolic: float = Field(0.34, ge=0, le=1)
    imaginary: float = Field(0.33, ge=0, le=1)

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
    
    key: Optional[str] = None
    mode: Optional[str] = None
    tempo: Optional[int] = None
    
    max_bars: int = Field(32, ge=1, le=128)
    temperature: Optional[float] = None
    top_p: float = Field(0.9, ge=0.1, le=1.0)
    use_dynamic_temperature: bool = True
    
    output_format: str = "midi"
    style_preset: Optional[str] = None

class GenerateResponse(BaseModel):
    success: bool
    midi_base64: Optional[str] = None
    audio_base64: Optional[str] = None
    parameters: Dict[str, Any] = {}
    chain_of_thought: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    engine: str = "rule-based"  # 'ai' or 'rule-based'


# ============================================================================
# CONSTANTS & UTILS
# ============================================================================

GM_INSTRUMENTS = {
    'violin': 40, 'viola': 41, 'cello': 42, 'contrabass': 43,
    'tremolo_strings': 44, 'pizzicato_strings': 45, 'harp': 46, 'timpani': 47,
    'flute': 73, 'oboe': 68, 'clarinet': 71, 'bassoon': 70,
    'english_horn': 69, 'piccolo': 72,
    'french_horn': 60, 'trumpet': 56, 'trombone': 57, 'tuba': 58,
    'celesta': 8, 'glockenspiel': 9, 'vibraphone': 11, 'marimba': 12,
    'piano': 0, 'harpsichord': 6,
}

MODES = {
    'ionian':     {'intervals': [0, 2, 4, 5, 7, 9, 11], 'brightness': 1.0, 'trauma_range': (0.0, 0.2)},
    'dorian':     {'intervals': [0, 2, 3, 5, 7, 9, 10], 'brightness': 0.7, 'trauma_range': (0.2, 0.4)},
    'mixolydian': {'intervals': [0, 2, 4, 5, 7, 9, 10], 'brightness': 0.8, 'trauma_range': (0.3, 0.5)},
    'lydian':     {'intervals': [0, 2, 4, 6, 7, 9, 11], 'brightness': 0.9, 'trauma_range': (0.1, 0.3)},
    'aeolian':    {'intervals': [0, 2, 3, 5, 7, 8, 10], 'brightness': 0.4, 'trauma_range': (0.5, 0.7)},
    'phrygian':   {'intervals': [0, 1, 3, 5, 7, 8, 10], 'brightness': 0.3, 'trauma_range': (0.6, 0.8)},
    'locrian':    {'intervals': [0, 1, 3, 5, 6, 8, 10], 'brightness': 0.1, 'trauma_range': (0.8, 1.0)},
}

KEYS = {
    'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3,
    'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8,
    'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11
}

def calculate_dynamic_temperature(trauma: float, entropy: float, rsi: Optional[Dict] = None) -> float:
    base = 0.7
    ent_c = entropy * 0.5
    trauma_c = -trauma * 0.3
    rsi_c = 0.0
    if rsi:
        if rsi.get('imaginary', 0.33) > max(rsi.get('real', 0.33), rsi.get('symbolic', 0.34)):
            rsi_c = 0.1
        elif rsi.get('real', 0.33) > max(rsi.get('imaginary', 0.33), rsi.get('symbolic', 0.34)):
            rsi_c = -0.05
    return max(0.4, min(1.5, base + ent_c + trauma_c + rsi_c))

def select_mode_from_trauma(trauma: float) -> str:
    for m, d in MODES.items():
        if d['trauma_range'][0] <= trauma <= d['trauma_range'][1]:
            return m
    return 'aeolian'

def select_tempo_from_profile(trauma: float, entropy: float, disc: Dict) -> int:
    base = 90
    return max(40, min(180, int(base - 30*trauma + 20*entropy + 15*disc.get('D', 0.5))))

def select_orchestral_instruments(rsi_dominant: str, trauma: float, entropy: float, disc: Dict) -> List[Dict]:
    # Simplified logic from previous version
    instruments = []
    
    # Melody
    if rsi_dominant == 'real': m = random.choice(['cello', 'clarinet', 'english_horn'])
    elif rsi_dominant == 'imaginary': m = random.choice(['flute', 'celesta', 'vibraphone'])
    else: m = random.choice(['violin', 'piano', 'oboe'])
    instruments.append({'name': m, 'program': GM_INSTRUMENTS[m], 'role': 'melody'})
    
    # Harmony
    h = random.choice(['french_horn', 'trombone'] if trauma > 0.6 else ['viola', 'harp'])
    instruments.append({'name': h, 'program': GM_INSTRUMENTS[h], 'role': 'harmony'})
    
    # Bass
    b = random.choice(['tuba', 'contrabass'] if trauma > 0.5 else ['cello', 'contrabass'])
    instruments.append({'name': b, 'program': GM_INSTRUMENTS[b], 'role': 'bass'})
    
    # Color
    if entropy > 0.5:
        c = random.choice(['oboe', 'flute', 'clarinet'])
        instruments.append({'name': c, 'program': GM_INSTRUMENTS[c], 'role': 'color'})
    if entropy > 0.7:
        p = random.choice(['timpani', 'glockenspiel'])
        instruments.append({'name': p, 'program': GM_INSTRUMENTS[p], 'role': 'percussion'})
    
    return instruments[:6]

def chain_of_thought_planning(request: GenerateRequest) -> Dict[str, Any]:
    disc = request.disc.model_dump() if request.disc else {'D':0.5, 'I':0.5, 'S':0.5, 'C':0.5}
    rsi = request.rsi.model_dump() if request.rsi else {'real':0.33, 'symbolic':0.34, 'imaginary':0.33}
    rsi_dom = max(rsi, key=rsi.get)
    
    mode = request.mode or select_mode_from_trauma(request.trauma)
    key = request.key or ('Cm' if request.trauma > 0.5 else 'C')
    tempo = request.tempo or select_tempo_from_profile(request.trauma, request.entropy, disc)
    
    if request.use_dynamic_temperature and request.temperature is None:
        temp = calculate_dynamic_temperature(request.trauma, request.entropy, rsi)
    else:
        temp = request.temperature or 0.8
        
    instruments = select_orchestral_instruments(rsi_dom, request.trauma, request.entropy, disc)
    
    return {
        'step_1_rsi': rsi_dom,
        'step_2_mode': mode,
        'step_3_key': key,
        'step_4_tempo': tempo,
        'step_5_temperature': round(temp, 2),
        'step_6_orchestration': instruments,
        'step_7_structure': {'bars': request.max_bars},
        'step_8_dynamics': 'variable'
    }

# ============================================================================
# INFERENCE ENGINE
# ============================================================================

class PsychoscoreInference:
    def __init__(self, model_path: str):
        self.model_path = Path(model_path)
        self.model = None
        self.tokenizer = None
        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        
    def load(self):
        logger.info(f"Loading model from {self.model_path}")
        if not self.model_path.exists():
            logger.warning(f"Path {self.model_path} not found. AI generation will be disabled.")
            return

        try:
            self.tokenizer = PsychoscoreTokenizer.from_pretrained(str(self.model_path))
            # Load base model
            dtype = torch.float16 if self.device == "cuda" else torch.float32
            base_model = AutoModelForCausalLM.from_pretrained(
                str(self.model_path),
                device_map="auto" if self.device == "cuda" else None,
                torch_dtype=dtype,
                trust_remote_code=True
            )
            
            if self.device == "cpu":
                base_model = base_model.to("cpu")
                
            # Check for LoRA
            adapter_bin = self.model_path / "adapter_model.bin"
            if adapter_bin.exists():
                logger.info("Loading LoRA adapters...")
                self.model = PeftModel.from_pretrained(base_model, str(self.model_path))
            else:
                self.model = base_model
                
            self.model.eval()
            logger.info(f"Model loaded on {self.device}")
            
        except Exception as e:
            logger.error(f"Failed to load AI model: {e}")

    def generate(self, profile: PsychometricProfile, cot_plan: Dict, max_bars: int, top_p: float) -> tuple[bytes, str]:
        """Generate MIDI bytes. Returns (bytes, engine_name)."""
        temp = cot_plan['step_5_temperature']
        
        # Try AI Generation
        if self.model and self.tokenizer:
            try:
                return self._generate_ai(profile, max_bars, temp, top_p), "ai"
            except Exception as e:
                logger.error(f"AI Gen failed: {e}. Fallback to rule-based.")
        
        # Fallback
        return self._generate_rule_based(cot_plan, max_bars), "rule-based"

    def _generate_ai(self, profile: PsychometricProfile, max_bars: int, temperature: float, top_p: float) -> bytes:
        prefix_ids = self.tokenizer.encode_psychometric_profile(profile)
        input_ids = torch.tensor([prefix_ids]).to(self.device)
        
        max_new = min(1024, max_bars * 32)
        
        with torch.no_grad():
            outputs = self.model.generate(
                input_ids,
                max_new_tokens=max_new,
                temperature=temperature,
                top_p=top_p,
                do_sample=True,
                pad_token_id=self.tokenizer.pad_token_id
            )
            
        gen_ids = outputs[0].cpu().tolist()
        midi_score = self.tokenizer.decode(gen_ids)
        
        with tempfile.NamedTemporaryFile(suffix=".mid", delete=False) as tmp:
            tmp_path = tmp.name
        
        try:
            midi_score.dump_midi(tmp_path)
            with open(tmp_path, "rb") as f:
                data = f.read()
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
        return data

    def _generate_rule_based(self, cot_plan: Dict, max_bars: int) -> bytes:
        # Rule-based generation (simplified from previous version)
        instruments = cot_plan['step_6_orchestration']
        tempo = cot_plan['step_4_tempo']
        mode = cot_plan['step_2_mode']
        key_str = cot_plan['step_3_key']
        
        key_root = key_str.replace('m', '')
        key_offset = KEYS.get(key_root, 0)
        mode_ints = MODES.get(mode.lower(), MODES['aeolian'])['intervals']
        
        midi = MIDIFile(len(instruments))
        
        for i, instr in enumerate(instruments):
            midi.addTrackName(i, 0, instr['name'])
            midi.addTempo(i, 0, tempo)
            midi.addProgramChange(i, i, 0, instr['program'])
            
            role = instr['role']
            for bar in range(max_bars):
                beat = bar * 4
                if role == 'melody':
                    # Simple random melody in scale
                    n = 60 + key_offset + random.choice(mode_ints)
                    midi.addNote(i, i, n, beat, 1, 90)
                    midi.addNote(i, i, n+random.choice([2,3]), beat+1, 1, 80)
                elif role == 'harmony' and bar % 2 == 0:
                     n = 48 + key_offset + random.choice(mode_ints)
                     midi.addNote(i, i, n, beat, 4, 60)
                elif role == 'bass':
                     n = 36 + key_offset + random.choice(mode_ints)
                     midi.addNote(i, i, n, beat, 2, 80)
                     
        buf = io.BytesIO()
        midi.writeFile(buf)
        buf.seek(0)
        return buf.read()


# ============================================================================
# API
# ============================================================================

inference_engine: Optional[PsychoscoreInference] = None

@app.on_event("startup")
async def startup():
    global inference_engine
    logger.info("Initializing Psychoscore Inference Engine...")
    path = os.environ.get("MODEL_PATH", "ml/psychoscore/checkpoints/psychoscore/final")
    inference_engine = PsychoscoreInference(path)
    inference_engine.load()

@app.post("/generate", response_model=GenerateResponse)
async def generate(request: GenerateRequest):
    cot = chain_of_thought_planning(request)
    
    # Construct profile object for AI
    p = PsychometricProfile(
        disc=request.disc.model_dump() if request.disc else {'D':0.5, 'I':0.5, 'S':0.5, 'C':0.5},
        ocean=request.ocean.model_dump() if request.ocean else {'O':0.5, 'C':0.5, 'E':0.5, 'A':0.5, 'N':0.5},
        rsi=request.rsi.model_dump() if request.rsi else {'real':0.33, 'symbolic':0.34, 'imaginary':0.33},
        trauma=request.trauma,
        entropy=request.entropy
    )
    if cot:
        p.key = cot['step_3_key']
        p.mode = cot['step_2_mode']
        p.tempo = cot['step_4_tempo']

    midi_bytes, engine = inference_engine.generate(p, cot, request.max_bars, request.top_p)
    
    b64 = base64.b64encode(midi_bytes).decode('utf-8')
    
    return GenerateResponse(
        success=True,
        midi_base64=b64,
        parameters=cot,
        chain_of_thought=cot,
        engine=engine
    )

@app.post("/generate/midi")
async def generate_midi_file(request: GenerateRequest):
    # Reuse logic
    cot = chain_of_thought_planning(request)
    p = PsychometricProfile(
        disc=request.disc.model_dump() if request.disc else {'D':0.5, 'I':0.5, 'S':0.5, 'C':0.5},
        rsi=request.rsi.model_dump() if request.rsi else {'real':0.33, 'symbolic':0.34, 'imaginary':0.33},
        trauma=request.trauma, 
        entropy=request.entropy
    )
    midi_bytes, _ = inference_engine.generate(p, cot, request.max_bars, request.top_p)
    return StreamingResponse(io.BytesIO(midi_bytes), media_type="audio/midi", headers={"Content-Disposition": "attachment; filename=psychoscore.mid"})

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
