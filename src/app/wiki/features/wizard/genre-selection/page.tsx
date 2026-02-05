'use client';

import React from 'react';
import Link from 'next/link';
import { Palette, Music, Brain, TrendingUp, Sparkles, AlertTriangle } from 'lucide-react';

/**
 * Wiki Page: Genre & Style Selection Deep Dive
 *
 * Complete guide to all 15 style presets, musical characteristics,
 * and psychometric suitability for each orchestration mode.
 * Updated: 2026-02-04
 */
export default function GenreSelectionPage() {
    const stylePresets = [
        {
            id: 'orchestral',
            name: 'Full Orchestra',
            orchestrationMode: 'FULL_ORCHESTRA',
            description: 'Grand, sweeping textures with functional harmony and dramatic dynamic range.',
            psychometricSuitability: 'Balanced profiles. General-purpose foundation for dramatic narratives.',
            musicalCharacteristics: {
                harmony: { complexity: 0.3, dissonance: 0.4, modes: ['Ionian', 'Aeolian', 'Mixolydian'] },
                rhythm: { division: 4, syncopation: 0.2, swing: false, tempoRange: [60, 100] },
                texture: { density: 0.8, voiceLeading: 0.9 }
            },
            emotionalState: 'Universal. Adaptable to heroism, romance, tragedy.',
            references: ['John Williams - Star Wars', 'Hans Zimmer - Inception', 'Howard Shore - LOTR']
        },
        {
            id: 'chamber_death',
            name: 'Chamber Death',
            orchestrationMode: 'CHAMBER_QUARTET',
            description: 'Intimate darkness. Sparse strings and low woodwinds with high trauma sensitivity.',
            psychometricSuitability: 'High Vulnerability (>75), High Trauma. For introspective suffering.',
            musicalCharacteristics: {
                harmony: { complexity: 0.6, dissonance: 0.8, modes: ['Phrygian', 'Locrian', 'Harmonic Minor'] },
                rhythm: { division: 8, syncopation: 0.3, swing: false, tempoRange: [40, 70] },
                texture: { density: 0.2, voiceLeading: 0.85 }
            },
            emotionalState: 'Deep sorrow, isolation, existential dread.',
            references: ['Shostakovich - String Quartet No. 8', 'Arvo Pärt - Fratres', 'Górecki - Symphony of Sorrowful Songs']
        },
        {
            id: 'jazz_noir',
            name: 'Jazz Noir',
            orchestrationMode: 'BRASS_ENSEMBLE',
            description: 'Smoke-filled darkness. Muted brass, walking bass, and diminished chords.',
            psychometricSuitability: 'High Machiavellianism, moderate Agreeableness. For morally ambiguous characters.',
            musicalCharacteristics: {
                harmony: { complexity: 0.9, dissonance: 0.7, modes: ['Dorian', 'Altered Scale', 'Diminished'] },
                rhythm: { division: 8, syncopation: 0.7, swing: true, tempoRange: [70, 110] },
                texture: { density: 0.4, voiceLeading: 0.5 }
            },
            emotionalState: 'Mystery, seduction, moral ambiguity.',
            references: ['Miles Davis - Kind of Blue', 'Bernard Herrmann - Taxi Driver', 'Duke Ellington - Mood Indigo']
        },
        {
            id: 'wagnerian',
            name: 'Leitmotif (Wagnerian)',
            orchestrationMode: 'LEITMOTIF_WAGNERIAN',
            description: 'Thematic development and transformation. Each actor\'s leitmotif evolves.',
            psychometricSuitability: 'High Dominance (>70), narrative-driven. For epic character arcs.',
            musicalCharacteristics: {
                harmony: { complexity: 0.7, dissonance: 0.6, modes: ['Chromatic', 'Major', 'Minor'] },
                rhythm: { division: 4, syncopation: 0.1, swing: false, tempoRange: [50, 90] },
                texture: { density: 0.9, voiceLeading: 0.8 }
            },
            emotionalState: 'Destiny, transformation, heroic struggle.',
            references: ['Wagner - Ring Cycle', 'John Williams - Imperial March', 'Howard Shore - Shire Theme']
        },
        {
            id: 'minimalist_void',
            name: 'Minimalist Void',
            orchestrationMode: 'MINIMALIST_GLASS',
            description: 'Extreme sparsity. Single sustained tones, vast silences, and glacial movement.',
            psychometricSuitability: 'Low Extraversion, high Openness. For meditative or nihilistic contexts.',
            musicalCharacteristics: {
                harmony: { complexity: 0.1, dissonance: 0.2, modes: ['Lydian', 'Ionian'] },
                rhythm: { division: 4, syncopation: 0.0, swing: false, tempoRange: [30, 60] },
                texture: { density: 0.1, voiceLeading: 0.6 }
            },
            emotionalState: 'Emptiness, transcendence, cosmic isolation.',
            references: ['Arvo Pärt - Spiegel im Spiegel', 'Morton Feldman - Rothko Chapel', 'Jóhann Jóhannsson - Arrival']
        },
        {
            id: 'cyber_glitch',
            name: 'Cyber Glitch',
            orchestrationMode: 'CYBER_GLITCH',
            description: 'Digital chaos. Stuttering rhythms, microtonal clusters, and algorithmic fragmentation.',
            psychometricSuitability: 'High Aggression (>85), high Entropy. For technological dystopia or madness.',
            musicalCharacteristics: {
                harmony: { complexity: 1.0, dissonance: 1.0, modes: ['Chromatic', 'Whole-Tone', 'Octatonic'] },
                rhythm: { division: 32, syncopation: 0.95, swing: false, tempoRange: [140, 200] },
                texture: { density: 0.3, voiceLeading: 0.0 }
            },
            emotionalState: 'Fragmentation, digital horror, cognitive overload.',
            references: ['Arca - KickII', 'Ben Frost - A U R O R A', 'Trent Reznor - The Social Network']
        },
        {
            id: 'jazz',
            name: 'Cool Jazz Ensemble',
            orchestrationMode: 'BRASS_ENSEMBLE',
            description: 'Extended harmonies (7ths, 9ths), swing rhythms, and improvisational feel.',
            psychometricSuitability: 'High Intelligence (>70), moderate Neuroticism. For sophisticated dialogue.',
            musicalCharacteristics: {
                harmony: { complexity: 0.9, dissonance: 0.6, modes: ['Dorian', 'Mixolydian', 'Blues Scale'] },
                rhythm: { division: 8, syncopation: 0.8, swing: true, tempoRange: [80, 140] },
                texture: { density: 0.5, voiceLeading: 0.4 }
            },
            emotionalState: 'Intellectual cool, urban sophistication.',
            references: ['Bill Evans - Waltz for Debby', 'Dave Brubeck - Take Five', 'Chet Baker - My Funny Valentine']
        },
        {
            id: 'minimalist',
            name: 'Glass/Reich Minimalism',
            orchestrationMode: 'MINIMALIST_GLASS',
            description: 'Repetitive pulse patterns, slowly shifting harmonies, and hypnotic textures.',
            psychometricSuitability: 'High Conscientiousness, moderate Openness. For ritualistic or trance-like scenes.',
            musicalCharacteristics: {
                harmony: { complexity: 0.2, dissonance: 0.1, modes: ['Ionian', 'Lydian'] },
                rhythm: { division: 8, syncopation: 0.1, swing: false, tempoRange: [110, 160] },
                texture: { density: 0.6, voiceLeading: 0.7 }
            },
            emotionalState: 'Meditative flow, gradual transformation.',
            references: ['Philip Glass - Glassworks', 'Steve Reich - Music for 18 Musicians', 'Max Richter - Sleep']
        },
        {
            id: 'avant_garde',
            name: 'Avant-Garde / Atonal',
            orchestrationMode: 'FULL_ORCHESTRA',
            description: 'High entropy, jagged rhythms, and complete harmonic freedom.',
            psychometricSuitability: 'High Aggression (>75), high Openness. For psychological disintegration.',
            musicalCharacteristics: {
                harmony: { complexity: 1.0, dissonance: 1.0, modes: ['Chromatic', 'Whole-Tone', 'Twelve-Tone'] },
                rhythm: { division: 16, syncopation: 0.9, swing: false, tempoRange: [40, 180] },
                texture: { density: 0.3, voiceLeading: 0.1 }
            },
            emotionalState: 'Chaos, madness, existential breakdown.',
            references: ['Ligeti - Atmosphères', 'Penderecki - Threnody', 'Schoenberg - Pierrot Lunaire']
        },
        {
            id: 'chamber',
            name: 'Intimate Chamber',
            orchestrationMode: 'CHAMBER_QUARTET',
            description: 'Delicate, transparent textures for emotional dialogue.',
            psychometricSuitability: 'Moderate profiles. For intimate conversations and emotional nuance.',
            musicalCharacteristics: {
                harmony: { complexity: 0.4, dissonance: 0.3, modes: ['Aeolian', 'Harmonic Minor', 'Dorian'] },
                rhythm: { division: 4, syncopation: 0.1, swing: false, tempoRange: [50, 80] },
                texture: { density: 0.3, voiceLeading: 0.95 }
            },
            emotionalState: 'Intimacy, vulnerability, quiet reflection.',
            references: ['Beethoven - String Quartet Op. 131', 'Schubert - Death and the Maiden', 'Barber - Adagio for Strings']
        },
        {
            id: 'electronic',
            name: 'Dark Electronic',
            orchestrationMode: 'CYBER_GLITCH',
            description: 'Synthesized textures, steady machine pulses, and minor harmonies.',
            psychometricSuitability: 'Low Agreeableness, high Narcissism. For cold, detached characters.',
            musicalCharacteristics: {
                harmony: { complexity: 0.4, dissonance: 0.5, modes: ['Phrygian', 'Locrian', 'Minor Pentatonic'] },
                rhythm: { division: 16, syncopation: 0.3, swing: false, tempoRange: [100, 130] },
                texture: { density: 0.7, voiceLeading: 0.0 }
            },
            emotionalState: 'Industrial coldness, dystopian atmosphere.',
            references: ['Nine Inch Nails - The Downward Spiral', 'Vangelis - Blade Runner', 'Clint Mansell - Requiem for a Dream']
        },
        {
            id: 'baroque',
            name: 'Baroque Counterpoint',
            orchestrationMode: 'CHAMBER_QUARTET',
            description: 'Strict voice leading, ornamented melodies, and driving harmonic rhythm.',
            psychometricSuitability: 'High Intelligence (>70), high Conscientiousness. For intellectual discourse.',
            musicalCharacteristics: {
                harmony: { complexity: 0.3, dissonance: 0.2, modes: ['Ionian', 'Harmonic Minor', 'Dorian'] },
                rhythm: { division: 16, syncopation: 0.1, swing: false, tempoRange: [80, 120] },
                texture: { density: 0.6, voiceLeading: 1.0 }
            },
            emotionalState: 'Order, reason, mathematical beauty.',
            references: ['Bach - Brandenburg Concertos', 'Vivaldi - Four Seasons', 'Handel - Water Music']
        },
        {
            id: 'romantic',
            name: 'Romantic Expressive',
            orchestrationMode: 'FULL_ORCHESTRA',
            description: 'Ebb and flow of tempo, lush harmonies, and high emotional dynamic.',
            psychometricSuitability: 'High Extraversion, high Neuroticism. For passionate emotional expression.',
            musicalCharacteristics: {
                harmony: { complexity: 0.6, dissonance: 0.5, modes: ['Major', 'Minor', 'Chromatic'] },
                rhythm: { division: 8, syncopation: 0.2, swing: false, tempoRange: [40, 100] },
                texture: { density: 0.9, voiceLeading: 0.7 }
            },
            emotionalState: 'Grand passion, sweeping emotion, sublime beauty.',
            references: ['Tchaikovsky - Romeo and Juliet', 'Brahms - Symphony No. 4', 'Rachmaninoff - Piano Concerto No. 2']
        },
        {
            id: 'strings_only',
            name: 'Strings Only',
            orchestrationMode: 'STRINGS_ONLY',
            description: 'Pure string quartet emotionality with rich harmonic voicing.',
            psychometricSuitability: 'Balanced Agreeableness, moderate Neuroticism. For emotional depth without bombast.',
            musicalCharacteristics: {
                harmony: { complexity: 0.5, dissonance: 0.4, modes: ['Aeolian', 'Dorian', 'Mixolydian'] },
                rhythm: { division: 8, syncopation: 0.2, swing: false, tempoRange: [50, 100] },
                texture: { density: 0.7, voiceLeading: 0.9 }
            },
            emotionalState: 'Warmth, melancholy, human connection.',
            references: ['Barber - Adagio for Strings', 'Elgar - Enigma Variations', 'Vaughan Williams - The Lark Ascending']
        },
        {
            id: 'solo_piano',
            name: 'Solo Piano',
            orchestrationMode: 'SOLO_PIANO',
            description: 'Single instrument reduction with full harmonic expression.',
            psychometricSuitability: 'High Openness, varied Neuroticism. For solitary introspection or virtuosic display.',
            musicalCharacteristics: {
                harmony: { complexity: 0.6, dissonance: 0.5, modes: ['All modes accessible'] },
                rhythm: { division: 16, syncopation: 0.3, swing: false, tempoRange: [40, 120] },
                texture: { density: 0.5, voiceLeading: 0.7 }
            },
            emotionalState: 'Solitude, contemplation, or brilliant showmanship.',
            references: ['Chopin - Nocturnes', 'Debussy - Clair de Lune', 'Liszt - Hungarian Rhapsodies']
        }
    ];

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki/features/wizard" className="text-blue-600 hover:underline">← Back to Wizard Overview</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/features/wizard/instrument-assignment" className="text-blue-600 hover:underline">
                    Instrument Assignment →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Palette className="w-10 h-10 text-purple-500" />
                Genre & Style Selection
            </h1>
            <p className="text-gray-600 mb-8">
                Complete guide to all 15 style presets in the ProcessingWizard. Each preset defines
                orchestration mode, harmonic complexity, rhythmic character, and psychometric suitability
                for optimal dramatic expression.
            </p>

            {/* Quick Reference Table */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Quick Reference Matrix</h2>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg text-sm">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-3 py-2 text-left">Style</th>
                                <th className="px-3 py-2 text-left">Mode</th>
                                <th className="px-3 py-2 text-left">Tempo (BPM)</th>
                                <th className="px-3 py-2 text-left">Complexity</th>
                                <th className="px-3 py-2 text-left">Dissonance</th>
                                <th className="px-3 py-2 text-left">Swing</th>
                                <th className="px-3 py-2 text-left">Psychometric Fit</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {stylePresets.map((style) => (
                                <tr key={style.id} className="hover:bg-gray-50">
                                    <td className="px-3 py-2 font-medium">{style.name}</td>
                                    <td className="px-3 py-2 text-xs font-mono">{style.orchestrationMode}</td>
                                    <td className="px-3 py-2">{style.musicalCharacteristics.rhythm.tempoRange.join('-')}</td>
                                    <td className="px-3 py-2">
                                        <div className="w-16 h-2 bg-gray-200 rounded-full">
                                            <div
                                                className="h-full bg-purple-500 rounded-full"
                                                style={{ width: `${style.musicalCharacteristics.harmony.complexity * 100}%` }}
                                            />
                                        </div>
                                    </td>
                                    <td className="px-3 py-2">
                                        <div className="w-16 h-2 bg-gray-200 rounded-full">
                                            <div
                                                className="h-full bg-red-500 rounded-full"
                                                style={{ width: `${style.musicalCharacteristics.harmony.dissonance * 100}%` }}
                                            />
                                        </div>
                                    </td>
                                    <td className="px-3 py-2 text-center">
                                        {style.musicalCharacteristics.rhythm.swing ? '✓' : '—'}
                                    </td>
                                    <td className="px-3 py-2 text-xs text-gray-600">{style.psychometricSuitability}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Detailed Style Profiles */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Complete Style Profiles</h2>

                <div className="space-y-8">
                    {stylePresets.map((style, index) => (
                        <div key={style.id} className="border border-gray-300 rounded-xl overflow-hidden">
                            <div className={`p-5 ${
                                index % 4 === 0 ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                                index % 4 === 1 ? 'bg-gradient-to-r from-purple-500 to-purple-600' :
                                index % 4 === 2 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                                'bg-gradient-to-r from-amber-500 to-amber-600'
                            }`}>
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="text-2xl font-bold text-white mb-1">{style.name}</h3>
                                        <p className="text-white/80 text-sm font-mono">{style.orchestrationMode}</p>
                                    </div>
                                    <span className="px-3 py-1 bg-white/20 rounded-full text-white text-xs font-mono">
                                        {style.id}
                                    </span>
                                </div>
                            </div>

                            <div className="p-6 bg-white space-y-6">
                                <p className="text-gray-700 leading-relaxed">{style.description}</p>

                                <div className="grid md:grid-cols-2 gap-6">
                                    {/* Musical Characteristics */}
                                    <div className="space-y-4">
                                        <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                                            <Music className="w-5 h-5 text-purple-500" />
                                            Musical Characteristics
                                        </h4>

                                        <div className="space-y-3">
                                            <div className="bg-purple-50 p-3 rounded-lg">
                                                <div className="text-xs text-purple-600 uppercase font-bold mb-2">Harmony</div>
                                                <div className="grid grid-cols-2 gap-2 text-sm">
                                                    <div>
                                                        <span className="text-gray-600">Complexity:</span>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="flex-1 h-2 bg-gray-200 rounded-full">
                                                                <div className="h-full bg-purple-500 rounded-full" style={{ width: `${style.musicalCharacteristics.harmony.complexity * 100}%` }} />
                                                            </div>
                                                            <span className="text-xs font-mono">{style.musicalCharacteristics.harmony.complexity.toFixed(1)}</span>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-600">Dissonance:</span>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="flex-1 h-2 bg-gray-200 rounded-full">
                                                                <div className="h-full bg-red-500 rounded-full" style={{ width: `${style.musicalCharacteristics.harmony.dissonance * 100}%` }} />
                                                            </div>
                                                            <span className="text-xs font-mono">{style.musicalCharacteristics.harmony.dissonance.toFixed(1)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="mt-2">
                                                    <span className="text-gray-600 text-xs">Preferred Modes:</span>
                                                    <div className="flex flex-wrap gap-1 mt-1">
                                                        {style.musicalCharacteristics.harmony.modes.map((mode) => (
                                                            <span key={mode} className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs">
                                                                {mode}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-blue-50 p-3 rounded-lg">
                                                <div className="text-xs text-blue-600 uppercase font-bold mb-2">Rhythm</div>
                                                <div className="grid grid-cols-2 gap-2 text-sm">
                                                    <div>
                                                        <span className="text-gray-600">Division:</span>
                                                        <span className="ml-2 font-mono">{style.musicalCharacteristics.rhythm.division}</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-600">Syncopation:</span>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="flex-1 h-2 bg-gray-200 rounded-full">
                                                                <div className="h-full bg-blue-500 rounded-full" style={{ width: `${style.musicalCharacteristics.rhythm.syncopation * 100}%` }} />
                                                            </div>
                                                            <span className="text-xs font-mono">{style.musicalCharacteristics.rhythm.syncopation.toFixed(1)}</span>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-600">Tempo:</span>
                                                        <span className="ml-2 font-mono">{style.musicalCharacteristics.rhythm.tempoRange.join('-')} BPM</span>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-600">Swing:</span>
                                                        <span className="ml-2 font-mono">{style.musicalCharacteristics.rhythm.swing ? 'Yes' : 'No'}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="bg-green-50 p-3 rounded-lg">
                                                <div className="text-xs text-green-600 uppercase font-bold mb-2">Texture</div>
                                                <div className="grid grid-cols-2 gap-2 text-sm">
                                                    <div>
                                                        <span className="text-gray-600">Density:</span>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="flex-1 h-2 bg-gray-200 rounded-full">
                                                                <div className="h-full bg-green-500 rounded-full" style={{ width: `${style.musicalCharacteristics.texture.density * 100}%` }} />
                                                            </div>
                                                            <span className="text-xs font-mono">{style.musicalCharacteristics.texture.density.toFixed(1)}</span>
                                                        </div>
                                                    </div>
                                                    <div>
                                                        <span className="text-gray-600">Voice Leading:</span>
                                                        <div className="flex items-center gap-2 mt-1">
                                                            <div className="flex-1 h-2 bg-gray-200 rounded-full">
                                                                <div className="h-full bg-green-500 rounded-full" style={{ width: `${style.musicalCharacteristics.texture.voiceLeading * 100}%` }} />
                                                            </div>
                                                            <span className="text-xs font-mono">{style.musicalCharacteristics.texture.voiceLeading.toFixed(1)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Psychometric & Emotional Profile */}
                                    <div className="space-y-4">
                                        <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                                            <Brain className="w-5 h-5 text-blue-500" />
                                            Psychometric Profile
                                        </h4>

                                        <div className="bg-blue-50 p-4 rounded-lg">
                                            <div className="text-xs text-blue-600 uppercase font-bold mb-2">Suitability</div>
                                            <p className="text-sm text-blue-800">{style.psychometricSuitability}</p>
                                        </div>

                                        <div className="bg-amber-50 p-4 rounded-lg">
                                            <div className="text-xs text-amber-600 uppercase font-bold mb-2">Emotional State</div>
                                            <p className="text-sm text-amber-800">{style.emotionalState}</p>
                                        </div>

                                        <div className="bg-gray-50 p-4 rounded-lg">
                                            <div className="text-xs text-gray-600 uppercase font-bold mb-2">References</div>
                                            <ul className="text-sm text-gray-700 space-y-1">
                                                {style.references.map((ref) => (
                                                    <li key={ref} className="flex items-start gap-2">
                                                        <span className="text-gray-400 mt-0.5">•</span>
                                                        <span>{ref}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* AI Recommendation Algorithm */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-yellow-500" />
                    AI Recommendation Algorithm
                </h2>
                <p className="text-gray-600 mb-4">
                    The wizard automatically suggests styles based on aggregate character psychometrics:
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
{`function getRecommendedStyle(characters: CharacterConfig[]): string {
  // Average all character psychometrics
  const avg = {
    aggression: average(characters.map(c => c.psychometrics.aggression)),
    vulnerability: average(characters.map(c => c.psychometrics.vulnerability)),
    intelligence: average(characters.map(c => c.psychometrics.intelligence)),
    dominance: average(characters.map(c => c.psychometrics.dominance))
  };

  // Decision tree based on SQL get_recommended_style()
  if (avg.vulnerability > 75) return 'chamber_death';
  if (avg.aggression > 85) return 'cyber_glitch';
  if (avg.aggression > 75) return 'avant_garde';
  if (avg.intelligence > 70) return 'baroque';
  if (avg.dominance > 70) return 'wagnerian';

  return 'orchestral'; // Safe default
}`}
                    </pre>
                </div>

                <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-300">
                    <p className="text-sm text-yellow-800 flex items-start gap-2">
                        <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <span>
                            <strong>Manual Override:</strong> Recommendations are suggestions only. Users can select any style
                            regardless of psychometric fit for creative flexibility.
                        </span>
                    </p>
                </div>
            </section>

            {/* Related Pages */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <div className="grid md:grid-cols-3 gap-4">
                    <Link href="/wiki/features/wizard" className="p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100 transition">
                        <h3 className="font-semibold text-purple-800 mb-2">Wizard Overview</h3>
                        <p className="text-sm text-purple-700">Complete 4-step workflow guide</p>
                    </Link>

                    <Link href="/wiki/features/wizard/instrument-assignment" className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition">
                        <h3 className="font-semibold text-blue-800 mb-2">Instrument Assignment</h3>
                        <p className="text-sm text-blue-700">60+ instruments and DISC mappings</p>
                    </Link>

                    <Link href="/wiki/features/psychometric" className="p-4 bg-red-50 rounded-lg border border-red-200 hover:bg-red-100 transition">
                        <h3 className="font-semibold text-red-800 mb-2">Psychometric Calculus</h3>
                        <p className="text-sm text-red-700">57D vector and personality theory</p>
                    </Link>

                    <Link href="/wiki/features/orchestration" className="p-4 bg-green-50 rounded-lg border border-green-200 hover:bg-green-100 transition">
                        <h3 className="font-semibold text-green-800 mb-2">Orchestration Modes</h3>
                        <p className="text-sm text-green-700">Instrument families and modal selection</p>
                    </Link>

                    <Link href="/wiki/theory/implementation-mapping" className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition">
                        <h3 className="font-semibold text-amber-800 mb-2">Theory Implementation</h3>
                        <p className="text-sm text-amber-700">McKenney-Lacan to code mapping</p>
                    </Link>

                    <Link href="/wiki/features/leitmotif" className="p-4 bg-teal-50 rounded-lg border border-teal-200 hover:bg-teal-100 transition">
                        <h3 className="font-semibold text-teal-800 mb-2">Leitmotif System</h3>
                        <p className="text-sm text-teal-700">Character theme transformation</p>
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
                <p className="mt-2 text-xs">
                    Data Source: <code>musical_styles</code> table + ProcessingWizard FALLBACK_STYLES
                </p>
            </div>
        </div>
    );
}
