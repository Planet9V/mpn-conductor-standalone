# PSYCHOSCORE Project Memory

> **Purpose:** Persistent context for AI assistants working on this project.
> **Last Updated:** 2026-01-21T16:24:00+11:00

---

## 🔴 CRITICAL: v2 Audio Training Status

### Current State
The **v2 MusicGen audio generation pipeline** is **INCOMPLETE** on macOS.

### What's Blocked
- **Component:** `LoRA_Performance` adapter (Phase 12.3)
- **Reason:** Requires `xformers` which only works on CUDA
- **Impact:** Cannot generate audio output, only symbolic (MIDI)

### Documentation Location
| Document | Path | Purpose |
|----------|------|---------|
| Training Guide | `docs/V2_TRAINING_GUIDE.md` | Step-by-step CUDA training |
| Training Repo | [Planet9V/psychoscore-v2-training](https://github.com/Planet9V/psychoscore-v2-training) | Standalone GitHub project |
| Task Tracker | Phase 19 in `task.md` | Checklist for completion |

### How to Complete (5070Ti)

1. Copy `ml/psychoscore_v2/training_repo/` to CUDA machine
2. Install: `pip install -r requirements_cuda.txt`
3. Train: `python train_performance_cuda.py --epochs 3`
4. Export: `python scripts/export_model.py`
5. Import back to Mac project

### DO NOT DELETE THIS UNTIL
- [ ] Phase 19 is marked COMPLETE in task.md
- [ ] `checkpoints/lora_performance/adapter_model.bin` exists
- [ ] v2 audio inference is verified working

---

## ✅ What DOES Work on macOS

### v1 (Symbolic/MIDI)
- **Status:** COMPLETE
- **Checkpoint:** `checkpoints/psychoscore/final`
- **Output:** MIDI files

### v2-Lite (OctupleMIDI) ✅ COMPLETE
- **Status:** TRAINED
- **Checkpoint:** `checkpoints/octuple/best_model.pt`
- **Model:** 7.8M parameters, val_loss=2.6030
- **Output:** MIDI files (75% more efficient than v1)

### Speech Analysis (Phase 15)
- **Status:** Core Complete
- **Components:** `speech/wav2vec_encoder.py`, etc.
- **Output:** Psychometric profiles from voice

### Music Analysis (Phase 16)
- **Status:** Core Complete
- **Components:** `audio_analysis/clap_embedder.py`, etc.
- **Output:** Psychometric profiles from music

---

## Model Selection

Config file: `config/model_selection.yaml`

```yaml
model:
  active: "hybrid"  # v1, v2, or hybrid

v1:
  enabled: true
  model_path: "checkpoints/psychoscore/final"

v2:
  enabled: false  # Until CUDA training complete
  model_path: "checkpoints/psychoscore_v2/v2_aligned"
```

---

## Key Project Paths

| Path | Purpose |
|------|---------|
| `ml/psychoscore_v2/` | Main ML codebase |
| `src/app/api/psychoscore/` | Next.js API routes |
| `src/app/wiki/` | Documentation wiki |
| `docs/` | Additional documentation |
| `training_repo/` | Standalone CUDA training |

---

## Phase Summary

| Phase | Description | Status |
|-------|-------------|--------|
| 1-5 | v1 Environment + Training | ✅ Complete |
| 6 | v1 Evaluation | ⏳ In Progress |
| 7 | Deep Research | ✅ Complete |
| 8 | v2 Infrastructure | ✅ Complete |
| 9 | Theory Integration | ✅ Complete |
| 10-11 | v2 Data Pipeline | ✅ Complete |
| 12 | v2 Hierarchical LoRA | ⚠️ Partial (blocked) |
| 13 | v2 DPO Alignment | ✅ Complete |
| 14 | v2 Integration | ⏳ Waiting |
| 15 | Speech Emotion | ⏳ 7/10 |
| 16 | Music Analysis | ⏳ 6/10 |
| 17 | OctupleMIDI | ⏳ 4/10 |
| 18 | Group GNN | ⏳ 1/10 |
| 19 | v2 CUDA Training | 🔴 Blocked |

---

## For Future Sessions

When resuming work:
1. Check `task.md` for current status
2. Check Phase 19 for v2 CUDA status
3. Reference this file for project overview
4. Never delete master plan content - only add
