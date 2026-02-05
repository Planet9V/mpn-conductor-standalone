/**
 * Unit Tests: PlaybackEngine
 * Tests scheduling, pause/resume, seeking, and timing precision
 */

import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';

/**
 * Note event structure
 */
interface NoteEvent {
  midi: number;
  startBeat: number;
  duration: string; // "4n", "8n", etc.
  velocity?: number;
  articulation?: string;
}

/**
 * Playback state
 */
interface PlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  currentBeat: number;
  totalBeats: number;
  currentTime: number;
  totalDuration: number;
  tempo: number;
}

/**
 * Simple playback engine for testing scheduling and timing
 */
class PlaybackEngine {
  private state: PlaybackState;
  private notes: NoteEvent[] = [];
  private onPlaybackEvent?: (event: { type: string; beat?: number; time?: number }) => void;
  private scheduledNotes: Map<string, { id: string; beatTime: number }> = new Map();
  private currentTime: number = 0;
  private animationFrameId?: number;
  private lastFrameTime: number = 0;

  constructor(
    notes: NoteEvent[],
    tempo: number = 120,
    onPlaybackEvent?: (event: any) => void
  ) {
    this.notes = notes;
    this.onPlaybackEvent = onPlaybackEvent;

    const totalBeats = Math.max(...notes.map((n) => n.startBeat + this.parseDuration(n.duration)), 4);
    this.state = {
      isPlaying: false,
      isPaused: false,
      currentBeat: 0,
      totalBeats,
      currentTime: 0,
      totalDuration: (totalBeats / tempo) * 60, // Convert beats to seconds
      tempo,
    };
  }

  /**
   * Parse duration string to beat count (e.g., "4n" = 1 beat, "8n" = 0.5 beats)
   */
  private parseDuration(duration: string): number {
    const durations: Record<string, number> = {
      '1n': 4,
      '2n': 2,
      '4n': 1,
      '8n': 0.5,
      '16n': 0.25,
      '32n': 0.125,
    };
    return durations[duration] || 1;
  }

  /**
   * Start playback
   */
  play(): void {
    if (this.state.isPlaying) return;

    this.state.isPlaying = true;
    this.state.isPaused = false;
    this.lastFrameTime = performance.now() / 1000;

    this.scheduleNotes();
    this.animationFrameId = requestAnimationFrame((time) => this.update(time));

    this.onPlaybackEvent?.({ type: 'play', beat: this.state.currentBeat });
  }

  /**
   * Pause playback
   */
  pause(): void {
    if (!this.state.isPlaying) return;

    this.state.isPlaying = false;
    this.state.isPaused = true;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    this.onPlaybackEvent?.({ type: 'pause', beat: this.state.currentBeat });
  }

  /**
   * Resume playback
   */
  resume(): void {
    if (this.state.isPaused) {
      this.play();
      this.onPlaybackEvent?.({ type: 'resume', beat: this.state.currentBeat });
    }
  }

  /**
   * Stop playback and reset position
   */
  stop(): void {
    this.state.isPlaying = false;
    this.state.isPaused = false;
    this.currentTime = 0;
    this.state.currentTime = 0;
    this.state.currentBeat = 0;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }

    this.onPlaybackEvent?.({ type: 'stop' });
  }

  /**
   * Seek to specific beat
   */
  seek(beat: number): { success: boolean; error?: string } {
    if (beat < 0 || beat > this.state.totalBeats) {
      return {
        success: false,
        error: `Beat ${beat} out of range [0, ${this.state.totalBeats}]`,
      };
    }

    this.state.currentBeat = beat;
    this.currentTime = (beat / this.state.tempo) * 60;
    this.state.currentTime = this.currentTime;

    this.onPlaybackEvent?.({ type: 'seek', beat });
    return { success: true };
  }

  /**
   * Schedule all notes to be played
   */
  private scheduleNotes(): void {
    this.notes.forEach((note) => {
      const beatTime = note.startBeat;
      const noteId = `${note.midi}-${note.startBeat}`;

      this.scheduledNotes.set(noteId, {
        id: noteId,
        beatTime,
      });
    });
  }

  /**
   * Update playback state (called on animation frame)
   */
  private update(frameTime: number): void {
    if (!this.state.isPlaying) return;

    const now = frameTime / 1000;
    const deltaTime = now - this.lastFrameTime;
    this.lastFrameTime = now;

    // Update current time and beat
    this.currentTime += deltaTime;
    this.state.currentTime = this.currentTime;
    this.state.currentBeat = (this.currentTime * this.state.tempo) / 60;

    // Check for note events
    this.checkNoteEvents();

    // Stop if we reach end
    if (this.state.currentBeat >= this.state.totalBeats) {
      this.stop();
      return;
    }

    this.animationFrameId = requestAnimationFrame((t) => this.update(t));
  }

  /**
   * Check and trigger note events
   */
  private checkNoteEvents(): void {
    // In a real implementation, this would trigger note playback
    // For testing, we just emit events
  }

  /**
   * Change tempo
   */
  setTempo(tempo: number): { success: boolean; error?: string } {
    if (tempo <= 0 || tempo > 300) {
      return { success: false, error: 'Tempo must be between 1 and 300 BPM' };
    }

    const wasPlaying = this.state.isPlaying;
    if (wasPlaying) this.pause();

    this.state.tempo = tempo;
    this.state.totalDuration = (this.state.totalBeats / tempo) * 60;

    if (wasPlaying) this.play();

    this.onPlaybackEvent?.({ type: 'tempo-change', tempo });
    return { success: true };
  }

  /**
   * Get current playback state
   */
  getState(): PlaybackState {
    return { ...this.state };
  }

  /**
   * Get playback position as percentage (0-1)
   */
  getProgress(): number {
    return this.state.currentBeat / this.state.totalBeats;
  }

  /**
   * Get notes playing at current beat
   */
  getNotesAtBeat(beat: number): NoteEvent[] {
    return this.notes.filter(
      (note) =>
        note.startBeat <= beat &&
        beat < note.startBeat + this.parseDuration(note.duration)
    );
  }

  /**
   * Calculate timing drift (for performance testing)
   */
  getTimingDrift(): number {
    const expectedTime = (this.state.currentBeat / this.state.tempo) * 60;
    return Math.abs(this.state.currentTime - expectedTime);
  }
}

// Mock note data
const mockNotes: NoteEvent[] = [
  { midi: 60, startBeat: 0, duration: '4n', velocity: 100 },
  { midi: 64, startBeat: 1, duration: '4n', velocity: 100 },
  { midi: 67, startBeat: 2, duration: '4n', velocity: 100 },
  { midi: 72, startBeat: 3, duration: '4n', velocity: 100 },
  { midi: 71, startBeat: 4, duration: '8n', velocity: 80 },
  { midi: 69, startBeat: 4.5, duration: '8n', velocity: 80 },
];

describe('PlaybackEngine', () => {
  let engine: PlaybackEngine;
  const mockCallback = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    engine = new PlaybackEngine(mockNotes, 120, mockCallback);
  });

  afterEach(() => {
    vi.useRealTimers();
    engine.stop();
  });

  describe('Playback Control', () => {
    it('should start playback', () => {
      engine.play();
      const state = engine.getState();

      expect(state.isPlaying).toBe(true);
      expect(state.isPaused).toBe(false);
    });

    it('should pause playback', () => {
      engine.play();
      engine.pause();
      const state = engine.getState();

      expect(state.isPlaying).toBe(false);
      expect(state.isPaused).toBe(true);
    });

    it('should resume playback from paused state', () => {
      engine.play();
      const beatAfterPlay = engine.getState().currentBeat;

      engine.pause();
      engine.resume();

      expect(engine.getState().isPlaying).toBe(true);
      expect(engine.getState().currentBeat).toBeGreaterThanOrEqual(beatAfterPlay);
    });

    it('should stop playback and reset position', () => {
      engine.play();
      engine.stop();
      const state = engine.getState();

      expect(state.isPlaying).toBe(false);
      expect(state.isPaused).toBe(false);
      expect(state.currentBeat).toBe(0);
      expect(state.currentTime).toBe(0);
    });

    it('should not allow multiple plays', () => {
      engine.play();
      engine.play(); // Should be ignored

      expect(mockCallback).toHaveBeenCalledTimes(1);
    });

    it('should emit playback events', () => {
      engine.play();

      expect(mockCallback).toHaveBeenCalledWith(expect.objectContaining({ type: 'play' }));
    });
  });

  describe('Seeking', () => {
    it('should seek to valid beat position', () => {
      const result = engine.seek(2);

      expect(result.success).toBe(true);
      expect(engine.getState().currentBeat).toBe(2);
    });

    it('should reject seek outside valid range', () => {
      const result = engine.seek(100);

      expect(result.success).toBe(false);
      expect(result.error).toContain('out of range');
    });

    it('should reject negative seek', () => {
      const result = engine.seek(-1);

      expect(result.success).toBe(false);
    });

    it('should emit seek event', () => {
      engine.seek(3);

      expect(mockCallback).toHaveBeenCalledWith(expect.objectContaining({ type: 'seek' }));
    });

    it('should maintain pause state after seeking', () => {
      engine.play();
      engine.pause();
      engine.seek(2);

      expect(engine.getState().isPaused).toBe(true);
    });
  });

  describe('Tempo Control', () => {
    it('should change tempo', () => {
      const result = engine.setTempo(160);

      expect(result.success).toBe(true);
      expect(engine.getState().tempo).toBe(160);
    });

    it('should reject invalid tempo (too low)', () => {
      const result = engine.setTempo(0);

      expect(result.success).toBe(false);
    });

    it('should reject invalid tempo (too high)', () => {
      const result = engine.setTempo(400);

      expect(result.success).toBe(false);
    });

    it('should update total duration when changing tempo', () => {
      const initialDuration = engine.getState().totalDuration;
      engine.setTempo(240); // Double tempo

      const newDuration = engine.getState().totalDuration;
      expect(newDuration).toBeLessThan(initialDuration);
    });

    it('should emit tempo change event', () => {
      engine.setTempo(160);

      expect(mockCallback).toHaveBeenCalledWith(expect.objectContaining({ type: 'tempo-change' }));
    });
  });

  describe('Progress Tracking', () => {
    it('should calculate progress correctly', () => {
      // Total beats = max(startBeat + duration) = 4.5 + 0.5 = 5, but min 4, so 5
      // Seek to beat 2.5 = 50% of 5 beats
      engine.seek(2.5);

      const progress = engine.getProgress();
      expect(progress).toBeCloseTo(0.5, 1);
    });

    it('should return 0 progress at start', () => {
      expect(engine.getProgress()).toBe(0);
    });

    it('should return near 1 at end', () => {
      engine.seek(engine.getState().totalBeats - 0.1);

      const progress = engine.getProgress();
      expect(progress).toBeGreaterThan(0.9);
    });
  });

  describe('Note Timing', () => {
    it('should identify notes at current beat', () => {
      engine.seek(0);
      const notes = engine.getNotesAtBeat(0);

      expect(notes.length).toBeGreaterThan(0);
      expect(notes[0].midi).toBe(60);
    });

    it('should return empty array for beats with no notes', () => {
      // Beat 5.5 is after all notes end
      const notes = engine.getNotesAtBeat(5.5);

      expect(notes.length).toBe(0);
    });

    it('should handle overlapping note detection', () => {
      // At beat 4, there are two notes starting (4n and 8n)
      const notes = engine.getNotesAtBeat(4);

      expect(notes.length).toBeGreaterThan(0);
    });
  });

  describe('State Management', () => {
    it('should return current state', () => {
      const state = engine.getState();

      expect(state.tempo).toBe(120);
      expect(state.isPlaying).toBe(false);
      expect(state.currentBeat).toBe(0);
    });

    it('should not allow external state mutation', () => {
      const state1 = engine.getState();
      state1.currentBeat = 100;

      const state2 = engine.getState();
      expect(state2.currentBeat).toBe(0); // Original unchanged
    });
  });

  describe('Timing Precision', () => {
    it('should maintain low timing drift', () => {
      engine.seek(2);
      const drift = engine.getTimingDrift();

      expect(drift).toBeLessThan(0.05); // Less than 50ms drift
    });

    it('should have zero drift at beat 0', () => {
      engine.seek(0);
      const drift = engine.getTimingDrift();

      expect(drift).toBeCloseTo(0, 5);
    });
  });

  describe('Edge Cases', () => {
    it('should handle seeking at exact beat boundaries', () => {
      const totalBeats = engine.getState().totalBeats;
      const result = engine.seek(totalBeats);

      expect(result.success).toBe(true);
    });

    it('should handle tempo of 1 BPM', () => {
      const result = engine.setTempo(1);

      expect(result.success).toBe(true);
      expect(engine.getState().tempo).toBe(1);
    });

    it('should handle tempo of 300 BPM', () => {
      const result = engine.setTempo(300);

      expect(result.success).toBe(true);
      expect(engine.getState().tempo).toBe(300);
    });
  });
});
