# Test Suite Documentation

> **Version:** 1.0.0
> **Last Updated:** 2026-01-22
> **Total Tests:** 103+ (43 ML + 60 Frontend)

---

## Quick Reference

```bash
# Run all ML tests
cd ml/psychoscore_v2 && source venv/bin/activate && pytest tests/ -v

# Run all Frontend tests
npm run test

# Run E2E tests
npm run test:e2e

# Full preflight check
npm run preflight
```

---

## Test Architecture

```
NPM Music Conductor Tests
├── Frontend (TypeScript/Vitest)
│   ├── src/__tests__/              # Unit tests
│   ├── src/lib/__tests__/          # Library tests
│   ├── src/components/mpn-lab/__tests__/  # Component tests
│   └── tests/                      # Playwright E2E
├── ML Backend (Python/Pytest)
│   └── ml/psychoscore_v2/tests/    # Pytest suites
└── MPN Engine (Python/Pytest)
    └── mpn_engine/tests/           # Core calculus tests
```

---

## Test Categories

### 1. Psychometric Calculus (`src/__tests__/psychometric_calculus.test.ts`)

Tests the core transformation engine that converts psychometric states to musical parameters.

| Function | Description | Tests |
|----------|-------------|-------|
| `psychometricToMusical()` | Full transformation pipeline | 5 |
| `traumaToDynamics()` | τ → velocity/dynamic label | 3 |
| `entropyToRhythm()` | H → tempo/time signature | 3 |
| `rsiToMode()` | RSI → musical mode | 4 |
| `discToInstrument()` | DISC → instrument selection | 3 |
| `chordToTension()` | Chord → tension value | 4 |
| `analyzeRSI()` | Text → RSI extraction | 4 |

**Key Invariants Tested:**
- τ ∈ [0, 1] → velocity ∈ [20, 127]
- H ∈ [0, 1] → tempo ∈ [30, 200] BPM
- RSI components always sum to 1.0

---

### 2. ML Pipeline Tests (`ml/psychoscore_v2/tests/`)

| File | Phase | Coverage | Tests |
|------|-------|----------|-------|
| `test_all_modules.py` | 15-17 | Speech, Audio, Tokenizer | 47 |
| `test_group_gnn.py` | 18 | Group dynamics GNN | 5 |
| `test_music_analysis.py` | 16 | CLAP, Features | 3 |
| `test_v2_endpoint.py` | 20 | v2 Generation API | 5 |
| `test_voice_endpoint.py` | 15 | Voice analysis | 1 |
| `test_mckenney_lacan.py` | 22 | Theory calculus | 15 |

**Phase 15: Speech Emotion Recognition**
- `TestWav2VecEncoder` - Paralinguistic feature extraction
- `TestWhisperTranscriber` - Speech-to-text
- `TestPersonalityDetector` - OCEAN/DISC detection
- `TestFusionModule` - Multimodal fusion

**Phase 16: Music Audio Analysis**
- `TestCLAPEmbedder` - Audio → CLAP embeddings
- `TestFeatureExtractor` - Low-level audio features
- `TestPsychometricRegressor` - CLAP → psychometrics

**Phase 17: OctupleMIDI**
- `TestOctupleTokenizer` - 8-dimensional tokenization
- `TestCompoundTransformer` - Multi-embedding GPT-2

---

### 3. E2E Tests (`tests/*.spec.ts`)

| Spec | Pages Tested | Tests |
|------|--------------|-------|
| `e2e.spec.ts` | Landing, Conductor, Reference, Lab | 20 |
| `homepage-e2e.spec.ts` | Homepage hero, navigation | 15 |
| `mpn_conductor_comprehensive.spec.ts` | Full conductor workflow | 30+ |
| `score_workflow_e2e.spec.ts` | Score generation | 12 |

**User Workflows Tested:**
- [x] Page navigation (all routes)
- [x] Psychometric dashboard interaction
- [x] Reference dictionary search
- [x] Responsive design (mobile/tablet)
- [x] DISC profile indicators
- [x] Lacanian register display

---

### 4. MPN Engine Tests (`mpn_engine/tests/`)

| File | Coverage | Tests |
|------|----------|-------|
| `test_mpn_calculus.py` | Core MPN transformations | 8 |
| `test_tonnetz.py` | Tonnetz harmonic space | 6 |
| `verify_ner.py` | NER entity extraction | 3 |

---

## Test Data Generators

### `generate_valid_octuple_tokens(batch, seq_len)`
Generates valid OctupleMIDI tokens respecting vocabulary sizes.

```python
vocab_sizes = [256, 48, 128, 128, 64, 32, 16, 64]
# bar, pos, prog, pitch, dur, vel, ts, tempo
```

### `sample_waveform()`
Generates 1 second of synthetic 16kHz audio.

### `sample_octuple_tokens()`
Provides BOS + notes + EOS token sequence.

---

### 5. Agentic Verification (Visual Audit)

Antigravity employs an autonomous `browser_subagent` for high-fidelity visual verification. This transcends programmatic assertion testing by using an AI agent to "look" at the application.

**Capabilities:**
- **Visual Integrity:** Checks for layout shifts, broken assets, and aesthetic consistency.
- **Complex Interactions:** Executes multi-step user flows (e.g., A/B testing voting, slider manipulation) that appear natural.
- **Session Recording:** Captures `.webp` artifacts of the session for human review.

**Standard Protocol:**
1. **Critical Path Tour:** Agent visits key routes (`/mpn-lab/ab-test`, `/wiki`) to verify "proof of life".
2. **Filler Deficit Check:** Qualitatively reviews content for "Lorem Ipsum" or placeholder text.
3. **Responsive Stress Test:** Agent resizes viewport to verify mobile/desktop adaptation.

**Invocation:**
This testing tier is invoked manually via natural language, e.g., "Visually verify the A/B test page."

---

## Coverage Matrix

| Module | Unit | E2E | Integration |
|--------|------|-----|-------------|
| Psychometric Calculus | ✅ | ✅ | ✅ |
| Speech Emotion | ✅ | ❌ | ⚠️ mock |
| Audio Analysis | ✅ | ❌ | ⚠️ mock |
| v2 Generation | ✅ | ❌ | ✅ |
| Group GNN | ✅ | ❌ | ❌ |
| Wiki | ✅ | ❌ | ❌ |
| McKenney-Lacan | ✅ | ❌ | ❌ |
| Export (MIDI/WAV) | ✅ | ❌ | ❌ |

---

## Adding New Tests

### TypeScript (Vitest)
```typescript
// src/__tests__/my_module.test.ts
import { describe, it, expect } from 'vitest';

describe('MyModule', () => {
    it('should do something', () => {
        expect(true).toBe(true);
    });
});
```

### Python (Pytest)
```python
# ml/psychoscore_v2/tests/test_my_module.py
import pytest

class TestMyModule:
    def test_something(self):
        assert True
```

### E2E (Playwright)
```typescript
// tests/my_workflow.spec.ts
import { test, expect } from '@playwright/test';

test('should complete workflow', async ({ page }) => {
    await page.goto('/my-page');
    await expect(page).toHaveTitle(/Expected/);
});
```

---

## CI/CD Integration

```yaml
# .github/workflows/test.yml
jobs:
  test:
    steps:
      - run: npm run preflight
      - run: cd ml/psychoscore_v2 && pytest tests/ -v
```

---

## Related Documentation

- [Architecture](./ARCHITECTURE.md) - System design
- [AI Features](./AI_FEATURES.md) - AI capabilities
- [Development Guide](./development/DEVELOPMENT_GUIDE.md) - Setup
- [Troubleshooting](./TROUBLESHOOTING.md) - Common issues
