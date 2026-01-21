# PSYCHOSCORE v2: Group Dynamics & Stress Protocol
*Based on 2024 SOTA (Graph Neural Networks & Vocal Biomarkers)*

## 1. Multi-Person Interaction (The "Social Room")
**Challenge:** Modeling the emotional contagion between multiple speakers (e.g., disagreement, synchrony, dominance).
**SOTA Solution:** **Graph Neural Networks (GNNs)**.

### Architecture: The Interaction Graph ($G_{social}$)
- **Nodes:** Each speaker is a node $N_i$.
- **Edges:** Directed edges $E_{ij}$ represent "Influence" or "Turn-Taking".
- **Interaction Encoding:** A **Relational GCN** (Graph Convolutional Network) updates the state of each speaker based on their neighbors.
    $$ H_i^{(l+1)} = \sigma \left( \sum_{j \in \mathcal{N}(i)} W^{(l)} H_j^{(l)} \right) $$
- **Output:** A global "Room Tone" vector (Chaos, Consensus, Conflict) + Individual Profiles.

## 2. Physiological Stress Detection (The "Hidden Signal")
**Challenge:** Users may mask their emotions in text ("I'm fine"), but their body betrays them.
**SOTA Solution:** **Vocal Biomarkers** for Cortisol.

### Feature Extraction (Jitter/Shimmer)
- **Jitter:** Pitch perturbation (micro-tremors). High Jitter -> High Cortisol (Stress).
- **Shimmer:** Amplitude perturbation.
- **Protocol:**
    1.  Extract fundamental frequency ($F_0$) using `Praat` / `Parselmouth`.
    2.  Calculate **Jitter(local)** and **Shimmer(local)**.
    3.  Feed into a shallow MLP trained on the **Stress-Induction Dataset (2024)**.
    4.  **Influence:** If Stress > 0.8, the music generator switches to "De-escalation Mode" (Simpler rhythms, lower frequencies).

## 3. Dataset Augmentation
Since "Group + Stress" datasets are rare, we synthesize interaction:
- **Simulated Conflict:** We take monologues from EMO-DB and interleave them to create "Synthetic Arguments".
- **Graph Training:** Train the GNN to predict the "Winner" of the argument based on Dominance (Wav2Vec) features.
