# Playback Engine - Quick Start Guide

Fast setup for using the PlaybackEngine in your components.

## 30-Second Setup

```typescript
// 1. Import
import { usePlaybackEngine } from '@/lib/use_playback_engine';

// 2. Use in component
const playback = usePlaybackEngine({
  frames: scoreFrames,
  enableKeyboardControls: true,
});

// 3. Display controls
<button onClick={() => playback.togglePlayPause()}>
  {playback.state?.isPlaying ? '⏸' : '▶'}
</button>
```

## Common Tasks

### Play/Pause Toggle

```typescript
<button onClick={() => playback.togglePlayPause()}>
  {playback.state?.isPlaying ? 'Pause' : 'Play'}
</button>
```

### Seek Slider

```typescript
<input
  type="range"
  min="0"
  max={playback.state?.totalDuration || 0}
  value={playback.state?.currentTime || 0}
  onChange={(e) => playback.seek(parseFloat(e.target.value))}
/>
```

### Tempo Control

```typescript
<input
  type="range"
  min="20"
  max="300"
  value={playback.state?.tempo || 120}
  onChange={(e) => playback.setTempo(parseInt(e.target.value))}
/>
```

### Navigation Buttons

```typescript
<button onClick={() => playback.returnToStart()}>⏮ Start</button>
<button onClick={() => playback.seekByBars(-1)}>⏪ -1 Bar</button>
<button onClick={() => playback.seekByBars(1)}>⏩ +1 Bar</button>
```

## Using the UI Component

Complete playback interface:

```typescript
import PlaybackControls from '@/components/PlaybackControls';

export function MyPlayer({ frames }: { frames: PsychometricScoreFrame[] }) {
  return (
    <PlaybackControls
      frames={frames}
      enableKeyboardControls={true}
      showKeyboardHints={true}
      masterVolume={0.5}
    />
  );
}
```

## Keyboard Controls

Works automatically with `enableKeyboardControls={true}`:

| Key | Action |
|-----|--------|
| Space | Play/Pause |
| ← | Back 1 bar |
| → | Forward 1 bar |
| Home | Return to start |
| + | Faster (+5 BPM) |
| - | Slower (-5 BPM) |

## Event Handling

```typescript
const playback = usePlaybackEngine({
  frames,
  onStateChange: (state) => {
    console.log('Position:', state.currentPosition);
    console.log('Tempo:', state.tempo);
    console.log('Playing:', state.isPlaying);
  },
  onEvent: (event) => {
    if (event.type === 'note-start') {
      console.log('Note:', event.note?.pitch);
    }
  },
});
```

## Error Handling

```typescript
if (playback.error) {
  return <div>Error: {playback.error.message}</div>;
}

if (!playback.isInitialized) {
  return <div>Loading...</div>;
}
```

## State Properties

```typescript
const state = playback.state;

state.isPlaying      // boolean
state.isPaused       // boolean
state.currentTime    // seconds
state.currentPosition // beats
state.totalDuration  // seconds
state.tempo          // BPM
state.frameIndex     // current frame index
```

## Best Practices

1. **Always call after component mounts**:
   ```typescript
   useEffect(() => {
     playback.resumeAudioContext();
   }, []);
   ```

2. **Handle cleanup**:
   ```typescript
   useEffect(() => {
     return () => {
       playback.engine?.dispose();
     };
   }, []);
   ```

3. **Unsubscribe from events**:
   ```typescript
   useEffect(() => {
     const unsubscribe = engine?.subscribe(listener);
     return unsubscribe;
   }, []);
   ```

## Common Patterns

### Time Display

```typescript
function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

<span>{formatTime(playback.state?.currentTime || 0)}</span>
```

### Progress Bar

```typescript
const progress = playback.state
  ? (playback.state.currentTime / playback.state.totalDuration) * 100
  : 0;

<div style={{ width: `${progress}%` }} />
```

### Status Indicator

```typescript
<div>
  {playback.state?.isPlaying && '🎵 Playing'}
  {playback.state?.isPaused && '⏸ Paused'}
  {!playback.state?.isPlaying && !playback.state?.isPaused && '⏹ Stopped'}
</div>
```

## Troubleshooting

### No Sound?
```typescript
// Ensure audio context is resumed
await playback.resumeAudioContext();
await playback.play();
```

### Can't Seek?
```typescript
// Check bounds
const state = playback.state;
if (state) {
  playback.seek(Math.min(position, state.totalDuration));
}
```

### Keyboard Not Working?
```typescript
// Make sure option is enabled
usePlaybackEngine({
  frames,
  enableKeyboardControls: true, // ← This
});
```

## Next Steps

- Read [PLAYBACK_ENGINE.md](./PLAYBACK_ENGINE.md) for complete API
- Check tests in `src/lib/__tests__/playback_engine.test.ts`
- View example component `src/components/PlaybackControls.tsx`
