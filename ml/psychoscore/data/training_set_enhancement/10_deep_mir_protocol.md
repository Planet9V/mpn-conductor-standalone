# PSYCHOSCORE v2: Deep MIR Protocol (Psychoacoustics)
*Based on 2024 SOTA (TenseMusic, Roughness, Entropy)*

## 1. The "Deep Listening" Ear
**Challenge:** The user wants to "Deconstruct" and "Interpret" music, not just generate it.
**SOTA Solution:** **Computational Psychoacoustics**. We move beyond "Key/BPM" to "Tension/Roughness".

## 2. The Features (The Physics of Anxiety)
We extract features that correlate with biological anxiety.

### A. Sensory Dissonance (Roughness)
- **Model:** Plomp-Levelt / Sethares Algorithm.
- **Physics:** When two frequencies are close enough to beat ($\Delta f < \text{Critical Bandwidth}$), it causes "Roughness".
- **Meaning:** High Roughness = **High Trauma/Anguish**.
- **Implementation:** FFT Analysis -> Peak Extraction -> Pairwise Interference Calculation.

### B. Harmonic Entropy (Uncertainty)
- **Model:** Euler Dissonance / Shannon Entropy of the Chord.
- **Theory:** How hard does the brain have to work to find the "Virtual Pitch" (Root)?
- **Meaning:** High Entropy = **High Chaos/Confusion** (Schizophrenic Profile).
- **Implementation:** Chord -> Periodicity Transform -> Entropy Calculation.

## 3. The "Interpreter" Network
We train a **Bi-Directional Transformer (BERT)**:
- **Input:** Music (Tokenized or Spectrogram).
- **Hidden Layer:** Forces representation through the [Roughness, Entropy] bottleneck.
- **Output:** Psychometric Profile.

**Use Case:**
User plays a dissonant, jagged piece of piano music.
System: *Listening...*
System: "I detect high Sensory Roughness (0.8) and Harmonic Entropy (0.9). This interprets as: **Severe Trauma (Repressed)**. Initiating 'Resonant Healing' response."
