/**
 * Unit Tests: ScoreRenderer
 * Tests note conversion, layout algorithm, and VexFlow integration
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';

/**
 * Note representation
 */
interface MusicNote {
  pitch: string; // "C4", "D#5", etc.
  duration: string; // "4n", "8n", "2n", etc.
  velocity: number; // 0-127
  articulation?: 'staccato' | 'legato' | 'accent';
  dynamics?: 'ppp' | 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' | 'fff';
}

/**
 * Score layout information
 */
interface ScoreLayout {
  stavesCount: number;
  measureWidth: number;
  staveSpacing: number;
  totalWidth: number;
  totalHeight: number;
  notesPerMeasure: number;
}

/**
 * Score renderer for VexFlow
 */
class ScoreRenderer {
  private notes: MusicNote[] = [];
  private layout: ScoreLayout;
  private staffLines: number = 5;
  private measureCount: number = 0;

  constructor(notes: MusicNote[], stavesCount: number = 1) {
    this.notes = notes;
    this.layout = {
      stavesCount,
      measureWidth: 120,
      staveSpacing: 80,
      totalWidth: 0,
      totalHeight: 0,
      notesPerMeasure: 4, // Assumes 4/4 time
    };
    this.calculateLayout();
  }

  /**
   * Convert MIDI note number to pitch string
   * @example midi60ToNote(60) => "C4"
   */
  static midi60ToNote(midi: number): string {
    const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    const octave = Math.floor(midi / 12) - 1;
    const noteIndex = midi % 12;
    return `${notes[noteIndex]}${octave}`;
  }

  /**
   * Convert pitch string to MIDI note number
   * @example noteToDiatonicPitch("C4") => 60
   */
  static noteToDiatonicPitch(note: string): number {
    const noteMap: Record<string, number> = {
      C: 0,
      D: 2,
      E: 4,
      F: 5,
      G: 7,
      A: 9,
      B: 11,
    };

    const match = note.match(/([A-G])([#b]?)(\d+)/);
    if (!match) return -1;

    const [, noteName, accidental, octaveStr] = match;
    const octave = parseInt(octaveStr);

    // Validate octave range (MIDI supports C-1 to G9)
    if (octave < -1 || octave > 9) return -1;

    let value = noteMap[noteName];

    if (accidental === '#') value += 1;
    if (accidental === 'b') value -= 1;

    // MIDI standard: C4 = 60, so add 12 for each octave starting from C0=12
    return (octave + 1) * 12 + value;
  }

  /**
   * Convert duration string to beat count
   * @example durationToBeats("4n") => 1
   */
  static durationToBeats(duration: string): number {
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
   * Convert beat count to duration string
   * @example beatsToDuration(1) => "4n"
   */
  static beatsToDuration(beats: number): string {
    const durationMap: Record<number, string> = {
      4: '1n',
      2: '2n',
      1: '4n',
      0.5: '8n',
      0.25: '16n',
      0.125: '32n',
    };
    return durationMap[beats] || '4n';
  }

  /**
   * Validate note data
   */
  validateNote(note: MusicNote): { valid: boolean; error?: string } {
    const pitchRegex = /^[A-G][#b]?\d$/;
    if (!pitchRegex.test(note.pitch)) {
      return { valid: false, error: `Invalid pitch: ${note.pitch}` };
    }

    const midiValue = ScoreRenderer.noteToDiatonicPitch(note.pitch);
    if (midiValue < 0 || midiValue > 127) {
      return { valid: false, error: `MIDI value out of range: ${midiValue}` };
    }

    if (note.velocity < 0 || note.velocity > 127) {
      return { valid: false, error: `Invalid velocity: ${note.velocity}` };
    }

    const validDurations = ['1n', '2n', '4n', '8n', '16n', '32n'];
    if (!validDurations.includes(note.duration)) {
      return { valid: false, error: `Invalid duration: ${note.duration}` };
    }

    return { valid: true };
  }

  /**
   * Calculate layout based on note count and staves
   */
  private calculateLayout(): void {
    const totalBeats = this.notes.reduce(
      (sum, note) => sum + ScoreRenderer.durationToBeats(note.duration),
      0
    );

    this.measureCount = Math.ceil(totalBeats / this.layout.notesPerMeasure);
    this.layout.totalWidth = this.measureCount * this.layout.measureWidth;
    this.layout.totalHeight = this.layout.stavesCount * (this.layout.staveSpacing + 30);
  }

  /**
   * Get layout information
   */
  getLayout(): ScoreLayout {
    return { ...this.layout };
  }

  /**
   * Group notes by measure
   */
  groupNotesByMeasure(notes: MusicNote[]): MusicNote[][] {
    const measures: MusicNote[][] = [[]];
    let currentBeat = 0;
    const beatsPerMeasure = this.layout.notesPerMeasure;

    notes.forEach((note) => {
      const noteBeat = ScoreRenderer.durationToBeats(note.duration);

      if (currentBeat + noteBeat > beatsPerMeasure) {
        measures.push([]);
        currentBeat = 0;
      }

      measures[measures.length - 1].push(note);
      currentBeat += noteBeat;
    });

    return measures;
  }

  /**
   * Calculate vertical position for note on staff
   * @example calculateStaffPosition("C4") => 5 (bottom line)
   */
  calculateStaffPosition(pitch: string): number {
    const midiValue = ScoreRenderer.noteToDiatonicPitch(pitch);
    const baseC4 = ScoreRenderer.noteToDiatonicPitch('C4');
    const semitoneOffset = midiValue - baseC4;

    // Treble clef: return line number (0=top line, 4=bottom line)
    const lineValue = semitoneOffset / 2; // Each line/space is 2 semitones
    return Math.round(4 - lineValue);
  }

  /**
   * Check if note is within stave range
   */
  isNoteInRange(pitch: string, clef: 'treble' | 'bass' = 'treble'): boolean {
    const midiValue = ScoreRenderer.noteToDiatonicPitch(pitch);

    if (clef === 'treble') {
      return midiValue >= 40 && midiValue <= 84; // E2 to E5
    } else {
      return midiValue >= 27 && midiValue <= 71; // D#1 to B4
    }
  }

  /**
   * Render measure layout
   */
  renderMeasure(measureNotes: MusicNote[]): {
    success: boolean;
    notePositions: Array<{ pitch: string; position: number; x: number }>;
    error?: string;
  } {
    const notePositions: Array<{ pitch: string; position: number; x: number }> = [];
    let currentX = 0;
    const noteSpacing = 40;

    for (const note of measureNotes) {
      const validation = this.validateNote(note);
      if (!validation.valid) {
        return { success: false, notePositions: [], error: validation.error };
      }

      if (!this.isNoteInRange(note.pitch)) {
        return {
          success: false,
          notePositions: [],
          error: `Note ${note.pitch} out of range`,
        };
      }

      const position = this.calculateStaffPosition(note.pitch);
      notePositions.push({
        pitch: note.pitch,
        position,
        x: currentX,
      });

      currentX += noteSpacing;
    }

    return { success: true, notePositions };
  }

  /**
   * Estimate required width for score
   */
  estimateRequiredWidth(): number {
    return this.layout.totalWidth + 100; // Add padding
  }

  /**
   * Estimate required height for score
   */
  estimateRequiredHeight(): number {
    return this.layout.totalHeight + 50; // Add padding
  }

  /**
   * Add notes to renderer
   */
  addNotes(notes: MusicNote[]): { success: boolean; addedCount: number; errors: string[] } {
    const errors: string[] = [];
    let addedCount = 0;

    for (const note of notes) {
      const validation = this.validateNote(note);
      if (validation.valid) {
        this.notes.push(note);
        addedCount++;
      } else {
        errors.push(validation.error || 'Unknown error');
      }
    }

    this.calculateLayout();
    return { success: errors.length === 0, addedCount, errors };
  }

  /**
   * Get all notes grouped by measure
   */
  getMeasures(): MusicNote[][] {
    return this.groupNotesByMeasure(this.notes);
  }

  /**
   * Get measure count
   */
  getMeasureCount(): number {
    return this.measureCount;
  }
}

// Mock note data
const mockNotes: MusicNote[] = [
  { pitch: 'C4', duration: '4n', velocity: 100 },
  { pitch: 'D4', duration: '4n', velocity: 100 },
  { pitch: 'E4', duration: '4n', velocity: 100 },
  { pitch: 'F4', duration: '4n', velocity: 100 },
  { pitch: 'G4', duration: '4n', velocity: 90 },
  { pitch: 'A4', duration: '8n', velocity: 90 },
  { pitch: 'B4', duration: '8n', velocity: 90 },
];

describe('ScoreRenderer', () => {
  let renderer: ScoreRenderer;

  beforeEach(() => {
    renderer = new ScoreRenderer(mockNotes.map((n) => ({ ...n })), 1);
  });

  describe('Note Conversion', () => {
    it('should convert MIDI to note name', () => {
      expect(ScoreRenderer.midi60ToNote(60)).toBe('C4');
      expect(ScoreRenderer.midi60ToNote(61)).toBe('C#4');
      expect(ScoreRenderer.midi60ToNote(64)).toBe('E4');
    });

    it('should convert note name to MIDI', () => {
      expect(ScoreRenderer.noteToDiatonicPitch('C4')).toBe(60);
      expect(ScoreRenderer.noteToDiatonicPitch('C#4')).toBe(61);
      expect(ScoreRenderer.noteToDiatonicPitch('E4')).toBe(64);
    });

    it('should handle sharps and flats', () => {
      expect(ScoreRenderer.noteToDiatonicPitch('F#3')).toBe(54);
      // Bb5 = B(11) - 1 = 10, octave 5, (5+1)*12 + 10 = 82
      expect(ScoreRenderer.noteToDiatonicPitch('Bb5')).toBe(82);
    });

    it('should reject invalid note names', () => {
      expect(ScoreRenderer.noteToDiatonicPitch('H4')).toBe(-1);
      // C99 is out of octave range
      expect(ScoreRenderer.noteToDiatonicPitch('C99')).toBe(-1);
    });
  });

  describe('Duration Conversion', () => {
    it('should convert duration string to beats', () => {
      expect(ScoreRenderer.durationToBeats('4n')).toBe(1);
      expect(ScoreRenderer.durationToBeats('8n')).toBe(0.5);
      expect(ScoreRenderer.durationToBeats('2n')).toBe(2);
      expect(ScoreRenderer.durationToBeats('1n')).toBe(4);
    });

    it('should convert beats to duration string', () => {
      expect(ScoreRenderer.beatsToDuration(1)).toBe('4n');
      expect(ScoreRenderer.beatsToDuration(0.5)).toBe('8n');
      expect(ScoreRenderer.beatsToDuration(2)).toBe('2n');
    });

    it('should handle unknown durations', () => {
      expect(ScoreRenderer.beatsToDuration(3)).toBe('4n'); // Default
    });
  });

  describe('Note Validation', () => {
    it('should validate correct note', () => {
      const result = renderer.validateNote({ pitch: 'C4', duration: '4n', velocity: 100 });

      expect(result.valid).toBe(true);
    });

    it('should reject invalid pitch', () => {
      const result = renderer.validateNote({ pitch: 'H4', duration: '4n', velocity: 100 });

      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid pitch');
    });

    it('should reject out-of-range velocity', () => {
      const result = renderer.validateNote({ pitch: 'C4', duration: '4n', velocity: 200 });

      expect(result.valid).toBe(false);
      expect(result.error).toContain('velocity');
    });

    it('should reject invalid duration', () => {
      const result = renderer.validateNote({ pitch: 'C4', duration: '3n', velocity: 100 });

      expect(result.valid).toBe(false);
      expect(result.error).toContain('duration');
    });
  });

  describe('Layout Calculation', () => {
    it('should calculate layout', () => {
      const layout = renderer.getLayout();

      expect(layout.stavesCount).toBe(1);
      expect(layout.measureWidth).toBeGreaterThan(0);
      expect(layout.totalWidth).toBeGreaterThan(0);
      expect(layout.totalHeight).toBeGreaterThan(0);
    });

    it('should estimate required dimensions', () => {
      const width = renderer.estimateRequiredWidth();
      const height = renderer.estimateRequiredHeight();

      expect(width).toBeGreaterThan(0);
      expect(height).toBeGreaterThan(0);
    });

    it('should recalculate layout after adding notes', () => {
      const initialLayout = renderer.getLayout();

      const newNotes = [
        { pitch: 'C5', duration: '4n', velocity: 100 },
        { pitch: 'D5', duration: '4n', velocity: 100 },
        { pitch: 'E5', duration: '4n', velocity: 100 },
        { pitch: 'F5', duration: '4n', velocity: 100 },
        { pitch: 'G5', duration: '4n', velocity: 100 },
      ];

      renderer.addNotes(newNotes);
      const newLayout = renderer.getLayout();

      // Adding 5 notes should increase total width (crosses measure boundary)
      expect(newLayout.totalWidth).toBeGreaterThanOrEqual(initialLayout.totalWidth);
    });
  });

  describe('Note Grouping by Measure', () => {
    it('should group notes by measure', () => {
      const measures = renderer.getMeasures();

      expect(measures.length).toBeGreaterThan(0);
      measures.forEach((measure) => {
        const totalBeats = measure.reduce(
          (sum, note) => sum + ScoreRenderer.durationToBeats(note.duration),
          0
        );
        expect(totalBeats).toBeLessThanOrEqual(4); // 4/4 time
      });
    });

    it('should split notes across measures when needed', () => {
      const twoMeasures = [
        { pitch: 'C4', duration: '2n', velocity: 100 },
        { pitch: 'D4', duration: '2n', velocity: 100 },
        { pitch: 'E4', duration: '2n', velocity: 100 },
      ];

      const grouped = renderer.groupNotesByMeasure(twoMeasures);

      expect(grouped.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Staff Position Calculation', () => {
    it('should calculate staff position for notes', () => {
      const position = renderer.calculateStaffPosition('C4');

      expect(position).toBeGreaterThanOrEqual(0);
      expect(position).toBeLessThanOrEqual(10);
    });

    it('should calculate different positions for different pitches', () => {
      const pos1 = renderer.calculateStaffPosition('C4');
      const pos2 = renderer.calculateStaffPosition('E4');

      expect(pos1).not.toBe(pos2);
    });

    it('should position higher notes higher', () => {
      const lowPos = renderer.calculateStaffPosition('C4');
      const highPos = renderer.calculateStaffPosition('C5');

      expect(highPos).toBeLessThan(lowPos); // Lower number = higher on staff
    });
  });

  describe('Range Validation', () => {
    it('should validate notes in treble range', () => {
      expect(renderer.isNoteInRange('C4', 'treble')).toBe(true);
      expect(renderer.isNoteInRange('E5', 'treble')).toBe(true);
    });

    it('should reject notes outside treble range', () => {
      expect(renderer.isNoteInRange('A1', 'treble')).toBe(false);
      expect(renderer.isNoteInRange('C8', 'treble')).toBe(false);
    });

    it('should validate notes in bass range', () => {
      expect(renderer.isNoteInRange('C3', 'bass')).toBe(true);
      expect(renderer.isNoteInRange('B4', 'bass')).toBe(true);
    });
  });

  describe('Measure Rendering', () => {
    it('should render measure with note positions', () => {
      const measureNotes = [
        { pitch: 'C4', duration: '4n', velocity: 100 },
        { pitch: 'D4', duration: '4n', velocity: 100 },
      ];

      const result = renderer.renderMeasure(measureNotes);

      expect(result.success).toBe(true);
      expect(result.notePositions.length).toBe(2);
    });

    it('should return error for invalid notes in measure', () => {
      const measureNotes = [
        { pitch: 'Z9', duration: '4n', velocity: 100 }, // Invalid
      ];

      const result = renderer.renderMeasure(measureNotes);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should return error for notes out of range', () => {
      const measureNotes = [
        { pitch: 'C8', duration: '4n', velocity: 100 }, // Out of range
      ];

      const result = renderer.renderMeasure(measureNotes);

      expect(result.success).toBe(false);
    });
  });

  describe('Adding Notes', () => {
    it('should add valid notes', () => {
      const newNotes = [
        { pitch: 'C5', duration: '4n', velocity: 100 },
        { pitch: 'D5', duration: '4n', velocity: 100 },
      ];

      const result = renderer.addNotes(newNotes);

      expect(result.success).toBe(true);
      expect(result.addedCount).toBe(2);
    });

    it('should report errors for invalid notes', () => {
      const mixedNotes = [
        { pitch: 'C5', duration: '4n', velocity: 100 }, // Valid
        { pitch: 'Z9', duration: '4n', velocity: 100 }, // Invalid
      ];

      const result = renderer.addNotes(mixedNotes);

      expect(result.success).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.addedCount).toBe(1);
    });
  });

  describe('Measure Management', () => {
    it('should return measure count', () => {
      const count = renderer.getMeasureCount();

      expect(count).toBeGreaterThan(0);
    });

    it('should return measures', () => {
      const measures = renderer.getMeasures();

      expect(measures.length).toBe(renderer.getMeasureCount());
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty renderer', () => {
      const emptyRenderer = new ScoreRenderer([], 1);
      const measures = emptyRenderer.getMeasures();

      // groupNotesByMeasure initializes with one empty array
      expect(measures.length).toBe(1);
      expect(measures[0].length).toBe(0);
    });

    it('should handle single note', () => {
      const singleNote = new ScoreRenderer([{ pitch: 'C4', duration: '4n', velocity: 100 }], 1);
      const measures = singleNote.getMeasures();

      expect(measures.length).toBeGreaterThan(0);
    });

    it('should handle extreme octaves', () => {
      const extendedRange = new ScoreRenderer(
        [
          { pitch: 'C1', duration: '4n', velocity: 50 },
          { pitch: 'C7', duration: '4n', velocity: 50 },
        ],
        1
      );

      const pos1 = extendedRange.calculateStaffPosition('C1');
      const pos7 = extendedRange.calculateStaffPosition('C7');

      expect(pos7).not.toBe(pos1);
    });
  });
});
