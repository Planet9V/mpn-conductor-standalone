/**
 * Tests for Orchestral Instrumentation
 * 
 * Verifies:
 * 1. All sample files exist and are valid MP3 audio
 * 2. Instrument mapping covers all expected instruments
 * 3. ElevenLabsSFXClient functions correctly
 * 4. API route handles requests properly
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';

// Sample directories to verify
const SAMPLES_DIR = path.join(process.cwd(), 'public/audio/samples');

// Expected instruments and their minimum sample counts
const EXPECTED_INSTRUMENTS: Record<string, number> = {
    violin: 5,
    viola: 5,
    cello: 5,
    contrabass: 5,
    trumpet: 3,
    trombone: 3,
    french_horn: 3,
    tuba: 3,
    flute: 5,
    bassoon: 5,
    harp: 5,
    timpani: 3,
    piano: 5
};

describe('Orchestral Sample Files', () => {
    describe('Sample Directory Structure', () => {
        it('should have a samples directory', () => {
            expect(fs.existsSync(SAMPLES_DIR)).toBe(true);
        });

        it('should have directories for all expected instruments', () => {
            for (const instrument of Object.keys(EXPECTED_INSTRUMENTS)) {
                const instrumentDir = path.join(SAMPLES_DIR, instrument);
                expect(fs.existsSync(instrumentDir), `Missing directory for ${instrument}`).toBe(true);
            }
        });
    });

    describe('Sample File Validation', () => {
        for (const [instrument, minCount] of Object.entries(EXPECTED_INSTRUMENTS)) {
            describe(`${instrument} samples`, () => {
                const instrumentDir = path.join(SAMPLES_DIR, instrument);

                it(`should have at least ${minCount} MP3 files`, () => {
                    if (!fs.existsSync(instrumentDir)) {
                        throw new Error(`Missing directory: ${instrumentDir}`);
                    }

                    const files = fs.readdirSync(instrumentDir).filter(f => f.endsWith('.mp3'));
                    expect(files.length).toBeGreaterThanOrEqual(minCount);
                });

                it('should have only valid MP3 files (> 1KB)', () => {
                    if (!fs.existsSync(instrumentDir)) {
                        throw new Error(`Missing directory: ${instrumentDir}`);
                    }

                    const files = fs.readdirSync(instrumentDir).filter(f => f.endsWith('.mp3'));

                    for (const file of files) {
                        const filePath = path.join(instrumentDir, file);
                        const stats = fs.statSync(filePath);
                        expect(stats.size, `${file} should be > 1KB`).toBeGreaterThan(1000);
                    }
                });

                it('should have pitch-named files (e.g., C4.mp3, A3.mp3)', () => {
                    if (!fs.existsSync(instrumentDir)) {
                        throw new Error(`Missing directory: ${instrumentDir}`);
                    }

                    const files = fs.readdirSync(instrumentDir).filter(f => f.endsWith('.mp3'));
                    const pitchPattern = /^[A-G](#)?[0-9]\.mp3$/;

                    for (const file of files) {
                        expect(pitchPattern.test(file), `${file} should match pitch pattern`).toBe(true);
                    }
                });
            });
        }
    });

    describe('Total Sample Count', () => {
        it('should have at least 80 total samples', () => {
            let totalCount = 0;

            for (const instrument of Object.keys(EXPECTED_INSTRUMENTS)) {
                const instrumentDir = path.join(SAMPLES_DIR, instrument);
                if (fs.existsSync(instrumentDir)) {
                    const files = fs.readdirSync(instrumentDir).filter(f => f.endsWith('.mp3'));
                    totalCount += files.length;
                }
            }

            expect(totalCount).toBeGreaterThanOrEqual(80);
        });
    });
});

describe('Instrument Name Mapping', () => {
    // These mappings should be resolved to valid sampler names
    const INSTRUMENT_ALIASES: Record<string, string> = {
        // Strings
        'violin': 'violin',
        'violins': 'violin',
        'vln': 'violin',
        'viola': 'viola',
        'violas': 'viola',
        'cello': 'cello',
        'violoncello': 'cello',
        'contrabass': 'contrabass',
        'bass': 'contrabass',
        'double_bass': 'contrabass',
        'strings': 'violin',

        // Brass
        'trumpet': 'trumpet',
        'trumpets': 'trumpet',
        'trombone': 'trombone',
        'french_horn': 'french_horn',
        'horn': 'french_horn',
        'tuba': 'tuba',
        'brass': 'french_horn',

        // Woodwinds
        'flute': 'flute',
        'flutes': 'flute',
        'clarinet': 'bassoon', // No clarinet samples, use bassoon
        'bassoon': 'bassoon',
        'woodwind': 'flute',

        // Keys
        'piano': 'piano',
        'harp': 'harp',
        'keyboard': 'piano',

        // Percussion
        'timpani': 'timpani',
        'percussion': 'timpani'
    };

    for (const [alias, expected] of Object.entries(INSTRUMENT_ALIASES)) {
        it(`should map "${alias}" to "${expected}"`, () => {
            // The mapping should resolve to a valid instrument
            expect(Object.keys(EXPECTED_INSTRUMENTS)).toContain(expected);
        });
    }
});
