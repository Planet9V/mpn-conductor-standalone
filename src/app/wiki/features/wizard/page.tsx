'use client';

import React from 'react';
import Link from 'next/link';
import {
    Wand2, Users, Music, Palette, Settings, Eye,
    CheckCircle, ArrowRight, Sparkles, Volume2,
    Brain, Play, Space
} from 'lucide-react';

/**
 * Wiki Page: Processing Wizard Overview
 *
 * Complete guide to the 4-step interactive wizard for script processing configuration.
 * Updated: 2026-02-04
 * 
 * UNIFIED ENTRY POINTS (as of 2026-02):
 * - Library Page: "Validate with AI" button → AIScriptValidator → ProcessingWizard → ProcessingReport
 * - Import Page: After paste/upload → AIScriptValidator → ProcessingWizard → ProcessingReport
 * 
 * DEPRECATED: ScriptProcessor.tsx (legacy style-only processing modal)
 */
export default function WizardPage() {
    return (
        <div className="max-w-5xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/features/wizard/genre-selection" className="text-blue-600 hover:underline">
                    Genre Selection →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Wand2 className="w-10 h-10 text-purple-500" />
                Processing Wizard
            </h1>
            <p className="text-gray-600 mb-4">
                The ProcessingWizard is a 4-step interactive configuration interface that transforms
                validated dramatic scripts into complete Musical Psychometric Notation specifications.
                It handles character voice assignment, psychometric calibration, musical style selection,
                and advanced audio rendering options.
            </p>

            {/* Unified Entry Points Banner */}
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 rounded-xl mb-8">
                <h2 className="text-xl font-bold mb-3 flex items-center gap-2">
                    <Sparkles className="w-6 h-6" />
                    Unified Wizard Flow (2026-02)
                </h2>
                <p className="text-purple-100 mb-4">
                    All script processing now follows a consistent 3-stage pipeline regardless of entry point:
                </p>
                <div className="flex items-center gap-4 text-sm">
                    <div className="bg-white/20 rounded-lg px-4 py-2">1. AI Validation</div>
                    <ArrowRight className="w-4 h-4" />
                    <div className="bg-white/20 rounded-lg px-4 py-2">2. Processing Wizard</div>
                    <ArrowRight className="w-4 h-4" />
                    <div className="bg-white/20 rounded-lg px-4 py-2">3. Report & Save</div>
                </div>
                <div className="mt-4 text-xs text-purple-200">
                    <strong>Entry Points:</strong> Library Page "Validate with AI" button | Import Page after paste/upload
                </div>
            </div>


            {/* 4-Step Workflow */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">4-Step Workflow</h2>
                <p className="text-gray-600 mb-6">
                    The wizard guides users through a logical progression from validated script structure
                    to production-ready orchestration configuration.
                </p>

                <div className="space-y-4">
                    {/* Step 1 */}
                    <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 p-6 rounded-xl border border-emerald-200">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold">1</div>
                            <div>
                                <h3 className="text-xl font-bold text-emerald-800 flex items-center gap-2">
                                    <CheckCircle className="w-5 h-5" /> Validated Structure
                                </h3>
                                <p className="text-sm text-emerald-700">Script Analysis Confirmation</p>
                            </div>
                        </div>
                        <ul className="text-sm text-emerald-800 space-y-2 ml-13">
                            <li>• Display detected structure metadata (acts, scenes, characters)</li>
                            <li>• Show confidence score from ISA v2.0 validation</li>
                            <li>• Confirm format detection (Shakespeare, modern play, screenplay)</li>
                            <li>• Display title, author, and estimated line count</li>
                        </ul>
                    </div>

                    {/* Step 2 */}
                    <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-500 text-white flex items-center justify-center font-bold">2</div>
                            <div>
                                <h3 className="text-xl font-bold text-blue-800 flex items-center gap-2">
                                    <Users className="w-5 h-5" /> Character Configuration
                                </h3>
                                <p className="text-sm text-blue-700">Voice & Psychometric Assignment</p>
                            </div>
                        </div>
                        <ul className="text-sm text-blue-800 space-y-2 ml-13">
                            <li>• Intelligent voice matching from ElevenLabs API (60+ voices)</li>
                            <li>• Gender-aware recommendations based on character names</li>
                            <li>• Psychometric sliders: Aggression, Vulnerability, Intelligence, Dominance</li>
                            <li>• Preview audio samples for each assigned voice</li>
                            <li>• Manual override for all automatic assignments</li>
                        </ul>
                        <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                            <p className="text-xs text-blue-700">
                                <strong>See:</strong> <Link href="/wiki/features/wizard/instrument-assignment" className="underline">Instrument Assignment</Link> for DISC → Instrument Family mappings
                            </p>
                        </div>
                    </div>

                    {/* Step 3 */}
                    <div className="bg-gradient-to-r from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-purple-500 text-white flex items-center justify-center font-bold">3</div>
                            <div>
                                <h3 className="text-xl font-bold text-purple-800 flex items-center gap-2">
                                    <Music className="w-5 h-5" /> Music Parameters
                                </h3>
                                <p className="text-sm text-purple-700">MPN Reference Calibration</p>
                            </div>
                        </div>
                        <ul className="text-sm text-purple-800 space-y-2 ml-13">
                            <li>• 14 adjustable music theory parameters from MPN Reference</li>
                            <li>• Dark Triad detuning controls (Machiavellian, Narcissistic)</li>
                            <li>• Tempo ranges for Largo, Andante, Presto contexts</li>
                            <li>• Dynamic levels mapped to trauma states (soft/medium/loud)</li>
                            <li>• Lacanian Imaginary register echo/reverb amount</li>
                            <li>• Physics-based evolution (Hamiltonian phase, momentum scaler)</li>
                        </ul>
                        <div className="mt-4 p-3 bg-purple-50 rounded border border-purple-200">
                            <p className="text-xs text-purple-700">
                                <strong>Default Values:</strong> Calibrated for balanced McKenney-Lacan theory application
                            </p>
                        </div>
                    </div>

                    {/* Step 4 */}
                    <div className="bg-gradient-to-r from-amber-50 to-amber-100 p-6 rounded-xl border border-amber-200">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold">4</div>
                            <div>
                                <h3 className="text-xl font-bold text-amber-800 flex items-center gap-2">
                                    <Palette className="w-5 h-5" /> Style Selection
                                </h3>
                                <p className="text-sm text-amber-700">Musical Genre Preset</p>
                            </div>
                        </div>
                        <ul className="text-sm text-amber-800 space-y-2 ml-13">
                            <li>• 15 orchestration presets from <code>musical_styles</code> table</li>
                            <li>• AI-powered recommendations based on aggregate psychometrics</li>
                            <li>• Visual indicators: tempo range, complexity, swing status</li>
                            <li>• Orchestration modes: Full Orchestra, Chamber, Jazz, Minimalist, etc.</li>
                            <li>• Harmony/rhythm parameters pre-configured per style</li>
                        </ul>
                        <div className="mt-4 p-3 bg-amber-50 rounded border border-amber-200">
                            <p className="text-xs text-amber-700">
                                <strong>See:</strong> <Link href="/wiki/features/wizard/genre-selection" className="underline">Genre Selection Guide</Link> for complete style descriptions
                            </p>
                        </div>
                    </div>

                    {/* Step 5 */}
                    <div className="bg-gradient-to-r from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-green-500 text-white flex items-center justify-center font-bold">5</div>
                            <div>
                                <h3 className="text-xl font-bold text-green-800 flex items-center gap-2">
                                    <Settings className="w-5 h-5" /> Advanced Options
                                </h3>
                                <p className="text-sm text-green-700">Processing Toggles</p>
                            </div>
                        </div>
                        <ul className="text-sm text-green-800 space-y-2 ml-13">
                            <li>• <strong>Generate Harmonic Analysis</strong>: Roman Numeral and MPN chord IDs</li>
                            <li>• <strong>Real-time Psychometrics</strong>: Dynamic personality shifts during dialogue</li>
                            <li>• <strong>High-Fidelity Audio</strong>: Enable AudioLDM neural rendering (production)</li>
                        </ul>
                    </div>

                    {/* Step 6 */}
                    <div className="bg-gradient-to-r from-pink-50 to-pink-100 p-6 rounded-xl border border-pink-200">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-pink-500 text-white flex items-center justify-center font-bold">6</div>
                            <div>
                                <h3 className="text-xl font-bold text-pink-800 flex items-center gap-2">
                                    <Eye className="w-5 h-5" /> Review & Execute
                                </h3>
                                <p className="text-sm text-pink-700">Final Confirmation</p>
                            </div>
                        </div>
                        <ul className="text-sm text-pink-800 space-y-2 ml-13">
                            <li>• Summary of all configuration choices</li>
                            <li>• Character-voice pairings with psychometric profiles</li>
                            <li>• Selected style preset and music parameters</li>
                            <li>• Click "Process Script" to send to orchestrator</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Intelligent Recommendations */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-yellow-500" />
                    Intelligent Recommendations
                </h2>
                <p className="text-gray-600 mb-4">
                    The wizard uses multiple AI-powered recommendation algorithms to suggest optimal configurations:
                </p>

                <div className="grid md:grid-cols-2 gap-6">
                    <div className="bg-blue-50 p-5 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-3 flex items-center gap-2">
                            <Users className="w-5 h-5" /> Voice Matching Algorithm
                        </h3>
                        <ol className="text-sm text-blue-700 space-y-2 list-decimal ml-4">
                            <li><strong>Gender Detection</strong>: 100+ name patterns (Shakespearean + modern)</li>
                            <li><strong>Character Analysis</strong>: Title keywords (King, Queen, Lady, Sir)</li>
                            <li><strong>Psychometric Matching</strong>:
                                <ul className="ml-4 mt-1 space-y-1 list-disc">
                                    <li>Dominance &gt; 70 → "authoritative" or "deep" voices</li>
                                    <li>Vulnerability &gt; 70 → "soft" or "warm" voices</li>
                                    <li>Aggression &gt; 70 → "strong" or "dynamic" voices</li>
                                </ul>
                            </li>
                            <li><strong>Fallback</strong>: Default to first filtered match</li>
                        </ol>
                    </div>

                    <div className="bg-purple-50 p-5 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-3 flex items-center gap-2">
                            <Palette className="w-5 h-5" /> Style Recommendation Heuristics
                        </h3>
                        <ol className="text-sm text-purple-700 space-y-2 list-decimal ml-4">
                            <li><strong>Aggregate Psychometrics</strong>: Average all character traits</li>
                            <li><strong>Vulnerability &gt; 75</strong> → Chamber Death</li>
                            <li><strong>Aggression &gt; 85</strong> → Cyber Glitch</li>
                            <li><strong>Aggression &gt; 75</strong> → Avant-Garde</li>
                            <li><strong>Intelligence &gt; 70</strong> → Baroque Counterpoint</li>
                            <li><strong>Dominance &gt; 70</strong> → Wagnerian Leitmotif</li>
                            <li><strong>Default</strong>: Full Orchestra</li>
                        </ol>
                    </div>
                </div>

                <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-300">
                    <p className="text-sm text-yellow-800">
                        <strong>Note:</strong> All recommendations can be manually overridden. The wizard provides intelligent
                        defaults while preserving complete user control over final configuration.
                    </p>
                </div>
            </section>

            {/* Data Flow */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Configuration Data Flow</h2>
                <p className="text-gray-600 mb-4">
                    The wizard produces a <code>ProcessingConfig</code> object that is passed directly to the MPN orchestrator:
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`interface ProcessingConfig {
  characters: CharacterConfig[];      // Voice IDs + psychometric vectors
  stylePreset: string;                 // e.g., 'orchestral', 'jazz_noir'
  musicParams: Record<string, number>; // 14 MPN parameter overrides
  generateChords: boolean;             // Enable harmonic analysis
  generateMusic: boolean;              // Enable AudioLDM rendering
  computePsychometrics: boolean;       // Enable dynamic ψ tracking
  is_ready: true;                      // Orchestrator can load directly
}

// Example output:
{
  characters: [
    {
      name: "Hamlet",
      voiceId: "ErXwobaYiN019PkySvjV",
      voiceName: "Antoni",
      psychometrics: { aggression: 65, vulnerability: 80, intelligence: 90, dominance: 70 }
    }
  ],
  stylePreset: "chamber_death",
  musicParams: { "timbre-005": -15, "rhythm-006": 85, ... },
  generateChords: true,
  generateMusic: false,
  computePsychometrics: true,
  is_ready: true
}`}
                    </pre>
                </div>
            </section>

            {/* Score Preview & Playback */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Play className="w-6 h-6 text-emerald-500" />
                    Score Preview & Playback
                </h2>
                <p className="text-gray-600 mb-4">
                    After configuration, the wizard hands off to the MPN Conductor orchestrator, which provides:
                </p>

                <div className="grid md:grid-cols-3 gap-4 mb-6">
                    <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                        <h3 className="font-semibold text-emerald-800 mb-2">Real-time Preview</h3>
                        <ul className="text-sm text-emerald-700 space-y-1">
                            <li>• Tone.js audio engine</li>
                            <li>• 12 instrument samples</li>
                            <li>• Synth fallback for coverage</li>
                            <li>• Space bar play/pause</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">Score Visualization</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>• VexFlow notation rendering</li>
                            <li>• MusicXML alternative</li>
                            <li>• Frame-by-frame navigation</li>
                            <li>• Multi-staff display</li>
                        </ul>
                    </div>

                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">Export Options</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>• MIDI download</li>
                            <li>• WAV rendering (AudioLDM)</li>
                            <li>• PDF conductor score</li>
                            <li>• JSON data export</li>
                        </ul>
                    </div>
                </div>

                <div className="p-4 bg-gray-50 rounded-lg border border-gray-300">
                    <p className="text-sm text-gray-700">
                        <strong>Keyboard Shortcuts:</strong> <kbd className="px-2 py-1 bg-white rounded border text-xs">Space</kbd> Play/Pause •
                        <kbd className="px-2 py-1 bg-white rounded border text-xs ml-2">←</kbd> Previous Frame •
                        <kbd className="px-2 py-1 bg-white rounded border text-xs ml-2">→</kbd> Next Frame •
                        <kbd className="px-2 py-1 bg-white rounded border text-xs ml-2">R</kbd> Reset •
                        <kbd className="px-2 py-1 bg-white rounded border text-xs ml-2">E</kbd> Export
                    </p>
                    <p className="text-xs text-gray-600 mt-2">
                        See <Link href="/wiki/features/wizard/playback-controls" className="underline">Playback Controls Guide</Link> for complete reference
                    </p>
                </div>
            </section>

            {/* Visual Examples */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Visual Interface Examples</h2>

                <div className="space-y-6">
                    <div className="border border-gray-300 rounded-lg overflow-hidden">
                        <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-4 text-white">
                            <h3 className="font-semibold">Character Configuration Step</h3>
                        </div>
                        <div className="bg-white p-6">
                            <div className="space-y-4">
                                <div className="p-4 bg-gray-50 rounded border">
                                    <div className="flex justify-between items-center mb-3">
                                        <h4 className="font-bold">Hamlet</h4>
                                        <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-1 rounded uppercase font-mono">ACTIVE ACTOR</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <label className="text-xs text-gray-500 uppercase font-bold">Voice Profile</label>
                                            <div className="mt-1 p-2 bg-white border rounded">Antoni (male) ★ Recommended</div>
                                        </div>
                                        <div>
                                            <label className="text-xs text-gray-500 uppercase font-bold mb-2 block">Psychometrics</label>
                                            <div className="space-y-1">
                                                <div className="flex justify-between text-xs">
                                                    <span>Aggression</span>
                                                    <span className="font-mono">65</span>
                                                </div>
                                                <div className="w-full h-1 bg-gray-200 rounded"><div className="w-[65%] h-full bg-blue-500 rounded"></div></div>
                                                <div className="flex justify-between text-xs">
                                                    <span>Vulnerability</span>
                                                    <span className="font-mono">80</span>
                                                </div>
                                                <div className="w-full h-1 bg-gray-200 rounded"><div className="w-[80%] h-full bg-blue-500 rounded"></div></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Related Pages */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <div className="grid md:grid-cols-2 gap-4">
                    <Link href="/wiki/features/wizard/genre-selection" className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition">
                        <h3 className="font-semibold text-blue-800 mb-2 flex items-center gap-2">
                            <Palette className="w-5 h-5" /> Genre & Style Selection
                        </h3>
                        <p className="text-sm text-blue-700">Deep dive into 15 style presets and psychometric suitability</p>
                    </Link>

                    <Link href="/wiki/features/wizard/instrument-assignment" className="p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition">
                        <h3 className="font-semibold text-purple-800 mb-2 flex items-center gap-2">
                            <Music className="w-5 h-5" /> Instrument Assignment System
                        </h3>
                        <p className="text-sm text-purple-700">60+ orchestral instruments and DISC → family mappings</p>
                    </Link>

                    <Link href="/wiki/features/wizard/playback-controls" className="p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition">
                        <h3 className="font-semibold text-green-800 mb-2 flex items-center gap-2">
                            <Play className="w-5 h-5" /> Playback & Controls
                        </h3>
                        <p className="text-sm text-green-700">Keyboard shortcuts, Tone.js architecture, audio engine</p>
                    </Link>

                    <Link href="/wiki/features/orchestration" className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition">
                        <h3 className="font-semibold text-amber-800 mb-2 flex items-center gap-2">
                            <Music className="w-5 h-5" /> Orchestration Modes
                        </h3>
                        <p className="text-sm text-amber-700">15 orchestration modes with instrument families</p>
                    </Link>

                    <Link href="/wiki/features/psychometric" className="p-4 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition">
                        <h3 className="font-semibold text-red-800 mb-2 flex items-center gap-2">
                            <Brain className="w-5 h-5" /> Psychometric Calculus
                        </h3>
                        <p className="text-sm text-red-700">57D vector, DISC/OCEAN/RSI, Dark Triad modulation</p>
                    </Link>

                    <Link href="/wiki/architecture/production-audio" className="p-4 bg-teal-50 rounded-lg border border-teal-200 hover:bg-teal-100 transition">
                        <h3 className="font-semibold text-teal-800 mb-2 flex items-center gap-2">
                            <Volume2 className="w-5 h-5" /> Production Audio Architecture
                        </h3>
                        <p className="text-sm text-teal-700">AudioLDM integration, Docker pipeline, MPS/CUDA support</p>
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
                <p className="mt-2 text-xs">Component: <code>/src/components/mpn-lab/ProcessingWizard.tsx</code></p>
            </div>
        </div>
    );
}
