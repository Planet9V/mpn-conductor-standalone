# PSYCHOSCORE v2: Multimodal Speech & Language Protocol
*Based on 2024 SOTA (EmoBox, Wav2Vec 2.0, Whisper V3)*

## 1. The Objective: "True Personality Detection"
To accurately detect high-level conceptual traits (Openness, Machiavellianism), we need **Language** (What is said) combined with **Paralinguistics** (How it is said).

## 2. The Architecture: Dual-Stream Fusion
We will implement a two-stream encoder approach for Dutch, English, and German inputs.

### Stream A: Paralinguistics (The "How")
- **Input:** Raw Audio (WAV).
- **Model:** **Wav2Vec 2.0 XLSR** (Fine-tuned on EMO-DB/IEMOCAP).
- **Extracts:** Arousal, Valence, Dominance (Voice Tone).
- **Target:** Maps well to **Trauma** (Agitated/Depressed) and **RSI** (Real/Symbolic register).

### Stream B: Linguistics (The "What")
- **Input:** Raw Audio -> **OpenAI Whisper V3 Large**.
- **Output:** Multilingual Transcript (DE/NL/EN).
- **Model:** **XLM-RoBERTa** (Multilingual LLM).
- **Extracts:** Big Five Personality Traits, Dark Triad indicators (semantic analysis).
- **Target:** Maps well to **Openness**, **dark_triad**, and **Cognitive Biases**.

### Stream C: The Fusion Module
A simple MLP concatenates the embeddings from Stream A ($E_{audio}$) and Stream B ($E_{text}$) to predict the final Psychometric Profile.
$$ P = \text{MLP}([E_{audio}, E_{text}]) $$

## 3. Dataset Construction (The Optimal Set)
Since no single dataset has Audio + Text + Personality + Dutch, we construct it:
1.  **IEMOCAP (EN):** Has Audio + Text + Emotion. Use for pre-training.
2.  **Multilingual LibriSpeech (DE/NL):** Has Audio + Text. Use for self-supervised alignment.
3.  **Active Calibration (The "Gold" Set):**
    - The Application will ask the user 10 standard psychometric questions.
    - User answers verbally (Audio recorded).
    - Transcript generated (Text).
    - User self-reports traits (Ground Truth).
    - **Result:** A rapidly growing, domain-specific "Silver" dataset.
