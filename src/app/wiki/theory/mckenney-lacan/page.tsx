'use client';

import Link from 'next/link';
import { ArrowLeft, BookOpen, Brain, GitBranch, Calculator } from 'lucide-react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * McKenney-Lacan Academic Papers Overview
 *
 * Complete index of the McKenney-Lacan theoretical framework integrating
 * Lacanian psychoanalysis, cybernetic personality theory, and computational
 * simulation via Gated Graph Neural Networks.
 *
 * Last Updated: 2026-02-05
 */

export default function McKenneyLacanOverview() {
    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki/theory" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to Theory</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
                                <BookOpen className="w-4 h-4 text-pink-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">McKenney-Lacan Framework</h1>
                                <p className="text-xs text-white/40">Academic Papers • Complete Collection</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Overview Section */}
                <div className="mb-16">
                    <h2 className="text-4xl font-bold mb-6 bg-gradient-to-r from-pink-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
                        The Calculus of the Subject
                    </h2>
                    <p className="text-lg text-white/70 max-w-4xl mb-8">
                        A unified theoretical framework bridging <strong className="text-pink-400">Lacanian psychoanalysis</strong>, <strong className="text-amber-400">Cybernetic Big Five Theory</strong>, and <strong className="text-emerald-400">computational simulation</strong> via Gated Graph Neural Networks. This collection represents a radical synthesis of topology, personality dynamics, and machine learning.
                    </p>

                    <WikiCallout type="info" title="Framework Integration">
                        These papers form the <strong>theoretical foundation</strong> for the PSYCHOSCORE v2 system. The 57-dimensional psychometric vector and Φ (Phi) Transform are direct implementations of equations derived in these works.
                    </WikiCallout>
                </div>

                {/* Three Papers */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-8">The Three Papers</h3>

                    <div className="grid gap-6">
                        {/* Paper 1: Calculus of the Subject */}
                        <Link href="/wiki/theory/mckenney-lacan/calculus-of-subject" className="group">
                            <div className="p-6 rounded-xl border border-pink-500/20 bg-pink-500/5 hover:bg-pink-500/10 transition">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-lg bg-pink-500/20 flex items-center justify-center flex-shrink-0">
                                        <Calculator className="w-6 h-6 text-pink-400" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-xl font-bold mb-2 text-pink-400 group-hover:text-pink-300 transition">
                                            Paper I: The Calculus of the Subject
                                        </h4>
                                        <p className="text-sm text-white/50 mb-4">
                                            <em>A Unified Theory of Lacanian Topology, Cybernetic Psychometrics, and the Non-Linear Dynamics of Discourse</em>
                                        </p>
                                        <div className="space-y-2 text-sm text-white/60">
                                            <p>
                                                <strong className="text-white/80">Core Contribution:</strong> Bridges the psychometric "board" of the Big Five with Lacan's Four Discourses, providing differential equations for conversation dynamics and catastrophe theory for topic shifts.
                                            </p>
                                            <p className="text-xs text-white/40">
                                                Integrates: Cybernetic Big Five Theory, Psychological Entropy, Lacanian Topology, Gottman's Conversation Models, Catastrophe Theory
                                            </p>
                                        </div>
                                        <div className="mt-4 flex items-center gap-2 text-xs text-pink-400">
                                            <span>Read Full Paper →</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Link>

                        {/* Paper 2: gGNN Simulation */}
                        <Link href="/wiki/theory/mckenney-lacan/ggnn-simulation" className="group">
                            <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 hover:bg-purple-500/10 transition">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center flex-shrink-0">
                                        <Brain className="w-6 h-6 text-purple-400" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-xl font-bold mb-2 text-purple-400 group-hover:text-purple-300 transition">
                                            Paper II: Simulating the Calculus via gGNN
                                        </h4>
                                        <p className="text-sm text-white/50 mb-4">
                                            <em>The Morphogenesis of the Signifying Chain: A Computational Simulation of the Lacanian Subject via Gated Graph Neural Networks</em>
                                        </p>
                                        <div className="space-y-2 text-sm text-white/60">
                                            <p>
                                                <strong className="text-white/80">Core Contribution:</strong> Operationalizes Lacanian topology in a computable model. Maps personality traits to GRU gate parameters, enabling simulation of clinical structures (Obsessional, Hysteric, Psychotic).
                                            </p>
                                            <p className="text-xs text-white/40">
                                                Implements: Lacanian Gated Graph Neural Network (L-gGNN), Modified GRU with Personality Parameters, Four Discourses as Computational Graphs
                                            </p>
                                        </div>
                                        <div className="mt-4 flex items-center gap-2 text-xs text-purple-400">
                                            <span>Read Full Paper →</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Link>

                        {/* Paper 3: Grand Synthesis */}
                        <Link href="/wiki/theory/mckenney-lacan/unified-codex" className="group">
                            <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5 hover:bg-amber-500/10 transition">
                                <div className="flex items-start gap-4">
                                    <div className="w-12 h-12 rounded-lg bg-amber-500/20 flex items-center justify-center flex-shrink-0">
                                        <GitBranch className="w-6 h-6 text-amber-400" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="text-xl font-bold mb-2 text-amber-400 group-hover:text-amber-300 transition">
                                            Paper III: The Grand Unified Codex (Omega)
                                        </h4>
                                        <p className="text-sm text-white/50 mb-4">
                                            <em>Synthesis: Merging Math, Music, & Psychohistory</em>
                                        </p>
                                        <div className="space-y-2 text-sm text-white/60">
                                            <p>
                                                <strong className="text-white/80">Core Contribution:</strong> Establishes the isomorphism Φ: Musical Scores ↔ Cyber Logs. Proves that music theory can solve cybersecurity problems through topological equivalence.
                                            </p>
                                            <p className="text-xs text-white/40">
                                                Introduces: Axioms of Psychohistory, Great Dictionary (Music ↔ Math ↔ Cyber), The Omega Point
                                            </p>
                                        </div>
                                        <div className="mt-4 flex items-center gap-2 text-xs text-amber-400">
                                            <span>Read Full Paper →</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    </div>
                </section>

                {/* Key Concepts */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-8">Key Concepts Across Papers</h3>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-5 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="font-bold mb-3 flex items-center gap-2">
                                <span className="text-pink-400">Lacanian Structures</span>
                            </h4>
                            <ul className="space-y-2 text-sm text-white/60">
                                <li>• <strong className="text-white/80">Four Discourses:</strong> Master, University, Hysteric, Analyst</li>
                                <li>• <strong className="text-white/80">Topology:</strong> Torus, Möbius Strip, Borromean Knot</li>
                                <li>• <strong className="text-white/80">Mathemes:</strong> S₁ (Master Signifier), S₂ (Knowledge), $ (Subject), a (Object petit a)</li>
                                <li>• <strong className="text-white/80">The Cut (Scansion):</strong> Punctuation of discourse at moments of maximum tension</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="font-bold mb-3 flex items-center gap-2">
                                <span className="text-amber-400">Cybernetic Parameters</span>
                            </h4>
                            <ul className="space-y-2 text-sm text-white/60">
                                <li>• <strong className="text-white/80">Psychological Entropy (H):</strong> Anxiety from prediction error</li>
                                <li>• <strong className="text-white/80">Stability:</strong> Neuroticism, Conscientiousness, Agreeableness</li>
                                <li>• <strong className="text-white/80">Plasticity:</strong> Openness, Extraversion</li>
                                <li>• <strong className="text-white/80">Trauma (τ):</strong> System shock parameter</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="font-bold mb-3 flex items-center gap-2">
                                <span className="text-purple-400">Computational Architecture</span>
                            </h4>
                            <ul className="space-y-2 text-sm text-white/60">
                                <li>• <strong className="text-white/80">L-gGNN:</strong> Lacanian Gated Graph Neural Network</li>
                                <li>• <strong className="text-white/80">Modified GRU:</strong> Update/Reset gates mapped to personality traits</li>
                                <li>• <strong className="text-white/80">Phase Space:</strong> Attractors, nullclines, catastrophic jumps</li>
                                <li>• <strong className="text-white/80">Free Energy Minimization:</strong> Variational inference as loss function</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="font-bold mb-3 flex items-center gap-2">
                                <span className="text-emerald-400">Musical Isomorphism</span>
                            </h4>
                            <ul className="space-y-2 text-sm text-white/60">
                                <li>• <strong className="text-white/80">Pitch ↔ Sentiment:</strong> Eigenvalues of emotional state</li>
                                <li>• <strong className="text-white/80">Timbre ↔ Identity:</strong> Spectral decomposition of personality</li>
                                <li>• <strong className="text-white/80">Rhythm ↔ Entropy:</strong> Information rate and cognitive load</li>
                                <li>• <strong className="text-white/80">Dissonance ↔ Conflict:</strong> Topological tension requiring resolution</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Implementation Status */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">Implementation in PSYCHOSCORE v2</h3>
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                        <div className="grid md:grid-cols-3 gap-6">
                            <div>
                                <div className="text-3xl font-bold text-emerald-400 mb-2">95%</div>
                                <div className="text-sm text-white/60">Theory Integration Complete</div>
                                <div className="text-xs text-white/40 mt-1">1,122 lines of mathematical code</div>
                            </div>
                            <div>
                                <div className="text-3xl font-bold text-purple-400 mb-2">57D</div>
                                <div className="text-sm text-white/60">Psychometric Vector Space</div>
                                <div className="text-xs text-white/40 mt-1">DISC, OCEAN, RSI, τ, H, Dark Triad, Physics, Biases</div>
                            </div>
                            <div>
                                <div className="text-3xl font-bold text-amber-400 mb-2">Φ</div>
                                <div className="text-sm text-white/60">Transform Function</div>
                                <div className="text-xs text-white/40 mt-1">Maps psychometrics → musical parameters</div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/theory/mckenney-lacan/phd-review" className="p-4 rounded-lg hover:bg-white/5 border border-red-500/20 transition">
                            <h4 className="font-medium text-red-400">PhD Review & Critique</h4>
                            <p className="text-xs text-white/50 mt-1">Critical assessment and SWOT analysis</p>
                        </Link>
                        <Link href="/theory/mckenney-lacan/development-roadmap" className="p-4 rounded-lg hover:bg-white/5 border border-blue-500/20 transition">
                            <h4 className="font-medium text-blue-400">Development Roadmap</h4>
                            <p className="text-xs text-white/50 mt-1">6-12 month improvement plan</p>
                        </Link>
                        <Link href="/wiki/theory/implementation-mapping" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">Theory → Implementation</h4>
                            <p className="text-xs text-white/50 mt-1">The Rosetta Stone mapping</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">PSYCHOSCORE System</h4>
                            <p className="text-xs text-white/50 mt-1">Complete AI architecture</p>
                        </Link>
                        <Link href="/wiki/features/psychometric" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-cyan-400">Psychometric Calculus</h4>
                            <p className="text-xs text-white/50 mt-1">57D vector specification</p>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • McKenney-Lacan Academic Papers</span>
                    <span>Updated 2026-02-05</span>
                </div>
            </footer>
        </div>
    );
}
