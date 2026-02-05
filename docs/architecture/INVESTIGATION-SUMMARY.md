# Data Flow Investigation Summary

**Date**: 2026-02-06
**Investigator**: System Architecture Analysis
**Scope**: Complete data flow from wizard submission to audio output

---

## Investigation Findings

### ✅ What Was Traced

1. **Frontend State Management** (ScenarioDriver.tsx)
   - Frame selection and parameter extraction
   - Audio trigger mechanisms
   - Volume and playback controls

2. **API Processing Pipeline** (/api/process-play/route.ts)
   - Text parsing with regex speaker detection
   - **Psychometric analysis (CRITICAL ISSUE FOUND)**
   - Frame generation and scenario building

3. **Database Storage** (PostgreSQL)
   - Full LiteraryScenario stored as JSONB
   - No data loss at storage layer
   - No versioning (overwrites on re-process)

4. **Psychoscore Calculation** (psychometric_calculus.ts)
   - Trauma → Dynamics mapping
   - Entropy → Rhythm/tempo mapping
   - RSI → Mode selection (limited keyword matching)
   - DISC → Instrument selection

5. **Melody Generation** (GeniusComposer.ts)
   - AI model routing (PSYCHOSCORE → Text2MIDI → LLM → Algorithmic)
   - Rhythm pattern selection with style integration
   - Pitch selection with modal transformation
   - Fragmentation techniques (Shore method)
   - Harmony generation with voicing rules

6. **Audio Synthesis** (MPNSynthesizer.ts)
   - Tone.js v15+ audio engine
   - VSCO-2-CE orchestral sample library
   - Fallback synth chain for missing samples
   - Effects chain (reverb, chorus, delay, distortion)
   - Spatial panning (orchestral seating)

7. **Playback Integration** (useMPNSynthesizer hook)
   - React integration patterns
   - User interaction handling
   - Volume control and cleanup

---

## 🔴 CRITICAL FINDING: Mock Psychometric Analysis

**Location**: `/api/process-play/route.ts` lines 41-55

**Current Implementation**:
```typescript
function analyzePsychometrics(text: string, style: MusicalStyle) {
  const lengthEntropy = Math.min(text.length / 200, 1);
  const trauma = Math.random() * 0.8 + 0.1;  // ← RANDOM!
  const entropy = (lengthEntropy + style.texture.density) / 2;
  return { trauma, entropy };
}
```

**Impact**:
- **All psychometric scores are randomized placeholders**
- No semantic analysis of text content
- No sentiment detection
- No emotional arc tracking
- Musical output unpredictable and disconnected from text meaning

**Why This Matters**:
The entire system premise is "psychometric-driven music generation". Without real psychometric analysis, the system is generating random values and pretending they represent emotional/psychological states.

**Required Fix**:
1. Integrate NLP library for semantic analysis
2. Implement sentiment scoring
3. Use trained model for trauma/entropy prediction
4. OR integrate PSYCHOSCORE API directly in wizard flow

---

## Data Transformation Points

| Stage | Input | Output | Method | Data Loss |
|-------|-------|--------|--------|-----------|
| **1. Text Parse** | Raw play text | ScriptFrame[] | Regex patterns | Stage directions, notes |
| **2. Psychometrics** | ScriptFrame | ScenarioFrame | **MOCK RANDOM** | ❌ **ALL SEMANTIC MEANING** |
| **3. Database** | ScenarioFrame[] | LiteraryScenario JSON | Serialize | None |
| **4. State Build** | ScenarioFrame | PsychometricState | Profile lookup | None |
| **5. Music Params** | PsychometricState | MusicalParams | Lookup tables | ⚠️ RSI keyword limits |
| **6. Composition** | MusicalParams + Leitmotif | NoteEvent[] | AI or algorithmic | ⚠️ AI fallback silent |
| **7. Synthesis** | NoteEvent[] | Audio | Tone.js | ⚠️ Sample fallback silent |

---

## Integration Gaps Identified

### 🟠 HIGH Priority

1. **No Real-Time Feedback Loop**
   - Frame processing is one-shot during wizard
   - No dynamic re-analysis based on playback
   - No user feedback to refine mappings
   - **Fix**: Add streaming analysis endpoint + feedback collection

2. **Limited RSI Analysis**
   - Keyword matching only (lines 236-250 in psychometric_calculus.ts)
   - Misses context, negation, metaphor
   - Example: "death wish" and "death penalty" both trigger "Real"
   - **Fix**: Use embeddings or trained classifier

### 🟡 MEDIUM Priority

3. **AI Model Availability Not Communicated**
   - Silent fallback from PSYCHOSCORE → Text2MIDI → LLM → Algorithmic
   - User doesn't know which generation method was used
   - Quality varies significantly between methods
   - **Fix**: Add health checks + UI indicator

### 🟢 LOW Priority

4. **Sample Loading Failures Silent**
   - VSCO-2-CE samples fail → silent fallback to synth
   - Timbral quality degradation not visible
   - **Fix**: Track loading status + display in UI

---

## Architecture Strengths

### ✅ What Works Well

1. **Robust Audio Synthesis**
   - Multiple fallback layers (Sampler → Family Synth → Default)
   - High-quality orchestral samples (VSCO-2-CE)
   - Professional effects chain with spatial panning
   - Real-time parameter modulation

2. **Comprehensive Musical Mapping**
   - Well-designed psychometric → musical parameter functions
   - Style-aware rhythm and harmony generation
   - Professional composition techniques (fragmentation, voice leading)
   - Multiple AI model integration pathways

3. **Clean Data Flow**
   - Clear separation of concerns across stages
   - Database preserves all metadata
   - React integration follows best practices
   - Proper cleanup and disposal patterns

4. **Extensible Design**
   - Easy to add new instruments/samplers
   - Pluggable AI model sources
   - Configurable style presets
   - Modular effect chain

---

## Recommendations

### Immediate Actions (P0)

1. **Replace mock psychometric analysis**
   ```typescript
   // Instead of:
   const trauma = Math.random() * 0.8 + 0.1;

   // Implement:
   const analysis = await analyzeSentiment(text);
   const trauma = calculateTraumaScore(analysis);
   const entropy = calculateEntropyScore(analysis);
   const rsi = calculateRSI(analysis);
   ```

2. **Add sample loading status to UI**
   ```typescript
   const [loadingStatus, setLoadingStatus] = useState({
     loaded: [],
     failed: [],
     fallback: []
   });
   // Display: "Orchestral samples: 10/13 loaded"
   ```

3. **Implement AI model health checks**
   ```typescript
   const modelStatus = await checkModelHealth();
   // Show UI indicator: 🟢 AI Active / 🟡 Fallback / 🔴 Synth Only
   ```

### Short-term Improvements (P1)

4. **Add real-time analysis endpoint**
   ```typescript
   GET /api/analyze-frame?text=...&speaker=...
   → { trauma, entropy, rsi }
   ```

5. **Implement user feedback collection**
   - "Too intense" / "Too calm" buttons
   - Store corrections in database
   - Train refinement model

6. **Upgrade RSI analysis**
   - Use sentence embeddings (e.g., Sentence Transformers)
   - Or fine-tune BERT on RSI-labeled corpus
   - Multi-label classification approach

### Long-term Enhancements (P2)

7. **Train custom PSYCHOSCORE model**
   - Fine-tune on dramatic literature corpus
   - Label with expert psychometric annotations
   - Validate against human ratings

8. **Implement reinforcement learning**
   - Collect user corrections over time
   - Continuously improve mappings
   - A/B test different parameter configurations

9. **Add comprehensive monitoring**
   - Track which AI models are used
   - Monitor sample loading success rates
   - Measure user satisfaction with output
   - Log psychometric → musical parameter mappings

---

## Documentation Created

1. **data-flow-analysis.md** (25.8 KB)
   - Detailed stage-by-stage analysis
   - Function-level code examination
   - Data loss identification
   - Comprehensive recommendations

2. **data-flow-diagram.md** (66.5 KB)
   - Visual ASCII architecture map
   - All 7 stages illustrated
   - Critical issues highlighted
   - Code snippets at each stage

3. **INVESTIGATION-SUMMARY.md** (this file)
   - Executive summary of findings
   - Prioritized recommendations
   - Quick reference guide

---

## Next Steps

### For Development Team

1. **Priority 1**: Address mock psychometric analysis
   - Evaluate NLP libraries (natural, compromise, cloud APIs)
   - Prototype sentiment scoring integration
   - Test with sample dramatic texts
   - Measure correlation with expected emotional states

2. **Priority 2**: Improve transparency
   - Add sample loading status component
   - Implement AI model health indicator
   - Create user feedback collection system

3. **Priority 3**: Enhance analysis quality
   - Research semantic RSI classification
   - Experiment with embedding-based approaches
   - Consider fine-tuning transformer models

### For Product Team

1. **User Communication**
   - Document current limitations
   - Set expectations about "psychometric" accuracy
   - Explain difference between AI vs algorithmic generation

2. **Feedback Collection**
   - Design simple feedback UI
   - Create dataset for model improvement
   - Establish baseline quality metrics

3. **Feature Planning**
   - Prioritize real psychometric analysis
   - Consider phased rollout of improvements
   - Plan for continuous learning system

---

## Conclusion

The data flow architecture is **fundamentally sound** with well-designed transformation stages and robust audio synthesis. The **critical bottleneck** is the mock psychometric analysis which undermines the system's core value proposition.

**Once the psychometric analysis is replaced with real semantic processing**, the system will function as designed with authentic emotional-to-musical parameter mapping.

The audio layer is production-ready with comprehensive fallback mechanisms. The main improvements needed are in **transparency** (UI indicators) and **adaptability** (real-time feedback loops).

---

**Investigation Complete** ✅
**Memory Storage**: Failed (tool issue) - Data preserved in this file instead
**Documentation**: Complete and version controlled
