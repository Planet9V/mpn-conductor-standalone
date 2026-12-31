# MPN Conductor

<div align="center">

![MPN Logo](https://img.shields.io/badge/MPN-Conductor-FFD700?style=for-the-badge&logo=music&logoColor=black)
![Version](https://img.shields.io/badge/version-3.7-blue?style=for-the-badge)
![Tests](https://img.shields.io/badge/tests-84%20passing-green?style=for-the-badge)
![Wiki](https://img.shields.io/badge/wiki-34%20pages-purple?style=for-the-badge)
![License](https://img.shields.io/badge/license-MIT-orange?style=for-the-badge)

**Musical Psychometric Notation System**

*Where Psychology Becomes Symphony*

[Quick Start](#quick-start) • [Features](#-new-in-v37) • [📖 Wiki](/wiki) • [Platform Support](#-platform-support) • [Theory](#-mckenney-lacan-theory)

</div>

---

## Current Web App Guide (Quick Start & Key Limits)

For full step-by-step directions, worked examples, keyboard shortcuts, and route maps, see **[`docs/USER_GUIDE.md`](docs/USER_GUIDE.md)** or open **Wiki → Tab VIII: User Guide & Examples (`/wiki`)** inside the app (no sign-in required).

- **Navigation**: Desktop `Studio · Wizard · Scripts · Academy · Vault` · Mobile `Studio · Scripts · Academy · Vault` (*Voice Lab is paused from primary nav; underlying code remains intact.*)
- **Complete KJV Bible (`/scripts`)**: All 66 books, 1,189 chapters, and 31,102 verses embedded locally with zero truncation, `Prev`/`Next` + arrow-key auto-centered chapter jump strip, **Recently Opened** strip, and direct handoff to the Academy.
- **Church Music Evolution & Modal Academy (`/epochs`)**: 3 tabs — **1. Chronological Timeline**, **2. Mode Lab: Dorian vs Phrygian** (e.g., *Philippians 2:5–11*), and **3. Compare a Book** (sticky era headers, `Expand full chapter`, `Dorian vs Phrygian` jump, `Copy Link`, `Copy Text`, `Conduct This Epoch`).
- **4-Step Wizard (`/mpn-conductor`)**: Historical Epoch & Church Mode quick-presets, `Music Only` default, and `4–256` bars (`96/128/192/256` presets).
- **Studio (`/studio`)**: Collapsible left/right inspector drawers, `Focus Score`, auto-scrolling Measure Range Jumper, **Resume Last Work** ribbon, and keyboard shortcuts (`Space`, `←`/`[`, `→`/`]`, `Esc`, `?`).
- **Vault (`/vault`)**: **2 GiB / file** Cloud Storage (**126.6 MiB** chunked cloud profile fallback), one-click Copy OT / NT / Full KJV Bible, sorting (`Newest` / `Largest` / `Name`), and `Clear search & filter`.
- **Extended Backend Limits**: `maxDuration = 300s`, up to **256 bars**, **2M chars / 200 scenes / 32 actors / 2,000 lines** play import, **16k chars / 12 beats** Lyria prompt.
- **Legacy Redirects**: `/observatory` & `/studio-mockups` → `/studio`, `/plans` → `/pricing`, `/wizard` → `/mpn-conductor`.
- **Unit Tests**: `npx --yes tsx --test src/lib/historical-epochs.test.ts src/lib/limits-and-library.test.ts src/lib/workspace-shortcuts.test.ts src/lib/workspace-resume.test.ts` (21 tests).

---

## The Vision

**What if human psychology could be heard?**

MPN Conductor transforms the invisible landscape of the psyche into orchestral music. Every trauma, every defense mechanism, every shift in consciousness becomes a note, a chord, a symphonic movement. This isn't random sound generation—it's a mathematically rigorous translation of psychological states into music, grounded in the **McKenney-Lacan theoretical framework**.

A therapist tracking a client's progress over time. A filmmaker scoring a scene based on character psychology rather than surface emotion. A researcher studying the relationship between personality and musical preference. An artist exploring the sound of their own mind.

**MPN Conductor makes the inaudible audible.**

---

## ✨ New in v3.7

### 🧠 PSYCHOSCORE v2 - AI-Powered Generation

The heart of MPN is now powered by **PSYCHOSCORE**, a custom transformer architecture that generates MIDI directly from psychological profiles:

- **57-Dimensional Psychometric Vector** → 768D MusicGen embedding space
- **Hierarchical LoRA Adapters** - Planner (skeleton) + Performance (notes)
- **DPO Alignment** - Trained with CLAP-based preference optimization
- **Chain-of-Thought** - Multi-step musical reasoning (tempo → mode → key → instruments)

### 🖥️ Dual-Platform AI Training

Train and run on the platform that suits you:

| Platform | Hardware | Use Case |
|----------|----------|----------|
| **MacBook** | Apple Silicon (M1-M4) | Local development, inference, symbolic generation |
| **CUDA** | RTX 4070+ / 5070Ti | Full audio training, LoRA fine-tuning |

Both platforms produce identical output—choose based on your hardware.

### 📚 Complete Wiki Documentation (34 Pages)

Comprehensive documentation organized into 9 sections:

| Section | Description |
|---------|-------------|
| **Architecture** | System diagrams, data flow, production audio |
| **Features** | Psychometric calculus, orchestration, export |
| **AI Integration** | PSYCHOSCORE, AudioLDM, voice synthesis |
| **Database** | Schema, optimization, pgvector embeddings |
| **Deployment** | Docker, environment configuration |
| **Development** | Phase audit, timeline, task history |
| **Reference** | System glossary (200+ terms) |
| **Theory** | McKenney-Lacan implementation mapping |

### 🎤 Voice & Speech Analysis

Analyze voice recordings to extract psychometric profiles:

- **Wav2Vec2 XLSR** - Multilingual emotion detection
- **Whisper V3** - Transcription with sentiment
- **XLM-RoBERTa** - Personality from text
- **Fusion Module** - Combine audio + text signals

### 📤 Export System

Multiple output formats for different workflows:

| Format | Dimensions | Use Case |
|--------|------------|----------|
| **MIDI** | - | DAW import, further editing |
| **WAV** | 44.1kHz | Direct playback, video sync |
| **PDF Standard** | 8.5×11" | Performer parts |
| **PDF Conductor** | 11×17" landscape | Podium scores (28pt staff) |

---

## 🎯 Use Cases

### 🎬 Film & Media Scoring
Generate temp tracks that match character psychology, not just surface emotion. A character's Dark Triad score influences musical tension. Their DISC profile determines instrument assignment. The result: scores that feel psychologically true.

### 🧠 Therapeutic Applications
Track a client's psychological state over time and hear the progression. Therapists can use the musical output as a discussion tool—"What do you notice about this melody?"

### 🎮 Game Audio
Generate adaptive music that responds to player psychological profiling. Calm players hear different music than anxious ones. The system adapts in real-time.

### 📊 Research
Study the relationship between personality dimensions and musical preference. Generate controlled stimuli for psychological research on music perception.

### 🎨 Artistic Expression
Composers can use psychometric profiles as creative constraints. Generate music from personality assessments and develop it further with traditional tools.

---

## 🧮 McKenney-Lacan Theory

MPN Conductor implements a rigorous mathematical framework for psychological-to-musical translation:

### Core Equations

```
τ (Trauma) → Dynamic Intensity
  dynamics = map(τ, [0,1], [pp, fff])

H (Entropy) → Rhythmic Complexity  
  rhythm_complexity = H × polyrhythm_coefficient

RSI Registers → Modal Selection
  Real → Phrygian (raw, primal)
  Symbolic → Ionian (structured)
  Imaginary → Lydian (dreamlike)
```

### Psychometric Dimensions (57D Vector)

| Dimension | Components | Musical Mapping |
|-----------|------------|-----------------|
| DISC | D, I, S, C | Instrument family |
| OCEAN | O, C, E, A, N | Harmony, texture |
| RSI | Real, Symbolic, Imaginary | Mode selection |
| Trauma | τ ∈ [0,1] | Dynamics |
| Entropy | H ∈ [0,1] | Rhythmic stability |
| Dark Triad | Narc, Mach, Psyc | Timbre modulation |
| Stability | Borromean cohesion | Tonal resolution |

### Neo-Riemannian Operations

Chord progressions follow mathematically defined transformations:
- **P (Parallel)** - Major ↔ Minor
- **L (Leading-tone)** - Shift by leading tone
- **R (Relative)** - Major → relative minor

---

## 🖥️ Platform Support

### MacBook (Apple Silicon)

```bash
# Optimized for M1/M2/M3/M4 Pro/Max
cd ml/psychoscore_v2
python -m venv venv && source venv/bin/activate
pip install -r requirements_v2.txt

# Run inference server (MPS backend)
python -m inference.server_v2
```

**Capabilities:**
- ✅ Full symbolic MIDI generation
- ✅ v2 inference with LoRA adapters
- ✅ Speech analysis (Wav2Vec2)
- ⚠️ Audio training requires CUDA

### CUDA (RTX 4070Ti / 5070Ti)

```bash
# Training repository
git clone https://github.com/Planet9V/psychoscore-v2-training
cd psychoscore-v2-training

# Install with CUDA support
pip install -r requirements.txt

# Run full v2 training
python train_performance_cuda.py
```

**Capabilities:**
- ✅ Full audio generation (MusicGen)
- ✅ LoRA training (Planner + Performance)
- ✅ DPO alignment training
- ✅ xformers acceleration

---

## Quick Start

### Prerequisites

- Node.js 20.0.0+
- Python 3.11+ (for ML features)
- Docker (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/Planet9V/mpn-conductor-standalone.git
cd mpn-conductor-standalone

# Install frontend dependencies
npm install

# Start development server
npm run dev

# (Optional) Start ML server
cd ml/psychoscore_v2
source venv/bin/activate
python -m inference.server_v2
```

Open [http://localhost:3000](http://localhost:3000):
- `/mpn-conductor` - Main conductor's score
- `/mpn-reference` - Reference dictionary
- `/mpn-lab` - Experimental tools
- `/wiki` - Complete documentation

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           MPN CONDUCTOR v3.7                                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐        │
│  │   Next.js 15    │────▶│   FastAPI ML    │────▶│   PostgreSQL    │        │
│  │   Frontend      │     │   Server        │     │   + pgvector    │        │
│  │   (React 19)    │     │   (Python 3.14) │     │   (pg16)        │        │
│  └────────┬────────┘     └────────┬────────┘     └─────────────────┘        │
│           │                       │                                          │
│           │              ┌────────┴────────┐                                 │
│           │              │                 │                                 │
│           ▼              ▼                 ▼                                 │
│  ┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐            │
│  │   Tone.js       │   │   PSYCHOSCORE   │   │   MusicGen      │            │
│  │   Synthesis     │   │   v2 (LoRA)     │   │   AudioLDM      │            │
│  │   (Browser)     │   │   (MPS/CUDA)    │   │   (CUDA)        │            │
│  └─────────────────┘   └─────────────────┘   └─────────────────┘            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## API Endpoints

### Generation

```bash
# Generate MIDI from psychometric profile
POST /generate
{
  "disc": [0.8, 0.6, 0.3, 0.5],
  "trauma": 0.4,
  "entropy": 0.5
}

# Generate with v2 audio (CUDA only)
POST /generate-v2/
{
  "trauma": 0.3,
  "entropy": 0.5,
  "duration": 10.0
}
```

### Analysis

```bash
# Analyze voice recording
POST /api/psychoscore/analyze-voice
Content-Type: multipart/form-data
audio: <file>

# Analyze existing music
POST /api/psychoscore/analyze-music
Content-Type: multipart/form-data
audio: <file>

# Analyze group dynamics
POST /api/psychoscore/analyze-group
{ "profiles": [...] }
```

### Export

```bash
# Export as MIDI
POST /export/midi { "midi_base64": "..." }

# Export as WAV
POST /export/wav { "midi_base64": "..." }

# Export as PDF score
POST /export/pdf { "midi_base64": "...", "format": "conductor" }
```

---

## Testing

```bash
# Run ML tests (84 tests)
cd ml/psychoscore_v2
pytest tests/ -v

# Run frontend tests
npm run test

# Run E2E tests
npm run test:e2e
```

### Test Coverage

| Category | Tests | Status |
|----------|-------|--------|
| Speech Modules | 10 | ✅ |
| Audio Analysis | 7 | ✅ |
| OctupleMIDI | 6 | ✅ |
| Group GNN | 5 | ✅ |
| v2 Endpoint | 5 | ✅ |
| McKenney-Lacan | 19 | ✅ |
| API Integration | 13 | ✅ |
| Export | 9 | ✅ |
| **Total** | **84** | ✅ |

---

## Development Phases

MPN Conductor has been developed through 22 carefully planned phases:

| Phase | Status | Description |
|-------|--------|-------------|
| 1-5 | ✅ | v1 Training Infrastructure |
| 6 | ⏳ | v1 Evaluation (human review pending) |
| 7 | ✅ | Deep Research (16 documents) |
| 8-13 | ✅ | v2 Infrastructure & Training |
| 14 | ⏳ | v2 Evaluation & Deploy |
| 15-16 | ✅ | Speech & Music Analysis |
| 17-19 | ✅ | OctupleMIDI, GNN, CUDA Training |
| 22 | ✅ | Test Suite (84 tests) |

See `/wiki/development/phase-audit` for detailed ICE scoring.

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Run tests (`pytest tests/ -v && npm run test`)
4. Commit changes (`git commit -m 'feat: add amazing feature'`)
5. Push to branch (`git push origin feature/amazing-feature`)
6. Open a Pull Request

---

## License

MIT License - see [LICENSE](LICENSE) for details.

---

## Acknowledgments

- **McKenney-Lacan Theory** - Theoretical framework for ψ → ♪ transformation
- **AEON Cyber** - Original research and development
- **Meta AI** - MusicGen and AudioCraft
- **LAION** - CLAP embeddings
- **OpenAI** - Whisper speech recognition

---

<div align="center">

**MPN Conductor v3.7** | 22 Phases | 34 Wiki Pages | 84 Tests | Built with ♪ and ψ

*"The unconscious is structured like a symphony"*

</div>
