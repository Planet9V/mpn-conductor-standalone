'use client';

import React from 'react';
import Link from 'next/link';
import { Music, Users, Brain, Palette, Database, TrendingUp } from 'lucide-react';

/**
 * Wiki Page: Instrument Assignment System
 *
 * Complete guide to the 128 General MIDI instruments database,
 * DISC → instrument family mappings, psychometric recommendations,
 * and the /api/instruments endpoint for programmatic access.
 * 
 * Updated: 2026-02-05
 */
export default function InstrumentAssignmentPage() {
    const instrumentFamilies = [
        {
            family: 'Strings',
            discAlignment: 'Steadiness (S)',
            psychometric: 'High Agreeableness, Low Neuroticism',
            characteristics: 'Sustained, legato, consonant harmonies',
            darkTriadEffect: 'Psychopathy → affective flatness (sul ponticello)',
            instruments: [
                { name: 'Violin I', gm: 40, role: 'Melody lead', range: 'G3-E7', timbre: 'Bright, expressive' },
                { name: 'Violin II', gm: 40, role: 'Harmony support', range: 'G3-E7', timbre: 'Warm, blended' },
                { name: 'Viola', gm: 41, role: 'Inner voices', range: 'C3-E6', timbre: 'Rich, mellow' },
                { name: 'Cello', gm: 42, role: 'Bass/melody', range: 'C2-C6', timbre: 'Deep, singing' },
                { name: 'Double Bass', gm: 43, role: 'Foundation', range: 'E1-C4', timbre: 'Powerful, resonant' },
                { name: 'Harp', gm: 46, role: 'Color/texture', range: 'C1-G7', timbre: 'Ethereal, shimmering' }
            ]
        },
        {
            family: 'Brass',
            discAlignment: 'Dominance (D)',
            psychometric: 'High Extraversion, High Dominance',
            characteristics: 'Fortissimo, staccato, driving rhythms',
            darkTriadEffect: 'Narcissism → grandiose gestures, solo prominence',
            instruments: [
                { name: 'Trumpet (C)', gm: 56, role: 'Heroic fanfares', range: 'E3-C6', timbre: 'Brilliant, piercing' },
                { name: 'French Horn', gm: 60, role: 'Noble themes', range: 'B1-F5', timbre: 'Warm, majestic' },
                { name: 'Trombone', gm: 57, role: 'Power/menace', range: 'E2-F5', timbre: 'Sonorous, dramatic' },
                { name: 'Tuba', gm: 58, role: 'Bass foundation', range: 'D1-F4', timbre: 'Deep, imposing' },
                { name: 'Trumpet (Muted)', gm: 59, role: 'Jazz noir color', range: 'E3-C6', timbre: 'Subdued, mysterious' }
            ]
        },
        {
            family: 'Woodwinds',
            discAlignment: 'Influence (I)',
            psychometric: 'High Openness, Moderate Extraversion',
            characteristics: 'Lyrical melodies, ornamentation',
            darkTriadEffect: 'Machiavellianism → deceptive cadences, chromatic runs',
            instruments: [
                { name: 'Flute', gm: 73, role: 'Ethereal melody', range: 'C4-D7', timbre: 'Bright, airy' },
                { name: 'Piccolo', gm: 72, role: 'High brilliance', range: 'D5-C8', timbre: 'Piercing, brilliant' },
                { name: 'Oboe', gm: 68, role: 'Pastoral themes', range: 'B♭3-G6', timbre: 'Nasal, expressive' },
                { name: 'English Horn', gm: 69, role: 'Melancholic solos', range: 'E3-C6', timbre: 'Somber, reedy' },
                { name: 'Clarinet (B♭)', gm: 71, role: 'Versatile voice', range: 'D3-B♭6', timbre: 'Smooth, mellow' },
                { name: 'Bass Clarinet', gm: 71, role: 'Dark low register', range: 'D♭2-G5', timbre: 'Rich, woody' },
                { name: 'Bassoon', gm: 70, role: 'Tenor/bass', range: 'B♭1-E♭5', timbre: 'Warm, reedy' },
                { name: 'Contrabassoon', gm: 70, role: 'Lowest winds', range: 'B♭0-B♭3', timbre: 'Growling, powerful' }
            ]
        },
        {
            family: 'Percussion',
            discAlignment: 'Dominance (D) + High Trauma (τ)',
            psychometric: 'High Aggression, High Entropy',
            characteristics: 'Accents, climaxes, rhythmic drive',
            darkTriadEffect: 'All traits → explosive dynamics',
            instruments: [
                { name: 'Timpani', gm: 47, role: 'Thunder/drama', range: 'D2-A3', timbre: 'Resonant, pitched' },
                { name: 'Snare Drum', gm: 38, role: 'Military/march', range: 'Unpitched', timbre: 'Sharp, crisp' },
                { name: 'Bass Drum', gm: 35, role: 'Impact', range: 'Unpitched', timbre: 'Booming, deep' },
                { name: 'Cymbals', gm: 49, role: 'Climax accent', range: 'Unpitched', timbre: 'Crashing, brilliant' },
                { name: 'Triangle', gm: 112, role: 'Shimmer', range: 'Unpitched', timbre: 'Bright, metallic' },
                { name: 'Tam-Tam (Gong)', gm: 113, role: 'Ominous swell', range: 'Unpitched', timbre: 'Dark, sustained' },
                { name: 'Glockenspiel', gm: 9, role: 'High sparkle', range: 'G5-C8', timbre: 'Bell-like, clear' },
                { name: 'Xylophone', gm: 13, role: 'Rhythmic color', range: 'F4-C8', timbre: 'Bright, percussive' },
                { name: 'Vibraphone', gm: 11, role: 'Jazz texture', range: 'F3-F6', timbre: 'Mellow, shimmering' }
            ]
        },
        {
            family: 'Keyboards',
            discAlignment: 'Compliance (C)',
            psychometric: 'High Conscientiousness, High Intelligence',
            characteristics: 'Structured patterns, counterpoint',
            darkTriadEffect: 'Low trait influence → pure harmonic expression',
            instruments: [
                { name: 'Piano', gm: 0, role: 'Full harmonic range', range: 'A0-C8', timbre: 'Versatile, dynamic' },
                { name: 'Harpsichord', gm: 6, role: 'Baroque texture', range: 'F1-F6', timbre: 'Plucked, delicate' },
                { name: 'Organ', gm: 19, role: 'Sustained power', range: 'C2-C7', timbre: 'Majestic, sustained' },
                { name: 'Celesta', gm: 8, role: 'Magical shimmer', range: 'C4-C8', timbre: 'Bell-like, ethereal' }
            ]
        },
        {
            family: 'Choir',
            discAlignment: 'Compliance (C) + Influence (I)',
            psychometric: 'Moderate all traits, High Agreeableness',
            characteristics: 'Sacred, reverential, human voice',
            darkTriadEffect: 'Narcissism → solo emphasis, Psychopathy → mechanical uniformity',
            instruments: [
                { name: 'Soprano', gm: 52, role: 'High female', range: 'C4-C6', timbre: 'Bright, pure' },
                { name: 'Alto', gm: 53, role: 'Low female', range: 'F3-F5', timbre: 'Rich, warm' },
                { name: 'Tenor', gm: 54, role: 'High male', range: 'C3-C5', timbre: 'Bright, resonant' },
                { name: 'Bass', gm: 55, role: 'Low male', range: 'E2-E4', timbre: 'Deep, powerful' },
                { name: 'Choir Aahs', gm: 52, role: 'Ensemble blend', range: 'C3-C6', timbre: 'Unified, sustained' }
            ]
        }
    ];

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki/features/wizard/genre-selection" className="text-blue-600 hover:underline">← Genre Selection</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/features/wizard/playback-controls" className="text-blue-600 hover:underline">
                    Playback Controls →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Music className="w-10 h-10 text-blue-500" />
                Instrument Assignment System
            </h1>
            <p className="text-gray-600 mb-8">
                The MPN system includes a comprehensive database of 128 General MIDI instruments with
                psychometric-to-instrument mappings, DISC/OCEAN/Dark Triad alignments, and the
                <code className="bg-gray-100 px-1 rounded mx-1">/api/instruments</code> endpoint for programmatic access.
            </p>

            {/* DISC → Instrument Family Mapping */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Users className="w-6 h-6 text-purple-500" />
                    DISC → Instrument Family Mapping
                </h2>
                <p className="text-gray-600 mb-4">
                    Each DISC dimension maps to primary instrument families that express the psychological trait musically:
                </p>

                <div className="grid md:grid-cols-2 gap-4 mb-6">
                    <div className="bg-red-50 p-5 rounded-lg border border-red-200">
                        <h3 className="font-bold text-red-800 mb-2 text-xl">D - Dominance</h3>
                        <div className="mb-3">
                            <span className="text-sm text-red-700">Primary Families:</span>
                            <div className="flex gap-2 mt-1">
                                <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-mono">Brass</span>
                                <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-mono">Percussion</span>
                            </div>
                        </div>
                        <ul className="text-sm text-red-700 space-y-1">
                            <li>• Fortissimo dynamics, aggressive articulation</li>
                            <li>• Trumpet fanfares, trombone power chords</li>
                            <li>• Timpani thunder, bass drum impacts</li>
                            <li>• Musical expression: Authority, command, force</li>
                        </ul>
                    </div>

                    <div className="bg-yellow-50 p-5 rounded-lg border border-yellow-200">
                        <h3 className="font-bold text-yellow-800 mb-2 text-xl">I - Influence</h3>
                        <div className="mb-3">
                            <span className="text-sm text-yellow-700">Primary Families:</span>
                            <div className="flex gap-2 mt-1">
                                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-mono">Woodwinds</span>
                                <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-xs font-mono">Harp</span>
                            </div>
                        </div>
                        <ul className="text-sm text-yellow-700 space-y-1">
                            <li>• Lyrical melodies, ornamental flourishes</li>
                            <li>• Flute arabesques, oboe solos</li>
                            <li>• Harp glissandi, clarinet virtuosity</li>
                            <li>• Musical expression: Charm, persuasion, charisma</li>
                        </ul>
                    </div>

                    <div className="bg-green-50 p-5 rounded-lg border border-green-200">
                        <h3 className="font-bold text-green-800 mb-2 text-xl">S - Steadiness</h3>
                        <div className="mb-3">
                            <span className="text-sm text-green-700">Primary Families:</span>
                            <div className="flex gap-2 mt-1">
                                <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-mono">Strings (sustained)</span>
                            </div>
                        </div>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>• Legato phrasing, sustained harmonies</li>
                            <li>• Violin/viola/cello sections</li>
                            <li>• Consonant intervals, resolved cadences</li>
                            <li>• Musical expression: Stability, reliability, warmth</li>
                        </ul>
                    </div>

                    <div className="bg-blue-50 p-5 rounded-lg border border-blue-200">
                        <h3 className="font-bold text-blue-800 mb-2 text-xl">C - Compliance</h3>
                        <div className="mb-3">
                            <span className="text-sm text-blue-700">Primary Families:</span>
                            <div className="flex gap-2 mt-1">
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-mono">Piano</span>
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-mono">Choir</span>
                            </div>
                        </div>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>• Structured patterns, counterpoint</li>
                            <li>• Piano accompaniment, organ fugues</li>
                            <li>• Choir hymns, SATB arrangements</li>
                            <li>• Musical expression: Order, precision, adherence</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Dark Triad Timbral Modulation */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Brain className="w-6 h-6 text-red-500" />
                    Dark Triad Timbral Modulation
                </h2>
                <p className="text-gray-600 mb-4">
                    The Dark Triad (Narcissism, Machiavellianism, Psychopathy) applies secondary transformations to instrument selection and timbre:
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto mb-4">
                    <pre className="text-sm">
                        {`// Dark Triad → Musical Effect Mapping
const darkTriadEffects = {
  narcissism: {
    instrumentEffect: 'Solo prominence, virtuosic passages',
    timbreModulation: '+5 to +25 cents detuning (overpowering presence)',
    dynamicBias: 'Forte/Fortissimo preference',
    articulation: 'Grandiose gestures, wide intervals'
  },
  machiavellianism: {
    instrumentEffect: 'Deceptive cadences, modal mixture',
    timbreModulation: '-10 to -25 cents detuning (hidden agenda)',
    dynamicBias: 'Subito piano (sudden quiet for manipulation)',
    articulation: 'Chromatic runs, harmonic misdirection'
  },
  psychopathy: {
    instrumentEffect: 'Affective flatness, mechanical repetition',
    timbreModulation: 'Sul ponticello (on the bridge) for strings',
    dynamicBias: 'Uniform dynamics (lack of emotional variation)',
    articulation: 'Detached, staccatissimo, emotionless phrasing'
  }
};`}
                    </pre>
                </div>

                <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                    <p className="text-sm text-red-800">
                        <strong>Example:</strong> A character with high Narcissism (75) and Dominance (80) would receive:
                    </p>
                    <ul className="mt-2 text-sm text-red-700 space-y-1 ml-4">
                        <li>• Primary: Trumpet (brass family for Dominance)</li>
                        <li>• Timbre: +15 cents detuning for overpowering presence</li>
                        <li>• Dynamics: fff (fortississimo) during character's solos</li>
                        <li>• Articulation: Wide leaps, grandiose fanfares</li>
                    </ul>
                </div>
            </section>

            {/* Complete Instrument Database */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Database className="w-6 h-6 text-green-500" />
                    Complete Instrument Database (60+ Instruments)
                </h2>

                <div className="space-y-8">
                    {instrumentFamilies.map((family) => (
                        <div key={family.family} className="border border-gray-300 rounded-xl overflow-hidden">
                            <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-5">
                                <h3 className="text-2xl font-bold text-white mb-1">{family.family}</h3>
                                <p className="text-white/80 text-sm">DISC Alignment: {family.discAlignment}</p>
                            </div>

                            <div className="p-6 bg-white space-y-4">
                                <div className="grid md:grid-cols-2 gap-4 mb-4">
                                    <div className="bg-blue-50 p-3 rounded">
                                        <div className="text-xs text-blue-600 uppercase font-bold mb-1">Psychometric Profile</div>
                                        <p className="text-sm text-blue-800">{family.psychometric}</p>
                                    </div>
                                    <div className="bg-purple-50 p-3 rounded">
                                        <div className="text-xs text-purple-600 uppercase font-bold mb-1">Musical Characteristics</div>
                                        <p className="text-sm text-purple-800">{family.characteristics}</p>
                                    </div>
                                </div>

                                <div className="bg-red-50 p-3 rounded mb-4">
                                    <div className="text-xs text-red-600 uppercase font-bold mb-1">Dark Triad Effect</div>
                                    <p className="text-sm text-red-800">{family.darkTriadEffect}</p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-gray-100">
                                            <tr>
                                                <th className="px-3 py-2 text-left">Instrument</th>
                                                <th className="px-3 py-2 text-left">GM#</th>
                                                <th className="px-3 py-2 text-left">Role</th>
                                                <th className="px-3 py-2 text-left">Range</th>
                                                <th className="px-3 py-2 text-left">Timbre</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {family.instruments.map((inst) => (
                                                <tr key={inst.name} className="hover:bg-gray-50">
                                                    <td className="px-3 py-2 font-medium">{inst.name}</td>
                                                    <td className="px-3 py-2 font-mono">{inst.gm}</td>
                                                    <td className="px-3 py-2 text-gray-600">{inst.role}</td>
                                                    <td className="px-3 py-2 font-mono text-xs">{inst.range}</td>
                                                    <td className="px-3 py-2 text-gray-600 text-xs">{inst.timbre}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Recommendation Algorithm */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-purple-500" />
                    Instrument Recommendation Algorithm
                </h2>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`function recommendInstruments(psychometrics: PsychVector): Instrument[] {
  const { disc, darkTriad, trauma, entropy } = psychometrics;

  // 1. Primary family selection via DISC
  let primaryFamily: InstrumentFamily;
  const dominant_disc = argmax(disc); // [D, I, S, C]

  switch(dominant_disc) {
    case 0: primaryFamily = 'brass'; break;      // Dominance
    case 1: primaryFamily = 'woodwinds'; break;  // Influence
    case 2: primaryFamily = 'strings'; break;    // Steadiness
    case 3: primaryFamily = 'keyboards'; break;  // Compliance
  }

  // 2. Secondary instruments via Big Five
  if (psychometrics.ocean.openness > 0.7) {
    primaryFamily = mix(primaryFamily, 'woodwinds');
  }
  if (psychometrics.ocean.extraversion > 0.8) {
    primaryFamily = add_emphasis('brass');
  }

  // 3. Dark Triad modulation
  if (darkTriad.narcissism > 0.7) {
    instruments = add_solo_emphasis(instruments);
    detune_cents = map(darkTriad.narcissism, [0,1], [0,25]);
  }
  if (darkTriad.machiavellianism > 0.7) {
    instruments = add_chromatic_capability(instruments);
    detune_cents = map(darkTriad.machiavellianism, [0,1], [0,-25]);
  }
  if (darkTriad.psychopathy > 0.7) {
    articulation = 'staccatissimo';
    timbre = 'sul_ponticello'; // for strings
  }

  // 4. Trauma → dynamics
  dynamics = map(trauma, [0,1], [20, 127]); // MIDI velocity

  return { instruments, detune_cents, dynamics, articulation };
}`}
                    </pre>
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

                    <Link href="/wiki/features/psychometric" className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition">
                        <h3 className="font-semibold text-blue-800 mb-2">Psychometric Calculus</h3>
                        <p className="text-sm text-blue-700">57D vector and DISC theory</p>
                    </Link>

                    <Link href="/wiki/features/orchestration" className="p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition">
                        <h3 className="font-semibold text-green-800 mb-2">Orchestration Modes</h3>
                        <p className="text-sm text-green-700">15 musical styles</p>
                    </Link>

                    <Link href="/wiki/features/leitmotif" className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition">
                        <h3 className="font-semibold text-amber-800 mb-2">Leitmotif System</h3>
                        <p className="text-sm text-amber-700">Character theme transformation</p>
                    </Link>

                    <Link href="/wiki/features/wizard/genre-selection" className="p-4 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition">
                        <h3 className="font-semibold text-red-800 mb-2">Genre Selection</h3>
                        <p className="text-sm text-red-700">15 style presets guide</p>
                    </Link>

                    <Link href="/wiki/features/wizard/playback-controls" className="p-4 bg-teal-50 rounded-lg border border-teal-200 hover:bg-teal-100 transition">
                        <h3 className="font-semibold text-teal-800 mb-2">Playback Controls</h3>
                        <p className="text-sm text-teal-700">Audio engine and shortcuts</p>
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
                <p className="mt-2 text-xs">
                    Data Source: General MIDI Standard + MPN Psychometric Mapping Engine
                </p>
            </div>
        </div>
    );
}
