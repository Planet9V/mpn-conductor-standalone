'use client';

import Link from 'next/link';
import { ArrowLeft, Activity, Zap, Cpu, Brain, Eye, Skull, Atom } from 'lucide-react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * Psychometric Physics Documentation (v2)
 * 
 * Comprehensive documentation of the Control Theory and Physics frameworks
 * used in the PSYCHOSCORE system for psychometric-to-music transformation.
 * 
 * Updated: 2026-02-05 10:00 NZDT
 * Version: 2.1.0
 */

export default function PhysicsPage() {
    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to Wiki</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
                                <Atom className="w-4 h-4 text-pink-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Psychometric Physics (v2)</h1>
                                <p className="text-xs text-white/40">Advanced Frameworks → Control Theory</p>
                            </div>
                        </div>
                    </div>
                    <div className="text-xs text-white/40">
                        Updated: 2026-02-05
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4 text-pink-400">
                        The Physics of <span className="text-white">Desire</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        The Cyborg Conductor models the psyche as a dynamic system seeking equilibrium.
                        This page documents the control theory and physics frameworks from <code className="text-pink-300">ml/psychoscore_v2/models/advanced_extensions.py</code>.
                    </p>
                </div>

                {/* Core Equation: Trauma */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                        <Activity className="w-5 h-5 text-pink-400" />
                        1. The Trauma Function (τ)
                    </h3>
                    <p className="text-white/70 mb-4">
                        Trauma is modeled as an asymptotic barrier. As trauma approaches 1.0, the "emotional mass" of the system becomes infinite,
                        requiring infinite energy (musical complexity) to shift the mood.
                    </p>

                    <WikiCallout type="math" title="Hyperbolic Trauma Mapping">
                        The mood function μ(τ) is defined as a hyperbolic singularity:
                        <br /><br />
                        <code className="text-pink-300 text-lg">
                            {`$$\\mu(\\tau) = \\lim_{\\tau \\to 1} \\frac{-1}{1 - \\tau}$$`}
                        </code>
                        <br /><br />
                        This ensures that high-trauma states result in "Heavy" musical textures (Dark Ambient, Drone).
                    </WikiCallout>

                    <WikiCallout type="citation" title="Code Reference">
                        See <code>ml/psychoscore_v2/models/mckenney_lacan_calculus.py</code> Line 112: <code>trauma_to_velocity()</code>.
                    </WikiCallout>
                </section>

                {/* Core Equation: Entropy */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                        <Zap className="w-5 h-5 text-emerald-400" />
                        2. Shannon Entropy (H)
                    </h3>
                    <p className="text-white/70 mb-4">
                        We use Shannon Entropy to measure the "predictability" of the generated music.
                        High trauma often correlates with high entropy (chaos) or extremely low entropy (catatonia).
                    </p>

                    <WikiCallout type="math" title="Information Density">
                        <code className="text-emerald-300 text-lg">
                            {`$$H(X) = -\\sum_{i=1}^n p(x_i) \\log p(x_i)$$`}
                        </code>
                    </WikiCallout>

                    <WikiCallout type="tip" title="Production Note">
                        In v2, Entropy is mapped directly to the "Guidance Scale" of the Diffusion Model.
                        Higher Entropy = Lower Guidance (More Hallucination).
                    </WikiCallout>

                    <div className="p-4 rounded-lg border border-white/10 bg-white/5 mt-4">
                        <h4 className="font-medium text-emerald-400 mb-2">Entropy → Tempo Mapping</h4>
                        <p className="text-sm text-white/60 mb-2">From <code>mckenney_lacan_calculus.py</code> Line 142:</p>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/20">
                                        <th className="text-left py-2 px-3 text-emerald-400">Entropy Range</th>
                                        <th className="text-left py-2 px-3 text-emerald-400">Tempo Range</th>
                                        <th className="text-left py-2 px-3 text-emerald-400">Time Signature</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white/80">
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 px-3">H &lt; 0.25</td>
                                        <td className="py-2 px-3">40-70 BPM</td>
                                        <td className="py-2 px-3">4/4 (stable)</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 px-3">0.25 ≤ H &lt; 0.5</td>
                                        <td className="py-2 px-3">70-100 BPM</td>
                                        <td className="py-2 px-3">4/4 or 3/4</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 px-3">0.5 ≤ H &lt; 0.75</td>
                                        <td className="py-2 px-3">100-140 BPM</td>
                                        <td className="py-2 px-3">6/8, 5/4 (irregular)</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 px-3">H ≥ 0.75</td>
                                        <td className="py-2 px-3">140-180 BPM</td>
                                        <td className="py-2 px-3">7/8, 11/8 (chaotic)</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Dark Triad Tensor */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                        <Skull className="w-5 h-5 text-red-400" />
                        3. Dark Triad Tensor (RSCH-33)
                    </h3>
                    <p className="text-white/70 mb-4">
                        The Dark Triad Vector models "self-initiated" malicious/dramatic behavior in characters.
                        From <code>advanced_extensions.py</code> Lines 22-103.
                    </p>

                    <WikiCallout type="math" title="Dark Triad Vector">
                        <code className="text-red-300 text-lg">
                            P_DT = [M, N, P] ∈ [0, 1]³
                        </code>
                        <br /><br />
                        Where M = Machiavellianism, N = Narcissism, P = Psychopathy
                    </WikiCallout>

                    <div className="p-4 rounded-lg border border-red-500/30 bg-red-500/5 mt-4">
                        <h4 className="font-medium text-red-400 mb-3">Dark Triad → ADSR Envelope Mapping</h4>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-white/20">
                                        <th className="text-left py-2 px-3 text-red-400">Trait</th>
                                        <th className="text-left py-2 px-3 text-red-400">Attack</th>
                                        <th className="text-left py-2 px-3 text-red-400">Decay</th>
                                        <th className="text-left py-2 px-3 text-red-400">Sustain</th>
                                        <th className="text-left py-2 px-3 text-red-400">Release</th>
                                        <th className="text-left py-2 px-3 text-red-400">Pitch Drift</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white/80">
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 px-3 font-medium">Machiavellianism</td>
                                        <td className="py-2 px-3">0.7 (slow)</td>
                                        <td className="py-2 px-3">0.3</td>
                                        <td className="py-2 px-3">0.9</td>
                                        <td className="py-2 px-3">0.5</td>
                                        <td className="py-2 px-3">-10 cents (flat)</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 px-3 font-medium">Narcissism</td>
                                        <td className="py-2 px-3">0.1 (instant)</td>
                                        <td className="py-2 px-3">0.2</td>
                                        <td className="py-2 px-3">1.0</td>
                                        <td className="py-2 px-3">0.0</td>
                                        <td className="py-2 px-3">+5 cents (sharp)</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 px-3 font-medium">Psychopathy</td>
                                        <td className="py-2 px-3">0.0 (instant)</td>
                                        <td className="py-2 px-3">0.0</td>
                                        <td className="py-2 px-3">0.2</td>
                                        <td className="py-2 px-3">0.1</td>
                                        <td className="py-2 px-3">0 cents (cold)</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p className="text-xs text-white/50 mt-3">
                            <strong>Note:</strong> Psychopathy trait has no vibrato (no empathy) - perfectly tuned but emotionally cold.
                        </p>
                    </div>
                </section>

                {/* Cognitive Bias Mapping */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                        <Brain className="w-5 h-5 text-amber-400" />
                        4. Cognitive Bias Mapping (RSCH-34)
                    </h3>
                    <p className="text-white/70 mb-4">
                        The Kahneman-Tversky framework maps cognitive biases to musical modulation.
                        From <code>advanced_extensions.py</code> Lines 108-146.
                    </p>

                    <div className="grid md:grid-cols-3 gap-4 mb-6">
                        <div className="p-4 rounded-lg border border-amber-500/30 bg-amber-500/5">
                            <h4 className="font-semibold text-amber-400 mb-2">Tier 1: High Impact</h4>
                            <ul className="space-y-1 text-sm text-white/70">
                                <li>• Authority Bias (0.15)</li>
                                <li>• Scarcity Bias (0.12)</li>
                                <li>• Social Proof (0.10)</li>
                                <li>• Anchoring (0.10)</li>
                                <li>• Confirmation Bias (0.12)</li>
                                <li>• Availability Heuristic (0.08)</li>
                            </ul>
                        </div>
                        <div className="p-4 rounded-lg border border-amber-500/20 bg-amber-500/5">
                            <h4 className="font-semibold text-amber-300 mb-2">Tier 2: Medium Impact</h4>
                            <ul className="space-y-1 text-sm text-white/70">
                                <li>• Reciprocity Bias (0.10)</li>
                                <li>• Commitment Bias</li>
                                <li>• Liking Bias</li>
                                <li>• Framing Effect</li>
                                <li>• Optimism Bias (0.12)</li>
                                <li>• Dunning-Kruger (0.11)</li>
                            </ul>
                        </div>
                        <div className="p-4 rounded-lg border border-amber-500/10 bg-amber-500/5">
                            <h4 className="font-semibold text-amber-200/80 mb-2">Tier 3: Context-Dependent</h4>
                            <ul className="space-y-1 text-sm text-white/70">
                                <li>• Status Quo Bias</li>
                                <li>• Sunk Cost Fallacy</li>
                                <li>• Hyperbolic Discounting</li>
                                <li>• Affect Heuristic</li>
                            </ul>
                        </div>
                    </div>

                    <WikiCallout type="info" title="Bias Susceptibility Score">
                        The BSS is calculated as a weighted sum: <code>BSS = Σ(bias_level × weight)</code>.
                        Higher BSS correlates with more "predictable" musical patterns (lower entropy).
                    </WikiCallout>
                </section>

                {/* Lyapunov Stability */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                        <Activity className="w-5 h-5 text-purple-400" />
                        5. Lyapunov Stability Analysis
                    </h3>

                    <WikiCallout type="critical" title="System Warning">
                        The v1 system was prone to "Feedback Loops" where generated sad music made the system sadder.
                        v2 implements a <strong>Lyapunov Controller</strong> to dampen this positive feedback.
                    </WikiCallout>

                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 space-y-4 mt-4">
                        <div className="flex items-start gap-4">
                            <Activity className="w-6 h-6 text-purple-400 mt-1" />
                            <div>
                                <h4 className="font-bold text-white mb-1">Damping Factor (ζ)</h4>
                                <p className="text-sm text-white/60">
                                    We inject a "Damping Factor" into the Recurrent Neural Network (RNN) state.
                                    If Δτ &gt; 0.3 per frame, ζ forces a decay toward the baseline.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <Cpu className="w-6 h-6 text-purple-400 mt-1" />
                            <div>
                                <h4 className="font-bold text-white mb-1">Lyapunov Exponent (λ)</h4>
                                <p className="text-sm text-white/60">
                                    From <code>mckenney_lacan_calculus.py</code> Line 180: <code>lyapunov_exponent()</code>.
                                    Measures system stability. λ &lt; 0 = stable, λ &gt; 0 = chaotic.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-start gap-4">
                            <Zap className="w-6 h-6 text-purple-400 mt-1" />
                            <div>
                                <h4 className="font-bold text-white mb-1">Borromean Stability Index</h4>
                                <p className="text-sm text-white/60">
                                    Measures the interlocking stability of Real-Symbolic-Imaginary registers.
                                    Based on Lacan's Borromean knot topology.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Physics Vector */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white flex items-center gap-2">
                        <Eye className="w-5 h-5 text-blue-400" />
                        6. Psychometric Physics Vector (RSCH-43)
                    </h3>
                    <p className="text-white/70 mb-4">
                        The 3D Physics Vector represents the real-time emotional state during music generation.
                        From <code>advanced_extensions.py</code> Lines 354-424.
                    </p>

                    <div className="grid md:grid-cols-3 gap-4 mb-6">
                        <div className="p-4 rounded-lg border border-blue-500/30 bg-blue-500/5 text-center">
                            <div className="text-3xl font-bold text-blue-400 mb-2">T</div>
                            <h4 className="font-semibold text-white mb-1">Tension</h4>
                            <p className="text-xs text-white/60">
                                Chord → scalar [0,1]<br />
                                tritone = 0.9, major = 0.1
                            </p>
                        </div>
                        <div className="p-4 rounded-lg border border-green-500/30 bg-green-500/5 text-center">
                            <div className="text-3xl font-bold text-green-400 mb-2">L</div>
                            <h4 className="font-semibold text-white mb-1">Libido</h4>
                            <p className="text-xs text-white/60">
                                Dynamics → energy<br />
                                fff = 1.0, ppp = 0.05
                            </p>
                        </div>
                        <div className="p-4 rounded-lg border border-purple-500/30 bg-purple-500/5 text-center">
                            <div className="text-3xl font-bold text-purple-400 mb-2">A</div>
                            <h4 className="font-semibold text-white mb-1">Attractor</h4>
                            <p className="text-xs text-white/60">
                                Lacanian register<br />
                                Real / Symbolic / Imaginary
                            </p>
                        </div>
                    </div>

                    <div className="p-4 rounded-lg border border-white/10 bg-black/40 font-mono text-sm">
                        <p className="text-white/40 mb-2"># ml/psychoscore_v2/models/advanced_extensions.py:411</p>
                        <p className="text-blue-300">def compute_physics_vector(chord, dynamic, analysis_text):</p>
                        <p className="text-blue-300 pl-4">return PhysicsVector(</p>
                        <p className="text-emerald-300 pl-8">tension=chord_to_tension(chord),</p>
                        <p className="text-emerald-300 pl-8">libido=dynamics_to_libido(dynamic),</p>
                        <p className="text-emerald-300 pl-8">attractor=text_to_attractor(analysis_text),</p>
                        <p className="text-blue-300 pl-4">)</p>
                    </div>
                </section>

                {/* Related Documentation */}
                <section className="p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-2 gap-4">
                        <Link href="/wiki/theory/implementation-mapping" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">Theory Implementation Mapping</h4>
                            <p className="text-xs text-white/50 mt-1">How equations map to production code</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore/dimensions" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">57-Dimensional Input Space</h4>
                            <p className="text-xs text-white/50 mt-1">Complete input vector specification</p>
                        </Link>
                        <Link href="/wiki/features/frameworks" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">40+ Theoretical Frameworks</h4>
                            <p className="text-xs text-white/50 mt-1">Psychological models in MPN</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">PSYCHOSCORE System</h4>
                            <p className="text-xs text-white/50 mt-1">Core AI architecture overview</p>
                        </Link>
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • Psychometric Physics v2.1.0</span>
                    <span>Last updated: 2026-02-05 10:00 NZDT</span>
                </div>
            </footer>
        </div>
    );
}
