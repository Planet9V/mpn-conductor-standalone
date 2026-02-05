'use client';

import React from 'react';
import { PageHeader } from '@/components/branding/PageHeader';
import { WikiCallout } from '@/components/wiki/WikiCallout';
import Link from 'next/link';

export default function WizardAPIPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950">
      {/* Header */}
      <PageHeader
        title="Wizard System API Reference"
        subtitle="Complete API documentation for the Music Conductor wizard components"
      />

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">

        {/* Table of Contents */}
        <section className="bg-slate-900/50 rounded-lg border border-purple-500/20 p-6 space-y-3">
          <h2 className="text-lg font-semibold text-purple-300">Quick Navigation</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            <li><a href="#wizard-container" className="text-blue-400 hover:text-blue-300">WizardContainer API</a></li>
            <li><a href="#genre-selector" className="text-blue-400 hover:text-blue-300">GenreStyleSelector</a></li>
            <li><a href="#timbre-picker" className="text-blue-400 hover:text-blue-300">TimbreInstrumentPicker</a></li>
            <li><a href="#parameters" className="text-blue-400 hover:text-blue-300">MusicalParametersPanel</a></li>
            <li><a href="#score-renderer" className="text-blue-400 hover:text-blue-300">ScoreRenderer</a></li>
            <li><a href="#playback-controls" className="text-blue-400 hover:text-blue-300">PlaybackControls</a></li>
            <li><a href="#playback-engine" className="text-blue-400 hover:text-blue-300">PlaybackEngine</a></li>
            <li><a href="#types" className="text-blue-400 hover:text-blue-300">Type Definitions</a></li>
            <li><a href="#examples" className="text-blue-400 hover:text-blue-300">Integration Examples</a></li>
          </ul>
        </section>

        {/* Overview */}
        <section className="space-y-4">
          <h2 className="text-3xl font-bold text-purple-300">Overview</h2>
          <p className="text-slate-300 leading-relaxed">
            The wizard system provides a complete multi-step interface for creating musical compositions. It guides users through style selection, instrument assignment, parameter tuning, and playback. All components are built with React, TypeScript, and Tone.js for professional audio synthesis.
          </p>
          <WikiCallout type="info">
            The wizard is optimized for creating orchestral scores with DISC personality-driven instrument assignment and real-time playback.
          </WikiCallout>
        </section>

        {/* WizardContainer API */}
        <section id="wizard-container" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">WizardContainer API</h2>
          <p className="text-slate-300">
            The main container component that orchestrates the entire wizard flow with step navigation and configuration management.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Props Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto space-y-2">
              <pre className="text-green-400">
{`interface WizardContainerProps {
  // Array of actors/characters with DISC profiles
  actors: Array<{
    id: string;
    name: string;
    disc: 'D' | 'I' | 'S' | 'C' | 'mixed';
  }>;

  // Orchestration mode (default: FULL_ORCHESTRA)
  orchestrationMode?: OrchestrationOption;

  // Callback when wizard completes
  onComplete?: (config: WizardConfiguration) => void;
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Configuration Output</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface WizardConfiguration {
  style: string;
  instrumentAssignments: ActorInstrument[];
  parameters: MusicalParameters;
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Wizard Steps</h3>
            <div className="grid gap-3">
              {[
                { step: 'Style', desc: 'Select genre/style and musical aesthetic', icon: '🎵' },
                { step: 'Instruments', desc: 'Assign instruments to each actor based on DISC profile', icon: '🎻' },
                { step: 'Parameters', desc: 'Fine-tune tempo, key, mode, time signature, dynamics', icon: '⚙️' },
                { step: 'Preview', desc: 'Review configuration and generate score', icon: '✓' }
              ].map((s, i) => (
                <div key={i} className="bg-slate-800/30 rounded p-3 border border-slate-700/50">
                  <div className="flex items-start gap-3">
                    <span className="text-xl">{s.icon}</span>
                    <div>
                      <div className="font-semibold text-purple-200">{s.step}</div>
                      <div className="text-sm text-slate-400">{s.desc}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Usage Example</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`import { WizardContainer } from '@/components/mpn-lab/wizard/WizardContainer';

export function MyComposer() {
  const actors = [
    { id: 'protagonist', name: 'Hero', disc: 'D' },
    { id: 'mentor', name: 'Guide', disc: 'S' }
  ];

  const handleComplete = (config: WizardConfiguration) => {
    console.log('Composition config:', config);
    // Send to playback engine or server
  };

  return (
    <WizardContainer
      actors={actors}
      onComplete={handleComplete}
    />
  );
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* GenreStyleSelector */}
        <section id="genre-selector" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">GenreStyleSelector Component</h2>
          <p className="text-slate-300">
            Presents a grid of musical styles with preview capabilities and metadata about each style.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Props Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface GenreStyleSelectorProps {
  selectedStyle?: string;
  onStyleSelect: (styleId: string) => void;
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Features</h3>
            <ul className="space-y-2">
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Style Grid:</strong> 3-column responsive layout with cards</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Preview Button:</strong> Play/pause audio preview for each style</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Metadata Display:</strong> Tempo, complexity, density, dissonance</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Color Coding:</strong> Visual indicators for harmonic characteristics</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Style Metadata Structure</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface MusicalStyle {
  id: string;
  name: string;
  description: string;
  rhythm: {
    tempo_range: [number, number];
  };
  harmony: {
    complexity: number;
    dissonance_tolerance: number;
    preferred_modes: string[];
  };
  texture: {
    density: number;
  };
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* TimbreInstrumentPicker */}
        <section id="timbre-picker" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">TimbreInstrumentPicker Component</h2>
          <p className="text-slate-300">
            Handles intelligent instrument assignment based on DISC personality profiles with recommendations and timbral characteristics.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Props Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface TimbreInstrumentPickerProps {
  actors: Array<{
    id: string;
    name: string;
    disc: 'D' | 'I' | 'S' | 'C' | 'mixed';
  }>;
  orchestrationMode: OrchestrationOption;
  onInstrumentChange: (assignments: ActorInstrument[]) => void;
  initialAssignments?: ActorInstrument[];
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">ActorInstrument Output</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface ActorInstrument {
  actorId: string;
  actorName: string;
  discProfile: 'D' | 'I' | 'S' | 'C' | 'mixed';
  selectedInstrument: string;
  recommendedInstruments: string[];
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">DISC Profile to Instrument Mapping</h3>
            <div className="grid gap-2">
              {[
                { disc: 'D (Dominant)', instruments: 'Trumpet, Trombone, French Horn', char: 'Bold, penetrating, direct' },
                { disc: 'I (Influencer)', instruments: 'Flute, Oboe, Violin 1', char: 'Expressive, bright, engaging' },
                { disc: 'S (Steady)', instruments: 'Cello, English Horn, Viola', char: 'Warm, supportive, reliable' },
                { disc: 'C (Conscientious)', instruments: 'Bassoon, Clarinet, Timpani', char: 'Precise, analytical, grounded' }
              ].map((m, i) => (
                <div key={i} className="bg-slate-800/30 rounded p-3 border border-slate-700/50 text-sm">
                  <div className="font-semibold text-purple-200">{m.disc}</div>
                  <div className="text-slate-400">{m.instruments}</div>
                  <div className="text-xs text-slate-500 mt-1">{m.char}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Supported Instruments</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-slate-300">
              {['Violin 1', 'Violin 2', 'Viola', 'Cello', 'Bass', 'Flute', 'Oboe', 'Clarinet', 'Bassoon', 'French Horn', 'Trumpet', 'Trombone', 'Tuba', 'Piano', 'Harp'].map((i) => (
                <div key={i} className="bg-slate-800/30 rounded px-2 py-1">{i}</div>
              ))}
            </div>
          </div>
        </section>

        {/* MusicalParametersPanel */}
        <section id="parameters" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">MusicalParametersPanel Component</h2>
          <p className="text-slate-300">
            Comprehensive panel for tuning musical parameters with style constraints and real-time metronome feedback.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">MusicalParameters Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface MusicalParameters {
  tempo: number;              // 20-300 BPM
  key: string;                // C, C#, D, Eb, E, F, F#, G, Ab, A, Bb, B
  mode: 'major' | 'minor';    // Harmonic mode
  timeSignature: string;      // 3/4, 4/4, 5/4, 6/8, 7/8, 9/8, 12/8
  dynamicRange: {
    min: string;              // pp, p, mp, mf, f, ff, fff
    max: string;              // pp, p, mp, mf, f, ff, fff
  };
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Props Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface MusicalParametersPanelProps {
  parameters: MusicalParameters;
  onParametersChange: (params: MusicalParameters) => void;
  styleConstraints?: {
    tempoRange: [number, number];
    preferredModes: string[];
  };
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Features</h3>
            <ul className="space-y-2">
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Tempo Control:</strong> Slider with metronome playback (20-300 BPM)</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Key & Mode:</strong> Chromatic key selection with major/minor toggle</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Time Signature:</strong> Grid of common meters (3/4, 4/4, 5/4, etc.)</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Dynamic Range:</strong> Min/max loudness selection with descriptions</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Reset Button:</strong> Restore defaults instantly</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Tempo Descriptions</h3>
            <div className="grid gap-2 text-sm">
              {[
                { range: '< 60 BPM', name: 'Largo', desc: 'Very slow and broad' },
                { range: '60-76 BPM', name: 'Adagio', desc: 'Slow and stately' },
                { range: '76-108 BPM', name: 'Andante', desc: 'Walking pace' },
                { range: '108-120 BPM', name: 'Moderato', desc: 'Moderate tempo' },
                { range: '120-156 BPM', name: 'Allegro', desc: 'Fast and lively' },
                { range: '156-176 BPM', name: 'Vivace', desc: 'Very fast and lively' },
                { range: '> 176 BPM', name: 'Presto', desc: 'Extremely fast' }
              ].map((t, i) => (
                <div key={i} className="bg-slate-800/30 rounded p-2 flex justify-between">
                  <span className="text-slate-400">{t.range}</span>
                  <span className="text-purple-200">{t.name}</span>
                  <span className="text-slate-500 text-xs">{t.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ScoreRenderer */}
        <section id="score-renderer" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">ScoreRenderer Component</h2>
          <p className="text-slate-300">
            Professional music notation rendering using VexFlow with multi-stave support, zoom controls, and export capabilities.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Props Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface ScoreRendererProps {
  frames: PsychometricScoreFrame[];
  currentFrameIndex?: number;
  isPlaying?: boolean;
  barsToShow?: number;
  onNoteClick?: (actorId: string, note: NoteEvent) => void;
  onBarClick?: (barIndex: number) => void;
  showControls?: boolean;
  className?: string;
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Features</h3>
            <ul className="space-y-2">
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Multi-Stave:</strong> Up to 8 actor staves with proper clef assignment</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Configurable Display:</strong> Default 16 bars, customizable via props</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Zoom Controls:</strong> 50%-200% zoom with smooth rendering</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Playback Cursor:</strong> Yellow highlight showing current frame</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Export Options:</strong> SVG and PNG formats</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Professional Engraving:</strong> Proper spacing, beaming, and accidentals</span>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Clef Mapping by Instrument</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                { inst: 'Violin, Flute, Trumpet', clef: 'Treble' },
                { inst: 'Viola', clef: 'Alto' },
                { inst: 'Cello, Trombone, Bassoon', clef: 'Bass' }
              ].map((m, i) => (
                <div key={i} className="bg-slate-800/30 rounded p-2">
                  <div className="text-slate-400">{m.inst}</div>
                  <div className="text-purple-200 font-semibold">{m.clef}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Render Configuration</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface RenderConfig {
  width: number;
  height: number;
  barsPerLine: number;
  barWidth: number;
  staveHeight: number;
  systemSpacing: number;
  zoom: number;
}

// Default constants
const DEFAULT_BARS = 16;
const BARS_PER_LINE = 4;
const BASE_BAR_WIDTH = 280;
const BASE_STAVE_HEIGHT = 100;`}
              </pre>
            </div>
          </div>
        </section>

        {/* PlaybackControls */}
        <section id="playback-controls" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">PlaybackControls Component</h2>
          <p className="text-slate-300">
            Complete transport controls with progress scrubbing, volume adjustment, and keyboard shortcuts.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Props Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface PlaybackControlsProps {
  duration?: number;
  currentTime?: number;
  isPlaying?: boolean;
  onPlayPause?: () => void;
  onStop?: () => void;
  onSeek?: (time: number) => void;
  onVolumeChange?: (volume: number) => void;
  volume?: number;
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Transport Controls</h3>
            <div className="grid gap-2 text-sm">
              {[
                { btn: 'Shuffle', action: 'Toggle shuffle mode', kbd: '-' },
                { btn: 'Skip Back', action: 'Jump back 10 seconds', kbd: '-' },
                { btn: 'Play/Pause', action: 'Toggle playback', kbd: 'Space' },
                { btn: 'Stop', action: 'Stop and return to start', kbd: '-' },
                { btn: 'Skip Forward', action: 'Jump forward 10 seconds', kbd: '-' },
                { btn: 'Repeat', action: 'Toggle repeat mode', kbd: '-' }
              ].map((c, i) => (
                <div key={i} className="bg-slate-800/30 rounded p-2 flex justify-between">
                  <span className="text-purple-200 font-semibold">{c.btn}</span>
                  <span className="text-slate-400">{c.action}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Keyboard Shortcuts</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`Space       →  Play/Pause
ArrowLeft   →  Skip back 10 seconds
ArrowRight  →  Skip forward 10 seconds`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Features</h3>
            <ul className="space-y-2">
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Progress Scrubbing:</strong> Drag to seek through composition</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Volume Control:</strong> 0-100% with visual slider</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Mute Toggle:</strong> Remembers previous volume when unmuting</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Time Display:</strong> Current / Total duration in MM:SS format</span>
              </li>
              <li className="flex gap-2 text-slate-300">
                <span className="text-purple-400">•</span>
                <span><strong>Sticky Positioning:</strong> Always visible at bottom during scroll</span>
              </li>
            </ul>
          </div>
        </section>

        {/* PlaybackEngine */}
        <section id="playback-engine" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">PlaybackEngine Class</h2>
          <p className="text-slate-300">
            Production-ready audio playback engine built on Tone.js with real-time synthesis, precise timing, and event-driven architecture.
          </p>

          <WikiCallout type="info">
            The PlaybackEngine handles all audio synthesis and must be initialized with score frames before use.
          </WikiCallout>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Constructor</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface EngineConfig {
  frames: PsychometricScoreFrame[];
  masterVolume?: number;      // 0.0-1.0 (default: 0.5)
  audioContext?: AudioContext;
  sampleBaseUrl?: string;
}

const engine = new PlaybackEngine(config);`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Playback Control Methods</h3>
            <div className="space-y-2">
              {[
                { method: 'play()', returns: 'Promise<void>', desc: 'Start playback from current position' },
                { method: 'pause()', returns: 'void', desc: 'Pause and preserve playback state' },
                { method: 'resume()', returns: 'Promise<void>', desc: 'Resume from paused state' },
                { method: 'stop()', returns: 'void', desc: 'Stop and return to start' },
                { method: 'seek(positionBeats)', returns: 'void', desc: 'Seek to position in beats' },
                { method: 'seekByBars(barCount)', returns: 'void', desc: 'Seek relative to bars' },
                { method: 'returnToStart()', returns: 'void', desc: 'Jump to beginning' }
              ].map((m, i) => (
                <div key={i} className="bg-slate-800/30 rounded p-3 border border-slate-700/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="font-mono text-green-400 text-sm">{m.method}</div>
                      <div className="text-xs text-slate-500 mt-1">{m.desc}</div>
                    </div>
                    <div className="text-xs text-slate-400 bg-slate-900 px-2 py-1 rounded">{m.returns}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Tempo Control Methods</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`// Set tempo in BPM (20-300)
setTempo(bpm: number): void

// Adjust tempo by delta (e.g., +5 or -5 BPM)
adjustTempo(delta: number): void

// Get current tempo
getTempo(): number`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">State Getters</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`getState(): PlaybackState
getTimeSeconds(): number
getPositionBeats(): number
getCurrentFrameIndex(): number
getCurrentFrame(): PsychometricScoreFrame | null`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Event System</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`// Subscribe to playback events
unsubscribe = engine.subscribe((event) => {
  console.log('Event:', event);
});

// Unsubscribe when done
unsubscribe();

// Event types:
// 'play' | 'pause' | 'stop' | 'seek' | 'tempo-change'
// 'frame-change' | 'note-start' | 'note-end'`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">PlaybackState Interface</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface PlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  currentPosition: number;    // beats
  currentTime: number;        // seconds
  totalDuration: number;      // seconds
  tempo: number;              // BPM
  frameIndex: number;         // current frame
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Supported Instruments</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-slate-300">
              {['violin', 'cello', 'flute', 'trumpet', 'piano', 'oboe', 'clarinet', 'frenchHorn', 'trombone', 'harp', 'timpani', 'strings'].map((i) => (
                <div key={i} className="bg-slate-800/30 rounded px-2 py-1">{i}</div>
              ))}
            </div>
          </div>
        </section>

        {/* usePlaybackEngine Hook */}
        <section className="space-y-4">
          <h2 className="text-2xl font-bold text-purple-300">usePlaybackEngine Hook</h2>
          <p className="text-slate-300">
            React hook that manages PlaybackEngine lifecycle and provides convenient state synchronization.
          </p>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Hook Configuration</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface UsePlaybackEngineOptions {
  frames: PsychometricScoreFrame[];
  enableKeyboardControls?: boolean;
  masterVolume?: number;
  autoPlay?: boolean;
  onStateChange?: (state: PlaybackState) => void;
  onEvent?: (event: PlaybackEvent) => void;
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Hook Return Value</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface UsePlaybackEngineReturn {
  // State
  state: PlaybackState | null;
  isInitialized: boolean;
  error: Error | null;

  // Controls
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

  // Advanced
  engine: PlaybackEngine | null;
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* Type Definitions */}
        <section id="types" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">Type Definitions</h2>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">NoteEvent</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface NoteEvent {
  pitch: string;              // e.g., "C4", "F#5"
  duration: number;           // beats
  velocity: number;           // 0-127 MIDI velocity
  startBeat: number;
  articulation?: string;      // legato, staccato, marcato, accent
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">ActorStaveData</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface ActorStaveData {
  actorId: string;
  actorName: string;
  instrument: string;
  dynamic: number;            // 0.0-1.0 volume modifier
  isSpeaking: boolean;        // affects rendering color
  notes: NoteEvent[];
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">PsychometricScoreFrame</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`interface PsychometricScoreFrame {
  timestamp: number;          // milliseconds
  global: {
    tempo: number;
    key: string;
    timeSignature: string;
  };
  staves: ActorStaveData[];
  environment?: {
    instrument: string;
    notes: NoteEvent[];
  };
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-purple-200">Constants</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`// Tempo range
TEMPO_MIN = 20
TEMPO_MAX = 300

// Keyboard shortcuts
KEYBOARD_SHORTCUTS = {
  PLAY_PAUSE: 'Space',
  SEEK_BACK: 'ArrowLeft',
  SEEK_FORWARD: 'ArrowRight',
  RETURN_TO_START: 'Home',
  TEMPO_UP: 'Equal',
  TEMPO_DOWN: 'Minus',
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* Integration Examples */}
        <section id="examples" className="space-y-4 scroll-mt-20">
          <h2 className="text-2xl font-bold text-purple-300">Integration Examples</h2>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-purple-200">Basic Wizard Integration</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`'use client';

import { WizardContainer } from '@/components/mpn-lab/wizard/WizardContainer';

export default function CompositionPage() {
  const actors = [
    { id: 'hero', name: 'Hero', disc: 'D' },
    { id: 'villain', name: 'Villain', disc: 'I' },
    { id: 'guide', name: 'Guide', disc: 'S' }
  ];

  const handleComplete = (config) => {
    console.log('Complete config:', config);
    // Save to database or send to server
  };

  return (
    <WizardContainer
      actors={actors}
      onComplete={handleComplete}
    />
  );
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-purple-200">Using PlaybackEngine Directly</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`import PlaybackEngine from '@/lib/playback_engine';

// Initialize engine
const engine = new PlaybackEngine({
  frames: scoreFrames,
  masterVolume: 0.8
});

// Subscribe to events
const unsubscribe = engine.subscribe((event) => {
  if (event.type === 'frame-change') {
    console.log('Current frame:', event.frameIndex);
  }
});

// Playback control
await engine.play();
engine.setTempo(140);
engine.pause();

// Cleanup
engine.dispose();
unsubscribe();`}
              </pre>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-purple-200">Using usePlaybackEngine Hook</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`'use client';

import { usePlaybackEngine } from '@/lib/use_playback_engine';
import { PlaybackControls } from '@/components/mpn-lab/wizard/PlaybackControls';

export function ScorePlayer({ frames }) {
  const {
    state,
    isInitialized,
    error,
    play,
    pause,
    setTempo,
    seek
  } = usePlaybackEngine({
    frames,
    enableKeyboardControls: true,
    masterVolume: 0.75
  });

  if (error) return <div>Error: {error.message}</div>;
  if (!isInitialized) return <div>Loading...</div>;

  return (
    <div className="space-y-4">
      <PlaybackControls
        duration={state?.totalDuration || 0}
        currentTime={state?.currentTime || 0}
        isPlaying={state?.isPlaying || false}
        onPlayPause={() => state?.isPlaying ? pause() : play()}
        onSeek={seek}
        volume={75}
      />
      <div className="text-sm">
        Tempo: {state?.tempo} BPM
      </div>
    </div>
  );
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-purple-200">Standalone Score Renderer</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`'use client';

import ScoreRenderer from '@/components/mpn-lab/wizard/ScoreRenderer';

export function ScoreDisplay({ frames }) {
  const [currentFrame, setCurrentFrame] = useState(0);

  return (
    <ScoreRenderer
      frames={frames}
      currentFrameIndex={currentFrame}
      isPlaying={false}
      barsToShow={16}
      showControls={true}
      onNoteClick={(actorId, note) => {
        console.log(\`Actor \${actorId} playing \${note.pitch}\`);
      }}
      onBarClick={(barIndex) => {
        setCurrentFrame(barIndex);
      }}
    />
  );
}`}
              </pre>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-purple-200">Standalone Components</h3>
            <div className="bg-slate-800/50 rounded-lg p-4 font-mono text-sm overflow-x-auto">
              <pre className="text-green-400">
{`import { GenreStyleSelector } from '@/components/mpn-lab/wizard/GenreStyleSelector';
import { TimbreInstrumentPicker } from '@/components/mpn-lab/wizard/TimbreInstrumentPicker';
import { MusicalParametersPanel } from '@/components/mpn-lab/wizard/MusicalParametersPanel';

export function CustomWizardStep() {
  const [style, setStyle] = useState('orchestral');
  const [instruments, setInstruments] = useState([]);
  const [params, setParams] = useState({
    tempo: 120,
    key: 'C',
    mode: 'major',
    timeSignature: '4/4',
    dynamicRange: { min: 'p', max: 'f' }
  });

  return (
    <div className="space-y-6">
      <GenreStyleSelector
        selectedStyle={style}
        onStyleSelect={setStyle}
      />

      <TimbreInstrumentPicker
        actors={actors}
        orchestrationMode="full_orchestra"
        onInstrumentChange={setInstruments}
      />

      <MusicalParametersPanel
        parameters={params}
        onParametersChange={setParams}
      />
    </div>
  );
}`}
              </pre>
            </div>
          </div>
        </section>

        {/* Related Pages */}
        <section className="space-y-4 border-t border-slate-700 pt-8">
          <h2 className="text-2xl font-bold text-purple-300">Related Documentation</h2>
          <div className="grid gap-3">
            <Link href="/wiki/architecture/components" className="p-4 bg-slate-800/30 rounded border border-slate-700/50 hover:border-purple-500/50 transition">
              <div className="font-semibold text-purple-200">Component Architecture</div>
              <div className="text-sm text-slate-400">System design and component hierarchy</div>
            </Link>
            <Link href="/wiki/features/orchestration" className="p-4 bg-slate-800/30 rounded border border-slate-700/50 hover:border-purple-500/50 transition">
              <div className="font-semibold text-purple-200">Orchestration Engine</div>
              <div className="text-sm text-slate-400">DISC-driven instrument assignment and tone mapping</div>
            </Link>
            <Link href="/wiki/ai/psychoscore" className="p-4 bg-slate-800/30 rounded border border-slate-700/50 hover:border-purple-500/50 transition">
              <div className="font-semibold text-purple-200">Psychometric Scoring</div>
              <div className="text-sm text-slate-400">Score frame generation and synthesis</div>
            </Link>
          </div>
        </section>

      </div>
    </div>
  );
}
