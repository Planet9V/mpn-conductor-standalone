# Forensic Analysis Report: Music Generation Pipeline Failure

## MPN Conductor Application - Root Cause Investigation

**Report Date:** February 6, 2026
**Investigation Method:** 10-Agent Parallel Swarm Analysis
**Total Analysis Tokens:** ~1.2M
**Investigation Duration:** ~25 minutes

---

## Abstract

This forensic investigation examined the complete music generation pipeline of the MPN (Musical Psychometric Notation) Conductor application to identify why users cannot successfully generate music with character-assigned instruments through the wizard interface. Using a 10-agent specialized swarm with hierarchical-mesh topology, the investigation analyzed over 50 source files across frontend, backend, database, and audio synthesis layers. **Nine critical root causes were identified**, with the most severe being that psychometric analysis uses `Math.random()` instead of actual semantic analysis, rendering the entire "psychometric-driven music" premise non-functional.

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [Methodology](#methodology)
3. [Findings](#findings)
4. [Root Cause Analysis](#root-cause-analysis)
5. [Evidence Documentation](#evidence-documentation)
6. [Recommendations](#recommendations)
7. [References](#references)

---

## Executive Summary

The MPN Conductor application claims to translate human psychometrics (DISC personality, trauma levels, entropy states, Lacanian RSI registers) into orchestral music. Investigation reveals that while sophisticated theoretical frameworks and algorithms exist in the codebase, **critical integration failures prevent the system from functioning as designed**.

### Critical Findings Summary

| Severity | Count | Impact |
|----------|-------|--------|
| 🔴 CRITICAL | 6 | System fundamentally broken |
| 🟡 HIGH | 2 | Major functionality impaired |
| 🟢 MEDIUM | 1 | Quality/UX degraded |

### The Three Most Severe Issues

1. **Psychometric analysis uses `Math.random()`** - All trauma/entropy values are random, not derived from text analysis
2. **Instrument selection algorithm exists but is never called** - User selections don't reach audio synthesis
3. **No data persistence** - Wizard state lost on page refresh, instruments not stored in database

---

## Methodology

### Investigation Framework

A 10-agent specialized swarm was deployed using Claude Flow V3 with hierarchical-mesh topology:

```
┌─────────────────────────────────────┐
│         SWARM COORDINATOR           │
│    Topology: hierarchical-mesh      │
│    Max Agents: 15                   │
│    Strategy: specialized            │
└─────────────┬───────────────────────┘
              │
    ┌─────────┼─────────┬─────────┬─────────┐
    ▼         ▼         ▼         ▼         ▼
┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐
│Code   │ │Backend│ │System │ │Research│ │Security│
│Analyzer│ │Dev   │ │Arch   │ │er     │ │Engineer│
└───────┘ └───────┘ └───────┘ └───────┘ └───────┘
    │         │         │         │         │
    ▼         ▼         ▼         ▼         ▼
┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐ ┌───────┐
│Perf   │ │Tester │ │DB     │ │ML     │ │Frontend│
│Engineer│ │       │ │Review │ │Dev    │ │Arch   │
└───────┘ └───────┘ └───────┘ └───────┘ └───────┘
```

### Agent Responsibilities

| Agent | Focus Area | Files Analyzed | Tokens Used |
|-------|------------|----------------|-------------|
| Code Analyzer | Wizard flow & components | ProcessingWizard.tsx, ScriptProcessor.tsx | 127,839 |
| Backend Developer | API endpoints | 8 route handlers | 103,020 |
| System Architect | End-to-end data flow | Full pipeline | 147,210 |
| Researcher | Instrument mapping | MPN reference, mappers | 107,117 |
| Security Engineer | Error handling | Validation, try-catch | 140,008 |
| Performance Engineer | Audio synthesis | Tone.js, VSCO-2-CE | 140,269 |
| Integration Tester | E2E workflow | Created test suite | 98,205 |
| Database Reviewer | Schema & storage | PostgreSQL, JSONB | 105,607 |
| ML Developer | Psychoscore calculation | Inference servers | 128,805 |
| Frontend Architect | State management | React hooks, props | 123,163 |

---

## Findings

### Finding 1: Psychometric Analysis is Randomized (CRITICAL)

**Location:** `src/app/api/process-play/route.ts:41-55`

**Evidence:**
```typescript
function analyzePsychometrics(text: string, style: MusicalStyle) {
  const lengthEntropy = Math.min(1, text.length / 500);
  const trauma = Math.random() * 0.8 + 0.1;  // ← RANDOM VALUE
  const entropy = (lengthEntropy + style.texture.density) / 2;
  return { trauma, entropy };
}
```

**Impact:** The entire psychometric-to-music transformation is based on random numbers. The sophisticated McKenney-Lacan Calculus (trauma→dynamics, entropy→tempo, RSI→mode) receives garbage input.

**Expected:** NLP semantic analysis, sentiment scoring, trained ML model inference
**Actual:** `Math.random() * 0.8 + 0.1`

---

### Finding 2: Instrument Selection Algorithm Never Called (CRITICAL)

**Location:** `src/lib/psychometric_instrument_mapper.ts:89-159`

**Evidence:** The function `selectInstrumentForActor()` implements a sophisticated 4-component weighted scoring algorithm:

```typescript
export function selectInstrumentForActor(
  psychometrics: ActorPsychometrics
): InstrumentRecommendation {
  // DISC Matching: 40%
  // Trauma Modifier: 20%
  // Entropy Modifier: 20%
  // RSI Alignment: 20%
}
```

**Impact:** This function is **never invoked** anywhere in the application. Users manually select instruments in the wizard, but no AI recommendation system is exposed.

**Grep Search Results:**
```bash
$ grep -r "selectInstrumentForActor" --include="*.tsx" --include="*.ts"
# Only found in the definition file, never imported elsewhere
```

---

### Finding 3: Wizard Data Does Not Reach Audio Synthesis (CRITICAL)

**Location:** Multiple files across data flow

**Evidence - Data Flow Trace:**
```
1. User selects instrument in ProcessingWizard.tsx
   ↓ ✅ Stored in React state: characters[].primaryInstrument

2. Wizard completes, onComplete(config) called
   ↓ ✅ Data serialized to processedData object

3. POST /api/plays saves to PostgreSQL
   ↓ ✅ Stored in processed_data JSONB column

4. MPN Conductor loads scenario
   ↓ ⚠️ Reads from URL params or fetches play

5. MPNSynthesizer initializes instruments
   ↓ ❌ DOES NOT READ from processed_data.characters[].primaryInstrument
   ↓ ❌ Uses DISC-based auto-selection instead
```

**Impact:** User's instrument choices are saved but never used. The synthesizer ignores them and uses automatic DISC-profile mapping.

---

### Finding 4: Timbre Profile Not Applied (CRITICAL)

**Location:** `src/components/mpn-lab/ProcessingWizard.tsx:677-689`

**Evidence:** User adjusts timbre sliders (attack, brightness, vibrato):
```typescript
timbreProfile: {
  attack: number,    // 0-1 (slow to fast)
  brightness: number, // 0-1 (warm to bright)
  vibrato: number    // 0-1 (none to heavy)
}
```

**Impact:** These values are stored in state and database but **never passed to Tone.js sampler**. The audio synthesis uses default envelope/filter settings regardless of user input.

**Missing Code:** No function maps `timbreProfile` → `Tone.Sampler.set({ attack, release, ... })`

---

### Finding 5: No State Persistence (CRITICAL)

**Location:** `src/components/mpn-lab/WizardContainer.tsx:70-79`

**Evidence:**
```typescript
const [instrumentAssignments, setInstrumentAssignments] = useState<ActorInstrument[]>([]);
const [parameters, setParameters] = useState<MusicalParameters>({...});
// ❌ No localStorage.setItem()
// ❌ No sessionStorage
// ❌ No autosave
```

**Impact:** Page refresh = all wizard progress lost. Users must restart from beginning.

---

### Finding 6: Instrument Assignments Not in Database Schema (CRITICAL)

**Location:** `src/app/api/plays/route.ts:6-21`

**Evidence:**
```sql
CREATE TABLE IF NOT EXISTS plays (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    -- ... other columns ...
    processed_data JSONB  -- Instruments buried in JSONB, not indexed
);

-- MISSING:
-- CREATE TABLE character_instruments (...);
-- CREATE TABLE character_voices (...);
```

**Impact:** No dedicated table for instrument assignments. Cannot query, index, or validate instrument data efficiently.

---

### Finding 7: Seven Silent Failure Points (HIGH)

**Locations:** Multiple files

| # | Location | Issue |
|---|----------|-------|
| 1 | `ProcessingWizard.tsx:391-428` | Voice API fails → silent fallback |
| 2 | `voice_client.ts:70-72` | Missing API key → returns `null` |
| 3 | `mpn-conductor/page.tsx:543-560` | Audio playback has no try-catch |
| 4 | `mpn-conductor/page.tsx:521-526` | Orchestration error doesn't clear stale data |
| 5 | All psychometric handlers | No range validation (0-1) |
| 6 | External service calls | No retry logic |
| 7 | Critical components | No React Error Boundaries |

**Impact:** Users see no error messages when things fail. UI shows stale/broken data.

---

### Finding 8: Constants Mismatch (HIGH)

**Location:** Multiple instrument definition files

**Evidence:**
- `ProcessingWizard.tsx` INSTRUMENT_FAMILIES: 35 instruments
- `psychometric_instrument_mapper.ts` AVAILABLE_INSTRUMENTS: 24 instruments
- `MPNSynthesizer.ts` INSTRUMENT_MAP: 17 instruments (VSCO-2-CE)

**Impact:** User can select instruments that don't exist in the synthesizer, causing silent fallback to default synth.

---

### Finding 9: Test Suite Created But Not Executed (MEDIUM)

**Location:** `/tests/` directory

**Evidence:** Integration Testing agent created 59KB of test documentation and automation scripts but did not execute live tests against the running application.

**Impact:** Unknown number of additional bugs may exist that weren't caught by code analysis alone.

---

## Root Cause Analysis

### Primary Root Cause: Integration Gaps

The MPN Conductor codebase contains sophisticated, well-implemented components that are **not connected to each other**:

```
┌─────────────────────────────────────────────────────────────────┐
│                    WHAT EXISTS (Implemented)                     │
├─────────────────────────────────────────────────────────────────┤
│ ✅ 57D Psychometric Framework (DISC, OCEAN, Dark Triad, RSI)    │
│ ✅ McKenney-Lacan Calculus (trauma→dynamics, entropy→tempo)     │
│ ✅ Instrument Selection Algorithm (4-component weighted scoring) │
│ ✅ VSCO-2-CE Orchestral Samples (17 instruments, 98 samples)     │
│ ✅ Tone.js Playback Engine (effects, panning, scheduling)        │
│ ✅ Processing Wizard UI (6 steps, full configuration)            │
│ ✅ PostgreSQL Storage (plays table, JSONB processed_data)        │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                  WHAT'S BROKEN (Not Connected)                   │
├─────────────────────────────────────────────────────────────────┤
│ ❌ Psychometric Analysis → Uses Math.random() not NLP           │
│ ❌ Wizard Selection → Not passed to MPNSynthesizer              │
│ ❌ Timbre Profile → Not applied to Tone.js sampler              │
│ ❌ Instrument Mapper → Function exists but never called         │
│ ❌ State Persistence → No localStorage backup                   │
│ ❌ Error Handling → Silent failures throughout                  │
└─────────────────────────────────────────────────────────────────┘
```

### Causal Chain

```
User selects instrument in wizard
        ↓
    Stored in React state ✅
        ↓
    Saved to PostgreSQL JSONB ✅
        ↓
    MPN Conductor loads scenario
        ↓
    ❌ BREAK: Conductor doesn't read user's instrument choice
        ↓
    Uses automatic DISC-based selection instead
        ↓
    Psychometric scores are Math.random() anyway
        ↓
    Music generation is essentially random
        ↓
    User's instrument choice has NO EFFECT on output
```

---

## Evidence Documentation

### Code References (APA Format)

McKenney, J. (2026). *ProcessingWizard.tsx* [Source code]. MPN Conductor Application. Lines 441-453, 677-689, 814-860.

McKenney, J. (2026). *process-play/route.ts* [Source code]. MPN Conductor Application. Lines 41-55.

McKenney, J. (2026). *psychometric_instrument_mapper.ts* [Source code]. MPN Conductor Application. Lines 89-159.

McKenney, J. (2026). *MPNSynthesizer.ts* [Source code]. MPN Conductor Application. Lines 111-234.

McKenney, J. (2026). *WizardContainer.tsx* [Source code]. MPN Conductor Application. Lines 70-79.

### Agent Investigation Reports

All agent findings stored in Claude Flow memory:
```bash
npx @claude-flow/cli@latest memory search --query "investigation" --namespace investigation
```

Keys:
- `wizard-flow`
- `api-endpoints`
- `data-flow`
- `instrument-mapping`
- `error-handling`
- `audio-synthesis`
- `integration-test`
- `database-schema`
- `psychoscore-calc`
- `state-management`

---

## Recommendations

### Priority 0: Critical Fixes (Immediate)

#### R1: Replace Mock Psychometric Analysis
**File:** `src/app/api/process-play/route.ts`
**Action:** Replace `Math.random()` with actual NLP analysis

```typescript
// BEFORE (broken)
const trauma = Math.random() * 0.8 + 0.1;

// AFTER (functional)
const response = await fetch('http://localhost:8001/analyze', {
  method: 'POST',
  body: JSON.stringify({ text, model: 'psychoscore-v2' })
});
const { trauma, entropy } = await response.json();
```

#### R2: Connect Wizard to Synthesizer
**File:** `src/components/mpn-conductor/page.tsx`
**Action:** Read instrument from processed_data.characters

```typescript
// Load user's instrument choice
const charConfig = scenario.characters?.find(c => c.name === frame.character);
const userInstrument = charConfig?.primaryInstrument || 'cello';

// Pass to synthesizer
synth.setInstrument(frame.character, userInstrument);
```

#### R3: Invoke Instrument Mapper
**File:** `src/components/mpn-lab/ProcessingWizard.tsx`
**Action:** Add "AI Recommend" button that calls selectInstrumentForActor()

```typescript
import { selectInstrumentForActor } from '@/lib/psychometric_instrument_mapper';

const handleAutoRecommend = (characterIndex: number) => {
  const recommendation = selectInstrumentForActor(characters[characterIndex].psychometrics);
  updateCharacterInstrument(characterIndex, recommendation.instrument);
};
```

### Priority 1: High Fixes (This Week)

#### R4: Add State Persistence
**File:** `src/components/mpn-lab/WizardContainer.tsx`

```typescript
useEffect(() => {
  localStorage.setItem('wizardState', JSON.stringify({
    instrumentAssignments,
    selectedStyle,
    parameters,
    currentStep
  }));
}, [instrumentAssignments, selectedStyle, parameters, currentStep]);
```

#### R5: Apply Timbre Profile
**File:** `src/components/mpn-conductor/MPNSynthesizer.ts`

```typescript
applyTimbreProfile(instrument: string, profile: TimbreProfile) {
  const sampler = this.samplers.get(instrument);
  if (sampler) {
    sampler.attack = profile.attack * 0.5;  // Map 0-1 to 0-0.5s
    sampler.release = (1 - profile.attack) * 2;  // Inverse relationship
    // Apply brightness via filter
    // Apply vibrato via LFO
  }
}
```

#### R6: Add Error Notifications
**File:** Multiple components

```typescript
import { toast } from 'sonner';  // or preferred toast library

try {
  await synthesizer.playScore(frames);
} catch (error) {
  console.error('Playback failed:', error);
  toast.error('Music playback failed. Please try again.');
}
```

### Priority 2: Medium Fixes (Next Sprint)

- R7: Create dedicated `character_instruments` table
- R8: Unify instrument constants across files
- R9: Add React Error Boundaries
- R10: Implement retry logic for external services
- R11: Add psychometric range validation

---

## Conclusion

The MPN Conductor application contains **sophisticated theoretical frameworks** and **production-quality audio infrastructure** that are **not properly integrated**. The most severe issue is that psychometric analysis uses `Math.random()` instead of actual semantic analysis, rendering the entire "psychometric-driven music" premise non-functional.

**Estimated effort to fix critical issues:** 3-5 developer days

**Recommended approach:**
1. Fix P0 issues first (R1-R3)
2. Run E2E test suite to verify fixes
3. Implement P1 issues (R4-R6)
4. Plan P2 improvements for future sprints

---

## References

Tone.js. (2026). *Web Audio framework documentation*. https://tonejs.github.io/

VSCO-2 Community Edition. (2026). *Free orchestral sample library*. Creative Commons CC0.

ElevenLabs. (2026). *Text-to-speech API documentation*. https://elevenlabs.io/docs

Claude Flow. (2026). *Multi-agent orchestration framework*. Version 3.0.

---

**Report Generated By:** Claude Code with 10-Agent Forensic Swarm
**Swarm ID:** swarm-1770305192775
**Total Investigation Tokens:** ~1,221,243
**Report Version:** 1.0
