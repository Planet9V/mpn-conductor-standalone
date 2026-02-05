# Architecture Documentation

This directory contains complete system architecture analysis and data flow documentation.

## 📋 Documents

### 1. [INVESTIGATION-SUMMARY.md](./INVESTIGATION-SUMMARY.md)
**Start here!** Executive summary of the complete data flow investigation.

- ✅ What was traced (7 stages)
- 🔴 Critical finding: Mock psychometric analysis
- 📊 Data transformation matrix
- 🎯 Prioritized recommendations
- 📈 Next steps for dev and product teams

**Best for**: Quick overview, executive briefing, prioritization decisions

---

### 2. [data-flow-analysis.md](./data-flow-analysis.md)
Detailed technical analysis of each stage with code-level examination.

**Contents**:
- Stage 1: Frontend State → API Request
- Stage 2: API Processing (text parsing, psychometrics, frame generation)
- Stage 3: Database Storage
- Stage 4: Psychoscore Calculation (all transformation functions)
- Stage 5: Melody Generation (AI routing, algorithmic fallback, harmony)
- Stage 6: Audio Synthesis (Tone.js, samples, effects, playback)
- Stage 7: Playback Integration
- Data loss and integration gaps analysis
- Data format transformation details

**Best for**: Developers, code review, debugging, architectural decisions

---

### 3. [data-flow-diagram.md](./data-flow-diagram.md)
Visual ASCII architecture map with all 7 stages illustrated.

**Contents**:
- Complete visual pipeline diagram
- Code snippets at each transformation point
- Critical issues highlighted in context
- Input/output formats shown
- Fallback chains visualized

**Best for**: Onboarding, presentations, system understanding, communication

---

## 🔴 Critical Findings Summary

### Primary Issue: Mock Psychometric Analysis
**Location**: `/api/process-play/route.ts:analyzePsychometrics()`

```typescript
// Current (BROKEN):
const trauma = Math.random() * 0.8 + 0.1;

// Needed:
const analysis = await analyzeSemanticContent(text);
const trauma = calculateTraumaScore(analysis);
```

**Impact**: All psychometric scores are randomized, disconnected from text meaning.

---

## 📊 System Status

| Component | Status | Notes |
|-----------|--------|-------|
| Text Parsing | ✅ Working | Regex-based speaker detection |
| **Psychometric Analysis** | ❌ **BROKEN** | **Using Math.random()** |
| Database Storage | ✅ Working | Full metadata preserved |
| Musical Mapping | ⚠️ Partial | RSI limited to keywords |
| AI Integration | ⚠️ Partial | Silent fallbacks |
| Audio Synthesis | ✅ Working | Robust with fallbacks |
| Playback | ✅ Working | Clean React integration |

---

## 🎯 Quick Action Items

### P0 (Critical)
- [ ] Replace mock psychometric analysis with real NLP
- [ ] Add sample loading status to UI
- [ ] Implement AI model health checks

### P1 (High)
- [ ] Add real-time analysis endpoint
- [ ] Implement user feedback collection
- [ ] Upgrade RSI to semantic analysis

### P2 (Medium)
- [ ] Train custom PSYCHOSCORE model
- [ ] Implement reinforcement learning from feedback
- [ ] Add comprehensive monitoring

---

## 📈 Data Flow Overview

```
Raw Text
  ↓ [Regex Parse]
ScriptFrame[]
  ↓ [MOCK Psychometrics] ← 🔴 CRITICAL ISSUE
ScenarioFrame[]
  ↓ [Database Store]
LiteraryScenario
  ↓ [Profile Lookup]
PsychometricState
  ↓ [Musical Mapping]
MusicalParams
  ↓ [AI/Algorithmic Composition]
NoteEvent[]
  ↓ [Tone.js Synthesis]
Audio Output
```

---

## 🔍 Investigation Methodology

1. **Code Reading**: Traced execution path through all 7 stages
2. **Data Structure Analysis**: Examined interfaces and transformations
3. **Critical Path Identification**: Found bottleneck in mock analysis
4. **Integration Gap Detection**: Identified missing feedback loops
5. **Documentation**: Created comprehensive architecture docs

---

## 📚 Related Documentation

- **Main Project README**: `/Users/jim/Documents/NPM_Music_Conductor_App/README.md`
- **Database Schema**: `/Users/jim/Documents/NPM_Music_Conductor_App/docs/database/`
- **API Documentation**: `/Users/jim/Documents/NPM_Music_Conductor_App/docs/api/`
- **Component Docs**: `/Users/jim/Documents/NPM_Music_Conductor_App/docs/components/`

---

## 🤝 Contributing

When updating this architecture:

1. Update all three documents (summary, analysis, diagram) to maintain consistency
2. Highlight breaking changes or new critical issues
3. Update the data flow diagram if transformations change
4. Keep recommendations prioritized and actionable

---

**Last Updated**: 2026-02-06
**Investigation Team**: System Architecture Analysis
**Status**: ✅ Investigation Complete
