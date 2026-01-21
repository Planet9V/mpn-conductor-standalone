# MPN Music Conductor App: Full Capabilities Audit
*Comprehensive Evaluation of Inputs, Outputs, and Interactive Features*

---

## Executive Summary

The **MPN (Musical Psychometric Notation) Conductor App** is a sophisticated multi-modal system that bridges **psychology** and **music** through a unified theoretical framework. It can:
1. **Generate** music from psychological profiles
2. **Interpret** psychological states from music
3. **Render** emotional speech synchronized with music
4. **Visualize** complex psychometric states through 15+ experimental visualizations

---

## 1. INPUTS (What the System Accepts)

### 1.1 Psychometric Profiles (57 Dimensions)
The core input is a structured psychometric profile:

| Category | Parameters | Range | Description |
|----------|------------|-------|-------------|
| **DISC** | D, I, S, C | 0-1 | Dominance, Influence, Steadiness, Compliance |
| **OCEAN (Big Five)** | O, C, E, A, N | 0-1 | Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism |
| **RSI (Lacanian)** | real, symbolic, imaginary | 0-1 (sum=1) | Psychoanalytic registers |
| **Trauma** | trauma | 0-1 | Psychological trauma intensity |
| **Entropy** | entropy | 0-1 | Chaos/unpredictability level |
| **Dark Triad** | machiavellianism, narcissism, psychopathy | 0-1 | Subclinical personality traits |
| **Cognitive Biases** | string[] | N/A | Active cognitive biases (e.g., "confirmation_bias") |
| **Physics State** | hamiltonian_energy, ising_spin, granovetter_threshold, lyapunov_exponent | Various | Mathematical physics modeling |

### 1.2 Text Inputs
- **Script/Play Text:** Theatrical scripts parsed for character analysis
- **Text Prompts:** Natural language descriptions for music generation
- **SSML Markup:** Structured speech synthesis markup

### 1.3 Audio Inputs (v2 Planned)
- **Speech Audio:** Dutch, English, German voice recordings
- **Music Audio:** Audio files for interpretation/deconstruction

---

## 2. OUTPUTS (What the System Produces)

### 2.1 Music Outputs
| Output Type | Format | Source Component |
|-------------|--------|------------------|
| **Symbolic MIDI** | Base64-encoded MIDI | `psychoscore_client.ts` / `server.py` |
| **Multi-Track Orchestral MIDI** | MIDI with 4-6 GM instruments | `PsychoscoreInference.generate()` |
| **Audio (Planned)** | WAV/MP3 via MusicGen | `ai_music_client.ts` |

### 2.2 Speech Outputs
| Output Type | Format | Source Component |
|-------------|--------|------------------|
| **Emotional TTS** | WAV Audio | `emotional_tts_renderer.ts` |
| **SSML** | XML Markup | `buildAzureSSML()`, `buildBarkPrompt()` |

### 2.3 Visualization Outputs
The `src/components/mpn-lab/` contains **15+ experimental visualizations**:

| Visualization | Type | Description |
|---------------|------|-------------|
| `BorromeanKnot` | 3D Topology | RSI register visualization |
| `DialecticGraph` | Network Graph | Character relationship dynamics |
| `EpidemicPhase` | Epidemiology Sim | Emotion contagion modeling |
| `LorenzAttractor` | Chaos Theory | Strange attractor for entropy |
| `NematicDirector` | Physics Sim | Liquid crystal alignment |
| `NeuralPlasma` | Particle System | Neural activation patterns |
| `NeuralPropagation` | Wave Sim | Signal propagation |
| `PercolationMap` | Phase Transition | Threshold dynamics |
| `PersistenceBarcode` | Topological Data Analysis | Feature persistence |
| `SevenBandWaveform` | Audio Viz | Psychoacoustic frequency bands |
| `SpectralWaterfall` | 3D Spectrogram | Time-frequency analysis |
| `StateEvolution7D` | Dimensionality | 7D state trajectory |
| `TensorHypercube` | Higher Dim | Tensor visualization |
| `TonnetzGrid` | Music Theory | Harmonic space navigation |
| `TuringPatterns` | Morphogenesis | Reaction-diffusion patterns |

### 2.4 Document Outputs
- **Score Notation:** VexFlow rendered sheet music (`ConductorScoreVexFlow.tsx`)
- **Processing Reports:** Analysis reports (`ProcessingReport.tsx`)
- **Export Formats:** PDF, MIDI, JSON (`score_exporter.ts`, `ExportButton.tsx`)

---

## 3. INTERACTIVE FEATURES

### 3.1 Real-Time Controls
| Feature | Component | Description |
|---------|-----------|-------------|
| **Psychometric Dials** | `Dial.tsx`, `AdjustmentDial.tsx` | Adjust DISC/OCEAN/RSI in real-time |
| **Timeline Scrubber** | `TimelineScrubber.tsx` | Navigate through composition timeline |
| **Preset Manager** | `PresetManager.tsx` | Save/load psychometric presets |
| **Style Selector** | `StyleSelector.tsx` | Choose musical styles |

### 3.2 Processing Workflows
| Feature | Component | Description |
|---------|-----------|-------------|
| **Script Processor** | `ScriptProcessor.tsx` | Parse theatrical scripts |
| **Processing Wizard** | `ProcessingWizard.tsx` (57KB!) | Multi-step composition wizard |
| **AI Script Validator** | `AIScriptValidator.tsx` (42KB) | LLM-powered script analysis |
| **Scenario Driver** | `ScenarioDriver.tsx` | Drive scene-by-scene generation |

### 3.3 API Endpoints (13 Routes)
| Route | Method | Description |
|-------|--------|-------------|
| `/api/psychoscore` | POST | Generate MIDI from psychometrics |
| `/api/tts` | POST | Text-to-speech synthesis |
| `/api/ssml` | POST | SSML generation |
| `/api/analyze-script` | POST | Analyze theatrical script |
| `/api/process-play` | POST | Process full play |
| `/api/plays` | GET/POST | CRUD for plays |
| `/api/projects` | GET/POST | CRUD for projects |
| `/api/styles` | GET | Get available styles |
| `/api/voices` | GET | Get available TTS voices |
| `/api/variants` | GET/POST | Manage score variants |
| `/api/regenerate` | POST | Regenerate sections |
| `/api/auth` | POST | Authentication |
| `/api/admin` | Various | Admin functions |

---

## 4. BACKEND ENGINES

### 4.1 Python `mpn_engine`
| Module | Purpose |
|--------|---------|
| `core/` | Core MPN theory implementation |
| `theory/` | Music theory rules |
| `text/` | Text processing |
| `output/` | MIDI/Score rendering |

### 4.2 ML `psychoscore`
| Component | Purpose |
|-----------|---------|
| `inference/server.py` | FastAPI inference server |
| `train/` | Model training pipeline |
| `data/` | Dataset generation & tokenization |
| `training_set_enhancement/` | V2 research specs (11 protocols) |

---

## 5. EXTERNAL INTEGRATIONS

| Service | Purpose | Status |
|---------|---------|--------|
| **OpenRouter** | LLM API (Gemini/Claude) | ✅ Active |
| **ElevenLabs** | Voice synthesis | ✅ Active |
| **Azure Speech** | Emotional TTS | ✅ Active |
| **HuggingFace** | MusicGen (planned) | ⏳ Planned |
| **CLAP** | Audio-text alignment | ⏳ v2 |

---

## 6. COMPLETENESS RATINGS

| Capability | Current | Target (v2) | Gap |
|------------|---------|-------------|-----|
| Psychometric → MIDI | 9/10 | 10/10 | OctupleMIDI/Foundation Model |
| MIDI → Psychometric | 6/10 | 9/10 | Deep MIR Protocol |
| Speech → Psychometric | 0/10 | 8/10 | Multilingual SER |
| Group Dynamics | 0/10 | 7/10 | GNN Protocol |
| Real-time Interaction | 7/10 | 9/10 | WebSocket streaming |
| Multilingual (DE/NL) | 2/10 | 8/10 | Whisper + XLM-RoBERTa |

---

## 7. RESEARCH ENHANCEMENT LIBRARY

The `ml/psychoscore/data/training_set_enhancement/` folder contains **11 strategic protocols** for v2:

1. `01_dataset_acquisition_strategy.md`
2. `02_representation_protocol.md` (OctupleMIDI)
3. `03_continuous_architecture_spec.md`
4. `04_rlhf_critic_design.md`
5. `05_hierarchical_planning_workflow.md`
6. `06_multilingual_audio_speech_protocol.md`
7. `07_master_strategy_optimal_training_set.md`
8. `08_avant_garde_specs.md` (Quantum/Liquid)
9. `09_social_dynamics_protocol.md` (GNN)
10. `10_deep_mir_protocol.md` (Psychoacoustics)
11. `11_fifty_percent_blueprint.md` (50% Improvement Strategy)

---

## 8. CONCLUSION

The MPN Conductor App is a **highly capable multi-modal system** with:
- **57-dimension psychometric input**
- **Orchestral MIDI generation**
- **Emotional speech synthesis**
- **15+ scientific visualizations**
- **13 API endpoints**

The v2 enhancement protocols will address the remaining gaps in **Speech Analysis**, **Group Dynamics**, and **Deep Music Interpretation** to achieve a **50%+ improvement** in overall capability.
