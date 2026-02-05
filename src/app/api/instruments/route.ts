import { NextRequest, NextResponse } from 'next/server';

/**
 * GM Instruments API
 * 
 * Exposes the full 128 GM (General MIDI) instrument database with psychometric profiles.
 * This endpoint provides instruments for the Processing Wizard's instrument mode.
 * 
 * Data includes:
 * - GM number (0-127)
 * - Instrument name and family
 * - Psychometric affinities (DISC, trauma, entropy, RSI)
 * - Dark Triad threshold
 * - Musical characteristics (register, dynamics, articulations)
 * - Genre associations
 */

// 16 Instrument families per GM spec
export const INSTRUMENT_FAMILIES = {
    piano: { name: 'Piano', gmRange: [0, 7], color: '#3B82F6' },
    chromatic_percussion: { name: 'Chromatic Percussion', gmRange: [8, 15], color: '#8B5CF6' },
    organ: { name: 'Organ', gmRange: [16, 23], color: '#EC4899' },
    guitar: { name: 'Guitar', gmRange: [24, 31], color: '#F59E0B' },
    bass: { name: 'Bass', gmRange: [32, 39], color: '#10B981' },
    strings: { name: 'Strings', gmRange: [40, 47], color: '#EF4444' },
    ensemble: { name: 'Ensemble', gmRange: [48, 55], color: '#6366F1' },
    brass: { name: 'Brass', gmRange: [56, 63], color: '#F97316' },
    reed: { name: 'Reed', gmRange: [64, 71], color: '#14B8A6' },
    pipe: { name: 'Pipe', gmRange: [72, 79], color: '#06B6D4' },
    synth_lead: { name: 'Synth Lead', gmRange: [80, 87], color: '#A855F7' },
    synth_pad: { name: 'Synth Pad', gmRange: [88, 95], color: '#D946EF' },
    synth_effects: { name: 'Synth Effects', gmRange: [96, 103], color: '#84CC16' },
    ethnic: { name: 'Ethnic', gmRange: [104, 111], color: '#FB923C' },
    percussive: { name: 'Percussive', gmRange: [112, 119], color: '#FBBF24' },
    sound_effects: { name: 'Sound Effects', gmRange: [120, 127], color: '#9CA3AF' },
} as const;

// Full 128 GM Instruments with psychometric profiles
// Based on ml/psychoscore_v2/instrument_database.py
export const GM_INSTRUMENTS = [
    // Piano (0-7)
    { gm: 0, name: 'Acoustic Grand Piano', family: 'piano', disc: 'C', rsi: 'symbolic', trauma: [0.0, 1.0], entropy: [0.0, 0.8], darkTriad: 0.4, register: 'wide', articulations: ['legato', 'staccato', 'pedal'] },
    { gm: 1, name: 'Bright Acoustic Piano', family: 'piano', disc: 'I', rsi: 'symbolic', trauma: [0.0, 0.5], entropy: [0.0, 0.6], darkTriad: 0.3, register: 'wide', articulations: ['staccato', 'bright'] },
    { gm: 2, name: 'Electric Grand Piano', family: 'piano', disc: 'I', rsi: 'symbolic', trauma: [0.2, 0.6], entropy: [0.3, 0.7], darkTriad: 0.4, register: 'wide', articulations: ['sustain'] },
    { gm: 3, name: 'Honky-tonk Piano', family: 'piano', disc: 'I', rsi: 'real', trauma: [0.1, 0.4], entropy: [0.4, 0.8], darkTriad: 0.2, register: 'wide', articulations: ['detuned'] },
    { gm: 4, name: 'Electric Piano 1', family: 'piano', disc: 'I', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.2, 0.6], darkTriad: 0.3, register: 'wide', articulations: ['tremolo'] },
    { gm: 5, name: 'Electric Piano 2', family: 'piano', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.3, 0.7], darkTriad: 0.4, register: 'wide', articulations: ['chorus'] },
    { gm: 6, name: 'Harpsichord', family: 'piano', disc: 'C', rsi: 'symbolic', trauma: [0.3, 0.7], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'wide', articulations: ['plucked'] },
    { gm: 7, name: 'Clavinet', family: 'piano', disc: 'D', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.5, 0.8], darkTriad: 0.3, register: 'wide', articulations: ['funky'] },

    // Chromatic Percussion (8-15)
    { gm: 8, name: 'Celesta', family: 'chromatic_percussion', disc: 'S', rsi: 'imaginary', trauma: [0.0, 0.4], entropy: [0.1, 0.5], darkTriad: 0.2, register: 'soprano', articulations: ['ethereal'] },
    { gm: 9, name: 'Glockenspiel', family: 'chromatic_percussion', disc: 'I', rsi: 'imaginary', trauma: [0.0, 0.3], entropy: [0.2, 0.5], darkTriad: 0.2, register: 'soprano', articulations: ['bright', 'bell'] },
    { gm: 10, name: 'Music Box', family: 'chromatic_percussion', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.7], entropy: [0.0, 0.3], darkTriad: 0.5, register: 'soprano', articulations: ['delicate'] },
    { gm: 11, name: 'Vibraphone', family: 'chromatic_percussion', disc: 'I', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'alto', articulations: ['tremolo', 'smooth'] },
    { gm: 12, name: 'Marimba', family: 'chromatic_percussion', disc: 'I', rsi: 'real', trauma: [0.1, 0.4], entropy: [0.3, 0.6], darkTriad: 0.3, register: 'tenor', articulations: ['warm', 'wooden'] },
    { gm: 13, name: 'Xylophone', family: 'chromatic_percussion', disc: 'D', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.4, 0.7], darkTriad: 0.3, register: 'soprano', articulations: ['percussive', 'bright'] },
    { gm: 14, name: 'Tubular Bells', family: 'chromatic_percussion', disc: 'S', rsi: 'symbolic', trauma: [0.4, 0.8], entropy: [0.1, 0.4], darkTriad: 0.6, register: 'tenor', articulations: ['resonant', 'solemn'] },
    { gm: 15, name: 'Dulcimer', family: 'chromatic_percussion', disc: 'S', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'alto', articulations: ['ethereal', 'folk'] },

    // Organ (16-23)
    { gm: 16, name: 'Drawbar Organ', family: 'organ', disc: 'I', rsi: 'symbolic', trauma: [0.2, 0.5], entropy: [0.3, 0.6], darkTriad: 0.3, register: 'wide', articulations: ['sustained'] },
    { gm: 17, name: 'Percussive Organ', family: 'organ', disc: 'D', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.4, 0.7], darkTriad: 0.3, register: 'wide', articulations: ['percussive'] },
    { gm: 18, name: 'Rock Organ', family: 'organ', disc: 'D', rsi: 'real', trauma: [0.3, 0.6], entropy: [0.5, 0.8], darkTriad: 0.4, register: 'wide', articulations: ['distorted', 'powerful'] },
    { gm: 19, name: 'Church Organ', family: 'organ', disc: 'S', rsi: 'symbolic', trauma: [0.4, 0.9], entropy: [0.1, 0.4], darkTriad: 0.6, register: 'wide', articulations: ['majestic', 'solemn'] },
    { gm: 20, name: 'Reed Organ', family: 'organ', disc: 'S', rsi: 'symbolic', trauma: [0.3, 0.6], entropy: [0.2, 0.5], darkTriad: 0.4, register: 'wide', articulations: ['vintage'] },
    { gm: 21, name: 'Accordion', family: 'organ', disc: 'I', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.3, 0.6], darkTriad: 0.3, register: 'wide', articulations: ['expressive', 'folk'] },
    { gm: 22, name: 'Harmonica', family: 'organ', disc: 'I', rsi: 'real', trauma: [0.3, 0.7], entropy: [0.3, 0.7], darkTriad: 0.4, register: 'alto', articulations: ['bluesy', 'expressive'] },
    { gm: 23, name: 'Tango Accordion', family: 'organ', disc: 'D', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.4, 0.7], darkTriad: 0.5, register: 'wide', articulations: ['passionate'] },

    // Guitar (24-31)
    { gm: 24, name: 'Acoustic Guitar (nylon)', family: 'guitar', disc: 'S', rsi: 'symbolic', trauma: [0.1, 0.5], entropy: [0.1, 0.5], darkTriad: 0.3, register: 'tenor', articulations: ['fingerpicked', 'warm'] },
    { gm: 25, name: 'Acoustic Guitar (steel)', family: 'guitar', disc: 'I', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.2, 0.6], darkTriad: 0.3, register: 'tenor', articulations: ['strummed', 'bright'] },
    { gm: 26, name: 'Electric Guitar (jazz)', family: 'guitar', disc: 'I', rsi: 'symbolic', trauma: [0.2, 0.5], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'tenor', articulations: ['smooth', 'clean'] },
    { gm: 27, name: 'Electric Guitar (clean)', family: 'guitar', disc: 'S', rsi: 'symbolic', trauma: [0.1, 0.4], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'tenor', articulations: ['clean', 'chorus'] },
    { gm: 28, name: 'Electric Guitar (muted)', family: 'guitar', disc: 'D', rsi: 'real', trauma: [0.3, 0.6], entropy: [0.4, 0.7], darkTriad: 0.4, register: 'tenor', articulations: ['muted', 'rhythmic'] },
    { gm: 29, name: 'Overdriven Guitar', family: 'guitar', disc: 'D', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'tenor', articulations: ['crunchy', 'powerful'] },
    { gm: 30, name: 'Distortion Guitar', family: 'guitar', disc: 'D', rsi: 'real', trauma: [0.5, 0.9], entropy: [0.6, 0.9], darkTriad: 0.7, register: 'tenor', articulations: ['heavy', 'aggressive'] },
    { gm: 31, name: 'Guitar Harmonics', family: 'guitar', disc: 'S', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'soprano', articulations: ['ethereal', 'bell-like'] },

    // Bass (32-39)
    { gm: 32, name: 'Acoustic Bass', family: 'bass', disc: 'S', rsi: 'real', trauma: [0.3, 0.6], entropy: [0.2, 0.5], darkTriad: 0.4, register: 'bass', articulations: ['warm', 'woody'] },
    { gm: 33, name: 'Electric Bass (finger)', family: 'bass', disc: 'S', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.3, 0.6], darkTriad: 0.3, register: 'bass', articulations: ['smooth', 'groovy'] },
    { gm: 34, name: 'Electric Bass (pick)', family: 'bass', disc: 'D', rsi: 'real', trauma: [0.3, 0.6], entropy: [0.4, 0.7], darkTriad: 0.4, register: 'bass', articulations: ['punchy', 'bright'] },
    { gm: 35, name: 'Fretless Bass', family: 'bass', disc: 'S', rsi: 'symbolic', trauma: [0.3, 0.6], entropy: [0.2, 0.5], darkTriad: 0.4, register: 'bass', articulations: ['smooth', 'expressive'] },
    { gm: 36, name: 'Slap Bass 1', family: 'bass', disc: 'D', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.5, 0.8], darkTriad: 0.3, register: 'bass', articulations: ['funky', 'percussive'] },
    { gm: 37, name: 'Slap Bass 2', family: 'bass', disc: 'D', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.5, 0.8], darkTriad: 0.3, register: 'bass', articulations: ['bright', 'funky'] },
    { gm: 38, name: 'Synth Bass 1', family: 'bass', disc: 'D', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'bass', articulations: ['electronic', 'punchy'] },
    { gm: 39, name: 'Synth Bass 2', family: 'bass', disc: 'D', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.5, 0.9], darkTriad: 0.6, register: 'bass', articulations: ['deep', 'resonant'] },

    // Strings (40-47)
    { gm: 40, name: 'Violin', family: 'strings', disc: 'I', rsi: 'symbolic', trauma: [0.3, 0.8], entropy: [0.2, 0.6], darkTriad: 0.5, register: 'soprano', articulations: ['legato', 'tremolo', 'pizzicato', 'spiccato'] },
    { gm: 41, name: 'Viola', family: 'strings', disc: 'S', rsi: 'symbolic', trauma: [0.4, 0.8], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'alto', articulations: ['legato', 'warm'] },
    { gm: 42, name: 'Cello', family: 'strings', disc: 'S', rsi: 'real', trauma: [0.4, 0.9], entropy: [0.2, 0.5], darkTriad: 0.6, register: 'tenor', articulations: ['legato', 'espressivo', 'pizzicato'] },
    { gm: 43, name: 'Contrabass', family: 'strings', disc: 'S', rsi: 'real', trauma: [0.5, 0.9], entropy: [0.1, 0.4], darkTriad: 0.6, register: 'bass', articulations: ['arco', 'pizzicato'] },
    { gm: 44, name: 'Tremolo Strings', family: 'strings', disc: 'S', rsi: 'symbolic', trauma: [0.5, 0.9], entropy: [0.4, 0.7], darkTriad: 0.7, register: 'wide', articulations: ['tremolo', 'tense'] },
    { gm: 45, name: 'Pizzicato Strings', family: 'strings', disc: 'I', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.3, 0.6], darkTriad: 0.3, register: 'wide', articulations: ['plucked', 'playful'] },
    { gm: 46, name: 'Orchestral Harp', family: 'strings', disc: 'S', rsi: 'imaginary', trauma: [0.2, 0.6], entropy: [0.1, 0.4], darkTriad: 0.4, register: 'wide', articulations: ['glissando', 'arpeggiated'] },
    { gm: 47, name: 'Timpani', family: 'strings', disc: 'D', rsi: 'real', trauma: [0.5, 1.0], entropy: [0.3, 0.7], darkTriad: 0.7, register: 'bass', articulations: ['roll', 'accent'] },

    // Ensemble (48-55)
    { gm: 48, name: 'String Ensemble 1', family: 'ensemble', disc: 'S', rsi: 'symbolic', trauma: [0.3, 0.8], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'wide', articulations: ['legato', 'sustained'] },
    { gm: 49, name: 'String Ensemble 2', family: 'ensemble', disc: 'S', rsi: 'symbolic', trauma: [0.4, 0.9], entropy: [0.2, 0.5], darkTriad: 0.6, register: 'wide', articulations: ['slow attack'] },
    { gm: 50, name: 'Synth Strings 1', family: 'ensemble', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.3, 0.6], darkTriad: 0.4, register: 'wide', articulations: ['pad', 'lush'] },
    { gm: 51, name: 'Synth Strings 2', family: 'ensemble', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'wide', articulations: ['ethereal'] },
    { gm: 52, name: 'Choir Aahs', family: 'ensemble', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.8], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'wide', articulations: ['legato', 'ethereal'] },
    { gm: 53, name: 'Voice Oohs', family: 'ensemble', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.8], entropy: [0.2, 0.4], darkTriad: 0.6, register: 'wide', articulations: ['soft', 'mysterious'] },
    { gm: 54, name: 'Synth Voice', family: 'ensemble', disc: 'I', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.4, 0.7], darkTriad: 0.5, register: 'alto', articulations: ['synthetic', 'ethereal'] },
    { gm: 55, name: 'Orchestra Hit', family: 'ensemble', disc: 'D', rsi: 'real', trauma: [0.5, 0.9], entropy: [0.6, 0.9], darkTriad: 0.7, register: 'wide', articulations: ['accent', 'dramatic'] },

    // Brass (56-63)
    { gm: 56, name: 'Trumpet', family: 'brass', disc: 'D', rsi: 'real', trauma: [0.3, 0.7], entropy: [0.3, 0.7], darkTriad: 0.5, register: 'soprano', articulations: ['staccato', 'legato', 'muted'] },
    { gm: 57, name: 'Trombone', family: 'brass', disc: 'D', rsi: 'real', trauma: [0.4, 0.8], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'tenor', articulations: ['glissando', 'legato'] },
    { gm: 58, name: 'Tuba', family: 'brass', disc: 'S', rsi: 'real', trauma: [0.5, 0.9], entropy: [0.2, 0.5], darkTriad: 0.6, register: 'bass', articulations: ['sustained', 'marcato'] },
    { gm: 59, name: 'Muted Trumpet', family: 'brass', disc: 'I', rsi: 'symbolic', trauma: [0.4, 0.7], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'soprano', articulations: ['muted', 'expressive'] },
    { gm: 60, name: 'French Horn', family: 'brass', disc: 'S', rsi: 'symbolic', trauma: [0.4, 0.9], entropy: [0.2, 0.5], darkTriad: 0.6, register: 'tenor', articulations: ['legato', 'stopped', 'heroic'] },
    { gm: 61, name: 'Brass Section', family: 'brass', disc: 'D', rsi: 'real', trauma: [0.4, 0.8], entropy: [0.4, 0.7], darkTriad: 0.6, register: 'wide', articulations: ['stabs', 'sustained'] },
    { gm: 62, name: 'Synth Brass 1', family: 'brass', disc: 'D', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.5, 0.8], darkTriad: 0.4, register: 'wide', articulations: ['bright', 'punchy'] },
    { gm: 63, name: 'Synth Brass 2', family: 'brass', disc: 'D', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'wide', articulations: ['soft', 'warm'] },

    // Reed (64-71)
    { gm: 64, name: 'Soprano Sax', family: 'reed', disc: 'I', rsi: 'symbolic', trauma: [0.3, 0.6], entropy: [0.3, 0.7], darkTriad: 0.4, register: 'soprano', articulations: ['expressive', 'bright'] },
    { gm: 65, name: 'Alto Sax', family: 'reed', disc: 'I', rsi: 'symbolic', trauma: [0.3, 0.6], entropy: [0.3, 0.7], darkTriad: 0.4, register: 'alto', articulations: ['smooth', 'expressive'] },
    { gm: 66, name: 'Tenor Sax', family: 'reed', disc: 'I', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'tenor', articulations: ['warm', 'bluesy'] },
    { gm: 67, name: 'Baritone Sax', family: 'reed', disc: 'S', rsi: 'real', trauma: [0.5, 0.8], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'bass', articulations: ['deep', 'powerful'] },
    { gm: 68, name: 'Oboe', family: 'reed', disc: 'S', rsi: 'symbolic', trauma: [0.4, 0.8], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'soprano', articulations: ['legato', 'plaintive'] },
    { gm: 69, name: 'English Horn', family: 'reed', disc: 'S', rsi: 'symbolic', trauma: [0.5, 0.9], entropy: [0.2, 0.4], darkTriad: 0.6, register: 'alto', articulations: ['melancholic', 'warm'] },
    { gm: 70, name: 'Bassoon', family: 'reed', disc: 'S', rsi: 'real', trauma: [0.4, 0.8], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'tenor', articulations: ['staccato', 'legato'] },
    { gm: 71, name: 'Clarinet', family: 'reed', disc: 'I', rsi: 'symbolic', trauma: [0.3, 0.7], entropy: [0.2, 0.6], darkTriad: 0.4, register: 'wide', articulations: ['legato', 'staccato', 'glissando'] },

    // Pipe (72-79)
    { gm: 72, name: 'Piccolo', family: 'pipe', disc: 'I', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.4, 0.7], darkTriad: 0.3, register: 'soprano', articulations: ['bright', 'piercing'] },
    { gm: 73, name: 'Flute', family: 'pipe', disc: 'I', rsi: 'imaginary', trauma: [0.1, 0.5], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'soprano', articulations: ['legato', 'breathy', 'flutter'] },
    { gm: 74, name: 'Recorder', family: 'pipe', disc: 'S', rsi: 'imaginary', trauma: [0.1, 0.4], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'soprano', articulations: ['gentle', 'folk'] },
    { gm: 75, name: 'Pan Flute', family: 'pipe', disc: 'S', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.1, 0.4], darkTriad: 0.4, register: 'soprano', articulations: ['ethereal', 'folk'] },
    { gm: 76, name: 'Blown Bottle', family: 'pipe', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'soprano', articulations: ['hollow', 'airy'] },
    { gm: 77, name: 'Shakuhachi', family: 'pipe', disc: 'S', rsi: 'imaginary', trauma: [0.5, 0.9], entropy: [0.1, 0.4], darkTriad: 0.6, register: 'tenor', articulations: ['meditative', 'breathy'] },
    { gm: 78, name: 'Whistle', family: 'pipe', disc: 'I', rsi: 'imaginary', trauma: [0.1, 0.4], entropy: [0.3, 0.6], darkTriad: 0.2, register: 'soprano', articulations: ['folk', 'bright'] },
    { gm: 79, name: 'Ocarina', family: 'pipe', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.1, 0.4], darkTriad: 0.4, register: 'soprano', articulations: ['pure', 'folk'] },

    // Synth Lead (80-87)
    { gm: 80, name: 'Lead 1 (square)', family: 'synth_lead', disc: 'D', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.5, 0.8], darkTriad: 0.4, register: 'soprano', articulations: ['retro', 'bright'] },
    { gm: 81, name: 'Lead 2 (sawtooth)', family: 'synth_lead', disc: 'D', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'soprano', articulations: ['aggressive', 'bright'] },
    { gm: 82, name: 'Lead 3 (calliope)', family: 'synth_lead', disc: 'I', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.4, 0.7], darkTriad: 0.3, register: 'soprano', articulations: ['carnival', 'playful'] },
    { gm: 83, name: 'Lead 4 (chiff)', family: 'synth_lead', disc: 'I', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.4, 0.7], darkTriad: 0.4, register: 'soprano', articulations: ['breathy', 'light'] },
    { gm: 84, name: 'Lead 5 (charang)', family: 'synth_lead', disc: 'D', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'soprano', articulations: ['distorted', 'aggressive'] },
    { gm: 85, name: 'Lead 6 (voice)', family: 'synth_lead', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'soprano', articulations: ['vocal', 'ethereal'] },
    { gm: 86, name: 'Lead 7 (fifths)', family: 'synth_lead', disc: 'S', rsi: 'symbolic', trauma: [0.3, 0.6], entropy: [0.4, 0.7], darkTriad: 0.4, register: 'wide', articulations: ['hollow', 'power'] },
    { gm: 87, name: 'Lead 8 (bass + lead)', family: 'synth_lead', disc: 'D', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'wide', articulations: ['thick', 'powerful'] },

    // Synth Pad (88-95)
    { gm: 88, name: 'Pad 1 (new age)', family: 'synth_pad', disc: 'S', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.1, 0.4], darkTriad: 0.3, register: 'wide', articulations: ['soft', 'warm'] },
    { gm: 89, name: 'Pad 2 (warm)', family: 'synth_pad', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.2, 0.5], darkTriad: 0.4, register: 'wide', articulations: ['analog', 'lush'] },
    { gm: 90, name: 'Pad 3 (polysynth)', family: 'synth_pad', disc: 'I', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.4, 0.7], darkTriad: 0.4, register: 'wide', articulations: ['shimmering', 'bright'] },
    { gm: 91, name: 'Pad 4 (choir)', family: 'synth_pad', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.8], entropy: [0.2, 0.5], darkTriad: 0.5, register: 'wide', articulations: ['vocal', 'ethereal'] },
    { gm: 92, name: 'Pad 5 (bowed)', family: 'synth_pad', disc: 'S', rsi: 'symbolic', trauma: [0.5, 0.8], entropy: [0.2, 0.5], darkTriad: 0.6, register: 'wide', articulations: ['string-like', 'slow'] },
    { gm: 93, name: 'Pad 6 (metallic)', family: 'synth_pad', disc: 'D', rsi: 'imaginary', trauma: [0.5, 0.8], entropy: [0.4, 0.7], darkTriad: 0.6, register: 'wide', articulations: ['cold', 'industrial'] },
    { gm: 94, name: 'Pad 7 (halo)', family: 'synth_pad', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.1, 0.4], darkTriad: 0.4, register: 'wide', articulations: ['angelic', 'soft'] },
    { gm: 95, name: 'Pad 8 (sweep)', family: 'synth_pad', disc: 'I', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'wide', articulations: ['evolving', 'dramatic'] },

    // Synth Effects (96-103)
    { gm: 96, name: 'FX 1 (rain)', family: 'synth_effects', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'wide', articulations: ['atmospheric'] },
    { gm: 97, name: 'FX 2 (soundtrack)', family: 'synth_effects', disc: 'S', rsi: 'imaginary', trauma: [0.5, 0.8], entropy: [0.4, 0.7], darkTriad: 0.6, register: 'wide', articulations: ['cinematic'] },
    { gm: 98, name: 'FX 3 (crystal)', family: 'synth_effects', disc: 'I', rsi: 'imaginary', trauma: [0.2, 0.5], entropy: [0.2, 0.5], darkTriad: 0.3, register: 'soprano', articulations: ['sparkling'] },
    { gm: 99, name: 'FX 4 (atmosphere)', family: 'synth_effects', disc: 'S', rsi: 'imaginary', trauma: [0.5, 0.9], entropy: [0.3, 0.6], darkTriad: 0.6, register: 'wide', articulations: ['dark', 'ambient'] },
    { gm: 100, name: 'FX 5 (brightness)', family: 'synth_effects', disc: 'I', rsi: 'imaginary', trauma: [0.1, 0.4], entropy: [0.3, 0.6], darkTriad: 0.2, register: 'soprano', articulations: ['shimmering'] },
    { gm: 101, name: 'FX 6 (goblins)', family: 'synth_effects', disc: 'D', rsi: 'imaginary', trauma: [0.6, 0.9], entropy: [0.5, 0.8], darkTriad: 0.7, register: 'wide', articulations: ['creepy', 'unsettling'] },
    { gm: 102, name: 'FX 7 (echoes)', family: 'synth_effects', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.4, 0.7], darkTriad: 0.5, register: 'wide', articulations: ['spacious'] },
    { gm: 103, name: 'FX 8 (sci-fi)', family: 'synth_effects', disc: 'D', rsi: 'imaginary', trauma: [0.5, 0.8], entropy: [0.6, 0.9], darkTriad: 0.6, register: 'wide', articulations: ['futuristic'] },

    // Ethnic (104-111)
    { gm: 104, name: 'Sitar', family: 'ethnic', disc: 'S', rsi: 'imaginary', trauma: [0.4, 0.7], entropy: [0.3, 0.6], darkTriad: 0.5, register: 'wide', articulations: ['drone', 'ornamental'] },
    { gm: 105, name: 'Banjo', family: 'ethnic', disc: 'I', rsi: 'real', trauma: [0.1, 0.4], entropy: [0.4, 0.7], darkTriad: 0.2, register: 'alto', articulations: ['plucked', 'bright'] },
    { gm: 106, name: 'Shamisen', family: 'ethnic', disc: 'D', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.4, 0.7], darkTriad: 0.5, register: 'alto', articulations: ['percussive', 'sharp'] },
    { gm: 107, name: 'Koto', family: 'ethnic', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.2, 0.5], darkTriad: 0.4, register: 'alto', articulations: ['glissando', 'delicate'] },
    { gm: 108, name: 'Kalimba', family: 'ethnic', disc: 'I', rsi: 'imaginary', trauma: [0.1, 0.4], entropy: [0.2, 0.5], darkTriad: 0.2, register: 'soprano', articulations: ['bell-like', 'gentle'] },
    { gm: 109, name: 'Bagpipe', family: 'ethnic', disc: 'D', rsi: 'real', trauma: [0.5, 0.8], entropy: [0.3, 0.6], darkTriad: 0.6, register: 'wide', articulations: ['drone', 'powerful'] },
    { gm: 110, name: 'Fiddle', family: 'ethnic', disc: 'I', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.4, 0.7], darkTriad: 0.3, register: 'soprano', articulations: ['folk', 'lively'] },
    { gm: 111, name: 'Shanai', family: 'ethnic', disc: 'D', rsi: 'imaginary', trauma: [0.5, 0.8], entropy: [0.3, 0.6], darkTriad: 0.6, register: 'soprano', articulations: ['nasal', 'exotic'] },

    // Percussive (112-119)
    { gm: 112, name: 'Tinkle Bell', family: 'percussive', disc: 'I', rsi: 'imaginary', trauma: [0.1, 0.4], entropy: [0.3, 0.6], darkTriad: 0.2, register: 'soprano', articulations: ['delicate'] },
    { gm: 113, name: 'Agogo', family: 'percussive', disc: 'D', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.5, 0.8], darkTriad: 0.3, register: 'soprano', articulations: ['latin'] },
    { gm: 114, name: 'Steel Drums', family: 'percussive', disc: 'I', rsi: 'real', trauma: [0.1, 0.4], entropy: [0.5, 0.8], darkTriad: 0.2, register: 'alto', articulations: ['tropical', 'bright'] },
    { gm: 115, name: 'Woodblock', family: 'percussive', disc: 'D', rsi: 'real', trauma: [0.3, 0.6], entropy: [0.5, 0.8], darkTriad: 0.4, register: 'soprano', articulations: ['rhythmic'] },
    { gm: 116, name: 'Taiko Drum', family: 'percussive', disc: 'D', rsi: 'real', trauma: [0.6, 1.0], entropy: [0.5, 0.9], darkTriad: 0.8, register: 'bass', articulations: ['powerful', 'dramatic'] },
    { gm: 117, name: 'Melodic Tom', family: 'percussive', disc: 'D', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.5, 0.8], darkTriad: 0.5, register: 'tenor', articulations: ['tribal'] },
    { gm: 118, name: 'Synth Drum', family: 'percussive', disc: 'D', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.6, 0.9], darkTriad: 0.4, register: 'wide', articulations: ['electronic'] },
    { gm: 119, name: 'Reverse Cymbal', family: 'percussive', disc: 'D', rsi: 'imaginary', trauma: [0.5, 0.8], entropy: [0.5, 0.8], darkTriad: 0.6, register: 'soprano', articulations: ['transition', 'build'] },

    // Sound Effects (120-127)
    { gm: 120, name: 'Guitar Fret Noise', family: 'sound_effects', disc: 'S', rsi: 'real', trauma: [0.2, 0.5], entropy: [0.3, 0.6], darkTriad: 0.3, register: 'soprano', articulations: ['texture'] },
    { gm: 121, name: 'Breath Noise', family: 'sound_effects', disc: 'S', rsi: 'real', trauma: [0.4, 0.7], entropy: [0.2, 0.5], darkTriad: 0.4, register: 'wide', articulations: ['human', 'intimate'] },
    { gm: 122, name: 'Seashore', family: 'sound_effects', disc: 'S', rsi: 'imaginary', trauma: [0.3, 0.6], entropy: [0.1, 0.3], darkTriad: 0.4, register: 'wide', articulations: ['ambient', 'nature'] },
    { gm: 123, name: 'Bird Tweet', family: 'sound_effects', disc: 'I', rsi: 'imaginary', trauma: [0.1, 0.4], entropy: [0.3, 0.6], darkTriad: 0.2, register: 'soprano', articulations: ['nature'] },
    { gm: 124, name: 'Telephone Ring', family: 'sound_effects', disc: 'D', rsi: 'real', trauma: [0.3, 0.6], entropy: [0.6, 0.9], darkTriad: 0.4, register: 'soprano', articulations: ['industrial'] },
    { gm: 125, name: 'Helicopter', family: 'sound_effects', disc: 'D', rsi: 'real', trauma: [0.5, 0.8], entropy: [0.7, 1.0], darkTriad: 0.6, register: 'wide', articulations: ['industrial', 'dramatic'] },
    { gm: 126, name: 'Applause', family: 'sound_effects', disc: 'I', rsi: 'real', trauma: [0.1, 0.4], entropy: [0.5, 0.8], darkTriad: 0.2, register: 'wide', articulations: ['crowd'] },
    { gm: 127, name: 'Gunshot', family: 'sound_effects', disc: 'D', rsi: 'real', trauma: [0.7, 1.0], entropy: [0.8, 1.0], darkTriad: 0.9, register: 'wide', articulations: ['impact', 'dramatic'] },
] as const;

// Genre presets for filtering instruments
export const GENRE_PRESETS = {
    orchestral: {
        name: 'Full Orchestra',
        families: ['strings', 'brass', 'reed', 'pipe', 'chromatic_percussion'],
        gmNumbers: [40, 41, 42, 43, 47, 56, 57, 58, 60, 68, 70, 71, 73],
        maxSimultaneous: 12,
    },
    jazz: {
        name: 'Jazz Ensemble',
        families: ['piano', 'bass', 'reed', 'brass'],
        gmNumbers: [0, 32, 33, 56, 59, 64, 65, 66, 67, 71, 11],
        maxSimultaneous: 6,
    },
    rock: {
        name: 'Rock Band',
        families: ['guitar', 'bass', 'organ', 'percussive'],
        gmNumbers: [25, 27, 29, 30, 33, 34, 18, 38],
        maxSimultaneous: 5,
    },
    electronic: {
        name: 'Electronic',
        families: ['synth_lead', 'synth_pad', 'synth_effects', 'bass'],
        gmNumbers: [38, 39, 80, 81, 88, 89, 90, 95, 103, 118],
        maxSimultaneous: 8,
    },
    cinematic: {
        name: 'Film Score',
        families: ['strings', 'brass', 'ensemble', 'synth_pad', 'percussive'],
        gmNumbers: [40, 42, 44, 47, 48, 52, 55, 60, 91, 92, 116],
        maxSimultaneous: 16,
    },
    ambient: {
        name: 'Ambient/Atmospheric',
        families: ['synth_pad', 'synth_effects', 'pipe', 'ethnic'],
        gmNumbers: [46, 75, 77, 88, 89, 91, 94, 96, 98, 99, 104, 107],
        maxSimultaneous: 6,
    },
    chamber: {
        name: 'Chamber Ensemble',
        families: ['strings', 'pipe', 'reed'],
        gmNumbers: [40, 41, 42, 43, 68, 71, 73, 0],
        maxSimultaneous: 6,
    },
    solo: {
        name: 'Solo Instrument',
        families: ['piano', 'strings', 'guitar'],
        gmNumbers: [0, 24, 40, 42, 73],
        maxSimultaneous: 1,
    },
} as const;

export type GMInstrument = typeof GM_INSTRUMENTS[number];
export type InstrumentFamily = keyof typeof INSTRUMENT_FAMILIES;
export type GenrePreset = keyof typeof GENRE_PRESETS;

/**
 * Select instruments matching a psychometric profile
 */
function selectForProfile(params: {
    trauma?: number;
    entropy?: number;
    disc?: 'D' | 'I' | 'S' | 'C';
    rsi?: 'real' | 'symbolic' | 'imaginary';
    genre?: GenrePreset;
    count?: number;
}): GMInstrument[] {
    const { trauma = 0.5, entropy = 0.5, disc, rsi, genre, count = 6 } = params;

    const genrePreset = genre ? GENRE_PRESETS[genre] : null;
    const candidates: { score: number; instrument: GMInstrument }[] = [];

    for (const inst of GM_INSTRUMENTS) {
        // Filter by genre if specified
        if (genrePreset && !genrePreset.gmNumbers.includes(inst.gm)) {
            continue;
        }

        let score = 0;

        // Trauma match
        if (trauma >= inst.trauma[0] && trauma <= inst.trauma[1]) {
            score += 1.0;
        }

        // Entropy match
        if (entropy >= inst.entropy[0] && entropy <= inst.entropy[1]) {
            score += 1.0;
        }

        // RSI match
        if (rsi && inst.rsi === rsi) {
            score += 0.5;
        }

        // DISC match
        if (disc && inst.disc === disc) {
            score += 0.5;
        }

        candidates.push({ score, instrument: inst });
    }

    // Sort by score, return top
    candidates.sort((a, b) => b.score - a.score);
    return candidates.slice(0, count).map(c => c.instrument);
}

/**
 * GET /api/instruments
 * 
 * Query params:
 * - family: Filter by instrument family
 * - genre: Filter by genre preset
 * - disc: Filter by DISC affinity (D, I, S, C)
 * - rsi: Filter by RSI register (real, symbolic, imaginary)
 * - trauma: Target trauma level (0-1)
 * - entropy: Target entropy level (0-1)
 * - count: Number of results to return
 */
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        const family = searchParams.get('family') as InstrumentFamily | null;
        const genre = searchParams.get('genre') as GenrePreset | null;
        const disc = searchParams.get('disc') as 'D' | 'I' | 'S' | 'C' | null;
        const rsi = searchParams.get('rsi') as 'real' | 'symbolic' | 'imaginary' | null;
        const trauma = searchParams.get('trauma') ? parseFloat(searchParams.get('trauma')!) : undefined;
        const entropy = searchParams.get('entropy') ? parseFloat(searchParams.get('entropy')!) : undefined;
        const count = searchParams.get('count') ? parseInt(searchParams.get('count')!) : undefined;

        let results: readonly GMInstrument[] | GMInstrument[];

        // If psychometric-based selection
        if (trauma !== undefined || entropy !== undefined || disc || rsi) {
            results = selectForProfile({ trauma, entropy, disc, rsi, genre, count });
        } else {
            results = GM_INSTRUMENTS;

            // Filter by family
            if (family) {
                const familyData = INSTRUMENT_FAMILIES[family];
                if (familyData) {
                    results = results.filter(i => i.gm >= familyData.gmRange[0] && i.gm <= familyData.gmRange[1]);
                }
            }

            // Filter by genre
            if (genre) {
                const genrePreset = GENRE_PRESETS[genre];
                if (genrePreset) {
                    results = results.filter(i => genrePreset.gmNumbers.includes(i.gm));
                }
            }
        }

        return NextResponse.json({
            instruments: results,
            families: INSTRUMENT_FAMILIES,
            genres: GENRE_PRESETS,
            total: results.length,
            totalGM: 128,
        });

    } catch (error) {
        console.error('[/api/instruments] Error:', error);
        return NextResponse.json(
            { error: 'Failed to fetch instruments' },
            { status: 500 }
        );
    }
}
