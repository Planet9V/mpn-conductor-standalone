# Visual Examples & UI Patterns

**MPN Conductor Reference Guide**

---

## 1. Wizard Flow - Step-by-Step Layout

### Stage 1: Scenario Selection

```
┌─────────────────────────────────────────────────────────────┐
│ MPN CONDUCTOR WIZARD                                 [X]     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│ Progress: ░░████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  Step 1/5  │
│                                                               │
│ SELECT LITERARY SCENARIO                                     │
│ ─────────────────────────────────────────────────────────    │
│                                                               │
│ ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│ │ HAMLET      │  │ OEDIPUS     │  │ MACBETH     │            │
│ │ [Thumbnail] │  │ [Thumbnail] │  │ [Thumbnail] │            │
│ │ 47 frames   │  │ 52 frames   │  │ 38 frames   │            │
│ └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                               │
│ ┌─────────────┐  ┌─────────────┐  ┌─────────────┐            │
│ │ MEDEA       │  │ ANTIGONE    │  │ ELECTRA     │            │
│ │ [Thumbnail] │  │ [Thumbnail] │  │ [Thumbnail] │            │
│ └─────────────┘  └─────────────┘  └─────────────┘            │
│                                                               │
├─────────────────────────────────────────────────────────────┤
│ [← BACK]                                    [NEXT →]        │
└─────────────────────────────────────────────────────────────┘
```

### Stage 2: Musical Style Selection

```
┌─────────────────────────────────────────────────────────────┐
│ Progress: ░░░░████░░░░░░░░░░░░░░░░░░░░░░░░░░░░  Step 2/5   │
│                                                               │
│ SELECT MUSICAL STYLE                                         │
│ ─────────────────────────────────────────────────────────    │
│                                                               │
│ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│ │   🎵        │  │    🎸       │  │    🎹       │          │
│ │ ORCHESTRAL  │  │    JAZZ     │  │  CLASSICAL  │          │
│ │ Selected ✓  │  │             │  │             │          │
│ │ [▶ PREVIEW] │  │ [▶ PREVIEW] │  │ [▶ PREVIEW] │          │
│ └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                               │
│ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│ │    🎤       │  │    🥁       │  │    🔊       │          │
│ │   VOCAL     │  │  PERCUSSION │  │ EXPERIMENTAL│          │
│ │             │  │             │  │             │          │
│ │ [▶ PREVIEW] │  │ [▶ PREVIEW] │  │ [▶ PREVIEW] │          │
│ └──────────────┘  └──────────────┘  └──────────────┘          │
│                                                               │
├─────────────────────────────────────────────────────────────┤
│ [← BACK]                                    [NEXT →]        │
└─────────────────────────────────────────────────────────────┘
```

### Stage 3: Parameter Configuration

```
┌─────────────────────────────────────────────────────────────┐
│ Progress: ░░░░░░████░░░░░░░░░░░░░░░░░░░░░░░░░  Step 3/5    │
│                                                               │
│ CONFIGURE PSYCHOMETRIC PARAMETERS                            │
│ ─────────────────────────────────────────────────────────    │
│                                                               │
│ Trauma (Emotional Intensity)          [Current: 0.45]       │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░ ← → ░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ pp ────────── mf ────────── ff  [Drag to adjust]            │
│                                                               │
│ Entropy (Harmonic Complexity)         [Current: 0.32]       │
│ ░░░░░░░░░░░░░░░ ← → ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ Simple ────────── Balanced ────────── Complex  [Drag...]    │
│                                                               │
│ AI Temperature (Creativity)           [Current: 0.70]       │
│ ░░░░░░░░░░░░░░░░░░░░░░░ ← → ░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ Conservative ────────── Balanced ────────── Creative        │
│                                                               │
│ ☐ Enable AI-Powered Generation  ← [Checkbox]              │
│ ☐ Enable Lead Voice Narration   ← [Checkbox]              │
│                                                               │
├─────────────────────────────────────────────────────────────┤
│ [← BACK]                                    [NEXT →]        │
└─────────────────────────────────────────────────────────────┘
```

### Stage 4: Review & Summary

```
┌─────────────────────────────────────────────────────────────┐
│ Progress: ░░░░░░░░░░░░░░░░░░░░░░░░████░░░░░░░░  Step 4/5   │
│                                                               │
│ REVIEW YOUR CONFIGURATION                                    │
│ ─────────────────────────────────────────────────────────    │
│                                                               │
│ Scenario:      HAMLET (47 frames, Shakespeare)              │
│ Style:         ORCHESTRAL                                    │
│ Trauma:        0.45 (Medium intensity)                      │
│ Entropy:       0.32 (Simple-to-Balanced)                    │
│ AI Enabled:    YES (Temperature: 0.70)                      │
│ Lead Voice:    NO                                            │
│                                                               │
│ Estimated Generation Time: ~8 seconds                       │
│ Estimated Score Size: ~1.2 MB                               │
│                                                               │
│ ⚠ Note: Ensure you have audio enabled for playback         │
│                                                               │
├─────────────────────────────────────────────────────────────┤
│ [← BACK]                                 [GENERATE →]       │
└─────────────────────────────────────────────────────────────┘
```

### Stage 5: Generation Progress

```
┌─────────────────────────────────────────────────────────────┐
│ Progress: ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░████  Step 5/5   │
│                                                               │
│ GENERATING YOUR SCORE                                        │
│ ─────────────────────────────────────────────────────────    │
│                                                               │
│ 🎵 Processing frames...                                      │
│                                                               │
│ ███████████████████░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  62%  │
│                                                               │
│ 31/50 frames                        ~3.2 seconds remaining  │
│                                                               │
│ Status: Processing Orchestrator (Frame 31/50)              │
│         - Generating lead voices                            │
│         - Computing psychometric harmonies                  │
│         - Scheduling audio events                          │
│                                                               │
│ [━━━━━━━━━━━━━━━━━━━━━━━━ Loading samples...]              │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Score Rendering - Color Coding by Instrument

### Orchestral Score Layout with Color

```
╔═══════════════════════════════════════════════════════════════╗
║                  HAMLET: Scene 2, Act III                      ║
║              Psychometric Conductor's Score                    ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║ WOODWINDS (Blue Family)                                       ║
║ ┌─ Flute         ▓▓▓▓▓░░░░░░░░░░░░░░                         ║
║ ├─ Oboe          ░░░░░▓▓▓▓▓▓░░░░░░░░░░░                      ║
║ └─ Clarinet      ░░░░░░░░▓▓▓▓▓░░░░░░░░░                      ║
║                                                               ║
║ BRASS (Red/Warm Family)                                       ║
║ ┌─ French Horn   ▓▓░░░░░░░░░░▓▓▓░░░░░░░░                     ║
║ ├─ Trumpet       ░░░░░░▓▓▓░░░░░░░░░░░░░░                     ║
║ └─ Trombone      ░░▓▓▓▓░░░░░░░░░▓▓▓░░░░░                     ║
║                                                               ║
║ STRINGS (Green Family)                                        ║
║ ┌─ Violin I      ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░                     ║
║ ├─ Violin II     ░░▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░░░░                     ║
║ ├─ Viola         ░░░▓▓▓▓▓▓░░░░░░░░▓▓▓░░░                     ║
║ └─ Cello        ░░░░░░░░▓▓▓▓▓░░░░░░░░░                      ║
║                                                               ║
║ PERCUSSION (Purple/Gold Family)                              ║
║ ┌─ Timpani       ░░░░░▓░░░░░░░░░▓░░░░░░░                     ║
║ └─ Cymbals       ▓░░░░░░░░░░░▓░░░░░░░░░░                     ║
║                                                               ║
║ KEYBOARD/VOICE                                                ║
║ └─ Piano         ▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░░░                     ║
║                                                               ║
║ Frame 15/47 | Trauma: 0.45 | Entropy: 0.32 | Stability: ✓   ║
╚═══════════════════════════════════════════════════════════════╝
```

### Color Palette Reference

```
┌─────────────────────────────────────────────────────────────┐
│ INSTRUMENT COLOR CODING (WCAG AAA Compliant)                │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│ WOODWINDS:                                                   │
│ ⬛ #0F4C75 (Strong Blue)      Contrast: 7.2:1               │
│ Used for: Flute, Oboe, Clarinet, Bassoon                    │
│                                                               │
│ BRASS:                                                       │
│ ⬛ #A52A2A (Strong Red)       Contrast: 7.0:1               │
│ Used for: French Horn, Trumpet, Trombone, Tuba             │
│                                                               │
│ STRINGS:                                                     │
│ ⬛ #2D5016 (Deep Green)       Contrast: 9.1:1               │
│ Used for: Violin, Viola, Cello, Bass                        │
│                                                               │
│ PERCUSSION:                                                  │
│ ⬛ #6A0DAD (Purple)           Contrast: 5.2:1               │
│ Used for: Timpani, Cymbals, Xylophone                       │
│                                                               │
│ KEYBOARD/VOICE:                                              │
│ ⬛ #1F1F1F (Dark Gray)        Contrast: 17.9:1              │
│ Used for: Piano, Harp, Lead Voice                           │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Playback Controls - Button States

### Transport Control Button States

```
┌─ STOPPED STATE ──────────────────────────────────────────┐
│                                                            │
│  [⏮]  [▶]  [⏭]    Frame 1/47    [0.5x] [1.0x] [2.0x]   │
│   ↳ Gray  Gold  Gray                                     │
│    Active indicators: None                               │
│                                                            │
└────────────────────────────────────────────────────────────┘

┌─ PLAYING STATE ──────────────────────────────────────────┐
│                                                            │
│  [⏮]  [⏸]  [⏭]    Frame 15/47    [0.5x] [1.0x] [2.0x]  │
│   ↳ Enabled Red Enabled        Green (1.0x highlighted)  │
│    Active indicator: Green playhead bar below             │
│                                                            │
└────────────────────────────────────────────────────────────┘

┌─ PAUSED STATE ───────────────────────────────────────────┐
│                                                            │
│  [⏮]  [▶]  [⏭]    Frame 15/47    [0.5x] [1.0x] [2.0x]  │
│   ↳ Enabled Amber Enabled      Gray (1.0x highlighted)   │
│    Active indicator: Yellow pause indicator              │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

### Visual Playhead Cursor During Playback

```
Frame: [════════════════►░░░░░░░░░░░░░░░░░░░░░░░░░░] 62% (29/47)

Score display with cursor:

Tempo: 92 BPM ♩═════════════════════════════════════════════════════
       │
       ├─ Measure 1 ─────┬─────┬─────┬─────┐
       │                 │     │     │     │
       │ Flute      ─────┴─────┴─────┴─────┴─────  [Stave line]
       │                 ↑ Green pulse cursor
       │ Oboe      ─────┬─────┬─────┬─────┬─────
       │
       ├─ Measure 2 ─────┬─────┬─────┬─────┐
       │                 │     │     │     │
       │ Violin I   ─────┴─────┴─────┴─────┴─────
       │
       ▼
```

---

## 4. Parameter Controls - Slider Examples

### Trauma Level Slider

```
Label: Trauma (Emotional Intensity)     Current: 0.45

Visual Spectrum:
pp    |────────────●────────────────────────────| ff
      0.0         0.45                        1.0

Color Feedback:
[Green] pp ─── [Yellow] mp ─── [Orange] mf ─── [Red] ff

Description below: "Medium intensity - balanced emotional content"
```

### Entropy Level Slider

```
Label: Entropy (Harmonic Complexity)    Current: 0.32

Visual Spectrum:
Simple |──────────●─────────────────────| Complex
       0.0       0.32                   1.0

Color Feedback:
[Blue] Simple ─── [Cyan] Balanced ─── [Purple] Complex

Description below: "Simple-to-Balanced - predominantly diatonic"
```

### AI Temperature Slider

```
Label: AI Temperature (Creativity)      Current: 0.70

Visual Spectrum:
Conservative |─────────────●───────────────| Creative
            0.1           0.70             1.5

Color Feedback:
[Blue] Conservative ─── [Gold] Balanced ─── [Red] Creative

Description below: "Balanced - good mix of coherence and variety"
```

---

## 5. Generation States - Full Workflow

### State 1: Ready (Idle)

```
┌─────────────────────────────────────────────────┐
│ GENERATE ORCHESTRAL SCORE                       │
│ ─────────────────────────────────────────────   │
│                                                  │
│ Scenario:    Hamlet (47 frames selected) ✓     │
│ Style:       Orchestral ✓                      │
│ Parameters:  Trauma 0.45, Entropy 0.32 ✓       │
│ AI Enabled:  YES (Temp: 0.70) ✓                │
│                                                  │
│ [⚠ Audio not enabled - enable to hear preview] │
│                                                  │
│                                    [GENERATE]  │
│                                    (Ready)     │
│                                                  │
└─────────────────────────────────────────────────┘
```

### State 2: Generating (Progress)

```
┌─────────────────────────────────────────────────┐
│ GENERATING...                                   │
│ ⏳ Processing orchestration                     │
│                                                  │
│ Progress: ████████████░░░░░░░░░░░░░░░░░░░░░░  │
│           62% (31/50 frames)                    │
│                                                  │
│ Status Details:                                 │
│ • Processing Frame 31/50                       │
│ • Computing psychometric harmonies             │
│ • Scheduling audio events                      │
│ • Estimated time: 3.2s remaining               │
│                                                  │
│ [━━━━━━━━━━━━━━━━ Loading samples...]        │
│                                                  │
│ [CANCEL]                                       │
│                                                  │
└─────────────────────────────────────────────────┘
```

### State 3: Success (Preview)

```
┌─────────────────────────────────────────────────┐
│ ✓ GENERATION COMPLETE                          │
│ Score ready for playback (1.2 MB)              │
│ ─────────────────────────────────────────────   │
│                                                  │
│ Preview Controls:                               │
│ [▶ PLAY] [⏸ PAUSE] [⏹ STOP]                   │
│                                                  │
│ Progress: ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │
│ 0:00 / 3:25                                     │
│                                                  │
│ ┌──────────────────────────────────────────┐   │
│ │ Score Preview (4 frames visible)         │   │
│ │ [Audio visualization goes here]         │   │
│ └──────────────────────────────────────────┘   │
│                                                  │
│ [REJECT]  [SAVE & CONTINUE]  [EXPORT AS MIDI]│
│                                                  │
└─────────────────────────────────────────────────┘
```

### State 4: Error (Graceful Degradation)

```
┌─────────────────────────────────────────────────┐
│ ⚠ GENERATION FAILED                            │
│ ─────────────────────────────────────────────   │
│                                                  │
│ Error: OpenRouter API Timeout (45s)            │
│ Could not complete generation via OpenRouter   │
│                                                  │
│ What you can do:                               │
│ 1. [↻ RETRY] - Try generation again           │
│ 2. [⊘ SKIP] - Continue with last valid score  │
│ 3. [☰ MANUAL] - Manually configure score      │
│                                                  │
│ Fallback Strategy:                             │
│ • Default to Tone.js local synthesis           │
│ • Reduced complexity (2-voice generation)      │
│ • Will complete in ~5 seconds                  │
│                                                  │
│ [↻ RETRY]  [⊘ SKIP]  [☰ MANUAL]              │
│                                                  │
└─────────────────────────────────────────────────┘
```

---

## 6. Zoom Level Examples

### 50% Zoom (Overview)

```
Small text, tight spacing - good for navigation

Flute      ▓░░░░░░░░░░░░░░░░
Oboe       ░░▓▓░░░░░░░░░░░░░
Violin     ▓▓▓▓▓▓░░░░░░░░░░░
```

### 100% Zoom (Default/Playback)

```
Normal size, standard spacing - best balance

Flute       ▓▓░░░░░░░░░░░░░░░░░░░░░░░░
Oboe        ░░▓▓▓░░░░░░░░░░░░░░░░░░░░░
Violin      ▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░
```

### 200% Zoom (Detail Inspection)

```
Large text, generous spacing - best legibility

Flute       ▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░

Oboe        ░░░░▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░

Violin      ▓▓▓▓▓▓▓▓▓░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
```

---

## 7. Mobile Layout Adaptations

### Desktop (1440px width)

```
┌─────────────────────────────────────────────────────────┐
│ [Menu]   Scenario Selector    [Controls]    [Tools]     │
├──────────────────┬──────────────────────────────────────┤
│                  │                                       │
│ Script Viewer    │ Orchestrator Dashboard                │
│ (Left Panel)     │ ─────────────────────────────────    │
│ [Scrollable]     │ [Metrics & Controls]                 │
│                  │                                       │
│                  ├──────────────────────────────────────┤
│                  │ Score View (VexFlow)                 │
│                  │ [Horizontal scroll at bottom]        │
│                  │ [Playhead cursor visible]           │
│                  │                                       │
└──────────────────┴──────────────────────────────────────┘
```

### Tablet (768px width)

```
┌──────────────────────────────────────────────┐
│ [≡ Menu]   Scenario    [Controls]  [Tools]   │
├──────────────────────────────────────────────┤
│                                               │
│ Orchestrator Dashboard (Full width)          │
│ [Metrics & Controls]                         │
│ ───────────────────────────────────────      │
│                                               │
├──────────────────────────────────────────────┤
│                                               │
│ Score View (Full width, vertical scroll)     │
│ [Zoom: 75% for readability]                  │
│ [Playhead visible]                           │
│                                               │
│ ───────────────────────────────────────      │
│ [Script Viewer in Expandable Modal]          │
│                                               │
└──────────────────────────────────────────────┘
```

### Mobile (375px width)

```
┌─────────────────────────────┐
│ ≡ [Scenario] [Play]         │
├─────────────────────────────┤
│                              │
│ Dashboard (Collapsed)        │
│ [Trauma: 0.45]              │
│ [Entropy: 0.32]             │
│ [↑ Expand]                  │
│                              │
├─────────────────────────────┤
│                              │
│ Score View                  │
│ [Zoom: 50% default]         │
│ [Vertical scroll]           │
│ [Playhead cursor]           │
│                              │
├─────────────────────────────┤
│ [← Script] [Export] [More]  │
│                              │
└─────────────────────────────┘
```

---

## 8. Keyboard Shortcut Visual Guide

```
┌────────────────────────────────────────────────────┐
│ KEYBOARD SHORTCUTS - MPN CONDUCTOR                 │
├────────────────────────────────────────────────────┤
│                                                     │
│ PLAYBACK CONTROLS                                  │
│ ┌─────────┐ Space    Play / Pause                 │
│ │ SPACE   │ J        Previous Frame                │
│ │  J K    │ K        Next Frame                    │
│ │ 0       │ 0        Stop (numeric keypad)        │
│ └─────────┘                                        │
│                                                     │
│ UI NAVIGATION                                      │
│ ┌─────────────┐ Tab        Next Control           │
│ │  TAB  ESC   │ Shift+Tab  Previous Control       │
│ │  ARROW↔    │ ←/→        Slider Adjustment (±1%)│
│ │             │ Ctrl+←/→   Slider Adjustment (±10%)│
│ └─────────────┘ Esc        Close Modal/Panel      │
│                                                     │
│ GENERATION & EXPORT                               │
│ ┌──────────────┐ Ctrl+G     Start Generation      │
│ │ Ctrl+G Ret   │ Ctrl+S     Save Score             │
│ │ Ctrl+E       │ Ctrl+E     Export to MIDI         │
│ │              │ Ctrl+P     Print/Export PDF      │
│ └──────────────┘                                   │
│                                                     │
│ NOTE: Shortcuts only work when focus is on        │
│       the main score view (not in text fields)    │
│                                                     │
└────────────────────────────────────────────────────┘
```

---

## 9. Error Messages - Clear Communication

### Invalid Configuration Error

```
┌─────────────────────────────────────────────────┐
│ ⚠ Configuration Error                          │
│                                                  │
│ Problem:                                         │
│ AI Temperature must be between 0.1 and 1.5     │
│ Current value: 1.8 (too high)                   │
│                                                  │
│ How to fix:                                      │
│ Adjust the "AI Temperature" slider to 1.5      │
│ or lower for valid generation.                 │
│                                                  │
│ What temperature does:                          │
│ Higher values = more creative/random results   │
│ Lower values = more predictable/conservative   │
│                                                  │
│ [← BACK TO FIX]                                 │
│                                                  │
└─────────────────────────────────────────────────┘
```

### Generation Network Error

```
┌─────────────────────────────────────────────────┐
│ ⚠ Network Error                                 │
│                                                  │
│ OpenRouter API did not respond (timeout)        │
│ Connection failed after 45 seconds              │
│                                                  │
│ Your options:                                    │
│ 1. Retry (may succeed next time)                │
│ 2. Use local synthesis (faster, simpler)        │
│ 3. Manually configure (skip generation)         │
│                                                  │
│ Tips for success:                                │
│ • Check your internet connection                │
│ • Reduce scenario length (fewer frames)         │
│ • Try again in a few seconds                    │
│                                                  │
│ [↻ RETRY]  [⊘ LOCAL]  [☰ MANUAL]              │
│                                                  │
└─────────────────────────────────────────────────┘
```

---

## Quick Copy-Paste Patterns

### CSS: Slider Styling

```css
.parameter-slider {
  width: 100%;
  height: 20px;
  -webkit-appearance: none;
  appearance: none;
  background: linear-gradient(to right,
    rgba(34, 197, 94, 0.1),   /* green for low */
    rgba(255, 255, 0, 0.1),   /* yellow for mid */
    rgba(239, 68, 68, 0.1)    /* red for high */
  );
  border-radius: 10px;
  outline: none;
}

.parameter-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #F59E0B;
  cursor: grab;
  transition: 0.2s;
}

.parameter-slider::-webkit-slider-thumb:active {
  cursor: grabbing;
  box-shadow: 0 0 8px rgba(245, 158, 11, 0.4);
}

.parameter-slider::-moz-range-thumb {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #F59E0B;
  cursor: grab;
  border: none;
}
```

### React: Transport Controls Component

```tsx
export function TransportControls({ isPlaying, onPlay, onPrev, onNext }: Props) {
  useEffect(() => {
    const handleKeydown = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); onPlay(); }
      if (e.code === 'KeyJ') onPrev();
      if (e.code === 'KeyK') onNext();
    };
    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, []);

  return (
    <div className="flex gap-1 items-center">
      <button onClick={onPrev} title="Previous (J)" className="p-2">⏮</button>
      <button
        onClick={onPlay}
        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
        className={`p-3 rounded ${isPlaying ? 'bg-red-500' : 'bg-gold'}`}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>
      <button onClick={onNext} title="Next (K)" className="p-2">⏭</button>
    </div>
  );
}
```

---

**Last Updated**: February 4, 2026
**Document Version**: 1.0

