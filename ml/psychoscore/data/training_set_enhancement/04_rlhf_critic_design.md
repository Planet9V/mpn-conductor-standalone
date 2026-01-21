# PSYCHOSCORE v2: RLHF Critic Design
*Based on 2024 SOTA (MusicRL & CLAP)*

## 1. The Alignment Problem
Training on `CrossEntropy` only teaches the model to produce *valid MIDI*. It does not incentivize it to produce *High Trauma* music when requested.
**Current State:** We hope the correlation exists in the data.
**Desired State:** We force the correlation via Reinforcement Learning.

## 2. The Critic Model (Reward Function)
We need a differentiable function $R(x, p)$ that measures how well music sequence $x$ matches profile $p$.

### Architecture: BERT-Small Classifier
- **Input:** Tokenized MIDI sequence.
- **Output:** Predicted Psychometric Vector $\hat{p}$ (Dimension 57).
- **Training:** Supervised learning on the gold dataset (MetaScore+XMIDI). "Given this music, what is the Trauma level?"

## 3. The RL Loop (PPO)
Once the Critic is trained (and frozen), we finetune the Generator ($G$).

1.  **Generate:** $G$ produces sequence $x$ from profile $p$.
2.  **Evaluate:** Critic predicts $\hat{p}$ from $x$.
3.  **Reward:** $r = \text{CosineSimilarity}(p, \hat{p})$.
4.  **Update:** Use PPO (Proximal Policy Optimization) to update $G$ to maximize $r$.

## 4. Alternate Reward: CLAP
Use **LAION-CLAP** (Contrastive Language-Audio Pretraining).
- Convert MIDI to Audio (FluidSynth).
- Embded Audio into shared space $E_A$.
- Embed text description of profile ("Anxious, chaotic, dissonant music") into shared space $E_T$.
- Reward $r = E_A \cdot E_T$.

**Recommendation:** Start with the BERT Classifier (symbolic-only) for speed. Move to CLAP (audio-based) if "feeling" is missing.
