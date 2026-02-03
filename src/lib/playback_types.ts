/**
 * Type definitions for the PlaybackEngine
 * Exported for use in applications
 */

import type { NoteEvent } from '@/components/mpn-lab/score_types';

/**
 * Playback state at any given moment
 */
export interface PlaybackState {
  /** Whether engine is currently playing */
  isPlaying: boolean;

  /** Whether engine is paused (can resume) */
  isPaused: boolean;

  /** Current position in beats */
  currentPosition: number;

  /** Current time in seconds */
  currentTime: number;

  /** Total duration in seconds */
  totalDuration: number;

  /** Current tempo in BPM (20-300) */
  tempo: number;

  /** Current frame index */
  frameIndex: number;
}

/**
 * Events emitted by the playback engine
 */
export type PlaybackEvent =
  | PlayEvent
  | PauseEvent
  | StopEvent
  | SeekEvent
  | TempoChangeEvent
  | FrameChangeEvent
  | NoteStartEvent
  | NoteEndEvent;

export interface PlayEvent {
  type: 'play';
  position?: number;
}

export interface PauseEvent {
  type: 'pause';
  position?: number;
}

export interface StopEvent {
  type: 'stop';
}

export interface SeekEvent {
  type: 'seek';
  position?: number;
}

export interface TempoChangeEvent {
  type: 'tempo-change';
  tempo?: number;
}

export interface FrameChangeEvent {
  type: 'frame-change';
  frameIndex?: number;
}

export interface NoteStartEvent {
  type: 'note-start';
  actorId?: string;
  note?: NoteEvent;
}

export interface NoteEndEvent {
  type: 'note-end';
  actorId?: string;
  note?: NoteEvent;
}

/**
 * Configuration for initializing the playback engine
 */
export interface PlaybackEngineConfig {
  /** Score frames containing actors and notes */
  frames: any[]; // PsychometricScoreFrame[]

  /** Master volume (0.0 - 1.0) */
  masterVolume?: number;

  /** Optional audio context to use */
  audioContext?: AudioContext;

  /** Base URL for loading instrument samples from CDN */
  sampleBaseUrl?: string;
}

/**
 * Configuration for the usePlaybackEngine hook
 */
export interface UsePlaybackEngineConfig {
  /** Score frames to play */
  frames: any[]; // PsychometricScoreFrame[]

  /** Enable keyboard shortcuts (default: false) */
  enableKeyboardControls?: boolean;

  /** Master volume 0-1 (default: 0.5) */
  masterVolume?: number;

  /** Start playing automatically on mount (default: false) */
  autoPlay?: boolean;

  /** Callback when state changes */
  onStateChange?: (state: PlaybackState) => void;

  /** Callback for playback events */
  onEvent?: (event: PlaybackEvent) => void;
}

/**
 * Return type of usePlaybackEngine hook
 */
export interface UsePlaybackEngineReturn {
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
  engine: any; // PlaybackEngine | null
}

/**
 * Configuration for a single instrument
 */
export interface InstrumentConfig {
  id: string;
  name: string;
  type: 'sampler' | 'synth';
  samplerUrl?: string;
  synthType?: 'sine' | 'triangle' | 'sawtooth' | 'square';
}

/**
 * Properties of the playback engine
 */
export interface PlaybackEngineProperties {
  frames: any[];
  state: PlaybackState;
  tempo: number;
  isPlaying: boolean;
  isPaused: boolean;
  currentPosition: number;
  currentTime: number;
  totalDuration: number;
  frameIndex: number;
}

/**
 * Event listener callback type
 */
export type PlaybackEventListener = (event: PlaybackEvent) => void;

/**
 * Unsubscribe function returned from subscribe()
 */
export type UnsubscribeFn = () => void;

/**
 * Articulation types for note expression
 */
export type Articulation = 'legato' | 'staccato' | 'marcato' | 'accent';

/**
 * Valid tempo range
 */
export const TEMPO_MIN = 20;
export const TEMPO_MAX = 300;

/**
 * Keyboard shortcuts configuration
 */
export const KEYBOARD_SHORTCUTS = {
  PLAY_PAUSE: 'Space',
  SEEK_BACK: 'ArrowLeft',
  SEEK_FORWARD: 'ArrowRight',
  RETURN_TO_START: 'Home',
  TEMPO_UP: 'Equal',
  TEMPO_DOWN: 'Minus',
} as const;

/**
 * Default instrument list
 */
export const SUPPORTED_INSTRUMENTS = [
  'violin',
  'cello',
  'flute',
  'trumpet',
  'piano',
  'oboe',
  'clarinet',
  'frenchHorn',
  'trombone',
  'harp',
  'timpani',
  'strings',
] as const;

/**
 * Type for supported instruments
 */
export type SupportedInstrument = (typeof SUPPORTED_INSTRUMENTS)[number];

/**
 * Valid playback states
 */
export const PLAYBACK_STATES = {
  PLAYING: 'playing',
  PAUSED: 'paused',
  STOPPED: 'stopped',
} as const;

export type PlaybackStateType = (typeof PLAYBACK_STATES)[keyof typeof PLAYBACK_STATES];
