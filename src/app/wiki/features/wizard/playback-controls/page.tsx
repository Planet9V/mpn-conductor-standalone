'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Pause, SkipBack, SkipForward, Volume2, Zap, Cpu, Database, Music, Keyboard } from 'lucide-react';

/**
 * Wiki Page: Playback & Controls
 *
 * Complete guide to playback controls, keyboard shortcuts, Tone.js architecture,
 * and the 12-instrument audio sample system with synth fallback.
 * Updated: 2026-02-04
 */
export default function PlaybackControlsPage() {
    const keyboardShortcuts = [
        { key: 'Space', action: 'Play / Pause', description: 'Toggle playback state' },
        { key: '←', action: 'Previous Frame', description: 'Navigate to previous musical frame' },
        { key: '→', action: 'Next Frame', description: 'Navigate to next musical frame' },
        { key: 'R', action: 'Reset', description: 'Return to beginning, stop playback' },
        { key: 'E', action: 'Export', description: 'Open export dialog (MIDI/WAV/PDF)' },
        { key: 'M', action: 'Mute', description: 'Mute/unmute audio output' },
        { key: 'Home', action: 'Jump to Start', description: 'Go to first frame' },
        { key: 'End', action: 'Jump to End', description: 'Go to last frame' },
        { key: '+', action: 'Tempo Up', description: 'Increase playback tempo by 5 BPM' },
        { key: '-', action: 'Tempo Down', description: 'Decrease playback tempo by 5 BPM' },
        { key: 'S', action: 'Solo Mode', description: 'Toggle solo track playback' },
        { key: 'L', action: 'Loop', description: 'Enable/disable looping' }
    ];

    const audioSamples = [
        { instrument: 'Piano', file: 'piano.mp3', coverage: 'C2-C7 (5 octaves)', format: 'Multi-sampled' },
        { instrument: 'Violin', file: 'violin.mp3', coverage: 'G3-E6 (3 octaves)', format: 'Multi-sampled' },
        { instrument: 'Cello', file: 'cello.mp3', coverage: 'C2-C5 (3 octaves)', format: 'Multi-sampled' },
        { instrument: 'Flute', file: 'flute.mp3', coverage: 'C4-C7 (3 octaves)', format: 'Multi-sampled' },
        { instrument: 'Clarinet', file: 'clarinet.mp3', coverage: 'D3-A6 (3+ octaves)', format: 'Multi-sampled' },
        { instrument: 'Trumpet', file: 'trumpet.mp3', coverage: 'E3-C6 (2+ octaves)', format: 'Multi-sampled' },
        { instrument: 'French Horn', file: 'horn.mp3', coverage: 'B1-F5 (3+ octaves)', format: 'Multi-sampled' },
        { instrument: 'Trombone', file: 'trombone.mp3', coverage: 'E2-F5 (3 octaves)', format: 'Multi-sampled' },
        { instrument: 'Harp', file: 'harp.mp3', coverage: 'C2-G6 (4+ octaves)', format: 'Glissando samples' },
        { instrument: 'Timpani', file: 'timpani.mp3', coverage: 'D2-A3 (pitched)', format: 'Multi-sampled' },
        { instrument: 'Glockenspiel', file: 'glockenspiel.mp3', coverage: 'G5-C8 (2+ octaves)', format: 'Multi-sampled' },
        { instrument: 'Choir (Aahs)', file: 'choir.mp3', coverage: 'C3-C6 (3 octaves)', format: 'Ensemble blend' }
    ];

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki/features/wizard/instrument-assignment" className="text-blue-600 hover:underline">← Instrument Assignment</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/features/wizard" className="text-blue-600 hover:underline">
                    Back to Wizard Overview
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Play className="w-10 h-10 text-green-500" />
                Playback & Controls
            </h1>
            <p className="text-gray-600 mb-8">
                The MPN Conductor provides real-time playback with Tone.js audio engine, 12 high-quality
                instrument samples with synth fallback, and comprehensive keyboard shortcuts for
                efficient score navigation.
            </p>

            {/* Keyboard Shortcuts Reference */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Keyboard className="w-6 h-6 text-purple-500" />
                    Keyboard Shortcuts Reference
                </h2>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-3 text-left">Key</th>
                                <th className="px-4 py-3 text-left">Action</th>
                                <th className="px-4 py-3 text-left">Description</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {keyboardShortcuts.map((shortcut) => (
                                <tr key={shortcut.key} className="hover:bg-gray-50">
                                    <td className="px-4 py-3">
                                        <kbd className="px-3 py-1.5 bg-gray-200 border border-gray-300 rounded font-mono text-sm font-semibold">
                                            {shortcut.key}
                                        </kbd>
                                    </td>
                                    <td className="px-4 py-3 font-medium">{shortcut.action}</td>
                                    <td className="px-4 py-3 text-gray-600 text-sm">{shortcut.description}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h3 className="font-semibold text-blue-800 mb-2">Primary Control: Space Bar</h3>
                    <p className="text-sm text-blue-700">
                        The <kbd className="px-2 py-1 bg-white rounded border text-xs">Space</kbd> key is the
                        primary playback control. Press once to start, press again to pause. Audio synthesis
                        begins immediately upon pressing space, with Tone.js Transport managing timing.
                    </p>
                </div>
            </section>

            {/* Transport Controls */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Play className="w-6 h-6 text-green-500" />
                    Transport Controls Interface
                </h2>

                <div className="border border-gray-300 rounded-xl overflow-hidden mb-6">
                    <div className="bg-gradient-to-r from-green-500 to-emerald-500 p-4 text-white">
                        <h3 className="font-semibold">Example Transport Bar</h3>
                    </div>
                    <div className="bg-white p-6">
                        <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <button className="w-12 h-12 rounded-full bg-green-500 text-white flex items-center justify-center hover:bg-green-600 transition">
                                    <Play className="w-6 h-6" />
                                </button>
                                <button className="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center hover:bg-gray-300 transition">
                                    <SkipBack className="w-5 h-5" />
                                </button>
                                <button className="w-10 h-10 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center hover:bg-gray-300 transition">
                                    <SkipForward className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="flex-1 max-w-md">
                                <div className="relative">
                                    <div className="h-2 bg-gray-200 rounded-full">
                                        <div className="h-full w-1/3 bg-green-500 rounded-full"></div>
                                    </div>
                                    <div className="flex justify-between text-xs text-gray-500 mt-1">
                                        <span>0:42</span>
                                        <span>2:15</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Volume2 className="w-5 h-5 text-gray-600" />
                                <div className="w-24 h-2 bg-gray-200 rounded-full">
                                    <div className="h-full w-3/4 bg-blue-500 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                            <Play className="w-5 h-5" /> Play/Pause
                        </h3>
                        <p className="text-sm text-green-700">
                            Toggle playback state. Tone.js Transport maintains synchronization across all active instruments.
                        </p>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                            <SkipBack className="w-5 h-5" /> Frame Navigation
                        </h3>
                        <p className="text-sm text-blue-700">
                            Skip forward/backward by musical frames. Each frame represents a quantized time step (typically 1 beat).
                        </p>
                    </div>

                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2 flex items-center gap-2">
                            <Volume2 className="w-5 h-5" /> Volume Control
                        </h3>
                        <p className="text-sm text-purple-700">
                            Global volume slider (0-100%). Individual track volumes modulated by psychometric dynamics.
                        </p>
                    </div>
                </div>
            </section>

            {/* Tone.js Audio Engine Architecture */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Cpu className="w-6 h-6 text-blue-500" />
                    Tone.js Audio Engine Architecture
                </h2>
                <p className="text-gray-600 mb-4">
                    The MPN Conductor uses Tone.js (Web Audio API wrapper) for real-time synthesis with precise timing control:
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto mb-6">
                    <pre className="text-sm">
{`import * as Tone from 'tone';

// 1. Initialize Transport
await Tone.start(); // Required for audio context
Tone.Transport.bpm.value = 90; // Default tempo

// 2. Load samples for 12 instruments
const samplers: Record<string, Tone.Sampler> = {};
const instrumentSamples = {
  piano: { C4: '/samples/piano_c4.mp3', E4: '/samples/piano_e4.mp3', ... },
  violin: { G3: '/samples/violin_g3.mp3', D4: '/samples/violin_d4.mp3', ... },
  // ... 10 more instruments
};

Object.entries(instrumentSamples).forEach(([inst, urls]) => {
  samplers[inst] = new Tone.Sampler({
    urls,
    release: 1,
    baseUrl: "/audio/samples/"
  }).toDestination();
});

// 3. Synth fallback for uncovered instruments
const synthFallback = new Tone.PolySynth(Tone.Synth, {
  oscillator: { type: 'triangle' },
  envelope: { attack: 0.02, decay: 0.1, sustain: 0.3, release: 1 }
}).toDestination();

// 4. Schedule notes
notes.forEach(note => {
  const instrument = samplers[note.instrument] || synthFallback;
  instrument.triggerAttackRelease(
    note.pitch,
    note.duration,
    note.time,
    note.velocity / 127
  );
});

// 5. Start playback
Tone.Transport.start();`}
                    </pre>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">Transport Synchronization</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>• Maintains global timeline for all instruments</li>
                            <li>• Sub-millisecond timing accuracy</li>
                            <li>• Tempo changes apply to all scheduled events</li>
                            <li>• Loop and position control</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">Sample Playback</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>• 12 multi-sampled instruments (5-20 samples each)</li>
                            <li>• Pitch-shifting for notes outside sample range</li>
                            <li>• ADSR envelope control per instrument</li>
                            <li>• Reverb/delay effects via Tone.js nodes</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* 12 Instrument Samples + Synth Fallback */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Database className="w-6 h-6 text-green-500" />
                    12 Instrument Samples + Synth Fallback
                </h2>
                <p className="text-gray-600 mb-4">
                    The conductor includes high-quality audio samples for 12 core orchestral instruments.
                    Instruments not in the sample library fall back to synthesized approximations:
                </p>

                <div className="overflow-x-auto mb-6">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg text-sm">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-3 text-left">Instrument</th>
                                <th className="px-4 py-3 text-left">Sample File</th>
                                <th className="px-4 py-3 text-left">Coverage</th>
                                <th className="px-4 py-3 text-left">Format</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {audioSamples.map((sample) => (
                                <tr key={sample.instrument} className="hover:bg-gray-50">
                                    <td className="px-4 py-3 font-medium">{sample.instrument}</td>
                                    <td className="px-4 py-3 font-mono text-xs">{sample.file}</td>
                                    <td className="px-4 py-3 text-gray-600">{sample.coverage}</td>
                                    <td className="px-4 py-3 text-gray-600 text-xs">{sample.format}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                            <Volume2 className="w-5 h-5" /> Sampled Instruments
                        </h3>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>• Multi-sampled across range (5-20 notes per instrument)</li>
                            <li>• Natural timbre and articulation</li>
                            <li>• Professional recording quality</li>
                            <li>• Dynamic velocity sensitivity</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <h3 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
                            <Zap className="w-5 h-5" /> Synth Fallback
                        </h3>
                        <ul className="text-sm text-amber-700 space-y-1">
                            <li>• PolySynth for uncovered instruments (50+ instruments)</li>
                            <li>• Triangle wave approximation</li>
                            <li>• ADSR envelope for natural decay</li>
                            <li>• Instant availability, no sample loading</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Performance Optimization */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Zap className="w-6 h-6 text-yellow-500" />
                    Performance Optimization Tips
                </h2>

                <div className="space-y-4">
                    <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <h3 className="font-semibold text-yellow-800 mb-2">Sample Loading Strategy</h3>
                        <p className="text-sm text-yellow-700 mb-2">
                            Samples are loaded asynchronously on first play. Subsequent playbacks are instant.
                        </p>
                        <div className="bg-yellow-100 p-3 rounded text-xs font-mono text-yellow-900">
                            <code>await Tone.loaded(); // Ensure all samples ready before transport start</code>
                        </div>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">Web Worker for Score Rendering</h3>
                        <p className="text-sm text-blue-700">
                            VexFlow notation rendering runs in a Web Worker to prevent UI blocking during
                            complex score generation (100+ measures).
                        </p>
                    </div>

                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">Frame-Based Scheduling</h3>
                        <p className="text-sm text-green-700">
                            Notes are scheduled in batches of 4 beats (1 frame) for memory efficiency.
                            Transport automatically schedules next frame 500ms before current frame ends.
                        </p>
                    </div>
                </div>
            </section>

            {/* Export Options */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Music className="w-6 h-6 text-purple-500" />
                    Export Options from Conductor
                </h2>

                <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">MIDI Export</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>• Standard MIDI File (.mid)</li>
                            <li>• Multi-track with instrument assignments</li>
                            <li>• Preserves dynamics and tempo</li>
                            <li>• Import into any DAW</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">WAV Rendering</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>• High-fidelity audio (AudioLDM)</li>
                            <li>• Production-ready mix</li>
                            <li>• 48kHz/24-bit quality</li>
                            <li>• Requires Docker ML backend</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">PDF Score</h3>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>• Conductor score format</li>
                            <li>• Multi-staff notation</li>
                            <li>• VexFlow or MusicXML rendering</li>
                            <li>• Print-ready layout</li>
                        </ul>
                    </div>
                </div>

                <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-300">
                    <p className="text-sm text-gray-700">
                        <strong>Export Shortcut:</strong> Press <kbd className="px-2 py-1 bg-white rounded border text-xs">E</kbd> to open
                        the export dialog. Select format, configure options, and download.
                    </p>
                    <p className="text-xs text-gray-600 mt-2">
                        See <Link href="/wiki/features/export" className="underline">Export Capabilities</Link> for complete documentation.
                    </p>
                </div>
            </section>

            {/* Troubleshooting */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Troubleshooting Audio Issues</h2>

                <div className="space-y-4">
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <h3 className="font-semibold text-red-800 mb-2">No Audio Playback</h3>
                        <ul className="text-sm text-red-700 space-y-1 ml-4">
                            <li>1. Ensure <code>await Tone.start()</code> was triggered by user interaction (browser autoplay policy)</li>
                            <li>2. Check browser console for Web Audio API errors</li>
                            <li>3. Verify samples loaded: <code>await Tone.loaded()</code></li>
                            <li>4. Confirm Transport is running: <code>Tone.Transport.state === 'started'</code></li>
                        </ul>
                    </div>

                    <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
                        <h3 className="font-semibold text-orange-800 mb-2">Timing Drift / Latency</h3>
                        <ul className="text-sm text-orange-700 space-y-1 ml-4">
                            <li>1. Use <code>Tone.Transport.scheduleRepeat()</code> for precise timing</li>
                            <li>2. Avoid scheduling notes with <code>setTimeout</code> (unreliable)</li>
                            <li>3. Set <code>Tone.context.latencyHint = 'playback'</code> for lower latency</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                        <h3 className="font-semibold text-yellow-800 mb-2">Poor Sample Quality</h3>
                        <ul className="text-sm text-yellow-700 space-y-1 ml-4">
                            <li>1. Check sample file quality (should be 44.1kHz+ WAV or MP3 320kbps)</li>
                            <li>2. Avoid excessive pitch-shifting (max ±12 semitones)</li>
                            <li>3. Use multi-samples across range instead of single-sample pitch-shift</li>
                        </ul>
                    </div>
                </div>

                <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-700">
                        For complete audio debugging guide, see{' '}
                        <Link href="/wiki/troubleshooting/audio" className="underline font-medium">
                            Audio Troubleshooting Wiki Page
                        </Link>
                    </p>
                </div>
            </section>

            {/* Related Pages */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <div className="grid md:grid-cols-3 gap-4">
                    <Link href="/wiki/features/wizard" className="p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition">
                        <h3 className="font-semibold text-purple-800 mb-2">Wizard Overview</h3>
                        <p className="text-sm text-purple-700">Complete 4-step workflow</p>
                    </Link>

                    <Link href="/wiki/architecture/production-audio" className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition">
                        <h3 className="font-semibold text-blue-800 mb-2">Production Audio Architecture</h3>
                        <p className="text-sm text-blue-700">AudioLDM integration and Docker pipeline</p>
                    </Link>

                    <Link href="/wiki/features/export" className="p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition">
                        <h3 className="font-semibold text-green-800 mb-2">Export Capabilities</h3>
                        <p className="text-sm text-green-700">MIDI, WAV, PDF formats</p>
                    </Link>

                    <Link href="/wiki/troubleshooting/audio" className="p-4 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition">
                        <h3 className="font-semibold text-red-800 mb-2">Audio Debugging</h3>
                        <p className="text-sm text-red-700">Tone.js troubleshooting guide</p>
                    </Link>

                    <Link href="/wiki/features/wizard/instrument-assignment" className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition">
                        <h3 className="font-semibold text-amber-800 mb-2">Instrument Assignment</h3>
                        <p className="text-sm text-amber-700">60+ instruments database</p>
                    </Link>

                    <Link href="/wiki/troubleshooting/performance" className="p-4 bg-teal-50 rounded-lg border border-teal-200 hover:bg-teal-100 transition">
                        <h3 className="font-semibold text-teal-800 mb-2">Performance Tuning</h3>
                        <p className="text-sm text-teal-700">WebWorker optimization</p>
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
                <p className="mt-2 text-xs">
                    Audio Engine: Tone.js v14.8+ • Samples: Public domain orchestral recordings
                </p>
            </div>
        </div>
    );
}
