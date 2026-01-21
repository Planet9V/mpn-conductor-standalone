# PSYCHOSCORE v2: Hierarchical Planning (Chain-of-Thought)
*Based on 2024 SOTA (Skeleton-Inpainting & Cascaded Diffusion)*

## 1. The Reactive Trap
Autoregressive transformers (GPT-2) generate music note-by-note.
- **Flaw:** They often "wander" harmonically or lose structural coherence (e.g., starting a Verse but never resolving to a Chorus).
- **Cause:** Lack of global forward planning.

## 2. Chain-of-Thought Musical Planning
We introduce a "Planning Phase" before generation.

### Step 1: The Skeleton (Macro-Generation)
The model first outputs a structural plan (Theory Tokens):

```
[PLAN_START]
[FORM:AABA]
[BAR:1][CHORD:Cm9][DENSITY:Low][TRAUMA_TARGET:0.3]
[BAR:2][CHORD:Fm7][DENSITY:Low][TRAUMA_TARGET:0.4]
...
[PLAN_END]
```

### Step 2: Inpainting (Micro-Generation)
The model then generates the actual notes, conditioned on the Skeleton.
$$ P(Notes | Profile, Skeleton) $$

## 3. Implementation: Cascaded Generation
We train two separate LoRA adapters:
1.  **Planner Adapter:** Trained on `Profile -> Chord Progression/Rhythm Map`. (Data source: MetaScore analysis).
2.  **Performance Adapter:** Trained on `Skeleton -> Full MIDI`.

## 4. Why This Fixes "Hallucination"
By locking in the chords and form *first*, the "Performance Adapter" cannot wander into a random key modulation. It is constrained by the plan. This mirrors the "Sketch -> Orchestrate" workflow of human composers.
