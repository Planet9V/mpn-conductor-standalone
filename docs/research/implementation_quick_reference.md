# Implementation Quick Reference

**For MPN Conductor Development Team**

---

## 1-Minute Summary

### Wizard UX
- ✓ Add progress indicator (step 2 of 5)
- ✓ Validate on each step (block "Next" if invalid)
- ✓ Show error messages inline
- ✓ Add "Save & Resume" for mobile users

### Music Generation
- ✓ Phase 1: Config (track selection)
- ✓ Phase 2: Generating (progress bar 0-100%)
- ✓ Phase 3: Preview (play/stop/accept)
- ✓ Phase 4: Error (graceful fallback)

### Score Rendering
- ✓ Use `voiceSpacingMultiplier: 0.85` (default)
- ✓ Add zoom controls 50%-200%
- ✓ Color code instruments (blue=winds, red=brass, green=strings)
- ✓ Render in orchestral order (woodwinds → strings → percussion)

### Playback Controls
- ✓ Space = Play/Pause
- ✓ J = Prev Frame
- ✓ K = Next Frame
- ✓ Visual playhead with green cursor

### Tone.js
- ✓ Use `PolySynth` for multiple notes
- ✓ Use `lookAhead: 0.08` for balanced latency
- ✓ Use `Tone.Draw` for visual updates (not Transport callbacks)
- ✓ Avoid Convolver reverb (use simple delay instead)

---

## Code Snippets by Component

### 1. Progress Indicator (Wizard)

```tsx
export function WizardProgress({ current, total }: { current: number; total: number }) {
  return (
    <div className="space-y-2">
      {/* Visual bar */}
      <div className="h-1 bg-gray-200 rounded overflow-hidden">
        <div
          className="h-full bg-gold transition-all"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
      {/* Text */}
      <span className="text-xs text-gray-600">
        Step {current} of {total}
      </span>
    </div>
  );
}
```

### 2. Generation Progress Bar

```tsx
export function GenerationProgress({ percent, status }: Props) {
  return (
    <div className="space-y-2">
      <div className="h-2 bg-gray-800 rounded overflow-hidden">
        <div
          className="h-full bg-green-500 transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex justify-between text-xs">
        <span>{status}</span>
        <span>{Math.round(percent)}%</span>
      </div>
    </div>
  );
}
```

### 3. Zoom Controls

```tsx
export function ZoomControls({ zoom, onChange }: Props) {
  return (
    <div className="flex gap-1 p-1 bg-gray-800 rounded">
      {[50, 75, 100, 150, 200].map(level => (
        <button
          key={level}
          onClick={() => onChange(level)}
          className={`px-2 py-1 text-xs rounded transition-colors ${
            zoom === level ? 'bg-gold text-black' : 'bg-gray-700 text-gray-400'
          }`}
        >
          {level}%
        </button>
      ))}
    </div>
  );
}
```

### 4. Transport Controls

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
    <div className="flex gap-1">
      <button onClick={onPrev} title="Prev (J)">⏮</button>
      <button
        onClick={onPlay}
        className={isPlaying ? 'bg-red-500' : 'bg-gold'}
        title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>
      <button onClick={onNext} title="Next (K)">⏭</button>
    </div>
  );
}
```

### 5. VexFlow Rendering with Spacing

```javascript
function renderScoreWithZoom(frame, canvas, zoomLevel) {
  const renderer = new Vex.Flow.Renderer(canvas, Vex.Flow.Renderer.Backends.CANVAS);
  const context = renderer.getContext();

  // Get spacing config based on zoom
  const spacingConfig = {
    50: { multiplier: 0.65, scale: 0.5 },
    75: { multiplier: 0.75, scale: 0.75 },
    100: { multiplier: 0.85, scale: 1.0 },
    150: { multiplier: 1.0, scale: 1.5 },
    200: { multiplier: 1.1, scale: 2.0 },
  }[zoomLevel] || { multiplier: 0.85, scale: 1.0 };

  context.scale(spacingConfig.scale, spacingConfig.scale);

  // Format and render staves
  frame.staves.forEach((stave, idx) => {
    const color = getInstrumentColor(stave.instrument);
    const vexStave = new Vex.Flow.Stave(10, 50 + idx * 100, 400);
    vexStave.setContext(context);
    vexStave.setStyle({ fillStyle: color, strokeStyle: color });
    vexStave.draw();
  });
}
```

### 6. Tone.js PolySynth Setup

```javascript
import * as Tone from 'tone';

// Initialize audio context
await Tone.start();

// Create polyphonic synth
const synth = new Tone.PolySynth(Tone.Synth, {
  oscillator: { type: 'triangle' },
  envelope: { attack: 0.005, decay: 0.1, sustain: 0.7, release: 0.5 }
}).toDestination();

// Play multiple notes
const notes = ['C4', 'E4', 'G4'];
synth.triggerAttack(notes, Tone.now());
synth.triggerRelease(notes, '+0.5');
```

### 7. Tone.Draw Visual Sync

```javascript
// Schedule audio event
Tone.Transport.schedule((time) => {
  updateAudioState(time);
}, '4n');

// Synchronize visuals on animation frame
Tone.Draw.schedule((time) => {
  updatePlayhead(time);
  renderVisuals();
}, '4n');
```

---

## Common Patterns by Use Case

### Use Case: Scenario Selection Wizard

```tsx
const [step, setStep] = useState(1);
const [valid, setValid] = useState(false);

// Step 1: Genre Selection
if (step === 1) return <GenreSelector onSelect={(g) => {
  setGenre(g);
  setValid(true); // Enable Next
}} />;

// Step 2: Parameters
if (step === 2) return <ParameterConfig onSubmit={(params) => {
  setParams(params);
  setValid(true);
}} />;

// Navigation
<button onClick={() => setStep(s => s - 1)}>← Back</button>
<button onClick={() => setStep(s => s + 1)} disabled={!valid}>Next →</button>
```

### Use Case: AI Generation with Progress

```tsx
const [phase, setPhase] = useState('config');

const handleGenerate = async (config) => {
  setPhase('generating');
  try {
    const response = await fetch('/api/generate', { method: 'POST', body: JSON.stringify(config) });
    const reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const data = JSON.parse(new TextDecoder().decode(value));
      setProgress(data.progress);
      if (data.result) {
        setGeneratedScore(data.result);
        setPhase('preview');
      }
    }
  } catch (err) {
    setPhase('error');
  }
};
```

### Use Case: Score Playback with Sync

```tsx
const [isPlaying, setIsPlaying] = useState(false);
const [currentFrame, setCurrentFrame] = useState(0);

useEffect(() => {
  if (!isPlaying) return;

  Tone.Transport.start();

  return () => Tone.Transport.stop();
}, [isPlaying]);

useEffect(() => {
  if (!isPlaying) return;

  Tone.Draw.schedule((time) => {
    const frameTime = time / (tempo / 60);
    setCurrentFrame(Math.floor(frameTime));
  }, '16n');
}, [isPlaying, tempo]);
```

---

## Testing Checklist

### Wizard UX
- [ ] Progress indicator updates on each step
- [ ] "Next" button disabled when form invalid
- [ ] Error messages appear inline
- [ ] "Back" button reverts to previous step
- [ ] Mobile: works on <600px viewport
- [ ] Keyboard: Tab/Enter navigation works

### Music Generation
- [ ] Progress bar 0-100% during generation
- [ ] Error message shown on failure
- [ ] Retry button appears on error
- [ ] Preview plays generated audio
- [ ] Accept/Reject buttons function

### Score Rendering
- [ ] Zoom buttons change score size
- [ ] Score readable at 75% zoom on 1024px desktop
- [ ] Colors match instrument families
- [ ] Staves in orchestral order
- [ ] Mobile: vertical scroll instead of horizontal

### Playback
- [ ] Space = play/pause
- [ ] J = previous frame
- [ ] K = next frame
- [ ] Playhead cursor visible during playback
- [ ] Frame counter updates

### Audio
- [ ] Multiple notes play simultaneously (PolySynth)
- [ ] Audio plays without artifacts
- [ ] Visuals sync to audio (no drift)
- [ ] Mobile: audio works with speaker/headphones

---

## Performance Troubleshooting

### Slow Score Rendering
1. Check `voiceSpacingMultiplier` not >1.0 (increase renders slowly)
2. Reduce number of staves displayed
3. Decrease zoom level
4. Check browser dev tools - GPU rasterization enabled?

### Audio Glitches
1. Increase `lookAhead` to 0.1 or 0.15
2. Reduce number of simultaneous voices
3. Remove Convolver (use simple reverb)
4. Check for DOM updates in Transport callbacks

### Sync Drift (Visuals Behind Audio)
1. Use `Tone.Draw.schedule()` not Transport callbacks
2. Check browser is not throttled (DevTools)
3. Reduce animation frame rate
4. Check frame buffer is building ahead

---

## Mobile Optimization Tips

1. **Touch Targets**: Minimum 44x44px for buttons
2. **Zoom Levels**: Cap at 150% (not 200%) on mobile
3. **Scroll**: Lock horizontal scroll, allow vertical
4. **Audio**: Use `latencyHint: 'playback'` for sustained playback
5. **Memory**: Limit buffer to 2-3 frames on mobile

---

## Accessibility Checklist (WCAG 2.1 AA)

- [ ] Color contrast 4.5:1 for text
- [ ] All controls keyboard operable
- [ ] Keyboard shortcuts documented
- [ ] Screen reader labels on all buttons
- [ ] Progress indicator has `aria-valuenow`
- [ ] Error messages linked to form fields
- [ ] Focus visible on tab navigation

---

## Further Reading

- [Full Research Document](./wizard_ux_best_practices.md) - Comprehensive guide with sources
- [VexFlow Docs](https://github.com/0xfe/vexflow/wiki/Tutorial)
- [Tone.js Docs](https://tonejs.github.io/)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

