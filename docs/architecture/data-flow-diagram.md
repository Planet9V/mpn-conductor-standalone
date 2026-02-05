# Data Flow Diagram: Complete Pipeline

## Visual Architecture Map

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 1: FRONTEND STATE (ScenarioDriver.tsx)                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  User Interaction                  State Management                        │
│  ┌──────────────┐                 ┌──────────────────┐                    │
│  │ Select Play  │────────────────▶│ selectedScenario │                    │
│  │ Select Frame │────────────────▶│ currentFrame     │                    │
│  │ Play/Pause   │────────────────▶│ isPlaying        │                    │
│  │ Audio Toggle │────────────────▶│ audioEnabled     │                    │
│  └──────────────┘                 └──────────────────┘                    │
│                                             │                               │
│                                             ▼                               │
│                                   ┌──────────────────┐                     │
│                                   │ Frame Selector   │                     │
│                                   │ (lines 60-73)    │                     │
│                                   └──────────────────┘                     │
│                                             │                               │
│                                             ▼                               │
│                         onScenarioChange(trauma, entropy,                  │
│                                           focusLayer, name, script)        │
└─────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 2: API PROCESSING (/api/process-play/route.ts)                       │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  POST /api/process-play                                                    │
│  ┌──────────────────────────────────────────────┐                         │
│  │ Request Payload:                             │                         │
│  │ { playId: "uuid", styleId: "orchestral" }    │                         │
│  └──────────────────────────────────────────────┘                         │
│                      │                                                      │
│                      ▼                                                      │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ 1. Fetch Play from Database                         │                  │
│  │    SELECT * FROM plays WHERE id = $1                │                  │
│  └─────────────────────────────────────────────────────┘                  │
│                      │                                                      │
│                      ▼                                                      │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ 2. parseTextToFrames()                              │                  │
│  │    Input: source_text (raw play text)               │                  │
│  │    ┌─────────────────────────────────────────┐      │                  │
│  │    │ Regex Speaker Patterns:                 │      │                  │
│  │    │ - /^([A-Z]+)[\.:]\s*(.*)$/              │      │                  │
│  │    │ - /^([A-Z][a-z]+)\s*[\.:]\s*(.*)$/      │      │                  │
│  │    │ - /^([A-Z]{2,})\.\s+(.*)$/              │      │                  │
│  │    └─────────────────────────────────────────┘      │                  │
│  │    Output: [{speaker, text, description}]           │                  │
│  │    Data Loss: Stage directions, notes filtered out  │                  │
│  └─────────────────────────────────────────────────────┘                  │
│                      │                                                      │
│                      ▼                                                      │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ 3. analyzePsychometrics() ⚠️ CRITICAL ISSUE         │                  │
│  │    Input: text, style                               │                  │
│  │    ┌─────────────────────────────────────────┐      │                  │
│  │    │ ❌ MOCK IMPLEMENTATION:                 │      │                  │
│  │    │                                         │      │                  │
│  │    │ lengthEntropy = min(length/200, 1)     │      │                  │
│  │    │ trauma = random() * 0.8 + 0.1          │      │                  │
│  │    │ entropy = (lengthEntropy + density) / 2│      │                  │
│  │    │                                         │      │                  │
│  │    │ NO SEMANTIC ANALYSIS                    │      │                  │
│  │    │ NO NLP                                  │      │                  │
│  │    │ NO SENTIMENT DETECTION                  │      │                  │
│  │    └─────────────────────────────────────────┘      │                  │
│  │    Output: {trauma, entropy}                        │                  │
│  └─────────────────────────────────────────────────────┘                  │
│                      │                                                      │
│                      ▼                                                      │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ 4. Generate ScenarioFrame[]                         │                  │
│  │    frames = rawFrames.map((rf, i) => ({             │                  │
│  │      name: `Scene ${i+1}`,                          │                  │
│  │      description: rf.description,                   │                  │
│  │      trauma: metrics.trauma,                        │                  │
│  │      entropy: metrics.entropy,                      │                  │
│  │      focusLayer: i % 7,                             │                  │
│  │      script: { speaker, text, chord, analysis }     │                  │
│  │    }))                                              │                  │
│  └─────────────────────────────────────────────────────┘                  │
│                      │                                                      │
│                      ▼                                                      │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ 5. Build LiteraryScenario                           │                  │
│  │    {id, title, author, theme, color, frames[]}      │                  │
│  └─────────────────────────────────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 3: DATABASE STORAGE (PostgreSQL)                                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  UPDATE plays                                                              │
│  SET is_processed = true,                                                  │
│      processed_data = $1,    ← Full LiteraryScenario as JSONB             │
│      description = $2        ← "Processed as Orchestral"                  │
│  WHERE id = $3                                                             │
│                                                                             │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ plays table schema:                                 │                  │
│  │ ┌─────────────────┬──────────┬────────────────┐    │                  │
│  │ │ id              │ uuid     │ PRIMARY KEY    │    │                  │
│  │ │ title           │ text     │                │    │                  │
│  │ │ author          │ text     │                │    │                  │
│  │ │ source_text     │ text     │ Raw play text  │    │                  │
│  │ │ is_processed    │ boolean  │ Default false  │    │                  │
│  │ │ processed_data  │ jsonb    │ Scenario data  │    │                  │
│  │ │ description     │ text     │                │    │                  │
│  │ │ created_at      │ timestamp│                │    │                  │
│  │ └─────────────────┴──────────┴────────────────┘    │                  │
│  └─────────────────────────────────────────────────────┘                  │
│                                                                             │
│  Data Preservation: ✅ All frames with trauma/entropy                      │
│                     ✅ Script metadata preserved                           │
│                     ✅ Style info in theme/analysis                        │
│                     ⚠️ No versioning (overwrites)                          │
└─────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 4: PSYCHOSCORE CALCULATION (psychometric_calculus.ts)                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Input: PsychometricState                                                  │
│  ┌────────────────────────────────────────────────┐                       │
│  │ trauma: number (0-1)                           │                       │
│  │ entropy: number (0-1)                          │                       │
│  │ rsi: {real, symbolic, imaginary} (0-1 each)    │                       │
│  │ disc?: {D, I, S, C}                            │                       │
│  │ darkTriad?: {mach, narc, psych}                │                       │
│  │ biases?: string[]                              │                       │
│  └────────────────────────────────────────────────┘                       │
│                        │                                                    │
│                        ▼                                                    │
│  ┌─────────────────────────────────────────────────────┐                  │
│  │ TRANSFORMATION FUNCTIONS                            │                  │
│  ├─────────────────────────────────────────────────────┤                  │
│  │                                                     │                  │
│  │ A. traumaToDynamics()                               │                  │
│  │    trauma → velocity (0-127) + label (pp/mf/ff)    │                  │
│  │    ┌───────────────────────────────────────┐        │                  │
│  │    │ < 0.2 → pp (20)  "pianissimo"         │        │                  │
│  │    │ 0.2-0.4 → p (40)  "piano"             │        │                  │
│  │    │ 0.4-0.6 → mf (72) "mezzo-forte"       │        │                  │
│  │    │ 0.6-0.8 → f (95)  "forte"             │        │                  │
│  │    │ > 0.8 → ff (110)  "fortissimo"        │        │                  │
│  │    └───────────────────────────────────────┘        │                  │
│  │                                                     │                  │
│  │ B. entropyToRhythm()                                │                  │
│  │    entropy → tempo (BPM) + timeSignature            │                  │
│  │    ┌───────────────────────────────────────┐        │                  │
│  │    │ < 0.4 → strategic → 60-80 BPM, 4/4    │        │                  │
│  │    │ 0.4-0.7 → operational → 80-120, 3/4   │        │                  │
│  │    │ > 0.7 → crisis → 120-180 BPM, 5/4     │        │                  │
│  │    └───────────────────────────────────────┘        │                  │
│  │                                                     │                  │
│  │ C. rsiToMode() ⚠️ KEYWORD MATCHING ONLY             │                  │
│  │    RSI attractors → musical mode                    │                  │
│  │    ┌───────────────────────────────────────┐        │                  │
│  │    │ analyzeRSI(text):                     │        │                  │
│  │    │   Count keywords in text:             │        │                  │
│  │    │   - REAL: [death, trauma, chaos...]   │        │                  │
│  │    │   - SYMBOLIC: [law, order, king...]   │        │                  │
│  │    │   - IMAGINARY: [ego, love, ideal...]  │        │                  │
│  │    │   Normalize to 0-1                    │        │                  │
│  │    │                                       │        │                  │
│  │    │ Dominant register → mode:             │        │                  │
│  │    │   real → phrygian/locrian             │        │                  │
│  │    │   symbolic → ionian/mixolydian        │        │                  │
│  │    │   imaginary → lydian/whole-tone       │        │                  │
│  │    │                                       │        │                  │
│  │    │ ⚠️ Misses context, negation, metaphor │        │                  │
│  │    └───────────────────────────────────────┘        │                  │
│  │                                                     │                  │
│  │ D. discToInstrument()                               │                  │
│  │    DISC profile → instrument                        │                  │
│  │    ┌───────────────────────────────────────┐        │                  │
│  │    │ D (Dominant) → trumpet, trombone      │        │                  │
│  │    │ I (Influence) → flute, clarinet       │        │                  │
│  │    │ S (Steadiness) → violin, cello        │        │                  │
│  │    │ C (Compliance) → piano, harp          │        │                  │
│  │    └───────────────────────────────────────┘        │                  │
│  │                                                     │                  │
│  │ E. psychometricToMusical() - MASTER FUNCTION        │                  │
│  │    Combines all above into MusicalParams            │                  │
│  └─────────────────────────────────────────────────────┘                  │
│                        │                                                    │
│                        ▼                                                    │
│  Output: MusicalParams                                                     │
│  ┌────────────────────────────────────────────────┐                       │
│  │ tempo: 60-180 BPM                              │                       │
│  │ timeSignature: "4/4", "5/4", "7/8"             │                       │
│  │ key: "C Major", "D minor"                      │                       │
│  │ mode: "ionian", "phrygian", "lydian"           │                       │
│  │ dynamic: 0-127 MIDI velocity                   │                       │
│  │ dynamicLabel: "pp", "mf", "ff"                 │                       │
│  │ articulation: legato/staccato/marcato/tenuto   │                       │
│  │ timbre: {attack, decay, sustain, release,      │                       │
│  │          vibrato, detuning, filterCutoff}      │                       │
│  │ chordType: "major7", "diminished"              │                       │
│  │ chordRoot: "C", "D"                            │                       │
│  │ tension: 0-1                                   │                       │
│  │ instrumentFamily: brass/woodwind/strings/keys  │                       │
│  └────────────────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 5: MELODY GENERATION (GeniusComposer.ts)                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Input: Leitmotif + MusicalParams + trauma/entropy                         │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ AI MODEL ROUTING (aiModelSource)                           │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │  Priority 1: PSYCHOSCORE (Custom Trained Model)            │            │
│  │  ┌────────────────────────────────────────────────┐       │            │
│  │  │ psychoscoreClient.generateMidi({               │       │            │
│  │  │   trauma, entropy, rsi,                        │       │            │
│  │  │   key, mode, tempo, max_bars, temperature      │       │            │
│  │  │ })                                             │       │            │
│  │  │ Returns: Array<{pitch, duration, startTime,    │       │            │
│  │  │                  velocity}>                     │       │            │
│  │  └────────────────────────────────────────────────┘       │            │
│  │                    │ (if available)                        │            │
│  │                    ▼                                       │            │
│  │                  SUCCESS → Return NoteEvent[]             │            │
│  │                    │ (if fails)                            │            │
│  │                    ▼                                       │            │
│  │                                                            │            │
│  │  Priority 2: TEXT2MIDI (Symbolic MIDI Generation)         │            │
│  │  ┌────────────────────────────────────────────────┐       │            │
│  │  │ aiClient.generateSymbolicMidi({                │       │            │
│  │  │   trauma, entropy, rsi,                        │       │            │
│  │  │   musicalContext: {key, mode, tempo}           │       │            │
│  │  │ })                                             │       │            │
│  │  │ Returns: ParsedMidiNote[]                      │       │            │
│  │  └────────────────────────────────────────────────┘       │            │
│  │                    │ (if available)                        │            │
│  │                    ▼                                       │            │
│  │                  SUCCESS → Return NoteEvent[]             │            │
│  │                    │ (if fails)                            │            │
│  │                    ▼                                       │            │
│  │                                                            │            │
│  │  Priority 3: LLM FALLBACK (OpenRouter/Gemini)             │            │
│  │  ┌────────────────────────────────────────────────┐       │            │
│  │  │ aiClient.generateMelody({                      │       │            │
│  │  │   psychometrics: {trauma, entropy, rsi},       │       │            │
│  │  │   musicalContext: {key, mode, chord, inst}     │       │            │
│  │  │ })                                             │       │            │
│  │  │ Returns: {notes: [{pitch, duration, vel}]}     │       │            │
│  │  └────────────────────────────────────────────────┘       │            │
│  │                    │ (if available)                        │            │
│  │                    ▼                                       │            │
│  │                  SUCCESS → Return NoteEvent[]             │            │
│  │                    │ (if all fail)                         │            │
│  │                    ▼                                       │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ ALGORITHMIC GENERATION (Fallback)                          │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │ Step 1: Rhythm Pattern Selection                          │            │
│  │ ┌────────────────────────────────────────────────┐       │            │
│  │ │ selectRhythmPattern(leitmotif, intensity):     │       │            │
│  │ │   if leitmotif.rhythm exists → use it          │       │            │
│  │ │   else:                                        │       │            │
│  │ │     baseDivision = style.rhythm.base_division  │       │            │
│  │ │     syncopation = style.syncopation_weight     │       │            │
│  │ │     swing = style.swing                        │       │            │
│  │ │                                                │       │            │
│  │ │     Generate 4-8 note pattern with:            │       │            │
│  │ │     - Intensity modulation (faster/slower)     │       │            │
│  │ │     - Syncopation (off-beat emphasis)          │       │            │
│  │ │     - Swing feel (triplet subdivision)         │       │            │
│  │ └────────────────────────────────────────────────┘       │            │
│  │                                                            │            │
│  │ Step 2: Pitch Selection with Modal Transformation         │            │
│  │ ┌────────────────────────────────────────────────┐       │            │
│  │ │ pitches = leitmotif.pitchClasses.map((pc, i) =>│       │            │
│  │ │   modeOffset = getModeScaleDegrees(mode)[i]    │       │            │
│  │ │   return (pc % 12) + modeOffset + octave       │       │            │
│  │ │ )                                              │       │            │
│  │ └────────────────────────────────────────────────┘       │            │
│  │                                                            │            │
│  │ Step 3: Fragmentation (Shore Technique)                   │            │
│  │ ┌────────────────────────────────────────────────┐       │            │
│  │ │ if trauma > threshold:                         │       │            │
│  │ │   truncated → keep 60% of pitches              │       │            │
│  │ │   core_motif → keep first 4 notes              │       │            │
│  │ │   interval_only → every 2nd note               │       │            │
│  │ └────────────────────────────────────────────────┘       │            │
│  │                                                            │            │
│  │ Step 4: Generate Melody with Variations                   │            │
│  │ ┌────────────────────────────────────────────────┐       │            │
│  │ │ for each rhythm pattern cycle:                 │       │            │
│  │ │   for each note in pattern:                    │       │            │
│  │ │     pitch = pitches[noteIndex % length]        │       │            │
│  │ │                                                │       │            │
│  │ │     Variations:                                │       │            │
│  │ │     - Octave jumps (intensity > 0.7)           │       │            │
│  │ │     - Lower octave (intensity < 0.3)           │       │            │
│  │ │     - Passing tones (random, intensity > 0.4)  │       │            │
│  │ │                                                │       │            │
│  │ │     melody.push({                              │       │            │
│  │ │       pitch, midiNote, duration, startBeat,    │       │            │
│  │ │       velocity, articulation                   │       │            │
│  │ │     })                                         │       │            │
│  │ └────────────────────────────────────────────────┘       │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ HARMONY GENERATION (orchestrateChord)                      │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │ Step 1: Apply Harmony Rules                                │            │
│  │ ┌────────────────────────────────────────────────┐       │            │
│  │ │ Base triad:                                    │       │            │
│  │ │   major → [0, 4, 7]                            │       │            │
│  │ │   minor → [0, 3, 7]                            │       │            │
│  │ │   diminished → [0, 3, 6]                       │       │            │
│  │ │   augmented → [0, 4, 8]                        │       │            │
│  │ │                                                │       │            │
│  │ │ Extensions (by complexity):                    │       │            │
│  │ │   0.3-0.6 → add 7th                            │       │            │
│  │ │   0.6-0.9 → add 9th, 11th                      │       │            │
│  │ │   > 0.9 → add 13th                             │       │            │
│  │ │                                                │       │            │
│  │ │ Alterations (by dissonance tolerance):         │       │            │
│  │ │   > 0.6 → chromatic tensions (b9, #11)         │       │            │
│  │ └────────────────────────────────────────────────┘       │            │
│  │                                                            │            │
│  │ Step 2: Voice Distribution by Orchestration Mode          │            │
│  │ ┌────────────────────────────────────────────────┐       │            │
│  │ │ FULL_ORCHESTRA:                                │       │            │
│  │ │   Wide voicing + bass + all chord tones        │       │            │
│  │ │                                                │       │            │
│  │ │ MINIMALIST_VOID:                               │       │            │
│  │ │   Sparse (root + 5th only)                     │       │            │
│  │ │                                                │       │            │
│  │ │ JAZZ_NOIR:                                     │       │            │
│  │ │   Rootless voicing with extensions             │       │            │
│  │ │                                                │       │            │
│  │ │ CHAMBER_DEATH:                                 │       │            │
│  │ │   Close voicing, max 4 voices                  │       │            │
│  │ └────────────────────────────────────────────────┘       │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  Output: NoteEvent[]                                                       │
│  ┌────────────────────────────────────────────────┐                       │
│  │ pitch: string ("C4", "D#5")                    │                       │
│  │ midiNote: number (60, 75)                      │                       │
│  │ duration: number (beats: 0.25, 0.5, 1, 2, 4)   │                       │
│  │ startBeat: number (position in measure)        │                       │
│  │ velocity: number (0-127 or 0-1)                │                       │
│  │ articulation: string (legato, staccato, etc.)  │                       │
│  └────────────────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 6: AUDIO SYNTHESIS (MPNSynthesizer.ts)                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  Tone.js v15+ Audio Engine                                                 │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ INITIALIZATION                                             │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │ Audio Context: Tone.start()                                │            │
│  │                                                            │            │
│  │ Effects Chain:                                             │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Reverb → Concert Hall (decay 3.5s)        │            │            │
│  │ │ Chorus → 4Hz, depth 0.5                   │            │            │
│  │ │ Delay → PingPongDelay 8n                  │            │            │
│  │ │ Distortion → 0.4 (for brass)              │            │            │
│  │ │ Limiter → -2dB master                     │            │            │
│  │ └────────────────────────────────────────────┘            │            │
│  │                                                            │            │
│  │ Spatial Panning (Orchestral Seating):                     │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Strings → -0.6 (Left)                     │            │            │
│  │ │ Brass → 0.5 (Right)                       │            │            │
│  │ │ Woodwinds → -0.2 (Center-Left)            │            │            │
│  │ │ Percussion → 0 (Center)                   │            │            │
│  │ │ Pad → 0 (Stereo via Reverb/Delay)         │            │            │
│  │ └────────────────────────────────────────────┘            │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ SAMPLE LOADING: VSCO-2-CE Orchestral Samples              │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │ Parallel loading with 15s timeout:                         │            │
│  │                                                            │            │
│  │ ✓ Strings: violin, viola, cello, contrabass               │            │
│  │ ✓ Brass: trumpet, trombone, french_horn, tuba             │            │
│  │ ✓ Woodwinds: flute, bassoon                               │            │
│  │ ✓ Percussion: timpani                                     │            │
│  │ ✓ Keys: piano, harp                                       │            │
│  │ ✓ Salamander Grand Piano (CDN, 88 keys)                   │            │
│  │                                                            │            │
│  │ Each instrument → Tone.Sampler({                           │            │
│  │   urls: {note: "file.mp3", ...},                          │            │
│  │   baseUrl: "/audio/samples/instrument/",                  │            │
│  │   onload: () => console.log("Loaded"),                    │            │
│  │   onerror: () => {                                        │            │
│  │     console.warn("Failed");                               │            │
│  │     resolve(); ⚠️ SILENT FAILURE                          │            │
│  │   }                                                        │            │
│  │ })                                                         │            │
│  │                                                            │            │
│  │ Route to panners by family                                 │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ FALLBACK SYNTH CHAIN                                       │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │ Created for each instrument family:                        │            │
│  │                                                            │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Strings: FMSynth (bowed string approx)    │            │            │
│  │ │   harmonicity 3.5, modulationIndex 10     │            │            │
│  │ │   attack 0.3s, release 1.2s               │            │            │
│  │ └────────────────────────────────────────────┘            │            │
│  │                                                            │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Brass: MonoSynth (bright, punchy)         │            │            │
│  │ │   sawtooth oscillator, lowpass filter     │            │            │
│  │ │   filterEnvelope (Q:3, baseFreq 300Hz)    │            │            │
│  │ └────────────────────────────────────────────┘            │            │
│  │                                                            │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Woodwinds: AMSynth (pulse/triangle mix)   │            │            │
│  │ │   harmonicity 2.0, triangle oscillator    │            │            │
│  │ └────────────────────────────────────────────┘            │            │
│  │                                                            │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Default: Basic Synth (sine wave)           │            │            │
│  │ │   attack 0.1s, release 1.0s               │            │            │
│  │ └────────────────────────────────────────────┘            │            │
│  │                                                            │            │
│  │ ⚠️ Fallback triggered if sampler fails to load             │            │
│  │ ⚠️ No UI indication of quality degradation                 │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────┐            │
│  │ PLAYBACK METHODS                                           │            │
│  ├────────────────────────────────────────────────────────────┤            │
│  │                                                            │            │
│  │ Method A: triggerOrchestra(trauma, entropy, focusLayer)    │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Purpose: Direct psychometric → audio       │            │
│  │ │ Usage: ScenarioDriver frame playback       │            │
│  │ │                                            │            │
│  │ │ 1. Modulate effects by psychometrics:      │            │
│  │ │    distortion = max(0, (trauma-0.7)*2)     │            │
│  │ │    chorus.freq = 2 + entropy*10            │            │
│  │ │    reverb.wet = 0.3 + entropy*0.4          │            │
│  │ │                                            │            │
│  │ │ 2. Select chord by layer & trauma:         │            │
│  │ │    notes = LAYER_NOTES[focusLayer]        │            │
│  │ │    if trauma > 0.8: add tritone            │            │
│  │ │                                            │            │
│  │ │ 3. Trigger instruments:                    │            │
│  │ │    bass → contrabass/cello                 │            │
│  │ │    harmony → violin/viola                  │            │
│  │ │    color (entropy>0.6) → flute/winds       │            │
│  │ │    power (trauma>0.5) → trumpet/brass      │            │
│  │ │    atmosphere → pad synth                  │            │
│  │ │                                            │            │
│  │ │ 4. Noise burst (entropy > 0.6)             │            │
│  │ └────────────────────────────────────────────┘            │            │
│  │                                                            │            │
│  │ Method B: playStaves(staves, tempo)                        │            │
│  │ ┌────────────────────────────────────────────┐            │            │
│  │ │ Purpose: Full score playback               │            │
│  │ │ Usage: Orchestrator output rendering       │            │
│  │ │                                            │            │
│  │ │ For each stave:                            │            │
│  │ │   1. Resolve instrument name:              │            │
│  │ │      normalize → INSTRUMENT_MAP → sampler  │            │
│  │ │                                            │            │
│  │ │   2. Select synth:                         │            │
│  │ │      if sampler.loaded:                    │            │
│  │ │        use sampler [SAMPLER]               │            │
│  │ │      else:                                 │            │
│  │ │        use fallbackSynths[family]          │            │
│  │ │        [SYNTH_FAMILY]                      │            │
│  │ │                                            │            │
│  │ │   3. Trigger notes:                        │            │
│  │ │      for each note in stave.notes:         │            │
│  │ │        time = now + (startBeat * beat)     │            │
│  │ │        duration = note.duration * beat     │            │
│  │ │        velocity = note.velocity / 127      │            │
│  │ │                                            │            │
│  │ │        activeSynth.triggerAttackRelease(   │            │
│  │ │          note.pitch,   // "C4", "D#5"      │            │
│  │ │          duration,     // seconds          │            │
│  │ │          time,         // absolute time    │            │
│  │ │          velocity      // 0-1              │            │
│  │ │        )                                   │            │
│  │ └────────────────────────────────────────────┘            │            │
│  └────────────────────────────────────────────────────────────┘            │
│                                                                             │
│  Output: Real-time Audio Synthesis                                         │
│  ┌────────────────────────────────────────────────┐                       │
│  │ Tone.js Audio Context → Device Speakers        │                       │
│  │ Sample rate: 44.1kHz or 48kHz (browser default)│                       │
│  │ Latency: ~10-50ms depending on buffer size     │                       │
│  └────────────────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────────────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ STAGE 7: PLAYBACK INTEGRATION (useMPNSynthesizer Hook)                     │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  React Hook: useMPNSynthesizer()                                           │
│                                                                             │
│  ┌────────────────────────────────────────────────┐                       │
│  │ Exposed Methods:                               │                       │
│  ├────────────────────────────────────────────────┤                       │
│  │ • initialize() → Promise<void>                 │                       │
│  │ • playFullOrchestra(trauma, entropy, layer)    │                       │
│  │ • playScore(staves, tempo)                     │                       │
│  │ • playCrisisAlert()                            │                       │
│  │ • setVolume(0-1)                               │                       │
│  │ • stopAll()                                    │                       │
│  │ • isLoaded: boolean                            │                       │
│  └────────────────────────────────────────────────┘                       │
│                                                                             │
│  Usage in ScenarioDriver:                                                  │
│  ┌────────────────────────────────────────────────────────┐               │
│  │                                                        │               │
│  │ 1. Audio Initialization (user gesture required):      │               │
│  │    handleEnableAudio() {                              │               │
│  │      if (!audioInitialized) {                         │               │
│  │        await synth.initialize();                      │               │
│  │        setAudioInitialized(true);                     │               │
│  │      }                                                │               │
│  │      setAudioEnabled(!audioEnabled);                  │               │
│  │    }                                                  │               │
│  │                                                        │               │
│  │ 2. Frame Playback (auto-trigger on frame change):     │               │
│  │    useEffect(() => {                                  │               │
│  │      const frame = selectedScenario.frames[current];  │               │
│  │      if (frame && audioEnabled) {                     │               │
│  │        synth.playFullOrchestra(                       │               │
│  │          frame.trauma,                                │               │
│  │          frame.entropy,                               │               │
│  │          frame.focusLayer                             │               │
│  │        );                                             │               │
│  │                                                        │               │
│  │        if (frame.trauma > 0.9) {                      │               │
│  │          setTimeout(() => synth.playCrisisAlert(),    │               │
│  │                     300);                             │               │
│  │        }                                              │               │
│  │      }                                                │               │
│  │    }, [currentFrame, audioEnabled]);                  │               │
│  │                                                        │               │
│  │ 3. Volume Control (reactive slider):                  │               │
│  │    useEffect(() => {                                  │               │
│  │      synth.setVolume(volume);                         │               │
│  │    }, [volume]);                                      │               │
│  │                                                        │               │
│  │ 4. Cleanup (component unmount):                       │               │
│  │    useEffect(() => {                                  │               │
│  │      return () => synth.dispose();                    │               │
│  │    }, []);                                            │               │
│  └────────────────────────────────────────────────────────┘               │
│                                                                             │
│  Output: Interactive Audio Playback                                        │
│  ┌────────────────────────────────────────────────┐                       │
│  │ • User hears orchestral sonification            │                       │
│  │ • Psychometric parameters audibly represented   │                       │
│  │ • Real-time effect modulation                   │                       │
│  │ • Crisis alerts for high trauma                 │                       │
│  │ • Volume control and muting                     │                       │
│  └────────────────────────────────────────────────┘                       │
└─────────────────────────────────────────────────────────────────────────────┘


═════════════════════════════════════════════════════════════════════════════
                           CRITICAL ISSUES SUMMARY
═════════════════════════════════════════════════════════════════════════════

🔴 PRIORITY 1: Mock Psychometric Analysis
   Location: /api/process-play/route.ts:analyzePsychometrics()
   Issue: trauma = Math.random() * 0.8 + 0.1
   Impact: All psychometric scoring is placeholder data
   Fix: Implement real NLP or integrate trained PSYCHOSCORE model

🟠 PRIORITY 2: No Real-Time Feedback Loop
   Location: ScenarioDriver → API → Database flow
   Issue: One-shot processing, no dynamic re-analysis
   Impact: Cannot adapt to user feedback or playback performance
   Fix: Add streaming analysis endpoint + user feedback collection

🟡 PRIORITY 3: Limited RSI Analysis
   Location: psychometric_calculus.ts:analyzeRSI()
   Issue: Keyword matching only, no semantic understanding
   Impact: Misses context, negation, metaphor
   Fix: Use embeddings or trained classifier for semantic analysis

🟡 PRIORITY 4: AI Model Availability
   Location: GeniusComposer.ts:composeMelody()
   Issue: Silent fallback to algorithmic, no user notification
   Impact: Quality degradation not communicated
   Fix: Add health checks + UI indicator (AI/Fallback/Synth mode)

🟢 PRIORITY 5: Sample Loading Failures
   Location: MPNSynthesizer.ts:initialize()
   Issue: Silent fallback to synth when samples fail
   Impact: Timbral quality loss not visible
   Fix: Track loading status + display in UI

═════════════════════════════════════════════════════════════════════════════
```
