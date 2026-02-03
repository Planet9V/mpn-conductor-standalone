# Playback Engine Documentation

A production-ready audio playback engine for the Music Conductor App using Tone.js v15+.

## Overview

The PlaybackEngine provides:
- Multi-actor (stave) playback with precise timing
- Real-time tempo adjustment
- Seek/pause/resume with state preservation
- 10+ instrument support with fallback synthesis
- Event-driven architecture for UI synchronization
- Performance optimized for 100+ notes
- Keyboard control integration
- Browser autoplay policy compliance

## Table of Contents

1. [Installation](#installation)
2. [Quick Start](#quick-start)
3. [Core API](#core-api)
4. [React Hook](#react-hook)
5. [UI Component](#ui-component)
6. [Configuration](#configuration)
7. [Events](#events)
8. [Keyboard Controls](#keyboard-controls)
9. [Performance Tips](#performance-tips)
10. [Troubleshooting](#troubleshooting)

## Installation

The engine requires Tone.js v15+:

```bash
npm install tone
```

All files are included in the Music Conductor App:
- `/src/lib/playback_engine.ts` - Core engine
- `/src/lib/use_playback_engine.ts` - React hook
- `/src/components/PlaybackControls.tsx` - UI component

## Quick Start

### Basic Usage

```typescript
import PlaybackEngine from '@/lib/playback_engine';
import type { PsychometricScoreFrame } from '@/components/mpn-lab/score_types';

// Create engine with score frames
const engine = new PlaybackEngine({
  frames: scoreFrames,
  masterVolume: 0.5,
});

// Resume audio context (required by browser)
await engine.resumeAudioContext();

// Play
await engine.play();

// Pause
engine.pause();

// Stop
engine.stop();

// Cleanup when done
engine.dispose();
```

### React Component Usage

```typescript
import { usePlaybackEngine } from '@/lib/use_playback_engine';
import PlaybackControls from '@/components/PlaybackControls';

export function MusicPlayer({ frames }: { frames: PsychometricScoreFrame[] }) {
  return (
    <PlaybackControls
      frames={frames}
      enableKeyboardControls={true}
      autoPlay={false}
      masterVolume={0.5}
      showKeyboardHints={true}
    />
  );
}
```

### Custom Hook Integration

```typescript
import { usePlaybackEngine } from '@/lib/use_playback_engine';

function MyComponent({ frames }: { frames: PsychometricScoreFrame[] }) {
  const playback = usePlaybackEngine({
    frames,
    enableKeyboardControls: true,
    onStateChange: (state) => {
      console.log('Playback state:', state);
    },
    onEvent: (event) => {
      console.log('Playback event:', event);
    },
  });

  return (
    <div>
      <button onClick={() => playback.togglePlayPause()}>
        {playback.state?.isPlaying ? 'Pause' : 'Play'}
      </button>
      <input
        type="range"
        min="0"
        max={100}
        value={playback.state?.currentPosition || 0}
        onChange={(e) => playback.seek(parseFloat(e.target.value))}
      />
      <span>{playback.state?.tempo} BPM</span>
    </div>
  );
}
```

## Core API

### Initialization

```typescript
interface EngineConfig {
  frames: PsychometricScoreFrame[];
  masterVolume?: number;
  audioContext?: AudioContext;
  sampleBaseUrl?: string;
}

const engine = new PlaybackEngine(config);
```

### Playback Control

```typescript
// Play from current position
await engine.play();

// Pause and preserve state
engine.pause();

// Resume from pause
await engine.resume();

// Stop and return to start
engine.stop();

// Toggle play/pause
await engine.togglePlayPause();
```

### Seeking

```typescript
// Seek to position (in beats)
engine.seek(10);

// Seek by bars (relative)
engine.seekByBars(2);  // Forward 2 bars
engine.seekByBars(-1); // Back 1 bar

// Return to start
engine.returnToStart();
```

### Tempo Control

```typescript
// Set tempo in BPM
engine.setTempo(140);

// Adjust by delta
engine.adjustTempo(10);   // +10 BPM
engine.adjustTempo(-5);   // -5 BPM

// Get current tempo
const bpm = engine.getTempo();
```

### State Access

```typescript
// Get full state
const state: PlaybackState = engine.getState();

// Get position in beats
const beats = engine.getPositionBeats();

// Get position in seconds
const seconds = engine.getTimeSeconds();

// Get current frame
const frame = engine.getCurrentFrame();

// Get frame index
const frameIndex = engine.getCurrentFrameIndex();
```

### Audio Context

```typescript
// Resume audio context (required by browser autoplay policy)
await engine.resumeAudioContext();
```

### Cleanup

```typescript
// Dispose engine and clean up resources
engine.dispose();
```

## React Hook

### Hook API

```typescript
interface UsePlaybackEngineOptions {
  frames: PsychometricScoreFrame[];
  enableKeyboardControls?: boolean;
  masterVolume?: number;
  autoPlay?: boolean;
  onStateChange?: (state: PlaybackState) => void;
  onEvent?: (event: PlaybackEvent) => void;
}

const playback = usePlaybackEngine(options);
```

### Return Value

```typescript
{
  // State
  state: PlaybackState | null;
  isInitialized: boolean;
  error: Error | null;

  // Playback controls
  play: () => Promise<void>;
  pause: () => void;
  resume: () => Promise<void>;
  stop: () => void;
  togglePlayPause: () => Promise<void>;

  // Seeking
  seek: (positionBeats: number) => void;
  seekByBars: (barCount: number) => void;
  returnToStart: () => void;

  // Tempo
  setTempo: (bpm: number) => void;
  adjustTempo: (delta: number) => void;

  // Audio context
  resumeAudioContext: () => Promise<void>;

  // Engine reference (for advanced usage)
  engine: PlaybackEngine | null;
}
```

### Example with Error Handling

```typescript
function Player({ frames }: { frames: PsychometricScoreFrame[] }) {
  const playback = usePlaybackEngine({
    frames,
    enableKeyboardControls: true,
    onStateChange: (state) => {
      console.log('Position:', state.currentPosition);
      console.log('Tempo:', state.tempo);
      console.log('Frame:', state.frameIndex);
    },
    onEvent: (event) => {
      if (event.type === 'note-start') {
        console.log('Note started:', event.note);
      }
    },
  });

  if (playback.error) {
    return <div>Error: {playback.error.message}</div>;
  }

  if (!playback.isInitialized) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <button onClick={() => playback.togglePlayPause()}>
        {playback.state?.isPlaying ? 'Pause' : 'Play'}
      </button>
      <span>{playback.state?.currentTime.toFixed(1)}s</span>
    </div>
  );
}
```

## UI Component

The `PlaybackControls` component provides a complete UI for playback control:

```typescript
<PlaybackControls
  frames={scoreFrames}
  enableKeyboardControls={true}
  masterVolume={0.5}
  autoPlay={false}
  showKeyboardHints={true}
  className="mb-4"
  onStateChange={(state) => {
    console.log('State changed:', state);
  }}
/>
```

### Features

- Play/Pause/Stop buttons
- Real-time position display
- Seek slider
- Navigation buttons (back/forward 1 bar, return to start)
- Tempo adjustment with slider and +/- buttons
- Keyboard shortcuts display
- Status indicator
- Frame/beat information
- Error display

## Configuration

### Master Volume

Control overall volume (0.0 to 1.0):

```typescript
const engine = new PlaybackEngine({
  frames,
  masterVolume: 0.7, // 70% volume
});
```

### Sample Base URL

Use custom sample location:

```typescript
const engine = new PlaybackEngine({
  frames,
  sampleBaseUrl: 'https://my-samples.com/audio/',
});
```

### Audio Context

Provide custom audio context:

```typescript
const audioContext = new AudioContext();
const engine = new PlaybackEngine({
  frames,
  audioContext,
});
```

## Events

### PlaybackEvent Types

```typescript
type PlaybackEvent =
  | { type: 'play'; position?: number }
  | { type: 'pause'; position?: number }
  | { type: 'stop' }
  | { type: 'seek'; position?: number }
  | { type: 'tempo-change'; tempo?: number }
  | { type: 'frame-change'; frameIndex?: number }
  | { type: 'note-start'; actorId?: string; note?: NoteEvent }
  | { type: 'note-end'; actorId?: string; note?: NoteEvent };
```

### Subscribing to Events

```typescript
const unsubscribe = engine.subscribe((event) => {
  if (event.type === 'note-start') {
    console.log('Note started:', event.note);
  } else if (event.type === 'tempo-change') {
    console.log('New tempo:', event.tempo);
  } else if (event.type === 'frame-change') {
    console.log('Frame:', event.frameIndex);
  }
});

// Unsubscribe when done
unsubscribe();
```

## Keyboard Controls

### Default Shortcuts

- **Space**: Toggle play/pause
- **Left Arrow**: Seek backward 1 bar
- **Right Arrow**: Seek forward 1 bar
- **Home**: Return to start
- **+/=**: Increase tempo by 5 BPM
- **-**: Decrease tempo by 5 BPM

### Disabling Keyboard Controls

```typescript
const engine = new PlaybackEngine({ frames });
// Keyboard controls are NOT enabled by default

// To enable:
engine.attachKeyboardControls();

// To disable:
engine.detachKeyboardControls();
```

### Custom Keyboard Handling

```typescript
// Disable built-in controls and handle yourself
engine.detachKeyboardControls();

document.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    // Your custom logic
  }
});
```

## Performance Tips

### 1. Pre-schedule Notes

The engine automatically pre-schedules notes for smooth playback. No action needed.

### 2. Instrument Caching

Instruments are loaded once and reused:

```typescript
const engine = new PlaybackEngine({ frames });
// All frames share the same instrument instances
```

### 3. Efficient Seeking

Seeking is optimized with pre-scheduled frames:

```typescript
// Fast seeking within pre-scheduled range
engine.seek(100); // O(1) operation
```

### 4. Event Listener Performance

Minimize work in event listeners:

```typescript
// ✅ Good: Minimal work
engine.subscribe((event) => {
  if (event.type === 'note-start') {
    console.log('Note:', event.note?.pitch);
  }
});

// ❌ Bad: Heavy computation
engine.subscribe((event) => {
  calculateComplexAnalysis(); // DON'T do this
});
```

### 5. Large Scores

For scores with 100+ notes:

```typescript
// The engine handles this automatically
const engine = new PlaybackEngine({
  frames: largeScore, // Even with 500+ notes
});

// Playback remains smooth due to:
// - Pre-scheduling
// - Efficient note filtering
// - Hardware-accelerated synthesis
```

## Troubleshooting

### Audio Not Playing

**Problem**: No sound output

**Solutions**:
1. Ensure `resumeAudioContext()` was called:
   ```typescript
   await engine.resumeAudioContext();
   await engine.play();
   ```

2. Check browser console for errors

3. Verify volume is not muted:
   ```typescript
   const engine = new PlaybackEngine({
     frames,
     masterVolume: 0.5, // Not 0
   });
   ```

4. Check browser autoplay policy - may require user interaction before playing

### Audio Glitching or Stuttering

**Problem**: Audio playback is choppy or has gaps

**Solutions**:
1. Reduce master volume slightly
2. Check system load - close other applications
3. Reduce number of simultaneous instruments
4. Increase browser's audio buffer size (system setting)

### Tempo Changes Not Working

**Problem**: `setTempo()` has no effect

**Solutions**:
1. Verify tempo value is within range (20-300 BPM)
2. Check if engine is playing:
   ```typescript
   const state = engine.getState();
   console.log('Is playing:', state.isPlaying);
   ```

### Keyboard Controls Not Working

**Problem**: Keyboard shortcuts don't respond

**Solutions**:
1. Ensure keyboard controls are enabled:
   ```typescript
   engine.attachKeyboardControls();
   ```

2. Check if another element captured the keyboard event

3. Verify using:
   ```typescript
   window.addEventListener('keydown', (e) => {
     console.log('Key pressed:', e.code);
   });
   ```

### Seek Not Working

**Problem**: `seek()` doesn't move playhead

**Solutions**:
1. Verify position is within bounds:
   ```typescript
   const state = engine.getState();
   const maxBeats = state.totalDuration * (state.tempo / 60);
   engine.seek(Math.min(position, maxBeats));
   ```

2. Ensure engine is not disposed:
   ```typescript
   if (engineRef.current) {
     engineRef.current.seek(position);
   }
   ```

### Memory Leaks

**Problem**: Memory usage increases over time

**Solutions**:
1. Always call `dispose()` when done:
   ```typescript
   useEffect(() => {
     const engine = new PlaybackEngine({ frames });
     return () => engine.dispose();
   }, [frames]);
   ```

2. Unsubscribe from events:
   ```typescript
   const unsubscribe = engine.subscribe(listener);
   // Later...
   unsubscribe();
   ```

3. Detach keyboard controls:
   ```typescript
   engine.detachKeyboardControls();
   ```

### Frame Updates Not Reflecting

**Problem**: Changing frames doesn't update playback

**Solutions**:
1. The hook handles frame changes automatically
2. For manual usage, create new engine:
   ```typescript
   engine.dispose();
   engine = new PlaybackEngine({ frames: newFrames });
   ```

## Advanced Usage

### Custom Event Handling

```typescript
const engine = new PlaybackEngine({ frames });

engine.subscribe((event) => {
  switch (event.type) {
    case 'play':
      updateUI('Playing');
      break;
    case 'pause':
      updateUI('Paused');
      break;
    case 'note-start':
      highlightNote(event.note?.pitch);
      break;
    case 'frame-change':
      updateScriptDisplay(event.frameIndex);
      break;
    case 'tempo-change':
      updateTempoDisplay(event.tempo);
      break;
  }
});
```

### Synchronized UI Updates

```typescript
const playback = usePlaybackEngine({
  frames,
  onStateChange: (state) => {
    // Update progress bar
    updateProgressBar(state.currentPosition / totalBeats);

    // Update time display
    updateTimeDisplay(state.currentTime);

    // Highlight current frame
    highlightFrame(state.frameIndex);
  },
});
```

### Export Playback State

```typescript
const state = engine.getState();

const exportData = {
  position: state.currentPosition,
  tempo: state.tempo,
  frame: state.frameIndex,
  timestamp: Date.now(),
};
```

## Testing

Run the test suite:

```bash
npm test -- playback_engine.test.ts
```

Tests cover:
- Initialization
- Playback state management
- Seeking and navigation
- Tempo control
- Event system
- Frame tracking
- Cleanup and disposal
- Edge cases
- Integration scenarios

## Browser Support

- Chrome/Edge: Full support
- Firefox: Full support
- Safari: Full support (iOS requires user interaction before audio)
- IE: Not supported

## License

Part of the Music Conductor App project.
