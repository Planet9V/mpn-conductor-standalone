# PSYCHOSCORE v2: OctupleMIDI Representation Protocol
*Based on 2024 SOTA Research (OctupleMIDI vs REMI+)*

## 1. The Bottleneck of REMI
Our current REMI encoding (linear stream of `Pitch`, `Vel`, `Dur`) has a critical flaw for orchestral generation: **Context Length**.
- A 4-bar orchestral segment can take 1000+ REMI tokens.
- GPT-2's 1024 context window truncates this, preventing long-range structure.

## 2. The Solution: OctupleMIDI
Research confirms **OctupleMIDI** (MusicBERT) reduces sequence length by **75%** while capturing *more* information.
Instead of a stream of 8 tokens per note, it uses a single **Compound Token** (8-tuple).

### Structure
Each token $T$ is a vector:
$$ T = [Bar, Pos, Inst, Pitch, Dur, Vel, TimeSig, Tempo] $$

### Implementation Strategy
1.  **Tokenizer:** Use `miditok.Octuple` configured with:
    - `use_programs=True` (Critical for orchestra)
    - `use_velocities=True` (32 bins)
    - `use_time_signatures=True`
    - `use_tempos=True`
2.  **Embedding Layer:** The model architecture must change. Instead of `Embedding(vocab_size, d_model)`, we use **8 separate embedding layers** whose outputs are concatenated or summed before the transformer blocks.
3.  **Efficiency:** This effectively quadruples our context window. A 1024-token window now holds 1024 *notes* (chords/polyphony), not just 120 beats.

## 3. Alternative: TSD (Time-Shift Duration)
If OctupleMIDI's architectural changes (8 embeddings) are too complex for the v2 timeline, **TSD** is the fallback.
- **Mechanism:** Explicit `Duration` tokens instead of `NoteOff`.
- **Benefit:** Better note length coherence than REMI.
- **Drawback:** Still linear sequence length.

**Decision:** **Adopt OctupleMIDI** for v2 to maximize the M4 Pro's limited context window efficiency.
