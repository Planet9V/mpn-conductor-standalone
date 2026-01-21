# PSYCHOSCORE v2: Dataset Acquisition Strategy
*Based on Deep Research (2024-2025 SOTA)*

## 1. Primary Dataset Targets
To move beyond synthetic data, we must ingest the following SOTA datasets identified in the research:

### A. MetaScore (2025)
- **Scale:** 963,000 scores (MusicXML)
- **Relevance:** Largest symbolic dataset. While not explicitly emotion-labeled, the extensive metadata and user tags provide a rich source for "weakly supervised" emotion learning locally.
- **Action:** Download and filter for "Romantic", "Expressionist", and "Film Score" genres to capture high-trauma/high-emotion variance music.
- **Reference:** ISMIR 2025 MetaScore Presentation.

### B. XMIDI (2024)
- **Scale:** 108,023 instances.
- **Labeling:** 11 distinct emotion categories, verified by professional annotators.
- **Value:** High-quality ground truth. This effectively replaces EMOPIA as the "Gold Standard" subset.
- **Action:** Use as the primary fine-tuning set for the emotion-conditioning adapter.

### C. Emotion4MIDI (2023)
- **Scale:** 12,000 MIDI songs.
- **Labeling:** Generated via lyric sentiment analysis.
- **Value:** Large-scale intermediate dataset. Good for "pre-training" the emotion space before XMIDI fine-tuning.

## 2. Hybrid "Cyborg" Pipeline (The 4:1 Ratio)
We will construct the v2 dataset using a specific ratio to balance structure (Synthetic) with nuance (Real).

| Tier | Source | Quantity | Role |
|------|--------|----------|------|
| **Tier 1 (Foundation)** | MetaScore + Lakh | 500k+ | General musical grammar, harmony, complex polyphony. |
| **Tier 2 (Synthetic)** | MPN Rules Engine | 50k | Enforcing specific MPN theory (RSI/Trauma rules) that don't exist nicely in nature. |
| **Tier 3 (Gold)** | XMIDI + EMOPIA | 10k+ | High-fidelity emotion performance capture (velocity, timing). |

## 3. Data Augmentation Protocol
To "expand" the gold tier (10k) into a usable size (100k+), we apply the following:
1.  **Pitch Shifting:** ±5 semitones (preserves mode/emotion).
2.  **Time Stretching:** ±10% duration (preserves groove).
3.  **Velocity Humanization:** Add Gaussian noise (σ=5) to synthetic velocities to prevent "robotic" overfitting.
4.  **Chord Inversion:** Invert chords in the synthetic generator to create voicings more similar to the MetaScore corpus.
