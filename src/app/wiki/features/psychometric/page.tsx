'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki Page: Psychometric Calculus
 * 
 * 57D vector explanation, DISC/OCEAN/RSI mappings, and McKenney-Lacan theory.
 */
export default function PsychometricPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/ai/psychoscore/dimensions" className="text-blue-600 hover:underline">
                    57D Vector Details →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Psychometric Calculus</h1>
            <p className="text-gray-600 mb-8">
                The ψ → ♪ transformation engine that converts psychological profiles into musical parameters.
            </p>

            {/* 57D Vector Overview */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">57D Psychometric Vector</h2>
                <p className="mb-4">
                    Every psychological profile is encoded as a 57-dimensional vector that captures
                    the complete psychometric state of an individual or group.
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`ψ_vector = [
  DISC[4],        # Dominance, Influence, Steadiness, Compliance
  OCEAN[5],       # Openness, Conscientiousness, Extraversion, Agreeableness, Neuroticism
  RSI[3],         # Real, Symbolic, Imaginary (Lacanian registers)
  Trauma[1],      # τ ∈ [0, 1]
  Entropy[1],     # H ∈ [0, 1]
  DarkTriad[3],   # Narcissism, Machiavellianism, Psychopathy
  Stability[1],   # Borromean knot cohesion
  Defense[8],     # Defense mechanisms (projection, denial, etc.)
  Attachment[4],  # Secure, Anxious, Avoidant, Disorganized
  Cognitive[12],  # Cognitive bias weights
  Extended[15]    # Reserved for domain-specific extensions
] → 57 dimensions total`}
                    </pre>
                </div>
            </section>

            {/* DISC Mapping */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">DISC Profile Mapping</h2>
                <p className="text-gray-600 mb-4">
                    DISC personality dimensions map to instrument family selection and harmonic character:
                </p>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">DISC</th>
                                <th className="px-4 py-2 text-left">Meaning</th>
                                <th className="px-4 py-2 text-left">Instrument Family</th>
                                <th className="px-4 py-2 text-left">Musical Character</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr className="bg-red-50">
                                <td className="px-4 py-2 font-bold text-red-600">D</td>
                                <td className="px-4 py-2">Dominance</td>
                                <td className="px-4 py-2">Brass, Percussion</td>
                                <td className="px-4 py-2">Fortissimo, staccato, driving rhythms</td>
                            </tr>
                            <tr className="bg-yellow-50">
                                <td className="px-4 py-2 font-bold text-yellow-600">I</td>
                                <td className="px-4 py-2">Influence</td>
                                <td className="px-4 py-2">Woodwinds, Harp</td>
                                <td className="px-4 py-2">Lyrical melodies, ornamentation</td>
                            </tr>
                            <tr className="bg-green-50">
                                <td className="px-4 py-2 font-bold text-green-600">S</td>
                                <td className="px-4 py-2">Steadiness</td>
                                <td className="px-4 py-2">Strings (sustained)</td>
                                <td className="px-4 py-2">Legato, consonant harmonies</td>
                            </tr>
                            <tr className="bg-blue-50">
                                <td className="px-4 py-2 font-bold text-blue-600">C</td>
                                <td className="px-4 py-2">Compliance</td>
                                <td className="px-4 py-2">Piano, Choir</td>
                                <td className="px-4 py-2">Structured patterns, counterpoint</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* OCEAN Mapping */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">OCEAN (Big Five) Mapping</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">Openness (O)</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>High → Experimental harmonies, extended techniques</li>
                            <li>Low → Traditional structures, familiar progressions</li>
                        </ul>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">Conscientiousness (C)</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>High → Precise rhythms, clean articulation</li>
                            <li>Low → Rubato, improvisatory elements</li>
                        </ul>
                    </div>

                    <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                        <h3 className="font-semibold text-yellow-800 mb-2">Extraversion (E)</h3>
                        <ul className="text-sm text-yellow-700 space-y-1">
                            <li>High → Loud dynamics, tutti passages</li>
                            <li>Low → Solo instruments, intimate chamber</li>
                        </ul>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">Agreeableness (A)</h3>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>High → Consonant intervals, resolved cadences</li>
                            <li>Low → Dissonance, tension retention</li>
                        </ul>
                    </div>

                    <div className="bg-red-50 p-4 rounded-lg border border-red-200 md:col-span-2">
                        <h3 className="font-semibold text-red-800 mb-2">Neuroticism (N)</h3>
                        <ul className="text-sm text-red-700 space-y-1">
                            <li>High → Minor modes, chromatic motion, unstable tonality</li>
                            <li>Low → Major modes, diatonic harmony, tonal stability</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* RSI Registers */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">RSI Lacanian Registers</h2>
                <p className="text-gray-600 mb-4">
                    Jacques Lacan's three registers determine the modal character of generated music:
                </p>

                <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-green-400 text-sm">
                        {`RSI_to_Mode_Mapping = {
  "Real":      "Phrygian",    # Raw, primal expression
  "Symbolic":  "Ionian",      # Structured, conventional
  "Imaginary": "Lydian"       # Dreamlike, aspirational
}

def dominant_rsi(rsi_vector):
    """Returns the dominant register based on highest value."""
    labels = ['Real', 'Symbolic', 'Imaginary']
    return labels[np.argmax(rsi_vector)]`}
                    </pre>
                </div>
            </section>

            {/* Trauma and Entropy */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Trauma (τ) and Entropy (H)</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                        <h3 className="font-semibold text-red-800 mb-2">Trauma τ ∈ [0, 1]</h3>
                        <p className="text-sm text-red-700 mb-2">
                            Maps to dynamic intensity and harmonic tension.
                        </p>
                        <ul className="text-sm text-red-700 space-y-1">
                            <li>τ = 0.0 → pp (pianissimo), consonant</li>
                            <li>τ = 0.5 → mf (mezzo-forte), moderate tension</li>
                            <li>τ = 1.0 → fff (fortissimo), maximum dissonance</li>
                        </ul>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                        <h3 className="font-semibold text-orange-800 mb-2">Entropy H ∈ [0, 1]</h3>
                        <p className="text-sm text-orange-700 mb-2">
                            Maps to rhythmic complexity and unpredictability.
                        </p>
                        <ul className="text-sm text-orange-700 space-y-1">
                            <li>H = 0.0 → Simple rhythms, predictable patterns</li>
                            <li>H = 0.5 → Moderate syncopation</li>
                            <li>H = 1.0 → Complex polyrhythms, metric modulation</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Dark Triad */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Dark Triad Modulation</h2>
                <p className="text-gray-600 mb-4">
                    The Dark Triad (Narcissism, Machiavellianism, Psychopathy) applies
                    additional transformations to the musical output:
                </p>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-800 text-white">
                            <tr>
                                <th className="px-4 py-2 text-left">Trait</th>
                                <th className="px-4 py-2 text-left">Musical Effect</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr>
                                <td className="px-4 py-2 font-medium">Narcissism</td>
                                <td className="px-4 py-2">Solo prominence, grandiose gestures, virtuosic passages</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">Machiavellianism</td>
                                <td className="px-4 py-2">Deceptive cadences, modal mixture, harmonic misdirection</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">Psychopathy</td>
                                <td className="px-4 py-2">Affective flatness, mechanical repetition, detachment</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Related Links */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <ul className="space-y-2">
                    <li>
                        <Link href="/wiki/ai/psychoscore/dimensions" className="text-blue-600 hover:underline">
                            57D Vector Technical Details →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/theory/implementation-mapping" className="text-blue-600 hover:underline">
                            Theory-to-Code Mapping →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/features/orchestration" className="text-blue-600 hover:underline">
                            Orchestration Modes →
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
