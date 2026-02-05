'use client';

import { useCallback, useRef, useEffect, useMemo, useState } from 'react';
import * as Tone from 'tone';

// Musical constants
const NOTE_FREQUENCIES: { [key: string]: string } = {
    'C3': 'C3', 'D3': 'D3', 'E3': 'E3', 'F3': 'F3', 'G3': 'G3', 'A3': 'A3', 'B3': 'B3',
    'C4': 'C4', 'D4': 'D4', 'E4': 'E4', 'F4': 'F4', 'G4': 'G4', 'A4': 'A4', 'B4': 'B4',
    'C5': 'C5', 'D5': 'D5', 'E5': 'E5', 'F5': 'F5', 'G5': 'G5', 'A5': 'A5', 'B5': 'B5',
    'C6': 'C6', 'D6': 'D6', 'E6': 'E6'
};

// 7-Layer mapping to notes (Orchestral voicing)
const LAYER_NOTES = [
    ['C2', 'G2', 'C3'],      // L0 Catalog - Sub Bass
    ['E3', 'G3', 'B3'],      // L1 Equipment - Cello
    ['A3', 'C4', 'E4'],      // L2 SBOM - Viola
    ['F4', 'A4', 'C5'],      // L3 Threats - Clarinet
    ['G4', 'B4', 'D5'],      // L4 Psychology - Flute
    ['C5', 'E5', 'G5'],      // L5 Info Streams - Violins
    ['E5', 'G5', 'B5', 'D6'] // L6 Predictions - Ethereal Pad
];

interface MPNSynthesizerOptions {
    masterVolume?: number;
}

export class MPNSynthesizer {
    private isInitialized: boolean = false;

    // Instrument Samplers
    private samplers: Map<string, Tone.Sampler> = new Map();
    private isSamplesLoaded: boolean = false;
    get loaded() { return this.isSamplesLoaded; }

    // Fallback Synths (for when samples fail or are missing)
    private fallbackSynths: Map<string, Tone.PolySynth> = new Map();

    // Effects Chain
    private reverb: Tone.Reverb | null = null;
    private chorus: Tone.Chorus | null = null;
    private distortion: Tone.Distortion | null = null;
    private delay: Tone.PingPongDelay | null = null;
    private masterLimit: Tone.Limiter | null = null;

    // Synths for orchestra
    private stringsSynth: Tone.PolySynth | null = null;
    private brassSynth: Tone.PolySynth | null = null;
    private woodwindSynth: Tone.PolySynth | null = null;
    private keyboardSynth: Tone.PolySynth | null = null;
    private bassSynth: Tone.MembraneSynth | null = null;
    private padSynth: Tone.PolySynth | null = null;
    private noiseSynth: Tone.NoiseSynth | null = null;

    constructor(private options: MPNSynthesizerOptions = {}) {
        this.options = {
            masterVolume: -6, // Decibels
            ...options
        };
    }

    async initialize(): Promise<void> {
        if (this.isInitialized) return;

        try {
            await Tone.start();
            console.log('Using Tone.js Audio Context');

            // --- Spatial & Effects Chain ---

            // Orchestral Seating Plan (Panning)
            const stringsPan = new Tone.Panner(-0.6).toDestination(); // Left
            const brassPan = new Tone.Panner(0.5).toDestination();  // Right
            const woodwindPan = new Tone.Panner(-0.2).toDestination(); // Center-Left
            const percPan = new Tone.Panner(0).toDestination();     // Center
            const padPan = new Tone.Panner(0).toDestination();      // Stereo (via Reverb/Delay mostly)

            // Reverb (Concert Hall)
            this.reverb = new Tone.Reverb({
                decay: 3.5,
                wet: 0.3,
                preDelay: 0.05
            }).toDestination();

            // Connect Panners to Reverb for 'Room Sound'
            stringsPan.connect(this.reverb);
            brassPan.connect(this.reverb);
            woodwindPan.connect(this.reverb);
            percPan.connect(this.reverb);
            padPan.connect(this.reverb);

            this.chorus = new Tone.Chorus({
                frequency: 4,
                delayTime: 2.5,
                depth: 0.5,
                wet: 0.3
            }).connect(this.reverb);

            this.delay = new Tone.PingPongDelay({
                delayTime: "8n",
                feedback: 0.2,
                wet: 0.2
            }).connect(padPan);

            this.distortion = new Tone.Distortion({
                distortion: 0.4,
                wet: 0.1
            }).connect(brassPan);

            // --- LOAD VSCO-2-CE ORCHESTRAL SAMPLES ---
            // Real orchestral samples from VS Chamber Orchestra: Community Edition (CC0)
            console.log('[MPNSynthesizer] Loading VSCO-2-CE orchestral samples...');

            // Define instruments and their available sample pitches
            const vscoInstruments: Record<string, Record<string, string>> = {
                violin: { A2: 'A2.mp3', A3: 'A3.mp3', B2: 'B2.mp3', B4: 'B4.mp3', C4: 'C4.mp3', D3: 'D3.mp3', D5: 'D5.mp3', E4: 'E4.mp3', G2: 'G2.mp3' },
                viola: { A3: 'A3.mp3', B2: 'B2.mp3', B4: 'B4.mp3', C2: 'C2.mp3', C4: 'C4.mp3', D2: 'D2.mp3', D3: 'D3.mp3', E2: 'E2.mp3', E4: 'E4.mp3', F3: 'F3.mp3', G2: 'G2.mp3' },
                cello: { B1: 'B1.mp3', B3: 'B3.mp3', C1: 'C1.mp3', C3: 'C3.mp3', D2: 'D2.mp3', E1: 'E1.mp3', F2: 'F2.mp3', G1: 'G1.mp3' },
                contrabass: { A0: 'A0.mp3', A1: 'A1.mp3', C2: 'C2.mp3', E0: 'E0.mp3', E1: 'E1.mp3', G2: 'G2.mp3' },
                trumpet: { C3: 'C3.mp3', C5: 'C5.mp3', D4: 'D4.mp3', F2: 'F2.mp3', F4: 'F4.mp3' },
                trombone: { A1: 'A1.mp3', A2: 'A2.mp3', A3: 'A3.mp3', C3: 'C3.mp3', F1: 'F1.mp3', F2: 'F2.mp3', F3: 'F3.mp3' },
                french_horn: { A2: 'A2.mp3', A3: 'A3.mp3', D2: 'D2.mp3', D3: 'D3.mp3', F3: 'F3.mp3' },
                tuba: { A0: 'A0.mp3', A1: 'A1.mp3', D1: 'D1.mp3' },
                flute: { A3: 'A3.mp3', A4: 'A4.mp3', A5: 'A5.mp3', C3: 'C3.mp3', C4: 'C4.mp3', C5: 'C5.mp3', E3: 'E3.mp3', E4: 'E4.mp3', E5: 'E5.mp3', G3: 'G3.mp3', G4: 'G4.mp3' },
                bassoon: { A0: 'A0.mp3', A1: 'A1.mp3', A2: 'A2.mp3', A3: 'A3.mp3', C2: 'C2.mp3', C3: 'C3.mp3', D1: 'D1.mp3', D2: 'D2.mp3', E2: 'E2.mp3', F1: 'F1.mp3' },
                harp: { A2: 'A2.mp3', A4: 'A4.mp3', A6: 'A6.mp3', B1: 'B1.mp3', B3: 'B3.mp3', B5: 'B5.mp3', C3: 'C3.mp3', C5: 'C5.mp3', D2: 'D2.mp3', D4: 'D4.mp3' },
                timpani: { D2: 'D2.mp3', F2: 'F2.mp3', A2: 'A2.mp3', C3: 'C3.mp3', E3: 'E3.mp3' },
                piano: { A2: 'A2.mp3', A3: 'A3.mp3', A4: 'A4.mp3', A5: 'A5.mp3', C3: 'C3.mp3', C4: 'C4.mp3', C5: 'C5.mp3', C6: 'C6.mp3' }
            };

            // Load all instrument samples in parallel
            const loadPromises = Object.entries(vscoInstruments).map(([instrument, urls]) => {
                return new Promise<void>((resolve) => {
                    const sampler = new Tone.Sampler({
                        urls: urls,
                        baseUrl: `/audio/samples/${instrument}/`,
                        onload: () => {
                            console.log(`[MPNSynthesizer] ✓ Loaded ${instrument} (${Object.keys(urls).length} samples)`);
                            resolve();
                        },
                        onerror: (e) => {
                            console.warn(`[MPNSynthesizer] ✗ Failed to load ${instrument}:`, e);
                            resolve();
                        }
                    });

                    // Route to appropriate panner based on instrument family
                    if (['violin', 'viola', 'cello', 'contrabass'].includes(instrument)) {
                        sampler.connect(stringsPan);
                    } else if (['trumpet', 'trombone', 'french_horn', 'tuba'].includes(instrument)) {
                        sampler.connect(brassPan);
                    } else if (['flute', 'bassoon'].includes(instrument)) {
                        sampler.connect(woodwindPan);
                    } else if (['timpani'].includes(instrument)) {
                        sampler.connect(percPan);
                    } else {
                        sampler.connect(padPan);
                    }

                    sampler.volume.value = -6; // Normalize volume
                    this.samplers.set(instrument, sampler);
                });
            });

            // Also load Salamander Grand Piano from CDN as enhancement for piano
            const salamanderPromise = new Promise<void>((resolve) => {
                const salamanderPiano = new Tone.Sampler({
                    urls: {
                        A0: "A0.mp3", C1: "C1.mp3", "D#1": "Ds1.mp3", "F#1": "Fs1.mp3", A1: "A1.mp3",
                        C2: "C2.mp3", "D#2": "Ds2.mp3", "F#2": "Fs2.mp3", A2: "A2.mp3",
                        C3: "C3.mp3", "D#3": "Ds3.mp3", "F#3": "Fs3.mp3", A3: "A3.mp3",
                        C4: "C4.mp3", "D#4": "Ds4.mp3", "F#4": "Fs4.mp3", A4: "A4.mp3",
                        C5: "C5.mp3", "D#5": "Ds5.mp3", "F#5": "Fs5.mp3", A5: "A5.mp3",
                        C6: "C6.mp3", "D#6": "Ds6.mp3", "F#6": "Fs6.mp3", A6: "A6.mp3",
                        C7: "C7.mp3", "D#7": "Ds7.mp3", "F#7": "Fs7.mp3", A7: "A7.mp3", C8: "C8.mp3"
                    },
                    baseUrl: "https://tonejs.github.io/audio/salamander/",
                    onload: () => {
                        console.log('[MPNSynthesizer] ✓ Loaded Salamander Piano (CDN)');
                        this.samplers.set('salamander_piano', salamanderPiano);
                        resolve();
                    },
                    onerror: () => resolve()
                }).connect(padPan);
                salamanderPiano.volume.value = -6;
            });

            // Wait for all samples with timeout
            await Promise.race([
                Promise.all([...loadPromises, salamanderPromise]),
                new Promise(r => setTimeout(r, 15000)) // 15s timeout
            ]);

            // --- Create fallback synths for unloaded instruments ---
            const stringsSynth = new Tone.PolySynth(Tone.FMSynth, {
                harmonicity: 3.5,
                modulationIndex: 10,
                oscillator: { type: "sawtooth" },
                envelope: { attack: 0.3, decay: 0.5, sustain: 0.7, release: 1.2 },
                modulation: { type: "sine" },
                modulationEnvelope: { attack: 0.2, decay: 0.5, sustain: 0.5, release: 1.0 }
            }).connect(stringsPan);
            stringsSynth.volume.value = -8;
            this.fallbackSynths.set('strings', stringsSynth as unknown as Tone.PolySynth);

            const brassSynth = new Tone.PolySynth(Tone.MonoSynth, {
                oscillator: { type: "sawtooth" },
                filter: { Q: 3, type: "lowpass", rolloff: -24 },
                envelope: { attack: 0.08, decay: 0.3, sustain: 0.6, release: 0.8 },
                filterEnvelope: { attack: 0.06, decay: 0.3, sustain: 0.5, release: 0.8, baseFrequency: 300, octaves: 3.5 }
            }).connect(brassPan);
            brassSynth.volume.value = -6;
            this.fallbackSynths.set('brass', brassSynth as unknown as Tone.PolySynth);

            const woodwindSynth = new Tone.PolySynth(Tone.AMSynth, {
                harmonicity: 2.0,
                oscillator: { type: "triangle" },
                envelope: { attack: 0.15, decay: 0.3, sustain: 0.75, release: 0.5 },
                modulation: { type: "sine" },
                modulationEnvelope: { attack: 0.1, decay: 0.4, sustain: 0.3, release: 0.5 }
            }).connect(woodwindPan);
            woodwindSynth.volume.value = -10;
            this.fallbackSynths.set('woodwind', woodwindSynth as unknown as Tone.PolySynth);

            const defaultSynth = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: "sine" },
                envelope: { attack: 0.1, decay: 0.3, sustain: 0.5, release: 1.0 }
            }).connect(padPan);
            defaultSynth.volume.value = -10;
            this.fallbackSynths.set('default', defaultSynth);

            this.isSamplesLoaded = true;
            console.log(`[MPNSynthesizer] ✓ Initialization complete. Loaded ${this.samplers.size} instrument samplers.`);


            this.masterLimit = new Tone.Limiter(-2).toDestination();

            // --- Instruments (High Fidelity) ---

            // 1. Strings (Bowed String Physical Model approx via FM)
            this.stringsSynth = new Tone.PolySynth(Tone.FMSynth, {
                harmonicity: 3.01,
                modulationIndex: 12,
                oscillator: { type: "sawtooth" },
                envelope: { attack: 0.5, decay: 1, sustain: 0.8, release: 1.2 },
                modulation: { type: "sine" },
                modulationEnvelope: { attack: 0.15, decay: 0.5, sustain: 0.5, release: 1.5 }
            }).connect(stringsPan);
            this.stringsSynth.volume.value = -10;

            // 2. Brass (Bright Sawtooth w/ Filter)
            this.brassSynth = new Tone.PolySynth(Tone.MonoSynth, {
                oscillator: { type: "sawtooth" },
                filter: { Q: 2, type: "lowpass", rolloff: -24 },
                envelope: { attack: 0.05, decay: 0.2, sustain: 0.6, release: 1 },
                filterEnvelope: { attack: 0.05, decay: 0.2, sustain: 0.6, release: 1, baseFrequency: 200, octaves: 4 }
            }).connect(this.distortion);
            this.brassSynth.volume.value = -8;

            // 3. Woodwinds (Pulse/Triangle Mix via AM)
            this.woodwindSynth = new Tone.PolySynth(Tone.AMSynth, {
                harmonicity: 2.5,
                oscillator: { type: "triangle" },
                envelope: { attack: 0.1, decay: 0.3, sustain: 0.8, release: 0.5 },
                modulation: { type: "square" },
                modulationEnvelope: { attack: 0.1, decay: 0.5, sustain: 0.2, release: 0.5 }
            }).connect(woodwindPan);
            this.woodwindSynth.volume.value = -12;

            // 4. Keyboard/Percussion (FM for Bell/Piano tones)
            this.keyboardSynth = new Tone.PolySynth(Tone.FMSynth, {
                harmonicity: 1,
                modulationIndex: 10,
                detune: 0,
                oscillator: { type: "sine" },
                envelope: { attack: 0.01, decay: 0.5, sustain: 0.1, release: 1.2 },
                modulation: { type: "square" },
                modulationEnvelope: { attack: 0.01, decay: 0.5, sustain: 0.1, release: 0.1 }
            }).connect(percPan);
            this.keyboardSynth.volume.value = -10;

            // 5. Deep Bass (L0-L1)
            this.bassSynth = new Tone.MembraneSynth({
                pitchDecay: 0.05,
                octaves: 4,
                oscillator: { type: "sine" },
                envelope: { attack: 0.01, decay: 0.4, sustain: 0.01, release: 1.4 }
            }).connect(percPan);
            this.bassSynth.volume.value = -6;

            // 6. Ethereal Pad (L6)
            this.padSynth = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: "fatcustom", partials: [0.2, 1, 0, 0.5, 0.1], spread: 40, count: 3 },
                envelope: { attack: 2, decay: 1, sustain: 0.9, release: 3 }
            }).connect(padPan);
            this.padSynth.volume.value = -15;

            // 7. White Noise (Entropy)
            this.noiseSynth = new Tone.NoiseSynth({
                noise: { type: 'pink' },
                envelope: { attack: 0.5, decay: 2, sustain: 0, release: 2 }
            }).connect(this.reverb);
            this.noiseSynth.volume.value = -30;

            this.isInitialized = true;

            // Set initial volumes
            Tone.Destination.volume.value = this.options.masterVolume || -6;

        } catch (error) {
            console.error('Failed to initialize Tone.js:', error);
        }
    }

    /**
     * Play the Orchestral Manifold based on parameters
     */
    triggerOrchestra(
        trauma: number,
        entropy: number,
        focusLayer: number = -1
    ): void {
        if (!this.isInitialized) return;

        // 1. Affect Effects Parameters
        if (this.distortion && this.chorus && this.reverb) {
            this.distortion.distortion = Math.max(0, (trauma - 0.7) * 2);
            this.distortion.wet.value = Math.max(0, (trauma - 0.7));
            this.chorus.frequency.value = 2 + entropy * 10;
            this.reverb.wet.value = 0.3 + entropy * 0.4;
        }

        const now = Tone.now();

        // 2. Select Chord Voicing based on Layer & Trauma
        let notes: string[] = [];
        const layerIdx = focusLayer === -1 ? 4 : focusLayer;
        const baseNotes = LAYER_NOTES[Math.min(layerIdx, 6)];

        baseNotes.forEach(note => {
            if (trauma > 0.8) {
                notes.push(note);
                const freq = Tone.Frequency(note).transpose(6).toNote();
                notes.push(freq); // Tritone
            } else if (trauma > 0.5) {
                notes.push(note);
            } else {
                notes.push(note);
            }
        });

        // 3. Trigger Instruments
        const duration = 2.0;
        if (notes.length > 0) {
            // Bass
            (this.samplers.get('contrabass') || this.samplers.get('cello'))?.triggerAttackRelease(notes[0], duration, now);

            // Strings (Chord)
            const strings = this.samplers.get('violin') || this.samplers.get('viola');
            strings?.triggerAttackRelease(notes.slice(1), duration, now);

            // Woodwinds (Color)
            if (entropy > 0.6) {
                const winds = this.samplers.get('flute') || this.samplers.get('clarinet');
                winds?.triggerAttackRelease(notes.slice(2), duration, now + 0.1);
            }

            // Brass (Power)
            if (trauma > 0.5) {
                const brass = this.samplers.get('trumpet') || this.samplers.get('trombone');
                brass?.triggerAttackRelease(notes.slice(0, 3), duration, now + 0.05);
            }

            // Pad (Atmosphere) - using Piano with high reverb/delay as 'pad' surrogate or fallback synth
            const pad = this.fallbackSynths.get('default');
            pad?.triggerAttackRelease(notes.slice(1), duration * 1.5, now);
        }

        // Noise burst
        if (entropy > 0.6 && this.noiseSynth) {
            this.noiseSynth.triggerAttackRelease(duration, now);
            this.noiseSynth.volume.value = -30 + (entropy * 10);
        }
    }

    /**
     * Play specific Staves from the Conductor Score
     */
    playStaves(staves: any[], tempo: number): void {
        if (!this.isInitialized) {
            console.warn('[MPNSynthesizer] Not initialized, cannot play staves');
            return;
        }
        const now = Tone.now();
        const beatDuration = 60 / tempo;

        console.log(`[MPNSynthesizer] Playing ${staves.length} staves @ ${tempo} BPM`);

        staves.forEach(stave => {
            let instrumentName = stave.instrument || stave.instrumentFamily || 'piano';
            const originalName = instrumentName;
            // Normalize
            instrumentName = instrumentName.toLowerCase().replace(/ /g, "_");

            // Complete instrument mapping to VSCO sampler names
            const INSTRUMENT_MAP: Record<string, string> = {
                // Strings
                'violin': 'violin', 'violins': 'violin', 'vln': 'violin',
                'viola': 'viola', 'violas': 'viola', 'vla': 'viola',
                'cello': 'cello', 'cellos': 'cello', 'violoncello': 'cello', 'vc': 'cello',
                'contrabass': 'contrabass', 'bass': 'contrabass', 'double_bass': 'contrabass',
                'basses': 'contrabass', 'db': 'contrabass', 'cb': 'contrabass',
                'strings': 'violin', 'string': 'violin',

                // Brass
                'trumpet': 'trumpet', 'trumpets': 'trumpet', 'tpt': 'trumpet',
                'trombone': 'trombone', 'trombones': 'trombone', 'tbn': 'trombone',
                'french_horn': 'french_horn', 'horn': 'french_horn', 'horns': 'french_horn', 'hn': 'french_horn',
                'tuba': 'tuba', 'tubas': 'tuba',
                'brass': 'french_horn',

                // Woodwinds
                'flute': 'flute', 'flutes': 'flute', 'fl': 'flute',
                'clarinet': 'bassoon', 'clarinets': 'bassoon', 'cl': 'bassoon', // Use bassoon as fallback (no clarinet samples)
                'oboe': 'bassoon', 'oboes': 'bassoon', 'ob': 'bassoon', // Use bassoon as fallback
                'bassoon': 'bassoon', 'bassoons': 'bassoon', 'bsn': 'bassoon',
                'woodwind': 'flute', 'woodwinds': 'flute',

                // Keys/Plucked
                'piano': 'piano', 'pianoforte': 'piano', 'pno': 'piano',
                'harp': 'harp', 'harps': 'harp',
                'keyboard': 'piano', 'keys': 'piano',

                // Percussion
                'timpani': 'timpani', 'timp': 'timpani',
                'percussion': 'timpani', 'perc': 'timpani'
            };

            // Resolve instrument to sampler
            let resolvedInstrument = INSTRUMENT_MAP[instrumentName] || instrumentName;
            let sampler = this.samplers.get(resolvedInstrument);

            // Determine fallback family
            let familyKey = 'default';
            if (['violin', 'viola', 'cello', 'contrabass'].includes(resolvedInstrument)) {
                familyKey = 'strings';
            } else if (['trumpet', 'trombone', 'french_horn', 'tuba'].includes(resolvedInstrument)) {
                familyKey = 'brass';
            } else if (['flute', 'bassoon'].includes(resolvedInstrument)) {
                familyKey = 'woodwind';
            } else if (['piano', 'harp'].includes(resolvedInstrument)) {
                familyKey = 'piano';
            }

            // Select synth: prefer sampler if loaded, else use family-specific fallback
            let activeSynth: Tone.Sampler | Tone.PolySynth | null = null;
            let synthType = 'SYNTH';

            if (sampler && sampler instanceof Tone.Sampler && sampler.loaded) {
                activeSynth = sampler;
                synthType = 'SAMPLER';
            } else {
                // Use family-specific fallback synth
                activeSynth = this.fallbackSynths.get(familyKey) || this.fallbackSynths.get('default') || null;
                synthType = `SYNTH_${familyKey.toUpperCase()}`;
            }

            console.log(`[MPNSynthesizer] ${stave.actorName || 'Actor'}: ${originalName} → ${resolvedInstrument} [${synthType}] (notes: ${stave.notes?.length || 0})`);


            if (stave.notes && stave.notes.length > 0 && activeSynth) {
                stave.notes.forEach((note: any) => {
                    if (activeSynth) {
                        const time = now + (note.startBeat * beatDuration);

                        const duration = note.duration * beatDuration;
                        const velocity = Math.min(1, Math.max(0.1, note.velocity / 127));


                        try {
                            activeSynth.triggerAttackRelease(
                                note.pitch,
                                duration,
                                time,
                                velocity
                            );
                        } catch (e) {
                            console.warn(`[MPNSynthesizer] Failed to note`, e);
                        }
                    }
                });
            }
        });
    }

    setVolume(volume: number): void {
        const db = volume > 0 ? 20 * Math.log10(volume) : -Infinity;
        Tone.Destination.volume.rampTo(Math.max(-60, db), 0.1);
    }

    playCrisisAlert(): void {
        const brass = this.samplers.get('trumpet') || this.fallbackSynths.get('default');
        if (!brass) return;

        const now = Tone.now();
        brass.triggerAttackRelease(["C5", "F#5"], 0.5, now);
        brass.triggerAttackRelease(["C5", "F#5"], 0.5, now + 0.3);
        brass.triggerAttackRelease(["C5", "F#5"], 0.5, now + 0.6);
    }

    /**
     * Trigger AI-generated ambient layer based on psychometric parameters
     * Fetches from ElevenLabs /v1/sound-generation via API route
     * 
     * @param trauma - Trauma level (0-1)
     * @param entropy - Entropy level (0-1)
     * @param rsi - RSI (Real/Symbolic/Imaginary) dimensions
     */
    async triggerPsychometricAmbient(
        trauma: number,
        entropy: number,
        rsi: { real: number; symbolic: number; imaginary: number }
    ): Promise<void> {
        if (!this.isInitialized) {
            console.warn('[MPNSynthesizer] Not initialized, cannot trigger ambient');
            return;
        }

        console.log(`[MPNSynthesizer] Generating psychometric ambient: trauma=${trauma.toFixed(2)}, entropy=${entropy.toFixed(2)}`);

        try {
            const response = await fetch('/api/sound-effects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    psychometric: { trauma, entropy, rsi }
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`SFX API error: ${response.status} - ${errorText}`);
            }

            const audioBuffer = await response.arrayBuffer();
            console.log(`[MPNSynthesizer] Received ambient audio: ${audioBuffer.byteLength} bytes`);

            // Play at lower volume as ambient layer
            await this.playAudioBuffer(audioBuffer, -12);
        } catch (error) {
            console.warn('[MPNSynthesizer] Ambient generation failed, using synthesized fallback', error);
            // Fall back to synthesized ambient pad
            this.triggerSynthesizedAmbient(trauma, entropy);
        }
    }

    /**
     * Fallback synthesized ambient when ElevenLabs is unavailable
     */
    private triggerSynthesizedAmbient(trauma: number, entropy: number): void {
        const pad = this.fallbackSynths.get('default');
        if (!pad) return;

        const now = Tone.now();
        const baseFreq = 220 - (trauma * 100); // Lower frequency for higher trauma
        const notes = [`${Math.round(baseFreq)}Hz`, `${Math.round(baseFreq * 1.5)}Hz`];

        pad.triggerAttackRelease(notes, 4 + entropy * 4, now);
    }


    /**
     * Play an external audio buffer (e.g., from AI generation)
     */
    async playAudioBuffer(arrayBuffer: ArrayBuffer, volume: number = 0): Promise<void> {
        if (!this.isInitialized) return;

        try {
            const context = Tone.getContext();
            const audioBuffer = await context.decodeAudioData(arrayBuffer);

            const player = new Tone.Player(audioBuffer).toDestination();
            player.volume.value = volume;
            player.start();

            // Dispose after playback
            player.onstop = () => {
                player.dispose();
            };
        } catch (e) {
            console.error('Failed to play AI audio buffer:', e);
        }
    }

    /**
     * Play a full score (used by audio exporter for offline rendering)
     * @param staves - Array of stave data with notes and instruments
     * @param tempo - Beats per minute
     * @param startTime - Optional start time offset (for offline rendering)
     */
    playScore(staves: any[], tempo: number, startTime: number = 0): void {
        if (!this.isInitialized) return;

        const secondsPerBeat = 60 / tempo;
        const beatsPerBar = 4;
        const barDuration = beatsPerBar * secondsPerBeat;

        staves.forEach((stave, staveIndex) => {
            if (!stave || !stave.notes) return;

            const instrument = this.samplers.get(stave.instrument?.toLowerCase()) ||
                this.fallbackSynths.get('default');

            if (!instrument) return;

            stave.notes.forEach((note: any, noteIndex: number) => {
                if (!note || !note.keys || note.keys.length === 0) return;

                const noteTime = startTime + (noteIndex * secondsPerBeat * 0.5);
                const duration = note.duration || '4n';
                const velocity = note.velocity || 0.7;

                // Convert VexFlow keys to standard note names
                const noteNames = note.keys.map((key: string) => {
                    const parts = key.split('/');
                    if (parts.length === 2) {
                        return parts[0].toUpperCase() + parts[1];
                    }
                    return key;
                });

                try {
                    if ('triggerAttackRelease' in instrument) {
                        (instrument as Tone.Sampler | Tone.PolySynth).triggerAttackRelease(
                            noteNames,
                            duration,
                            noteTime,
                            velocity
                        );
                    }
                } catch (e) {
                    // Ignore individual note errors
                }
            });
        });
    }

    stopAll(): void {
        this.samplers.forEach(s => s.releaseAll());
        this.fallbackSynths.forEach(s => s.releaseAll());
    }

    dispose(): void {
        this.stopAll();
        this.samplers.forEach(s => s.dispose());
        this.samplers.clear();
        this.fallbackSynths.forEach(s => s.dispose());
        this.fallbackSynths.clear();
        this.reverb?.dispose();
        this.chorus?.dispose();
        this.isInitialized = false;
    }
}

// React Hook
export function useMPNSynthesizer() {
    const synthRef = useRef<MPNSynthesizer | null>(null);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        synthRef.current = new MPNSynthesizer();
        return () => {
            synthRef.current?.dispose();
        };
    }, []);

    const initialize = useCallback(async () => {
        await synthRef.current?.initialize();
        setIsLoaded(!!synthRef.current?.loaded);
    }, []);

    const playFullOrchestra = useCallback((trauma: number, entropy: number, focusLayer: number = -1) => {
        // Debounce slightly to prevent click-spamming artifacts
        if (Tone.context.state === 'suspended') Tone.start();
        synthRef.current?.triggerOrchestra(trauma, entropy, focusLayer);
    }, []);

    const playScore = useCallback((staves: any[], tempo: number) => {
        if (Tone.context.state === 'suspended') Tone.start();
        synthRef.current?.playStaves(staves, tempo);
    }, []);

    const playCrisisAlert = useCallback(() => {
        synthRef.current?.playCrisisAlert();
    }, []);

    const setVolume = useCallback((volume: number) => {
        synthRef.current?.setVolume(volume);
    }, []);

    const stopAll = useCallback(() => {
        synthRef.current?.stopAll();
    }, []);

    return useMemo(() => ({
        initialize,
        playFullOrchestra,
        playScore,
        playCrisisAlert,
        setVolume,
        stopAll,
        isLoaded,
    }), [initialize, playFullOrchestra, playScore, playCrisisAlert, setVolume, stopAll, isLoaded]);
}

export default MPNSynthesizer;
