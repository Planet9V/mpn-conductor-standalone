# MPN Lab Wizard System

Complete wizard UI system for musical composition configuration using shadcn/ui components.

## Components

### 1. GenreStyleSelector
Displays all 10+ musical styles from `styles.ts` in a responsive grid with:
- Visual style cards with descriptions
- Color-coded borders based on density and dissonance
- Tempo, complexity, density, and dissonance metrics
- Hover state showing preferred musical modes
- Audio preview controls (play/pause buttons)
- Radio selection with visual feedback

**Props:**
```typescript
interface GenreStyleSelectorProps {
    selectedStyle?: string;
    onStyleSelect: (styleId: string) => void;
}
```

### 2. TimbreInstrumentPicker
Per-actor instrument assignment with DISC profile integration:
- Shows each character with their DISC personality profile
- Displays 3 recommended instruments based on psychometrics
- Manual override dropdown with all available instruments
- Instrument range and timbral characteristics
- Color-coded cards by DISC type (D=red, I=yellow, S=green, C=blue)
- Expandable sections for detailed timbral info

**Props:**
```typescript
interface TimbreInstrumentPickerProps {
    actors: Array<{
        id: string;
        name: string;
        disc: 'D' | 'I' | 'S' | 'C' | 'mixed';
    }>;
    orchestrationMode: OrchestrationOption;
    onInstrumentChange: (assignments: ActorInstrument[]) => void;
    initialAssignments?: ActorInstrument[];
}
```

### 3. MusicalParametersPanel
Comprehensive musical parameter controls:
- **Tempo Slider**: 30-200 BPM with visual metronome and tempo descriptions
- **Key Selector**: All 24 major/minor keys
- **Mode Toggle**: Major/Minor switching
- **Time Signature**: Grid of common meters (3/4, 4/4, 5/4, 6/8, 7/8, etc.)
- **Dynamic Range**: Min/max sliders (pp to fff)
- Style-aware constraints and suggestions

**Props:**
```typescript
interface MusicalParametersPanelProps {
    parameters: MusicalParameters;
    onParametersChange: (params: MusicalParameters) => void;
    styleConstraints?: {
        tempoRange: [number, number];
        preferredModes: string[];
    };
}
```

### 4. ScorePreview
Live VexFlow score rendering:
- Displays first 8 bars of composition
- Multi-stave view (one per actor)
- Automatic clef selection based on instrument
- Scrollable when more than 4 actors
- Zoom controls (50%-200%)
- Proper staff spacing and legibility
- Loading state and empty state handling

**Props:**
```typescript
interface ScorePreviewProps {
    measures?: number;
    actors: Array<{
        id: string;
        name: string;
        instrument: string;
    }>;
    timeSignature: string;
    clef?: string;
}
```

### 5. PlaybackControls
Transport controls with keyboard shortcuts:
- **Play/Pause**: Toggle playback (Space bar global listener)
- **Stop**: Reset to beginning
- **Skip Back/Forward**: 10-second jumps
- **Progress Bar**: Visual timeline with seek capability
- **Volume Control**: Slider with mute toggle
- **Repeat & Shuffle**: Loop and randomize modes
- Time display (current/total)

**Props:**
```typescript
interface PlaybackControlsProps {
    duration?: number;
    currentTime?: number;
    isPlaying?: boolean;
    onPlayPause?: () => void;
    onStop?: () => void;
    onSeek?: (time: number) => void;
    onVolumeChange?: (volume: number) => void;
    volume?: number;
}
```

### 6. WizardContainer
Complete wizard orchestration with 4 steps:
1. **Genre & Style**: Style selection
2. **Instruments**: Actor-instrument mapping
3. **Parameters**: Musical fine-tuning
4. **Preview**: Score preview and configuration summary

Features:
- Step indicator with progress visualization
- Navigation controls (Previous/Next)
- Validation gates (can't proceed without required selections)
- Configuration summary on final step
- Integration with all sub-components

**Props:**
```typescript
interface WizardContainerProps {
    actors: Array<{
        id: string;
        name: string;
        disc: 'D' | 'I' | 'S' | 'C' | 'mixed';
    }>;
    orchestrationMode?: OrchestrationOption;
    onComplete?: (config: WizardConfiguration) => void;
}
```

## Usage Example

```tsx
import { WizardContainer } from '@/components/mpn-lab/wizard';
import { OrchestrationOption } from '@/components/mpn-lab/mpn_orchestration_options';

function MyCompositionPage() {
    const actors = [
        { id: '1', name: 'Hamlet', disc: 'D' },
        { id: '2', name: 'Ophelia', disc: 'S' },
        { id: '3', name: 'Claudius', disc: 'C' }
    ];

    const handleComplete = (config) => {
        console.log('Wizard completed with config:', config);
        // Generate score with configuration
    };

    return (
        <WizardContainer
            actors={actors}
            orchestrationMode={OrchestrationOption.FULL_ORCHESTRA}
            onComplete={handleComplete}
        />
    );
}
```

## Keyboard Shortcuts

- **Space**: Play/Pause playback (global listener, works from any step)

## Dependencies

- shadcn/ui components: Button, Card, Slider, Select, RadioGroup, Label
- VexFlow: Dynamically loaded for score rendering
- lucide-react: Icons
- Tailwind CSS: Styling

## File Structure

```
src/components/mpn-lab/wizard/
├── GenreStyleSelector.tsx       # Style selection grid
├── TimbreInstrumentPicker.tsx   # Actor-instrument mapping
├── MusicalParametersPanel.tsx   # Musical parameters
├── ScorePreview.tsx             # VexFlow score rendering
├── PlaybackControls.tsx         # Transport controls
├── WizardContainer.tsx          # Main wizard orchestrator
├── index.ts                     # Exports
└── README.md                    # This file
```

## Integration Points

- **styles.ts**: Musical style presets (STYLE_PRESETS)
- **mpn_orchestration_options.ts**: Orchestration configurations and instrument palettes
- **GeniusComposer.ts**: Score generation backend (receives wizard output)

## Future Enhancements

- [ ] Audio preview playback for style selection
- [ ] Real-time MIDI preview during instrument assignment
- [ ] Advanced VexFlow rendering with dynamics and articulation
- [ ] Metronome audio implementation
- [ ] Score export to PDF directly from preview
- [ ] Undo/Redo for parameter changes
- [ ] Save/Load wizard configurations
