# PSYCHOSCORE v2: Continuous Architecture Specification
*Based on 2024 SOTA (Continuous Transformer Conditioning)*

## 1. The Discretization Error
Current PSYCHOSCORE uses `[TRAUMA:0.3]` tokens.
- **Problem:** Orthogonal Embedding. The vector for `0.3` is mathematically unrelated to `0.4` in the embedding space (unless learned).
- **Result:** The model struggles to interpolate "0.35".

## 2. Continuous Embedding Projector
Recent research (MusicEmo, 2024) demonstrates that projecting continuous valence/arousal directly improves coherence.

### Technical Implementation

#### A. Input Vector ($P$)
The input is a dense vector of size $N=57$ (DISC, RSI, etc.).
$$ P \in \mathbb{R}^{57} $$

#### B. The Projector ($f_{\theta}$)
An MLP that maps the psychometric space to the model's dimension ($d_{model}=768$).
$$ E_{psych} = f_{\theta}(P) = W_2(\text{ReLU}(W_1 P + b_1)) + b_2 $$
Where:
- $W_1 \in \mathbb{R}^{256 \times 57}$
- $W_2 \in \mathbb{R}^{768 \times 256}$

#### C. Fusion Strategy (Soft Prompts)
Instead of adding this embedding to every token (AdaIn style), we use **Prefix Tuning**.
The projected vector $E_{psych}$ is prepended to the embedding sequence of the transformer.
$$ Input = [E_{psych}, E_{tok_1}, E_{tok_2}, ...] $$

This forces the attention mechanism to attend to the *exact* psychometric state at every step.

## 3. Multimodal Alignment
Future expansion: Align this $E_{psych}$ space with **CLAP** embeddings (Contrastive Language-Audio Pretraining).
- Allows text prompts ("High trauma, anxious") to map to the same vector space as the psychometric numbers.
