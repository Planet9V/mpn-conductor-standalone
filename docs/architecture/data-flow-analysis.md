# Data Flow Analysis: Wizard → Audio Playback

**Analysis Date**: 2026-02-06
**Scope**: Complete data flow tracing from wizard submission through audio synthesis
**Status**: ✅ Investigation Complete

---

## Executive Summary

### Critical Finding: Mock Psychometric Analysis
The primary data integrity issue is in `/api/process-play/route.ts:analyzePsychometrics()` which uses `Math.random()` for trauma calculation instead of real NLP analysis. This means all "psychometric" scores are currently randomized placeholders.

### Data Flow Stages
```
1. Frontend State (ScenarioDriver)
   ↓
2. API Request (/api/process-play) [⚠️ MOCK ANALYSIS HERE]
   ↓
3. Database Storage (PostgreSQL)
   ↓
4. Psychoscore Calculation (psychometric_calculus.ts)
   ↓
5. Instrument Mapping (GeniusComposer.ts)
   ↓
6. Audio Synthesis (MPNSynthesizer.ts)
   ↓
7. Playback Output (Tone.js)
```

---

## Stage 1: Frontend State → API Request

### Component: `ScenarioDriver.tsx`

**State Variables:**
```typescript
selectedScenario: LiteraryScenario
currentFrame: number
isPlaying: boolean
audioEnabled: boolean
```

**Data Structure:**
```typescript
interface ScenarioFrame {
  name: string
  description: string
  trauma: number        // 0-1
  entropy: number       // 0-1
  focusLayer: number    // -1 (all) or 0-6
  script?: {
    speaker: string
    text: string
    chord: string
    analysis: string
  }
}
```

**Transformation Point:**
- **Location**: Lines 60-73
- **Method**: `onScenarioChange()` callback
- **Output Payload**: `(trauma, entropy, focusLayer, scenarioName, frameName, script?)`

**Key Behavior:**
- Frame selection updates parent component with psychometric parameters
- Audio trigger: `synth.playFullOrchestra(trauma, entropy, focusLayer)` (line 51)
- Crisis detection: `trauma > 0.9 → playCrisisAlert()` (lines 54-56)

---

## Stage 2: API Request Processing

### Endpoint: `/api/process-play/route.ts`

**Input Payload:**
```json
{
  "playId": "uuid-or-db-id",
  "styleId": "orchestral|jazz|minimalist|avant_garde|electronic"
}
```

### 2.1 Text Parsing

**Function**: `parseTextToFrames()` (lines 7-39)

**Algorithm:**
```typescript
const speakerPatterns = [
  /^([A-Z][A-Z\s]+)[\.:]\s*(.*)$/,           // ALL CAPS: HAMLET: text
  /^([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*[\.:]\s*(.*)$/,  // Title Case: Hamlet: text
  /^([A-Z]{2,}(?:\s+[A-Z]+)*)\.\s+(.*)$/     // CAPS with period: HAMLET. text
]
```

**Output:**
```typescript
Array<{
  speaker: string,
  text: string,
  description: string  // First 100 chars of text
}>
```

**Data Loss:**
- Stage directions `[Enter Hamlet]` filtered out (line 20)
- Parenthetical notes `(aside)` filtered out (line 21)
- Scene markers `ACT I, SCENE II` filtered out (line 22)
- Only dialogue lines ≥10 chars preserved (line 26)
- Limited to 50 frames for performance (line 38)

### 2.2 Psychometric Analysis

**Function**: `analyzePsychometrics()` (lines 41-55)

```typescript
function analyzePsychometrics(text: string, style: MusicalStyle) {
  // ⚠️ CRITICAL: THIS IS MOCK IMPLEMENTATION
  const lengthEntropy = Math.min(text.length / 200, 1);
  const trauma = Math.random() * 0.8 + 0.1;  // ← RANDOM!
  const entropy = (lengthEntropy + style.texture.density) / 2;

  return { trauma, entropy };
}
```

**❌ Data Loss Point #1: MOCK PSYCHOMETRICS**
- **Trauma**: Random value 0.1-0.9 (no semantic analysis)
- **Entropy**: Based on text length and style density only
- **Missing**: No NLP, no sentiment analysis, no semantic embedding
- **Impact**: All "psychometric" scoring is currently placeholder data

### 2.3 Frame Generation

**Process** (lines 90-105):
```typescript
const frames: ScenarioFrame[] = rawFrames.map((rf, i) => {
  const metrics = analyzePsychometrics(rf.text, style);
  return {
    name: `Scene ${i + 1}`,
    description: rf.description,
    trauma: parseFloat(metrics.trauma.toFixed(2)),
    entropy: parseFloat(metrics.entropy.toFixed(2)),
    focusLayer: i % 7,  // Cycle through layers 0-6
    script: {
      speaker: rf.speaker,
      text: rf.text,
      chord: 'TBD',  // Placeholder, filled by orchestrator
      analysis: `Style: ${style.name} | Complexity: ${style.harmony.complexity}`
    }
  };
});
```

**Output:**
```typescript
interface LiteraryScenario {
  id: string,           // Same as playId
  title: string,        // From database
  author: string,
  theme: string,        // e.g., "Orchestral Adaptation"
  color: string,        // UI color code
  frames: ScenarioFrame[]
}
```

---

## Stage 3: Database Storage

### Table: `plays`

**Update Operation** (lines 126-129):
```sql
UPDATE plays
SET is_processed = true,
    processed_data = $1,  -- Full LiteraryScenario as JSON
    description = $2      -- e.g., "Processed as Orchestral"
WHERE id = $3
```

**Schema:**
```typescript
{
  id: uuid,
  title: string,
  author: string,
  source_text: text,
  is_processed: boolean,
  processed_data: jsonb,  // Stores full LiteraryScenario
  description: string,
  created_at: timestamp
}
```

**Data Preservation:**
- ✅ All frames stored with trauma/entropy/focusLayer
- ✅ Script metadata (speaker, text, analysis) preserved
- ✅ Style information embedded in theme/analysis fields
- ⚠️ No versioning - subsequent processing overwrites

---

## Stage 4: Psychoscore Calculation

### File: `psychometric_calculus.ts`

### 4.1 Input Data Structure

```typescript
interface PsychometricState {
  trauma: number;       // 0-1 (from API)
  entropy: number;      // 0-1 (from API)
  rsi: {
    real: number;       // 0-1
    symbolic: number;   // 0-1
    imaginary: number;  // 0-1
  };
  disc?: {             // Optional DISC profile
    D: number;  // Dominance
    I: number;  // Influence
    S: number;  // Steadiness
    C: number;  // Compliance
  };
  darkTriad?: {
    machiavellianism: number;
    narcissism: number;
    psychopathy: number;
  };
  biases?: string[];
}
```

### 4.2 Transformation Functions

#### A. Trauma → Dynamics
**Function**: `traumaToDynamics()` (lines 162-164)

```typescript
// Lookup table (simplified):
trauma < 0.2 → pp (pianissimo, velocity ~20)
trauma 0.2-0.4 → p (piano, velocity ~40)
trauma 0.4-0.6 → mf (mezzo-forte, velocity ~72)
trauma 0.6-0.8 → f (forte, velocity ~95)
trauma > 0.8 → ff (fortissimo, velocity ~110)
```

**Output:**
```typescript
{ velocity: number (0-127), label: string }
```

#### B. Entropy → Rhythm
**Function**: `entropyToRhythm()` (lines 169-186)

**Algorithm:**
```typescript
// Map entropy to stability level
entropy < 0.4 → "strategic" → tempo 60-80 BPM
entropy 0.4-0.7 → "operational" → tempo 80-120 BPM
entropy > 0.7 → "crisis" → tempo 120-180 BPM

// Time signature by entropy
entropy < 0.3 → "4/4" (stable)
entropy 0.3-0.6 → "3/4" (waltz)
entropy 0.6-0.8 → "5/4" (irregular)
entropy > 0.8 → "7/8" (complex)
```

**Output:**
```typescript
{ tempo: number (BPM), timeSignature: string }
```

#### C. RSI → Mode
**Function**: `rsiToMode()` (lines 191-198)

**Keyword Analysis** (lines 236-250):
```typescript
const KEYWORDS_REAL = ['death', 'trauma', 'drive', 'void', 'chaos', 'murder', ...];
const KEYWORDS_SYMBOLIC = ['law', 'order', 'father', 'king', 'crown', 'duty', ...];
const KEYWORDS_IMAGINARY = ['ego', 'mirror', 'love', 'ideal', 'beauty', ...];

// Count keyword matches, normalize to 0-1
```

**❌ Data Loss Point #2: LIMITED RSI ANALYSIS**
- Keyword matching only, no semantic embeddings
- Misses contextual nuance ("death wish" vs "death penalty")
- No understanding of negation or metaphor

**Mode Mapping:**
```typescript
dominant === 'real' → ['phrygian', 'locrian']  // Dark, tense
dominant === 'symbolic' → ['ionian', 'mixolydian']  // Structured
dominant === 'imaginary' → ['lydian', 'whole-tone']  // Ethereal
```

#### D. DISC → Instrument
**Function**: `discToInstrument()` (lines 203-217)

```typescript
INSTRUMENTS_BY_DISC = {
  D: ['trumpet', 'trombone', 'french_horn'],    // Dominant
  I: ['flute', 'clarinet', 'oboe'],             // Influence
  S: ['violin', 'cello', 'viola'],              // Steadiness
  C: ['piano', 'harp', 'celesta']               // Compliance
}

// Select dominant trait, random pick from palette
```

#### E. Master Function
**Function**: `psychometricToMusical()` (lines 290-379)

**Output:**
```typescript
interface MusicalParams {
  tempo: number,          // 60-180 BPM
  timeSignature: string,  // "4/4", "5/4", etc.
  key: string,            // "C Major", "D minor"
  mode: string,           // "ionian", "phrygian"
  dynamic: number,        // MIDI velocity 0-127
  dynamicLabel: string,   // "pp", "mf", "ff"
  articulation: 'legato' | 'staccato' | 'marcato' | 'tenuto' | 'sforzando',
  timbre: {
    attack: number,       // 0-1
    decay: number,
    sustain: number,
    release: number,
    vibrato: number,
    detuning: number,     // cents
    filterCutoff: number  // Hz
  },
  chordType: string,      // "major7", "diminished"
  chordRoot: string,      // "C", "D"
  tension: number,        // 0-1
  instrumentFamily: 'brass' | 'woodwind' | 'strings' | 'keyboard' | 'percussion'
}
```

---

## Stage 5: Instrument Mapping & Melody Generation

### File: `GeniusComposer.ts`

### 5.1 AI Model Integration

**Model Sources** (line 62):
```typescript
type AIModelSource = 'text2midi' | 'psychoscore' | 'hybrid' | 'off';
```

**Priority Chain** (lines 195-294):

#### 1. PSYCHOSCORE Path (Custom Trained Model)
```typescript
if (aiModelSource === 'psychoscore' || 'hybrid') {
  const psychoscoreNotes = await psychoscoreClient.generateMidi({
    trauma, entropy, rsi,
    key, mode, tempo,
    max_bars: Math.ceil(duration / 4),
    temperature: this.aiTemperature
  });
  // Returns: Array<{pitch, duration, startTime, velocity}>
}
```

#### 2. TEXT2MIDI Path (Symbolic MIDI)
```typescript
if (aiModelSource === 'text2midi' || 'hybrid') {
  const symbolicNotes = await aiClient.generateSymbolicMidi({
    trauma, entropy, rsi,
    musicalContext: { key, mode, tempo }
  });
}
```

#### 3. LLM Fallback (OpenRouter/Gemini)
```typescript
const aiResult = await aiClient.generateMelody({
  psychometrics: { trauma, entropy, rsi },
  musicalContext: { key, mode, currentChord, instrument }
});
```

### 5.2 Algorithmic Generation (Fallback)

**When Used:**
- AI models unavailable
- Network errors
- User preference (`aiModelSource === 'off'`)

**Rhythm Pattern Selection** (lines 387-442):
```typescript
selectRhythmPattern(leitmotif, intensity) {
  // Use leitmotif.rhythm if defined
  // Else generate based on style.rhythm parameters

  const baseDivision = style.rhythm.base_division;  // 4, 8, 16, 32
  const syncopation = style.rhythm.syncopation_weight;
  const swing = style.rhythm.swing;

  // Intensity modulation:
  // intensity > 0.7 → faster notes (baseDuration / 2)
  // intensity < 0.3 → longer notes (baseDuration * 2)

  // Apply syncopation, swing feel
  return pattern;
}
```

**Pitch Selection** (lines 304-328):
```typescript
// 1. Get pitches from leitmotif.pitchClasses
let pitches = leitmotif.pitchClasses.map((pc, idx) => {
  const modeOffset = getModeScaleDegrees(mode)[idx % scale.length];
  return (pc % 12) + modeOffset + (baseOctave + 1) * 12;
});

// 2. Apply FRAGMENTATION (Shore technique)
if (trauma > threshold) {
  if (level === 'truncated') → keep 60%
  if (level === 'core_motif') → keep first 4 notes
  if (level === 'interval_only') → every 2nd note
}

// 3. Generate melody with variations:
// - Octave jumps for intensity > 0.7
// - Lower octave for intensity < 0.3
// - Passing tones between structural notes
```

**Output Format:**
```typescript
interface NoteEvent {
  pitch: string,        // "C4", "D#5"
  midiNote: number,     // 60, 75
  duration: number,     // beats (0.25, 0.5, 1, 2, 4)
  startBeat: number,    // position in measure
  velocity: number,     // 0-127 (or 0-1 depending on context)
  articulation: string  // 'legato', 'staccato', etc.
}
```

### 5.3 Harmony Generation

**Function**: `orchestrateChord()` (lines 564-625)

**Process:**
```typescript
// 1. Get chord offsets using harmony rules
const offsets = applyHarmonyRules(chordType, params);
// Examples:
// major → [0, 4, 7]
// minor → [0, 3, 7]
// dominant7 → [0, 4, 7, 10]
// major9 → [0, 4, 7, 11, 14]

// 2. Apply style complexity for extensions
if (complexity > 0.3) add 7th
if (complexity > 0.6) add 9th
if (complexity > 0.7) add 11th
if (complexity > 0.9) add 13th

// 3. Apply dissonance tolerance for alterations
if (dissonance_tolerance > 0.6) → b9, #11

// 4. Distribute voices by orchestration mode
if (mode === 'FULL_ORCHESTRA') → wide voicing + bass
if (mode === 'MINIMALIST_VOID') → sparse (root + 5th only)
if (mode === 'JAZZ_NOIR') → rootless voicing with extensions
if (mode === 'CHAMBER_DEATH') → close voicing, max 4 voices
```

---

## Stage 6: Audio Synthesis

### File: `MPNSynthesizer.ts`

### 6.1 Audio Engine: Tone.js v15+

**Initialization** (lines 64-314):
```typescript
await Tone.start();

// Effects Chain
reverb = new Tone.Reverb({ decay: 3.5, wet: 0.3 });
chorus = new Tone.Chorus({ frequency: 4, depth: 0.5 });
delay = new Tone.PingPongDelay({ delayTime: "8n", feedback: 0.2 });
distortion = new Tone.Distortion({ distortion: 0.4 });
masterLimit = new Tone.Limiter(-2);

// Spatial Panning (Orchestral Seating)
stringsPan = new Tone.Panner(-0.6);   // Left
brassPan = new Tone.Panner(0.5);      // Right
woodwindPan = new Tone.Panner(-0.2);  // Center-Left
percPan = new Tone.Panner(0);         // Center
padPan = new Tone.Panner(0);          // Stereo
```

### 6.2 Sample Library: VSCO-2-CE

**Instruments** (lines 116-130):
```typescript
const vscoInstruments = {
  violin: { A2, A3, B2, B4, C4, D3, D5, E4, G2 },
  viola: { A3, B2, B4, C2, C4, D2, D3, E2, E4, F3, G2 },
  cello: { B1, B3, C1, C3, D2, E1, F2, G1 },
  contrabass: { A0, A1, C2, E0, E1, G2 },
  trumpet: { C3, C5, D4, F2, F4 },
  trombone: { A1, A2, A3, C3, F1, F2, F3 },
  french_horn: { A2, A3, D2, D3, F3 },
  tuba: { A0, A1, D1 },
  flute: { A3, A4, A5, C3, C4, C5, E3, E4, E5, G3, G4 },
  bassoon: { A0, A1, A2, A3, C2, C3, D1, D2, E2, F1 },
  harp: { A2, A4, A6, B1, B3, B5, C3, C5, D2, D4 },
  timpani: { D2, F2, A2, C3, E3 },
  piano: { A2, A3, A4, A5, C3, C4, C5, C6 }
};
```

**Loading Process** (lines 133-164):
```typescript
// Parallel loading with 15s timeout
await Promise.race([
  Promise.all(loadPromises),
  new Promise(r => setTimeout(r, 15000))
]);

// Route to panners by family
if (strings) → stringsPan
if (brass) → brassPan
if (woodwind) → woodwindPan
if (percussion) → percPan
else → padPan
```

**Salamander Grand Piano** (CDN, lines 167-187):
```typescript
baseUrl: "https://tonejs.github.io/audio/salamander/"
// 88-key coverage, high-quality samples
```

### 6.3 Fallback Synth Chain

**Created for each family** (lines 196-231):

```typescript
// Strings: FMSynth (bowed string approximation)
stringsSynth = new Tone.PolySynth(Tone.FMSynth, {
  harmonicity: 3.5,
  modulationIndex: 10,
  envelope: { attack: 0.3, decay: 0.5, sustain: 0.7, release: 1.2 }
});

// Brass: MonoSynth with filter (bright, punchy)
brassSynth = new Tone.PolySynth(Tone.MonoSynth, {
  oscillator: { type: "sawtooth" },
  filterEnvelope: { baseFrequency: 300, octaves: 3.5 }
});

// Woodwinds: AMSynth (pulse/triangle mix)
woodwindSynth = new Tone.PolySynth(Tone.AMSynth, {
  harmonicity: 2.0,
  oscillator: { type: "triangle" }
});

// Default: Basic Synth
defaultSynth = new Tone.PolySynth(Tone.Synth);
```

**❌ Data Loss Point #3: SAMPLER FALLBACK**
- If samples fail to load → silent fallback to synth
- No UI indication of degraded audio quality
- Timbral authenticity lost

### 6.4 Playback Methods

#### A. `triggerOrchestra()` (lines 319-385)
**Purpose**: Direct psychometric → audio (for ScenarioDriver)

```typescript
triggerOrchestra(trauma, entropy, focusLayer) {
  // 1. Modulate effects
  distortion.distortion = max(0, (trauma - 0.7) * 2);
  chorus.frequency = 2 + entropy * 10;
  reverb.wet = 0.3 + entropy * 0.4;

  // 2. Select chord voicing by layer & trauma
  const notes = LAYER_NOTES[focusLayer || 4];
  if (trauma > 0.8) notes += tritone;

  // 3. Trigger instruments
  contrabass.triggerAttackRelease(notes[0], duration);
  strings.triggerAttackRelease(notes.slice(1), duration);

  if (entropy > 0.6) winds.trigger(...);
  if (trauma > 0.5) brass.trigger(...);

  // 4. Noise burst for chaos
  if (entropy > 0.6) noiseSynth.trigger(...);
}
```

#### B. `playStaves()` (lines 390-495)
**Purpose**: Full score playback from Orchestrator

```typescript
playStaves(staves, tempo) {
  const beatDuration = 60 / tempo;

  staves.forEach(stave => {
    // 1. Resolve instrument name
    instrumentName = normalize(stave.instrument);
    resolvedInstrument = INSTRUMENT_MAP[instrumentName];
    sampler = samplers.get(resolvedInstrument);

    // 2. Select synth (sampler or fallback)
    if (sampler && sampler.loaded) {
      activeSynth = sampler;
      synthType = 'SAMPLER';
    } else {
      activeSynth = fallbackSynths.get(family);
      synthType = 'SYNTH_FAMILY';
    }

    // 3. Trigger notes
    stave.notes.forEach(note => {
      const time = now + (note.startBeat * beatDuration);
      const duration = note.duration * beatDuration;
      const velocity = note.velocity / 127;

      activeSynth.triggerAttackRelease(
        note.pitch,    // "C4", "D#5"
        duration,      // seconds
        time,          // absolute time
        velocity       // 0-1
      );
    });
  });
}
```

**Instrument Mapping** (lines 407-438):
```typescript
const INSTRUMENT_MAP = {
  // Strings
  'violin': 'violin', 'viola': 'viola', 'cello': 'cello',
  'contrabass': 'contrabass', 'bass': 'contrabass',

  // Brass
  'trumpet': 'trumpet', 'trombone': 'trombone',
  'french_horn': 'french_horn', 'horn': 'french_horn',

  // Woodwinds
  'flute': 'flute', 'clarinet': 'bassoon',  // fallback
  'oboe': 'bassoon', 'bassoon': 'bassoon',

  // Keys
  'piano': 'piano', 'harp': 'harp'
};
```

---

## Stage 7: Playback Integration

### Hook: `useMPNSynthesizer()` (lines 667-715)

**Exposed Methods:**
```typescript
{
  initialize: () => Promise<void>,
  playFullOrchestra: (trauma, entropy, focusLayer) => void,
  playScore: (staves, tempo) => void,
  playCrisisAlert: () => void,
  setVolume: (volume) => void,
  stopAll: () => void,
  isLoaded: boolean
}
```

**Usage in ScenarioDriver:**

```typescript
// 1. Initialization (user interaction required for audio context)
handleEnableAudio() {
  if (!audioInitialized) {
    await synth.initialize();
    setAudioInitialized(true);
  }
  setAudioEnabled(!audioEnabled);
}

// 2. Frame playback
useEffect(() => {
  const frame = selectedScenario.frames[currentFrame];
  if (frame && audioEnabled) {
    synth.playFullOrchestra(frame.trauma, frame.entropy, frame.focusLayer);

    if (frame.trauma > 0.9) {
      setTimeout(() => synth.playCrisisAlert(), 300);
    }
  }
}, [currentFrame, audioEnabled]);

// 3. Volume control
useEffect(() => {
  synth.setVolume(volume);  // 0-1 → decibels conversion
}, [volume]);
```

---

## Data Loss & Integration Gaps

### 🔴 CRITICAL: Mock Psychometric Analysis

**Location**: `/api/process-play/route.ts:analyzePsychometrics()` (lines 41-55)

**Issue:**
```typescript
const trauma = Math.random() * 0.8 + 0.1;  // ← RANDOM VALUES
```

**Impact:**
- All "psychometric" scores are placeholder data
- No semantic analysis of text content
- No sentiment detection
- No emotional arc tracking
- Random trauma means unpredictable musical output

**Fix Required:**
1. Integrate NLP library (e.g., natural, compromise, or cloud API)
2. Implement semantic analysis:
   - Sentiment scoring (positive/negative/neutral)
   - Emotional intensity detection
   - Topic modeling for RSI dimensions
3. Use trained model for trauma/entropy prediction:
   - Fine-tune transformer model on labeled dramatic text
   - Or use existing emotion classification models

**Alternative:**
- Integrate PSYCHOSCORE model API directly in wizard flow
- Stream text to `/api/psychoscore/generate` during processing

---

### 🟠 HIGH: No Real-Time Feedback Loop

**Location**: ScenarioDriver → API → Database flow

**Issue:**
- Frame processing is one-shot during wizard
- No dynamic re-analysis based on playback performance
- No user feedback mechanism to refine psychometric mapping

**Impact:**
- Musical output locked to initial (random) analysis
- Cannot adapt to user preference
- No learning/improvement over time

**Fix Required:**
1. Add streaming analysis endpoint:
   ```
   GET /api/analyze-frame?text=...&speaker=... → {trauma, entropy, rsi}
   ```
2. Real-time psychometric updates:
   ```typescript
   onFrameChange() {
     const analysis = await fetch('/api/analyze-frame', {...});
     updatePsychometrics(analysis);
     triggerAudio(analysis);
   }
   ```
3. User feedback collection:
   - "Too intense" / "Too calm" buttons
   - Store corrections in database
   - Train refinement model

---

### 🟡 MEDIUM: Limited RSI Analysis

**Location**: `psychometric_calculus.ts:analyzeRSI()` (lines 236-250)

**Issue:**
```typescript
// Keyword matching only
KEYWORDS_REAL.forEach(k => {
  if (lowerText.includes(k)) attractors.real += 1;
});
```

**Impact:**
- Misses contextual nuance
- No semantic understanding
- Fails on metaphor, negation, synonyms

**Example Failures:**
- "death wish" counted as Real (keyword: "death")
- "death penalty" also Real (same keyword)
- Context completely ignored

**Fix Required:**
1. Use embeddings for semantic similarity:
   ```typescript
   const embedding = await getEmbedding(text);
   const realScore = cosineSimilarity(embedding, REAL_PROTOTYPE);
   ```
2. Or use trained classifier:
   - Fine-tune BERT on RSI-labeled corpus
   - Multi-label classification (real/symbolic/imaginary)

---

### 🟡 MEDIUM: AI Model Availability

**Location**: `GeniusComposer.ts:composeMelody()` (lines 195-294)

**Issue:**
- Silent fallback to algorithmic generation
- No indication to user
- Quality degradation not communicated

**Impact:**
- User expects AI-generated melody
- Gets algorithmic pattern instead
- Confusion about system capabilities

**Fix Required:**
1. Add health checks:
   ```typescript
   const modelStatus = await checkModelAvailability();
   if (!modelStatus.psychoscoreReady) {
     showWarning("Using fallback melody generation");
   }
   ```
2. UI indicator:
   - 🟢 AI Model Active
   - 🟡 Fallback Mode
   - 🔴 Audio Only (no AI)

---

### 🟢 LOW: Sample Loading Failures

**Location**: `MPNSynthesizer.ts:initialize()` (lines 111-194)

**Issue:**
```typescript
onerror: (e) => {
  console.warn(`Failed to load ${instrument}:`, e);
  resolve();  // ← Silent failure
}
```

**Impact:**
- Samples fail → silent fallback to synth
- User doesn't know audio quality is degraded
- Timbral authenticity lost

**Fix Required:**
1. Track loading status:
   ```typescript
   const loadStatus = {
     loaded: ['violin', 'cello', ...],
     failed: ['trumpet', 'harp'],
     fallback: ['trumpet', 'harp']
   };
   ```
2. Display in UI:
   - "Orchestral samples: 10/13 loaded"
   - "Using synthesized brass (samples unavailable)"

---

## Data Format Transformations

### Flow Diagram

```
Raw Text (string)
  ↓ [Regex Parsing]
ScriptFrame[] (speaker/text/description)
  ↓ [Mock Psychometric Analysis]
ScenarioFrame[] (trauma/entropy/focusLayer)
  ↓ [Database Storage as JSON]
LiteraryScenario (with all metadata)
  ↓ [Profile Lookup + RSI Analysis]
PsychometricState (full profile data)
  ↓ [Reference Lookup Tables]
MusicalParams (tempo, key, mode, dynamics, timbre)
  ↓ [AI or Algorithmic Composition]
NoteEvent[] (pitch, duration, velocity, articulation)
  ↓ [Tone.js Sampler/Synth]
Audio Output (real-time synthesis)
```

### Transformation Matrix

| Stage | Input Format | Output Format | Method | Data Loss |
|-------|-------------|---------------|--------|-----------|
| 1. Text Parse | `string` | `ScriptFrame[]` | Regex | Stage dir, notes |
| 2. Psychometrics | `ScriptFrame` | `ScenarioFrame` | **MOCK RANDOM** | ❌ All semantic |
| 3. Database | `ScenarioFrame[]` | `LiteraryScenario` | JSON serialize | None |
| 4. State Build | `ScenarioFrame` | `PsychometricState` | Profile lookup | None |
| 5. Music Params | `PsychometricState` | `MusicalParams` | Lookup tables | ⚠️ RSI keywords |
| 6. Composition | `MusicalParams` | `NoteEvent[]` | AI/algorithmic | ⚠️ AI fallback |
| 7. Synthesis | `NoteEvent[]` | Audio | Tone.js | ⚠️ Sample fallback |

---

## Recommendations

### Immediate (P0)
1. **Replace mock psychometric analysis** with real NLP or trained model
2. **Add sample loading status** to UI
3. **Implement health checks** for AI model availability

### Short-term (P1)
4. **Add real-time analysis endpoint** for dynamic psychometric updates
5. **Implement user feedback collection** for psychometric refinement
6. **Add semantic RSI analysis** using embeddings or classifier

### Long-term (P2)
7. **Train custom psychoscore model** on dramatic literature corpus
8. **Implement reinforcement learning** from user corrections
9. **Add A/B testing framework** for psychometric → music mappings

---

## Conclusion

The data flow from wizard to audio is architecturally sound with clear transformation stages. The **primary issue is the mock psychometric analysis** which undermines the entire system's premise. Once replaced with real semantic analysis, the pipeline will function as designed with proper psychometric → musical parameter mapping.

The audio synthesis layer is robust with multiple fallback mechanisms. The main gaps are in transparency (sample loading, AI availability) and real-time adaptation (feedback loops, dynamic analysis).

---

**Analysis stored in memory**: `namespace=investigation, key=data-flow`
