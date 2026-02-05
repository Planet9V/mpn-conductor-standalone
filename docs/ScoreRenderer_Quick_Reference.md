# ScoreRenderer Quick Reference Card

## 📁 Files Created

```
src/components/mpn-lab/wizard/
├── ScoreRenderer.tsx                      (21KB) - Main component
├── useScorePlayback.ts                    (8.4KB) - Playback hook
├── ScoreRendererDemo.tsx                  (12KB) - Demo with samples
├── ScoreRendererIntegrationExample.tsx    (12KB) - Full integration
└── README_ScoreRenderer.md                (10KB) - Documentation

src/app/mpn-lab/
└── score-demo/
    └── page.tsx                           (500B) - Demo page

docs/
├── ScoreRenderer_Implementation_Summary.md (10KB) - Full summary
└── ScoreRenderer_Quick_Reference.md       (this file)
```

## 🚀 Quick Start (Copy & Paste)

### 1. Basic Rendering

```tsx
import ScoreRenderer from '@/components/mpn-lab/wizard/ScoreRenderer';

<ScoreRenderer
  frames={scoreFrames}
  currentFrameIndex={0}
  barsToShow={16}
/>
```

### 2. With Playback

```tsx
import ScoreRenderer from '@/components/mpn-lab/wizard/ScoreRenderer';
import { useScorePlayback } from '@/components/mpn-lab/wizard/useScorePlayback';

function MyScore() {
  const {
    currentFrameIndex,
    isPlaying,
    play,
    pause,
    stop,
    playNote,
    seekToBar
  } = useScorePlayback({ frames });

  return (
    <div>
      <button onClick={play}>▶ Play</button>
      <button onClick={pause}>⏸ Pause</button>
      <button onClick={stop}>⏹ Stop</button>

      <ScoreRenderer
        frames={frames}
        currentFrameIndex={currentFrameIndex}
        isPlaying={isPlaying}
        onNoteClick={playNote}
        onBarClick={seekToBar}
      />
    </div>
  );
}
```

### 3. Complete Integration

```tsx
import ScoreRendererIntegration from '@/components/mpn-lab/wizard/ScoreRendererIntegrationExample';

<ScoreRendererIntegration
  variantId="uuid-here"
  autoLoad={true}
  autoPlay={false}
/>
```

## 📊 Props Cheat Sheet

### ScoreRenderer Props

| Prop | Type | Default | Required |
|------|------|---------|----------|
| `frames` | `PsychometricScoreFrame[]` | - | ✅ |
| `currentFrameIndex` | `number` | `0` | ❌ |
| `isPlaying` | `boolean` | `false` | ❌ |
| `barsToShow` | `number` | `16` | ❌ |
| `onNoteClick` | `(actorId, note) => void` | - | ❌ |
| `onBarClick` | `(barIndex) => void` | - | ❌ |
| `showControls` | `boolean` | `true` | ❌ |

### useScorePlayback Return

```typescript
const {
  currentFrameIndex,    // Current position (0-based)
  isPlaying,            // Playback state
  progress,             // Progress (0-100)
  play,                 // Start playback
  pause,                // Pause playback
  stop,                 // Stop and reset
  seekToBar,            // Jump to bar
  playNote,             // Preview single note
  setPlaybackRate,      // Speed (0.25-4.0)
  barsToShow,           // Display count
  setBarsToShow         // Update display
} = useScorePlayback({ frames });
```

## 🎯 Common Use Cases

### Load Score from API

```typescript
const [frames, setFrames] = useState([]);

useEffect(() => {
  fetch('/api/scores/123')
    .then(r => r.json())
    .then(score => setFrames(score.frames));
}, []);
```

### Sync with External Playback

```typescript
useEffect(() => {
  if (externalPlaybackPosition !== currentFrameIndex) {
    seekToBar(externalPlaybackPosition);
  }
}, [externalPlaybackPosition]);
```

### Export Score

```typescript
// Automatic via UI controls
// Or programmatically:
const svg = canvasRef.current.querySelector('svg');
const svgData = new XMLSerializer().serializeToString(svg);
const blob = new Blob([svgData], { type: 'image/svg+xml' });
// Download blob...
```

## 🎨 Visual Features

### Automatic Features

✅ Clef selection (treble/alto/bass)
✅ Key signature
✅ Time signature
✅ Bar lines aligned
✅ Note beaming
✅ Accidentals
✅ Speaking actor highlight (red)
✅ Professional spacing

### Interactive Features

✅ Zoom (50%-200%)
✅ Export (SVG/PNG)
✅ Click notes to hear
✅ Click bars to seek
✅ Playback cursor
✅ Responsive layout

## 📱 Responsive Design

```typescript
// Desktop: 16-24 bars
<ScoreRenderer frames={frames} barsToShow={16} />

// Tablet: 8-12 bars
<ScoreRenderer frames={frames} barsToShow={8} />

// Mobile: 4-8 bars
<ScoreRenderer frames={frames} barsToShow={4} />
```

## 🔧 Troubleshooting

### VexFlow not loading

```bash
npm install vexflow@^5.0.0
```

### Notes not rendering

Check:
- Pitch format: `"C4"` not `"c4"`
- Duration: `0.25`, `0.5`, `1.0`
- Valid frame structure

### No audio

Check:
- User interaction required (Web Audio API)
- Tone.js installed: `npm install tone@^15.1.22`

### Export fails

Check:
- SVG element exists
- Browser supports Canvas (for PNG)

## 📚 Data Structure

### Minimal Frame

```typescript
const frame: PsychometricScoreFrame = {
  frameIndex: 0,
  timestamp: 0,
  global: {
    tempo: 120,
    timeSignature: '4/4',
    key: 'C major',
    mode: 'ionian',
    dynamics: 'mf'
  },
  staves: [
    {
      actorId: '1',
      actorName: 'Actor 1',
      instrument: 'Violin',
      notes: [
        { pitch: 'C4', duration: 0.25, startBeat: 0, velocity: 80 }
      ],
      isSpeaking: false,
      activation: 0.5
      // ... other required fields
    }
  ],
  harmony: { chord: 'C', /* ... */ },
  graph: { nodes: [], edges: [] }
};
```

## 🎵 Supported Instruments

| Family | Instruments | Clef |
|--------|-------------|------|
| Strings | Violin, Viola, Cello, Bass | treble, alto, bass |
| Woodwinds | Flute, Clarinet, Oboe, Bassoon | treble, bass |
| Brass | Trumpet, Horn, Trombone, Tuba | treble, bass |
| Keyboard | Piano, Harp | treble |

## 🚦 Performance Tips

1. **Limit bars**: 16-24 optimal
2. **Memoize frames**: Use `useMemo`
3. **Debounce zoom**: Prevent rapid re-renders
4. **Lazy load**: Load frames as needed
5. **Mobile**: 4-8 bars maximum

## 🔗 URLs

**Demo Page**: `http://localhost:3000/mpn-lab/score-demo`

**Documentation**:
- Full README: `src/components/mpn-lab/wizard/README_ScoreRenderer.md`
- Summary: `docs/ScoreRenderer_Implementation_Summary.md`

**Source Files**:
- Component: `src/components/mpn-lab/wizard/ScoreRenderer.tsx`
- Hook: `src/components/mpn-lab/wizard/useScorePlayback.ts`
- Demo: `src/components/mpn-lab/wizard/ScoreRendererDemo.tsx`

## 📞 Support

For issues:
1. Check README
2. Review demo code
3. Consult VexFlow docs: https://vexflow.com
4. File project issue

---

**Version**: 1.0.0
**Created**: 2026-02-04
**Status**: ✅ Production Ready
