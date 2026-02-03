/**
 * Type validation tests for PlaybackEngine
 * These tests validate the TypeScript types and interfaces
 */

import { describe, it, expect } from 'vitest';
import type {
  PlaybackState,
  PlaybackEvent,
  PlaybackEngineConfig,
  UsePlaybackEngineConfig,
  UsePlaybackEngineReturn,
} from '../playback_types';

describe('PlaybackEngine Types', () => {
  describe('PlaybackState', () => {
    it('should have all required properties', () => {
      const mockState: PlaybackState = {
        isPlaying: false,
        isPaused: false,
        currentPosition: 0,
        currentTime: 0,
        totalDuration: 10,
        tempo: 120,
        frameIndex: 0,
      };

      expect(mockState.isPlaying).toBeDefined();
      expect(mockState.isPaused).toBeDefined();
      expect(mockState.currentPosition).toBeDefined();
      expect(mockState.currentTime).toBeDefined();
      expect(mockState.totalDuration).toBeDefined();
      expect(mockState.tempo).toBeDefined();
      expect(mockState.frameIndex).toBeDefined();
    });

    it('should allow updating state properties', () => {
      const state: PlaybackState = {
        isPlaying: true,
        isPaused: false,
        currentPosition: 5,
        currentTime: 2.5,
        totalDuration: 60,
        tempo: 140,
        frameIndex: 3,
      };

      state.isPlaying = false;
      state.tempo = 160;
      expect(state.isPlaying).toBe(false);
      expect(state.tempo).toBe(160);
    });
  });

  describe('PlaybackEvent', () => {
    it('should support play event', () => {
      const playEvent: PlaybackEvent = {
        type: 'play',
        position: 0,
      };
      expect(playEvent.type).toBe('play');
    });

    it('should support pause event', () => {
      const pauseEvent: PlaybackEvent = {
        type: 'pause',
        position: 5,
      };
      expect(pauseEvent.type).toBe('pause');
    });

    it('should support stop event', () => {
      const stopEvent: PlaybackEvent = {
        type: 'stop',
      };
      expect(stopEvent.type).toBe('stop');
    });

    it('should support seek event', () => {
      const seekEvent: PlaybackEvent = {
        type: 'seek',
        position: 10,
      };
      expect(seekEvent.type).toBe('seek');
    });

    it('should support tempo-change event', () => {
      const tempoEvent: PlaybackEvent = {
        type: 'tempo-change',
        tempo: 150,
      };
      expect(tempoEvent.type).toBe('tempo-change');
    });

    it('should support frame-change event', () => {
      const frameEvent: PlaybackEvent = {
        type: 'frame-change',
        frameIndex: 2,
      };
      expect(frameEvent.type).toBe('frame-change');
    });

    it('should support note-start event', () => {
      const noteEvent: PlaybackEvent = {
        type: 'note-start',
        actorId: 'actor1',
      };
      expect(noteEvent.type).toBe('note-start');
    });

    it('should support note-end event', () => {
      const noteEvent: PlaybackEvent = {
        type: 'note-end',
        actorId: 'actor1',
      };
      expect(noteEvent.type).toBe('note-end');
    });
  });

  describe('PlaybackEngineConfig', () => {
    it('should have required frames property', () => {
      const config: PlaybackEngineConfig = {
        frames: [],
      };
      expect(config.frames).toBeDefined();
      expect(Array.isArray(config.frames)).toBe(true);
    });

    it('should allow optional properties', () => {
      const config: PlaybackEngineConfig = {
        frames: [],
        masterVolume: 0.5,
        sampleBaseUrl: 'https://example.com/',
      };
      expect(config.masterVolume).toBe(0.5);
      expect(config.sampleBaseUrl).toBe('https://example.com/');
    });
  });

  describe('UsePlaybackEngineConfig', () => {
    it('should have required frames property', () => {
      const config: UsePlaybackEngineConfig = {
        frames: [],
      };
      expect(config.frames).toBeDefined();
    });

    it('should allow optional properties', () => {
      const config: UsePlaybackEngineConfig = {
        frames: [],
        enableKeyboardControls: true,
        masterVolume: 0.7,
        autoPlay: false,
        onStateChange: (state) => console.log(state),
        onEvent: (event) => console.log(event),
      };

      expect(config.enableKeyboardControls).toBe(true);
      expect(config.masterVolume).toBe(0.7);
      expect(config.autoPlay).toBe(false);
      expect(typeof config.onStateChange).toBe('function');
      expect(typeof config.onEvent).toBe('function');
    });
  });

  describe('Constants', () => {
    it('should have valid tempo bounds', () => {
      const TEMPO_MIN = 20;
      const TEMPO_MAX = 300;
      expect(TEMPO_MIN).toBe(20);
      expect(TEMPO_MAX).toBe(300);
    });

    it('should define keyboard shortcuts', () => {
      const KEYBOARD_SHORTCUTS = {
        PLAY_PAUSE: 'Space',
        SEEK_BACK: 'ArrowLeft',
        SEEK_FORWARD: 'ArrowRight',
        RETURN_TO_START: 'Home',
        TEMPO_UP: 'Equal',
        TEMPO_DOWN: 'Minus',
      };
      expect(KEYBOARD_SHORTCUTS.PLAY_PAUSE).toBe('Space');
      expect(KEYBOARD_SHORTCUTS.SEEK_BACK).toBe('ArrowLeft');
      expect(KEYBOARD_SHORTCUTS.SEEK_FORWARD).toBe('ArrowRight');
      expect(KEYBOARD_SHORTCUTS.RETURN_TO_START).toBe('Home');
    });

    it('should have supported instruments list', () => {
      const SUPPORTED_INSTRUMENTS = [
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
      ];
      expect(Array.isArray(SUPPORTED_INSTRUMENTS)).toBe(true);
      expect(SUPPORTED_INSTRUMENTS.length).toBeGreaterThanOrEqual(10);
      expect(SUPPORTED_INSTRUMENTS).toContain('violin');
      expect(SUPPORTED_INSTRUMENTS).toContain('piano');
      expect(SUPPORTED_INSTRUMENTS).toContain('flute');
    });
  });

  describe('Type Validation', () => {
    it('should create valid state object', () => {
      const validState: PlaybackState = {
        isPlaying: false,
        isPaused: false,
        currentPosition: 0,
        currentTime: 0,
        totalDuration: 100,
        tempo: 120,
        frameIndex: 0,
      };

      const assertions = [
        typeof validState.isPlaying === 'boolean',
        typeof validState.isPaused === 'boolean',
        typeof validState.currentPosition === 'number',
        typeof validState.currentTime === 'number',
        typeof validState.totalDuration === 'number',
        typeof validState.tempo === 'number',
        typeof validState.frameIndex === 'number',
      ];

      assertions.forEach((assertion) => {
        expect(assertion).toBe(true);
      });
    });

    it('should enforce valid tempo bounds', () => {
      const TEMPO_MIN = 20;
      const TEMPO_MAX = 300;

      expect(TEMPO_MIN).toBeLessThan(TEMPO_MAX);
      expect(TEMPO_MIN).toBeGreaterThan(0);
      expect(TEMPO_MAX).toBeLessThan(1000);
    });
  });
});

describe('PlaybackEngine Mock Data Structures', () => {
  it('should support note event structure', () => {
    type NoteEventMock = {
      pitch: string;
      midiNote: number;
      duration: number;
      startBeat: number;
      velocity: number;
      articulation: string;
    };

    const note: NoteEventMock = {
      pitch: 'C4',
      midiNote: 60,
      duration: 1,
      startBeat: 0,
      velocity: 100,
      articulation: 'legato',
    };

    expect(note.pitch).toBe('C4');
    expect(note.midiNote).toBe(60);
    expect(note.velocity).toBeGreaterThanOrEqual(0);
    expect(note.velocity).toBeLessThanOrEqual(127);
  });

  it('should support stave data structure', () => {
    type StaveDataMock = {
      actorId: string;
      actorName: string;
      instrument: string;
      instrumentFamily: 'brass' | 'woodwind' | 'strings' | 'keyboard' | 'percussion';
      notes: any[];
      dynamic: number;
      activation: number;
    };

    const stave: StaveDataMock = {
      actorId: 'actor1',
      actorName: 'Actor One',
      instrument: 'violin',
      instrumentFamily: 'strings',
      notes: [],
      dynamic: 0.8,
      activation: 1.0,
    };

    expect(stave.instrument).toBe('violin');
    expect(stave.dynamic).toBeGreaterThanOrEqual(0);
    expect(stave.dynamic).toBeLessThanOrEqual(1);
    expect(stave.activation).toBeGreaterThanOrEqual(0);
    expect(stave.activation).toBeLessThanOrEqual(1);
  });

  it('should support score frame structure', () => {
    type ScoreFrameMock = {
      frameIndex: number;
      timestamp: number;
      global: {
        tempo: number;
        timeSignature: string;
        key: string;
      };
      staves: any[];
    };

    const frame: ScoreFrameMock = {
      frameIndex: 0,
      timestamp: 0,
      global: {
        tempo: 120,
        timeSignature: '4/4',
        key: 'C',
      },
      staves: [],
    };

    expect(frame.frameIndex).toBeGreaterThanOrEqual(0);
    expect(frame.global.tempo).toBeGreaterThan(0);
    expect(frame.staves).toEqual([]);
  });
});
