/**
 * Unit Tests: TimbreInstrumentPicker
 * Tests psychometric recommendations and manual instrument selection
 */

import { describe, it, expect, beforeEach } from 'vitest';

/**
 * Instrument configuration with psychometric recommendations
 */
interface InstrumentOption {
  id: string;
  name: string;
  category: 'strings' | 'woodwinds' | 'brass' | 'percussion' | 'keyboard';
  timbreCharacteristics: {
    brightness: number;        // 0-1: dark to bright
    warmth: number;            // 0-1: cool to warm
    attack: number;            // 0-1: slow to fast
    sustain: number;           // 0-1: short to long
    resonance: number;         // 0-1: dull to resonant
  };
  psychometricProfile: {
    darkTriadMatch: number;    // How well suited for dark emotions
    energyLevel: number;       // 0-1: calm to energetic
    sophistication: number;    // 0-1: simple to complex
  };
  psychometricTags: string[];
  polyphony: number;          // Max simultaneous notes
  range: { min: number; max: number }; // MIDI notes
}

/**
 * Timbre recommendation engine
 */
class TimbreInstrumentPicker {
  private instruments: InstrumentOption[];
  private selectedInstruments: Map<string, string> = new Map();

  constructor(instruments: InstrumentOption[]) {
    this.instruments = instruments;
  }

  /**
   * Recommend instruments based on psychometric profile
   */
  recommendInstruments(
    psychometricProfile: {
      darkTriad: { machiavellianism: number; narcissism: number; psychopathy: number };
      emotionalIntensity: number;
      sophistication: number;
    },
    count: number = 3
  ): InstrumentOption[] {
    return this.instruments
      .map((instrument) => {
        const darkTriadScore = (
          (psychometricProfile.darkTriad.machiavellianism +
            psychometricProfile.darkTriad.narcissism +
            psychometricProfile.darkTriad.psychopathy) / 3
        );

        const matchScore =
          instrument.psychometricProfile.darkTriadMatch * darkTriadScore * 0.3 +
          instrument.psychometricProfile.energyLevel * psychometricProfile.emotionalIntensity * 0.3 +
          instrument.psychometricProfile.sophistication * psychometricProfile.sophistication * 0.4;

        return { instrument, score: matchScore };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map(({ instrument }) => instrument);
  }

  /**
   * Get instruments by category
   */
  getInstrumentsByCategory(category: string): InstrumentOption[] {
    return this.instruments.filter((i) => i.category === category);
  }

  /**
   * Validate instrument selection (e.g., polyphony constraints)
   */
  validateSelection(actorId: string, instrumentId: string, maxInstruments: number = 10): boolean {
    const selectedCount = Array.from(this.selectedInstruments.values()).filter(
      (id) => id === instrumentId
    ).length;

    const instrument = this.instruments.find((i) => i.id === instrumentId);
    if (!instrument) return false;

    // Check if this specific instrument can be assigned more times (polyphony)
    return selectedCount < instrument.polyphony;
  }

  /**
   * Select instrument for actor
   */
  selectInstrument(actorId: string, instrumentId: string): boolean {
    if (!this.validateSelection(actorId, instrumentId)) {
      return false;
    }

    this.selectedInstruments.set(actorId, instrumentId);
    return true;
  }

  /**
   * Get selected instrument for actor
   */
  getSelectedInstrument(actorId: string): InstrumentOption | undefined {
    const instrumentId = this.selectedInstruments.get(actorId);
    return instrumentId ? this.instruments.find((i) => i.id === instrumentId) : undefined;
  }

  /**
   * Override auto-recommendation with manual selection
   */
  overrideRecommendation(actorId: string, instrumentId: string): boolean {
    return this.selectInstrument(actorId, instrumentId);
  }

  /**
   * Find instruments suitable for specific note range
   */
  findInstrumentsForRange(minNote: number, maxNote: number): InstrumentOption[] {
    return this.instruments.filter(
      (i) => i.range.min <= minNote && i.range.max >= maxNote
    );
  }

  /**
   * Compare timbre characteristics between instruments
   */
  compareTimbre(
    instrumentId1: string,
    instrumentId2: string
  ): { similarity: number; differences: Record<string, number> } {
    const inst1 = this.instruments.find((i) => i.id === instrumentId1);
    const inst2 = this.instruments.find((i) => i.id === instrumentId2);

    if (!inst1 || !inst2) {
      return { similarity: 0, differences: {} };
    }

    const timbreKeys = Object.keys(inst1.timbreCharacteristics) as (keyof typeof inst1.timbreCharacteristics)[];
    const differences: Record<string, number> = {};
    let totalDiff = 0;

    timbreKeys.forEach((key) => {
      const diff = Math.abs(
        inst1.timbreCharacteristics[key] - inst2.timbreCharacteristics[key]
      );
      differences[key] = diff;
      totalDiff += diff;
    });

    const similarity = 1 - totalDiff / (timbreKeys.length * 2);
    return { similarity, differences };
  }

  /**
   * Get all selected instruments
   */
  getAllSelected(): Map<string, string> {
    return new Map(this.selectedInstruments);
  }

  /**
   * Clear selections
   */
  clearSelections(): void {
    this.selectedInstruments.clear();
  }
}

// Mock instruments for testing
const mockInstruments: InstrumentOption[] = [
  {
    id: 'violin',
    name: 'Violin',
    category: 'strings',
    timbreCharacteristics: {
      brightness: 0.7,
      warmth: 0.6,
      attack: 0.8,
      sustain: 0.7,
      resonance: 0.8,
    },
    psychometricProfile: {
      darkTriadMatch: 0.5,
      energyLevel: 0.7,
      sophistication: 0.8,
    },
    psychometricTags: ['expressive', 'soaring', 'bright'],
    polyphony: 1,
    range: { min: 55, max: 103 }, // G3 to G7
  },
  {
    id: 'cello',
    name: 'Cello',
    category: 'strings',
    timbreCharacteristics: {
      brightness: 0.4,
      warmth: 0.8,
      attack: 0.5,
      sustain: 0.9,
      resonance: 0.9,
    },
    psychometricProfile: {
      darkTriadMatch: 0.6,
      energyLevel: 0.4,
      sophistication: 0.7,
    },
    psychometricTags: ['warm', 'resonant', 'deep'],
    polyphony: 1,
    range: { min: 36, max: 84 }, // C2 to C5
  },
  {
    id: 'flute',
    name: 'Flute',
    category: 'woodwinds',
    timbreCharacteristics: {
      brightness: 0.9,
      warmth: 0.3,
      attack: 0.9,
      sustain: 0.6,
      resonance: 0.4,
    },
    psychometricProfile: {
      darkTriadMatch: 0.2,
      energyLevel: 0.8,
      sophistication: 0.6,
    },
    psychometricTags: ['bright', 'airy', 'delicate'],
    polyphony: 1,
    range: { min: 59, max: 98 }, // B3 to B6
  },
  {
    id: 'trumpet',
    name: 'Trumpet',
    category: 'brass',
    timbreCharacteristics: {
      brightness: 0.8,
      warmth: 0.5,
      attack: 0.95,
      sustain: 0.5,
      resonance: 0.6,
    },
    psychometricProfile: {
      darkTriadMatch: 0.8,
      energyLevel: 0.9,
      sophistication: 0.5,
    },
    psychometricTags: ['bold', 'powerful', 'direct'],
    polyphony: 1,
    range: { min: 52, max: 85 }, // E3 to C5
  },
  {
    id: 'piano',
    name: 'Piano',
    category: 'keyboard',
    timbreCharacteristics: {
      brightness: 0.6,
      warmth: 0.5,
      attack: 0.95,
      sustain: 0.4,
      resonance: 0.7,
    },
    psychometricProfile: {
      darkTriadMatch: 0.5,
      energyLevel: 0.6,
      sophistication: 0.9,
    },
    psychometricTags: ['versatile', 'balanced', 'complex'],
    polyphony: 10,
    range: { min: 21, max: 108 }, // A0 to C8
  },
];

describe('TimbreInstrumentPicker', () => {
  let picker: TimbreInstrumentPicker;

  beforeEach(() => {
    picker = new TimbreInstrumentPicker(mockInstruments);
    picker.clearSelections();
  });

  describe('Instrument Recommendation', () => {
    it('should recommend instruments based on psychometric profile', () => {
      const profile = {
        darkTriad: { machiavellianism: 0.8, narcissism: 0.7, psychopathy: 0.6 },
        emotionalIntensity: 0.7,
        sophistication: 0.5,
      };

      const recommendations = picker.recommendInstruments(profile, 3);

      expect(recommendations.length).toBeLessThanOrEqual(3);
      expect(recommendations.every((i) => mockInstruments.find((m) => m.id === i.id))).toBe(true);
    });

    it('should recommend lower count when requested', () => {
      const profile = {
        darkTriad: { machiavellianism: 0.5, narcissism: 0.5, psychopathy: 0.5 },
        emotionalIntensity: 0.5,
        sophistication: 0.5,
      };

      const recommendations = picker.recommendInstruments(profile, 1);
      expect(recommendations.length).toBe(1);
    });

    it('should match dark triad personalities with dark instruments', () => {
      const darkProfile = {
        darkTriad: { machiavellianism: 0.9, narcissism: 0.9, psychopathy: 0.9 },
        emotionalIntensity: 0.9,
        sophistication: 0.5,
      };

      const recommendations = picker.recommendInstruments(darkProfile, 3);
      const topRecommendation = recommendations[0];

      // Trumpet has high darkTriadMatch (0.8)
      expect([0.8, 0.6, 0.5]).toContain(
        mockInstruments.find((i) => i.id === topRecommendation.id)?.psychometricProfile.darkTriadMatch
      );
    });

    it('should recommend bright instruments for high sophistication', () => {
      const sophisticatedProfile = {
        darkTriad: { machiavellianism: 0.3, narcissism: 0.3, psychopathy: 0.2 },
        emotionalIntensity: 0.5,
        sophistication: 0.9,
      };

      const recommendations = picker.recommendInstruments(sophisticatedProfile, 1);
      const topRec = mockInstruments.find((i) => i.id === recommendations[0].id);

      expect(topRec?.psychometricProfile.sophistication).toBeGreaterThan(0.5);
    });
  });

  describe('Manual Selection and Override', () => {
    it('should select instrument for actor', () => {
      const success = picker.selectInstrument('hamlet', 'violin');

      expect(success).toBe(true);
      expect(picker.getSelectedInstrument('hamlet')?.id).toBe('violin');
    });

    it('should override auto-recommended instrument', () => {
      // First selection
      picker.selectInstrument('hamlet', 'violin');
      expect(picker.getSelectedInstrument('hamlet')?.id).toBe('violin');

      // Clear and re-select (override pattern)
      picker.clearSelections();
      picker.selectInstrument('hamlet', 'cello');
      expect(picker.getSelectedInstrument('hamlet')?.id).toBe('cello');
    });

    it('should reject invalid instrument selection', () => {
      const success = picker.selectInstrument('hamlet', 'nonexistent');

      expect(success).toBe(false);
    });

    it('should return undefined for unselected actor', () => {
      const instrument = picker.getSelectedInstrument('unknown-actor');

      expect(instrument).toBeUndefined();
    });

    it('should respect polyphony constraints', () => {
      // Violin has polyphony of 1
      const success1 = picker.selectInstrument('actor1', 'violin');
      const success2 = picker.selectInstrument('actor2', 'violin');

      expect(success1).toBe(true);
      expect(success2).toBe(false); // Can't assign same monophonic instrument twice
    });

    it('should allow multiple polyphonic instruments (piano)', () => {
      // Piano has polyphony of 10
      const success1 = picker.selectInstrument('actor1', 'piano');
      const success2 = picker.selectInstrument('actor2', 'piano');

      expect(success1).toBe(true);
      expect(success2).toBe(true);
    });
  });

  describe('Category Filtering', () => {
    it('should get instruments by category', () => {
      const stringInstruments = picker.getInstrumentsByCategory('strings');

      expect(stringInstruments.length).toBe(2);
      expect(stringInstruments.every((i) => i.category === 'strings')).toBe(true);
    });

    it('should return empty array for non-existent category', () => {
      const instruments = picker.getInstrumentsByCategory('nonexistent');

      expect(instruments.length).toBe(0);
    });
  });

  describe('Range Validation', () => {
    it('should find instruments suitable for note range', () => {
      const instruments = picker.findInstrumentsForRange(60, 70); // C4 to A4

      expect(instruments.length).toBeGreaterThan(0);
      instruments.forEach((i) => {
        expect(i.range.min).toBeLessThanOrEqual(60);
        expect(i.range.max).toBeGreaterThanOrEqual(70);
      });
    });

    it('should find piano for very wide range', () => {
      const instruments = picker.findInstrumentsForRange(30, 100);

      expect(instruments.map((i) => i.id)).toContain('piano');
    });

    it('should find no instruments for impossible range', () => {
      const instruments = picker.findInstrumentsForRange(200, 220); // Way above normal

      expect(instruments.length).toBe(0);
    });
  });

  describe('Timbre Comparison', () => {
    it('should calculate similarity between instruments', () => {
      const comparison = picker.compareTimbre('violin', 'cello');

      expect(comparison.similarity).toBeGreaterThan(0);
      expect(comparison.similarity).toBeLessThanOrEqual(1);
    });

    it('should identify timbral differences', () => {
      const comparison = picker.compareTimbre('flute', 'cello');

      expect(Object.keys(comparison.differences).length).toBeGreaterThan(0);
      // Flute is bright (0.9), Cello is dark (0.4) - should differ
      expect(comparison.differences.brightness).toBeGreaterThan(0.3);
    });

    it('should return zero similarity for non-existent instruments', () => {
      const comparison = picker.compareTimbre('nonexistent1', 'nonexistent2');

      expect(comparison.similarity).toBe(0);
    });

    it('should return identical similarity for same instrument', () => {
      const comparison = picker.compareTimbre('violin', 'violin');

      expect(comparison.similarity).toBe(1);
    });

    it('should identify warm instruments (cello, violin)', () => {
      const comparison = picker.compareTimbre('cello', 'violin');

      // Both have good warmth, similarity should be moderate-to-high
      expect(comparison.similarity).toBeGreaterThan(0.5);
    });
  });

  describe('Selection Management', () => {
    it('should return all selected instruments', () => {
      picker.selectInstrument('actor1', 'violin');
      picker.selectInstrument('actor2', 'cello');

      const all = picker.getAllSelected();

      expect(all.size).toBe(2);
      expect(all.get('actor1')).toBe('violin');
      expect(all.get('actor2')).toBe('cello');
    });

    it('should clear all selections', () => {
      picker.selectInstrument('actor1', 'violin');
      picker.selectInstrument('actor2', 'cello');

      picker.clearSelections();

      expect(picker.getAllSelected().size).toBe(0);
      expect(picker.getSelectedInstrument('actor1')).toBeUndefined();
    });
  });
});
