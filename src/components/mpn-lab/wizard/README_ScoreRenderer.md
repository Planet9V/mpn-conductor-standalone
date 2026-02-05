# ScoreRenderer - Production-Quality Music Score Rendering

## Overview

The ScoreRenderer component provides professional-grade musical score rendering using VexFlow 5.0, designed specifically for the Musical Psychometric Notation (MPN) system. It handles multi-actor scores with proper musical engraving standards, interactive playback, and export capabilities.

## Features

### Core Rendering
- **Multi-Stave Support**: Render up to 8 actor staves simultaneously
- **Professional Engraving**: Proper spacing, alignment, and typography following engraving standards
- **Configurable Display**: Show 4-32 bars with automatic layout
- **System Layout**: Multiple measures per line with proper staff grouping
- **Responsive Design**: Adapts to viewport size, mobile-friendly

### Musical Features
- **Automatic Clef Selection**: Treble, alto, or bass based on instrument
- **Key Signatures**: Displays correct sharps/flats for key
- **Time Signatures**: Shows meter at start of each system
- **Accidentals**: Proper sharp/flat rendering
- **Note Beaming**: Automatic beaming for eighth notes and shorter
- **Articulations**: Support for staccato, legato, marcato, etc.
- **Dynamics**: Visual dynamic markings (pp, p, mf, f, ff)

### Interactive Features
- **Playback Highlighting**: Visual cursor tracking current position
- **Click-to-Hear**: Click notes to preview sound (requires `onNoteClick` handler)
- **Click-to-Seek**: Click bars to jump to position (requires `onBarClick` handler)
- **Zoom Controls**: 50% to 200% zoom with smooth scaling
- **Export**: Download as SVG or PNG

### Visual Quality
- **Professional Paper**: Cream-colored background (#faf8f0)
- **High Contrast**: Black notation on light background for readability
- **Speaking Actor Highlight**: Red color for currently speaking actor
- **Smooth Animations**: Framer Motion for smooth state transitions

## Installation

The component is already integrated into the project. Required dependencies:

```json
{
  "vexflow": "^5.0.0",
  "framer-motion": "^12.23.26",
  "tone": "^15.1.22"
}
```

## Basic Usage

```tsx
import ScoreRenderer from '@/components/mpn-lab/wizard/ScoreRenderer';
import type { PsychometricScoreFrame } from '@/components/mpn-lab/score_types';

function MyScoreView() {
  const [frames, setFrames] = useState<PsychometricScoreFrame[]>([]);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <ScoreRenderer
      frames={frames}
      currentFrameIndex={currentFrame}
      isPlaying={isPlaying}
      barsToShow={16}
      showControls={true}
    />
  );
}
```

## Advanced Usage with Playback Hook

```tsx
import ScoreRenderer from '@/components/mpn-lab/wizard/ScoreRenderer';
import { useScorePlayback } from '@/components/mpn-lab/wizard/useScorePlayback';

function InteractiveScore() {
  const [frames, setFrames] = useState<PsychometricScoreFrame[]>([]);

  const {
    currentFrameIndex,
    isPlaying,
    play,
    pause,
    stop,
    seekToBar,
    playNote,
    barsToShow,
    setBarsToShow
  } = useScorePlayback({
    frames,
    bpm: 120,
    loop: false,
    onFrameChange: (index) => {
      console.log('Now at frame:', index);
    },
    onComplete: () => {
      console.log('Playback complete');
    }
  });

  return (
    <div>
      {/* Playback Controls */}
      <div className="flex gap-2 mb-4">
        <button onClick={play}>Play</button>
        <button onClick={pause}>Pause</button>
        <button onClick={stop}>Stop</button>
      </div>

      {/* Score Renderer */}
      <ScoreRenderer
        frames={frames}
        currentFrameIndex={currentFrameIndex}
        isPlaying={isPlaying}
        barsToShow={barsToShow}
        onNoteClick={playNote}
        onBarClick={seekToBar}
        showControls={true}
      />
    </div>
  );
}
```

## Props Reference

### ScoreRenderer Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `frames` | `PsychometricScoreFrame[]` | required | Array of score frames to render |
| `currentFrameIndex` | `number` | `0` | Current playback position (bar index) |
| `isPlaying` | `boolean` | `false` | Whether score is currently playing |
| `barsToShow` | `number` | `16` | Number of bars to display (4-32) |
| `onNoteClick` | `(actorId: string, note: NoteEvent) => void` | - | Handler for note clicks |
| `onBarClick` | `(barIndex: number) => void` | - | Handler for bar clicks |
| `showControls` | `boolean` | `true` | Show zoom and export controls |
| `className` | `string` | `''` | Additional CSS classes |

### useScorePlayback Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `frames` | `PsychometricScoreFrame[]` | required | Score frames for playback |
| `autoPlay` | `boolean` | `false` | Start playback automatically |
| `loop` | `boolean` | `false` | Loop playback when complete |
| `bpm` | `number` | `120` | Default tempo in BPM |
| `onFrameChange` | `(index: number) => void` | - | Called when frame changes |
| `onComplete` | `() => void` | - | Called when playback completes |

### useScorePlayback Return

| Property | Type | Description |
|----------|------|-------------|
| `currentFrameIndex` | `number` | Current frame being played |
| `isPlaying` | `boolean` | Playback state |
| `progress` | `number` | Playback progress (0-100) |
| `duration` | `number` | Total duration in milliseconds |
| `play()` | `() => Promise<void>` | Start playback |
| `pause()` | `() => void` | Pause playback |
| `stop()` | `() => void` | Stop and reset to beginning |
| `seekToFrame(index)` | `(index: number) => void` | Jump to specific frame |
| `seekToBar(index)` | `(index: number) => void` | Jump to specific bar (alias) |
| `setPlaybackRate(rate)` | `(rate: number) => void` | Set playback speed (0.25-4.0) |
| `playNote(actorId, note)` | `(actorId: string, note: NoteEvent) => Promise<void>` | Play single note |
| `stopAllNotes()` | `() => void` | Stop all playing notes |
| `barsToShow` | `number` | Current bars to show setting |
| `setBarsToShow(count)` | `(count: number) => void` | Set bars to show |

## Data Structure Requirements

The ScoreRenderer expects frames conforming to the `PsychometricScoreFrame` type:

```typescript
interface PsychometricScoreFrame {
  frameIndex: number;
  timestamp: number;
  scriptLine?: string;
  speaker?: string;

  global: {
    tempo: number;          // BPM
    timeSignature: string;  // "4/4", "3/4", etc.
    key: string;            // "D minor", "C major", etc.
    mode: string;
    dynamics: string;
  };

  staves: ActorStaveData[];  // One per actor
  harmony: HarmonyData;
  graph: { nodes: GraphNode[]; edges: GraphEdge[] };
}
```

Each `ActorStaveData` must include:

```typescript
interface ActorStaveData {
  actorId: string;
  actorName: string;
  instrument: string;
  notes: NoteEvent[];
  isSpeaking: boolean;
  activation: number;  // 0-1
  // ... other fields
}
```

## Styling Customization

The component uses Tailwind CSS classes and can be customized via:

1. **className prop**: Add custom classes to the root container
2. **CSS variables**: Override color scheme (not currently supported, would require enhancement)
3. **Theme integration**: Respects parent theme context

Example:

```tsx
<ScoreRenderer
  frames={frames}
  className="shadow-2xl border-2 border-gold"
  // ... other props
/>
```

## Performance Considerations

### Optimization Tips

1. **Limit Bars**: Keep `barsToShow` to 16-24 for best performance
2. **Frame Batching**: Don't update frames more than once per 100ms
3. **Zoom Carefully**: Higher zoom levels increase rendering complexity
4. **Mobile View**: Consider showing fewer bars on mobile (4-8)

### Memory Management

- VexFlow is loaded dynamically to avoid SSR issues
- Synthesizers are created once and reused
- Canvas is cleared and recreated on each render (VexFlow limitation)

## Browser Compatibility

- **Modern Browsers**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Mobile**: iOS Safari 14+, Chrome Android 90+
- **SVG Export**: All modern browsers
- **PNG Export**: Requires HTML5 Canvas support

## Accessibility

Current implementation includes:

- High contrast notation for readability
- Keyboard navigation support (via browser defaults)
- ARIA labels on controls

Future enhancements could include:

- Screen reader support for musical content
- Keyboard shortcuts for playback control
- Alternative text descriptions of score structure

## Troubleshooting

### VexFlow Not Loading

```
Error: Failed to load music notation library
```

**Solution**: Ensure `vexflow` is installed:
```bash
npm install vexflow@^5.0.0
```

### Notes Not Rendering

**Check**:
1. Frames have valid `notes` arrays
2. Note pitches are in correct format ("C4", not "c4")
3. Durations are valid numbers (0.25, 0.5, 1.0)

### Playback Issues

**Check**:
1. Tone.js is installed
2. User has interacted with page (required for Web Audio)
3. `onFrameChange` callback is not blocking

### Export Not Working

**SVG**: Should always work
**PNG**: Requires Canvas support and may fail in some browsers for very large scores

## Demo Component

See `ScoreRendererDemo.tsx` for a complete working example with:
- Sample data generation
- Interactive playback controls
- Frame navigation
- Configuration panel

Run the demo:

```tsx
import ScoreRendererDemo from '@/components/mpn-lab/wizard/ScoreRendererDemo';

function DemoPage() {
  return <ScoreRendererDemo />;
}
```

## Future Enhancements

Potential improvements:

1. **MusicXML Export**: Generate MusicXML for import into notation software
2. **MIDI Export**: Generate MIDI files from score
3. **Layout Customization**: User-configurable stave spacing, sizes
4. **Annotation Tools**: Draw on score, add rehearsal marks
5. **Part Extraction**: Generate individual parts per actor
6. **Print Optimization**: CSS print styles for physical printing
7. **Real-time Collaboration**: Multi-user score editing
8. **Undo/Redo**: For interactive score editing

## Related Components

- `ConductorScoreVexFlow.tsx`: Original single-frame score renderer
- `ConductorScore.tsx`: Canvas-based alternative renderer
- `MPNPsychoacousticScore.tsx`: Combined score and psychoacoustic visualization

## License

Part of the MPN Conductor App. See project LICENSE for details.

## Support

For issues or questions:
1. Check this README
2. Review demo component code
3. Consult VexFlow documentation: https://vexflow.com
4. File an issue in the project repository
