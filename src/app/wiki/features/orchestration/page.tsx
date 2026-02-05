'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki Page: Orchestration Modes
 * 
 * 15 orchestration modes, instrument families, style presets, and film score techniques.
 */
export default function OrchestrationPage() {
    const orchestrationModes = [
        { name: 'Heroic', key: 'ionian', instruments: 'Full Orchestra + Brass', character: 'Triumphant, powerful, cinematic' },
        { name: 'Romantic', key: 'lydian', instruments: 'Strings + Woodwinds', character: 'Sweeping, emotional, lyrical' },
        { name: 'Tragic', key: 'aeolian', instruments: 'Low Strings + Choir', character: 'Dark, sorrowful, profound' },
        { name: 'Mysterious', key: 'phrygian', instruments: 'Woodwinds + Harp', character: 'Enigmatic, suspenseful' },
        { name: 'Pastoral', key: 'mixolydian', instruments: 'Woodwinds + Solo Violin', character: 'Peaceful, nature-inspired' },
        { name: 'Battle', key: 'dorian', instruments: 'Percussion + Brass', character: 'Aggressive, driving, intense' },
        { name: 'Ethereal', key: 'lydian', instruments: 'High Strings + Celesta', character: 'Otherworldly, transcendent' },
        { name: 'Gothic', key: 'locrian', instruments: 'Organ + Low Brass', character: 'Dark, ominous, medieval' },
        { name: 'Jazz', key: 'dorian', instruments: 'Rhythm Section + Horns', character: 'Swinging, improvisatory' },
        { name: 'Minimalist', key: 'ionian', instruments: 'Piano + Strings', character: 'Repetitive, hypnotic' },
        { name: 'Electronic', key: 'phrygian', instruments: 'Synths + Processed', character: 'Modern, textural' },
        { name: 'Chamber', key: 'ionian', instruments: 'String Quartet', character: 'Intimate, conversational' },
        { name: 'Choral', key: 'aeolian', instruments: 'SATB Choir', character: 'Sacred, reverential' },
        { name: 'Action', key: 'mixolydian', instruments: 'Full Orchestra', character: 'Fast, rhythmic, energetic' },
        { name: 'Ambient', key: 'lydian', instruments: 'Pads + Drones', character: 'Atmospheric, floating' },
    ];

    const instrumentFamilies = [
        { family: 'Strings', members: ['Violin I', 'Violin II', 'Viola', 'Cello', 'Double Bass'], gm: '41-48' },
        { family: 'Brass', members: ['Trumpet', 'French Horn', 'Trombone', 'Tuba'], gm: '57-64' },
        { family: 'Woodwinds', members: ['Flute', 'Oboe', 'Clarinet', 'Bassoon'], gm: '69-76' },
        { family: 'Percussion', members: ['Timpani', 'Snare', 'Cymbals', 'Glockenspiel'], gm: '113-119' },
        { family: 'Keyboards', members: ['Piano', 'Harpsichord', 'Organ', 'Celesta'], gm: '1-8' },
        { family: 'Choir', members: ['Soprano', 'Alto', 'Tenor', 'Bass'], gm: '53-56' },
    ];

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/features/psychometric" className="text-blue-600 hover:underline">
                    Psychometric Calculus →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Orchestration Modes</h1>
            <p className="text-gray-600 mb-8">
                15 distinct orchestration styles derived from psychometric profiles,
                ranging from heroic film scores to ambient textures.
            </p>

            {/* 15 Orchestration Modes */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">15 Orchestration Modes</h2>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Mode</th>
                                <th className="px-4 py-2 text-left">Key/Scale</th>
                                <th className="px-4 py-2 text-left">Instruments</th>
                                <th className="px-4 py-2 text-left">Character</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {orchestrationModes.map((mode, i) => (
                                <tr key={mode.name} className={i % 2 === 0 ? '' : 'bg-gray-50'}>
                                    <td className="px-4 py-2 font-medium">{mode.name}</td>
                                    <td className="px-4 py-2 font-mono text-sm">{mode.key}</td>
                                    <td className="px-4 py-2 text-sm">{mode.instruments}</td>
                                    <td className="px-4 py-2 text-sm text-gray-600">{mode.character}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Instrument Families */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Instrument Families</h2>
                <p className="text-gray-600 mb-4">
                    General MIDI program numbers for orchestral instrument assignment:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {instrumentFamilies.map((family) => (
                        <div key={family.family} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                            <div className="flex justify-between items-center mb-2">
                                <h3 className="font-semibold">{family.family}</h3>
                                <span className="text-xs font-mono bg-gray-200 px-2 py-1 rounded">
                                    GM {family.gm}
                                </span>
                            </div>
                            <ul className="text-sm text-gray-600 space-y-1">
                                {family.members.map((m) => (
                                    <li key={m}>• {m}</li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </section>

            {/* Style Presets */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Style Presets</h2>
                <p className="text-gray-600 mb-4">
                    Pre-configured combinations of orchestration parameters for specific genres:
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">🎬 Film Score</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>Full Orchestra</li>
                            <li>Dynamic range: pp → fff</li>
                            <li>Leitmotif development</li>
                            <li>John Williams / Hans Zimmer style</li>
                        </ul>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">🎻 Classical</h3>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>Period-appropriate ensemble</li>
                            <li>Sonata form awareness</li>
                            <li>Counterpoint emphasis</li>
                            <li>Mozart / Beethoven style</li>
                        </ul>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">🎹 Contemporary</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>Extended techniques</li>
                            <li>Non-traditional timbres</li>
                            <li>Spectral harmonies</li>
                            <li>Minimalist patterns</li>
                        </ul>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                        <h3 className="font-semibold text-orange-800 mb-2">🎮 Game Audio</h3>
                        <ul className="text-sm text-orange-700 space-y-1">
                            <li>Loopable sections</li>
                            <li>Adaptive layers</li>
                            <li>Action/ambient transitions</li>
                            <li>Epic battle ready</li>
                        </ul>
                    </div>

                    <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                        <h3 className="font-semibold text-red-800 mb-2">🎭 Theatrical</h3>
                        <ul className="text-sm text-red-700 space-y-1">
                            <li>Dramatic arcs</li>
                            <li>Character themes</li>
                            <li>Underscore techniques</li>
                            <li>Sondheim / Lloyd Webber style</li>
                        </ul>
                    </div>

                    <div className="bg-teal-50 p-4 rounded-lg border border-teal-200">
                        <h3 className="font-semibold text-teal-800 mb-2">🌌 Ambient</h3>
                        <ul className="text-sm text-teal-700 space-y-1">
                            <li>Slow evolution</li>
                            <li>Drone foundations</li>
                            <li>Texture over melody</li>
                            <li>Brian Eno style</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Modal Selections */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Modal Selections</h2>
                <p className="text-gray-600 mb-4">
                    Musical modes selected based on RSI register dominance:
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`# Modal mapping from psychometric state
def get_mode_from_psychometrics(rsi, trauma, entropy):
    dominant = dominant_rsi(rsi)
    
    mode_map = {
        'Real': 'phrygian',      # Raw, primal
        'Symbolic': 'ionian',    # Structured
        'Imaginary': 'lydian'    # Dreamlike
    }
    
    base_mode = mode_map[dominant]
    
    # Trauma modulation
    if trauma > 0.7:
        # Shift to darker parallel mode
        base_mode = darken_mode(base_mode)
    
    # Entropy modulation
    if entropy > 0.7:
        # Add chromatic alterations
        base_mode = add_chromaticism(base_mode)
    
    return base_mode`}
                    </pre>
                </div>
            </section>

            {/* Film Score Techniques */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Film Score Techniques</h2>

                <div className="space-y-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">Leitmotif Development</h3>
                        <p className="text-sm text-gray-600">
                            Character themes undergo transformation based on narrative arc.
                            Includes techniques from Williams (Star Wars, Indiana Jones) and
                            Shore (Lord of the Rings).
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">Mickey-Mousing Avoidance</h3>
                        <p className="text-sm text-gray-600">
                            Sophisticated underscore that supports rather than duplicates
                            on-screen action. Used for professional film scoring quality.
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">Temp Track Replacement</h3>
                        <p className="text-sm text-gray-600">
                            Generate original music that captures the emotional qualities
                            of a temp track while maintaining originality.
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">Adaptive Transitions</h3>
                        <p className="text-sm text-gray-600">
                            Smooth transitions between orchestration modes for scenes
                            that evolve emotionally (e.g., tension → release).
                        </p>
                    </div>
                </div>
            </section>

            {/* Wizard Orchestration Mode */}
            <section className="mb-12 bg-blue-50 border border-blue-200 rounded-lg p-6">
                <h2 className="text-2xl font-semibold mb-4 text-blue-900">Wizard Orchestration Mode</h2>
                <p className="text-gray-700 mb-4">
                    The Music Conductor Wizard integrates orchestration modes directly into the genre selection workflow.
                    Users select a genre style preset, which automatically maps to an orchestration mode and style parameters.
                </p>

                <div className="bg-white p-4 rounded-lg border border-blue-100 mb-4">
                    <h3 className="font-semibold mb-3 text-blue-800">Wizard-Driven Orchestration Mapping</h3>
                    <div className="space-y-2 text-sm">
                        <p><strong>Genre Selection (Wizard):</strong> User selects genre from style presets</p>
                        <p><strong>↓ Orchestration Mode Set:</strong> Genre automatically maps to 15 orchestration modes</p>
                        <p><strong>↓ Instrument Assignment:</strong> Mode determines primary instrument families</p>
                        <p><strong>↓ Playback Execution:</strong> Mode applies during score synthesis and playback</p>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-blue-100 mb-4">
                    <h3 className="font-semibold mb-3 text-blue-800">Wizard Preset to Mode Mapping</h3>
                    <div className="space-y-2 text-sm">
                        <p>🎬 <strong>Film Score</strong> → FULL_ORCHESTRA (John Williams / Hans Zimmer techniques)</p>
                        <p>🎻 <strong>Classical</strong> → CHAMBER or ROMANTIC (period-appropriate ensemble)</p>
                        <p>🎹 <strong>Contemporary</strong> → ELECTRONIC or MINIMALIST (extended techniques)</p>
                        <p>🎮 <strong>Game Audio</strong> → BATTLE or ACTION (adaptive loopable sections)</p>
                        <p>🎭 <strong>Theatrical</strong> → HEROIC or ROMANTIC (character themes)</p>
                        <p>🌌 <strong>Ambient</strong> → AMBIENT or ETHEREAL (slow evolution, drones)</p>
                    </div>
                </div>

                <p className="text-gray-700 text-sm">
                    When users step through the wizard's genre selection screen, they implicitly select an orchestration mode.
                    This eliminates the need for separate orchestration configuration, making the wizard experience streamlined
                    while maintaining the full power of 15 orchestration modes.
                </p>

                <div className="mt-4 p-3 bg-blue-100 rounded-lg">
                    <p className="text-sm text-blue-900">
                        <strong>Wizard Link:</strong> Navigate to
                        <Link href="/wizard/genre-selection" className="text-blue-700 hover:underline ml-1">
                            /wizard/genre-selection
                        </Link>
                        to see how orchestration modes are selected.
                    </p>
                </div>
            </section>

            {/* Related Links */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <ul className="space-y-2">
                    <li>
                        <Link href="/wizard/genre-selection" className="text-blue-600 hover:underline">
                            Wizard Genre Selection →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/features/psychometric" className="text-blue-600 hover:underline">
                            Psychometric Calculus →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/features/leitmotif" className="text-blue-600 hover:underline">
                            Leitmotif Transformation System →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/ai/psychoscore" className="text-blue-600 hover:underline">
                            PSYCHOSCORE Architecture →
                        </Link>
                    </li>
                </ul>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-01-22</p>
            </div>
        </div>
    );
}
