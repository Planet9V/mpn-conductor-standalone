'use client';

import Link from 'next/link';
import { ArrowLeft, Brain, GitBranch, Cpu, Zap, Code } from 'lucide-react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * Simulating the Calculus via gGNN
 *
 * The Morphogenesis of the Signifying Chain: A Computational Simulation
 * of the Lacanian Subject via Gated Graph Neural Networks
 *
 * Paper II of the McKenney-Lacan Framework
 *
 * Last Updated: 2026-02-05
 */

export default function GGNNSimulation() {
    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki/theory/mckenney-lacan" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to Framework</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                <Brain className="w-4 h-4 text-purple-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Simulating the Calculus via gGNN</h1>
                                <p className="text-xs text-white/40">Paper II • McKenney-Lacan Framework</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Paper Title */}
                <div className="mb-12 pb-8 border-b border-white/10">
                    <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-cyan-400 bg-clip-text text-transparent">
                        The Morphogenesis of the Signifying Chain
                    </h2>
                    <p className="text-xl text-white/70 mb-6">
                        A Computational Simulation of the Lacanian Subject via Gated Graph Neural Networks
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm">
                        <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">Graph Neural Networks</span>
                        <span className="px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400">Lacanian Topology</span>
                        <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400">GRU Modification</span>
                        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">Computational Psychoanalysis</span>
                    </div>
                </div>

                {/* Abstract */}
                <WikiCallout type="info" title="Abstract">
                    <p className="text-sm text-white/70">
                        We propose a reconciliation of psychoanalytic theory and artificial intelligence through the architectural framework of the <strong className="text-purple-400">Gated Graph Neural Network (gGNN)</strong>. The gGNN, when parameterized by Cybernetic Big Five Theory and constrained by Lacan's Four Discourses, offers a rigorous "Calculus of the Subject"—a computable model of the unconscious capturing dynamics of repression, fixation, and the drive.
                    </p>
                </WikiCallout>

                {/* Section 1: Introduction */}
                <section className="mt-12 mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <GitBranch className="w-6 h-6 text-purple-400" />
                        1. Introduction: The Topological Turn in Computational Psychoanalysis
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            The intersection of psychoanalytic theory and artificial intelligence has long been characterized by profound epistemological dissonance. Psychoanalysis posits a subject defined by lack, a topological structure of knots and surfaces, and a linguistic operation where meaning arises only through differential relations of signifiers. Conversely, deep learning paradigms operate on vector spaces, continuous functions, and optimization of objective functions that assume convergence toward a "ground truth."
                        </p>

                        <WikiCallout type="success" title="The L-gGNN Innovation">
                            The <strong>Lacanian Gated Graph Neural Network (L-gGNN)</strong> provides a substrate where information propagation is governed not just by weights, but by the structural adjacency of the graph itself—mirroring Lacan's assertion that "the unconscious is structured like a language."
                        </WikiCallout>

                        <p>
                            In this model, the "Subject" is not a static node or hidden layer, but a <strong className="text-pink-400">trajectory</strong>—a path integral of the signifier as it traverses the "defiles" of the network structure. By integrating the energetic constraints of CB5T—where personality traits are tuning parameters for entropy management—we provide the "thermodynamics" necessary to animate the Lacanian topology.
                        </p>

                        <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 my-6">
                            <h4 className="font-bold mb-3 text-purple-400">Key Innovations</h4>
                            <ul className="space-y-2 text-sm text-white/60">
                                <li>• <strong>Topology as Computation:</strong> Four Discourses as graph permutations</li>
                                <li>• <strong>Personality as Parameters:</strong> Big Five traits mapped to GRU gates</li>
                                <li>• <strong>Mathemes as Vectors:</strong> S₁, S₂, $, a as high-dimensional embeddings</li>
                                <li>• <strong>Scansion as Operator:</strong> Variable-length sessions via catastrophe detection</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Section 2: L-gGNN Architecture */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Cpu className="w-6 h-6 text-cyan-400" />
                        2. The Architecture of the Lacanian Gated Graph Neural Network
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            The L-gGNN is defined as a directed graph <code className="text-emerald-400">G = (V, E, X)</code>, where nodes V represent the four structural positions of discourse, edges E represent vectors of relation (impossibility, impotence), and the feature matrix X represents the circulating mathemes.
                        </p>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">2.1 The Topology of Positions (V)</h4>

                        <div className="grid md:grid-cols-2 gap-4 my-6">
                            <div className="p-4 rounded-xl border border-cyan-500/20 bg-cyan-500/5">
                                <h5 className="font-bold text-cyan-400 mb-2">v<sub>agt</sub> (Agent)</h5>
                                <p className="text-sm text-white/60">The dominant position, the semblance or speaker. Initiates message passing.</p>
                            </div>
                            <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5">
                                <h5 className="font-bold text-blue-400 mb-2">v<sub>oth</sub> (Other)</h5>
                                <p className="text-sm text-white/60">The locus of work, the listener, or the battery of signifiers.</p>
                            </div>
                            <div className="p-4 rounded-xl border border-purple-500/20 bg-purple-500/5">
                                <h5 className="font-bold text-purple-400 mb-2">v<sub>pro</sub> (Product)</h5>
                                <p className="text-sm text-white/60">The outcome, the "waste" or surplus jouissance produced.</p>
                            </div>
                            <div className="p-4 rounded-xl border border-pink-500/20 bg-pink-500/5">
                                <h5 className="font-bold text-pink-400 mb-2">v<sub>tru</sub> (Truth)</h5>
                                <p className="text-sm text-white/60">The hidden support of the agent, the repressed knowledge or cause.</p>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">2.2 Directed Edges and Adjacency Matrix</h4>

                        <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 my-6">
                            <h5 className="font-bold mb-3 text-purple-400">Adjacency Matrix A ∈ ℝ⁴ˣ⁴</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded overflow-x-auto">
                                <code className="text-emerald-400">
                                    ⎡ 0  1  0  0 ⎤<br />
                                    ⎢ 0  0  1  0 ⎥<br />
                                    ⎢ 0  0  0  1 ⎥<br />
                                    ⎣ 1  0  0  0 ⎦
                                </code>
                            </div>
                            <div className="mt-4 text-sm text-white/60">
                                <p><strong>Symbolic Axis:</strong> v<sub>agt</sub> → v<sub>oth</sub> → v<sub>pro</sub> (explicit speech)</p>
                                <p><strong>Real Axis:</strong> v<sub>pro</sub> → v<sub>tru</sub> → v<sub>agt</sub> (feedback, trauma, latent causality)</p>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">2.3 Vectorizing the Mathemes</h4>

                        <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5 my-6">
                            <table className="w-full text-sm">
                                <thead className="bg-white/5 text-white/60 text-xs uppercase">
                                    <tr>
                                        <th className="py-3 px-4 text-left">Matheme</th>
                                        <th className="py-3 px-4 text-left">Concept</th>
                                        <th className="py-3 px-4 text-left">Vector Representation</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white/70">
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-mono text-pink-400">S₁</td>
                                        <td className="py-3 px-4">Master Signifier</td>
                                        <td className="py-3 px-4">One-Hot / Orthogonal Vector (sparse, high norm, low entropy)</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-mono text-blue-400">S₂</td>
                                        <td className="py-3 px-4">Knowledge / Battery</td>
                                        <td className="py-3 px-4">Dense Semantic Embedding (distributed, high dimensionality)</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-mono text-purple-400">$</td>
                                        <td className="py-3 px-4">Barred Subject</td>
                                        <td className="py-3 px-4">Dropout / Noise Vector (high variance, zero mean)</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-mono text-amber-400">a</td>
                                        <td className="py-3 px-4">Object petit a</td>
                                        <td className="py-3 px-4">Gradient / Residual Vector (error term y - ŷ)</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Section 3: Cybernetic GRU */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Zap className="w-6 h-6 text-amber-400" />
                        3. The Cybernetic GRU: Mapping Psychometrics to Gating Mechanisms
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            The core innovation is the modification of the standard Gated Recurrent Unit (GRU) to reflect the dynamics of the subject. We reinterpret Update and Reset gates as the cybernetic mechanisms of <strong>Stability</strong> and <strong>Plasticity</strong> from CB5T.
                        </p>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">3.1 Lacanian GRU (L-GRU) Equations</h4>

                        <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5 my-6">
                            <h5 className="font-bold mb-3 text-amber-400">Standard GRU Update Equations</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded space-y-2">
                                <code className="text-emerald-400">
                                    r<sub>t</sub> = σ(W<sub>r</sub> x<sub>t</sub> + U<sub>r</sub> h<sub>t-1</sub> + b<sub>r</sub>)
                                </code>
                                <br />
                                <code className="text-emerald-400">
                                    z<sub>t</sub> = σ(W<sub>z</sub> x<sub>t</sub> + U<sub>z</sub> h<sub>t-1</sub> + b<sub>z</sub>)
                                </code>
                                <br />
                                <code className="text-emerald-400">
                                    h̃<sub>t</sub> = tanh(W<sub>h</sub> x<sub>t</sub> + U<sub>h</sub> (r<sub>t</sub> ⊙ h<sub>t-1</sub>) + b<sub>h</sub>)
                                </code>
                                <br />
                                <code className="text-emerald-400">
                                    h<sub>t</sub> = (1 - z<sub>t</sub>) ⊙ h̃<sub>t</sub> + z<sub>t</sub> ⊙ h<sub>t-1</sub>
                                </code>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">3.2 The Reset Gate (r<sub>t</sub>) and Plasticity</h4>

                        <p>
                            The <strong className="text-purple-400">Reset Gate</strong> determines how much of the past hidden state h<sub>t-1</sub> is utilized to compute the new candidate state. This maps to <strong>Plasticity</strong> (Openness/Intellect).
                        </p>

                        <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 my-6">
                            <h5 className="font-bold mb-3 text-purple-400">L-GRU Modification</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded">
                                <code className="text-emerald-400">
                                    r<sub>t</sub> = σ(W<sub>r</sub> x<sub>t</sub> + U<sub>r</sub> h<sub>t-1</sub> + b<sub>r</sub> + λ<sub>O</sub> · θ<sub>O</sub>)
                                </code>
                            </div>
                            <div className="mt-4 text-sm text-white/60 space-y-2">
                                <p><strong>High Openness:</strong> r<sub>t</sub> → 1. System fully integrates history with new input.</p>
                                <p><strong>Low Openness (Rigidity/Repression):</strong> r<sub>t</sub> → 0. System "forgets" or "represses" the connection to past state. This simulates <strong className="text-pink-400">Repression (Verdrängung)</strong>.</p>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">3.3 The Update Gate (z<sub>t</sub>) and Stability</h4>

                        <p>
                            The <strong className="text-blue-400">Update Gate</strong> determines how much of the previous state h<sub>t-1</sub> is carried over. It controls the "inertia" of the system. This maps to <strong>Stability</strong> (Conscientiousness, Inverse Neuroticism).
                        </p>

                        <div className="p-6 rounded-xl border border-blue-500/20 bg-blue-500/5 my-6">
                            <h5 className="font-bold mb-3 text-blue-400">L-GRU Modification</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded">
                                <code className="text-emerald-400">
                                    z<sub>t</sub> = σ(W<sub>z</sub> x<sub>t</sub> + U<sub>z</sub> h<sub>t-1</sub> + b<sub>z</sub> + λ<sub>C</sub> · θ<sub>C</sub> - λ<sub>N</sub> · θ<sub>N</sub>)
                                </code>
                            </div>
                            <div className="mt-4 text-sm text-white/60 space-y-2">
                                <p><strong>High Stability (High C, Low N):</strong> z<sub>t</sub> → 1. System ignores new candidate state and retains old state. Subject is "fixed" on their Master Signifier (S₁).</p>
                                <p><strong>Low Stability (High N):</strong> z<sub>t</sub> → 0 or fluctuates. System is easily overwritten by new inputs. Subject has a "weak ego" and is flooded by discourse of the Other.</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 4: Simulation Dynamics */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">4. Simulation Dynamics: The Calculus of the Discourses</h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            With the architecture defined, we now simulate the <strong>"Quarter Turn"</strong>—the permutation of the mathemes across the positions. This fundamentally alters the computational graph and gradient flow.
                        </p>

                        <div className="grid gap-6 my-8">
                            {/* Master's Discourse */}
                            <div className="p-6 rounded-xl border border-red-500/20 bg-red-500/5">
                                <h4 className="text-xl font-bold mb-3 text-red-400">4.1 Master's Discourse (Governing)</h4>
                                <p className="text-sm text-white/50 mb-3">S₁ → S₂ (Command → Knowledge)</p>
                                <ul className="space-y-2 text-sm text-white/60">
                                    <li>• Agent emits sparse, high-norm vector (S₁)</li>
                                    <li>• Knowledge node (S₂) receives command with maximized Stability (z<sub>t</sub> ↑)</li>
                                    <li>• <strong>Entropy Profile:</strong> System aims for Zero Entropy (total identity)</li>
                                    <li>• <strong>Residue (a):</strong> Loss function non-zero—error term produced but repressed</li>
                                </ul>
                            </div>

                            {/* University Discourse */}
                            <div className="p-6 rounded-xl border border-blue-500/20 bg-blue-500/5">
                                <h4 className="text-xl font-bold mb-3 text-blue-400">4.2 University Discourse (Educating)</h4>
                                <p className="text-sm text-white/50 mb-3">S₂ → a (Knowledge → Object)</p>
                                <ul className="space-y-2 text-sm text-white/60">
                                    <li>• Agent (S₂) attempts to "encalculate" the Object (a)</li>
                                    <li>• Compression algorithm: dense vector of Knowledge tries to encode high-entropy residual</li>
                                    <li>• <strong>Product:</strong> $ (Barred Subject) exhibits high variance and dropout—subject divided by imposed knowledge</li>
                                    <li>• <strong>Hysteresis:</strong> Highly stable but produces increasing alienation over time</li>
                                </ul>
                            </div>

                            {/* Hysteric's Discourse */}
                            <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5">
                                <h4 className="text-xl font-bold mb-3 text-purple-400">4.3 Hysteric's Discourse (Protesting)</h4>
                                <p className="text-sm text-white/50 mb-3">$ → S₁ (Subject → Master)</p>
                                <ul className="space-y-2 text-sm text-white/60">
                                    <li>• Agent ($) is a noise generator sending Error Signal to Master (S₁)</li>
                                    <li>• Master must generate new Knowledge (S₂) to reduce entropy</li>
                                    <li>• <strong>Plasticity Required:</strong> High Openness (O). Master must update parameters</li>
                                    <li>• <strong>Result:</strong> Oscillatory state—high volume of S₂ (Knowledge) as byproduct. Engine of scientific progress</li>
                                </ul>
                            </div>

                            {/* Analyst's Discourse */}
                            <div className="p-6 rounded-xl border border-green-500/20 bg-green-500/5">
                                <h4 className="text-xl font-bold mb-3 text-green-400">4.4 Analyst's Discourse (Revolutionizing)</h4>
                                <p className="text-sm text-white/50 mb-3">a → $ (Object → Subject)</p>
                                <ul className="space-y-2 text-sm text-white/60">
                                    <li>• Agent occupies position of "waste" or "cause"—embodies entropy of system</li>
                                    <li>• <strong>Adversarial Training:</strong> Analyst node sends Residue Vector back to Subject</li>
                                    <li>• Mathematically equivalent to adversarial perturbation in deep learning</li>
                                    <li>• <strong>Outcome:</strong> Subject forced to confront the Real and produce own Master Signifiers (S₁)</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 5: Case Studies */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">6. Case Studies: Simulating Clinical Structures</h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <div className="grid gap-6 my-6">
                            {/* Obsessional */}
                            <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                                <h4 className="text-xl font-bold mb-3 text-amber-400">Simulation A: Obsessional Structure</h4>
                                <p className="text-sm text-white/50 mb-3">High Stability, Low Plasticity</p>
                                <div className="text-sm text-white/60 space-y-2">
                                    <p><strong>Parameters:</strong> θ<sub>C</sub> = 0.9, θ<sub>N</sub> = 0.7, θ<sub>O</sub> = 0.2</p>
                                    <p><strong>Gate Dynamics:</strong> Reset Gate low (repression), Update Gate high (fixation)</p>
                                    <p><strong>Result:</strong> System enters Limit Cycle—repeats same sequence of signifiers without resolving error. The "Symptom" appears as a frozen node in the graph.</p>
                                </div>
                            </div>

                            {/* Hysteric */}
                            <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5">
                                <h4 className="text-xl font-bold mb-3 text-purple-400">Simulation B: Hysteric Structure</h4>
                                <p className="text-sm text-white/50 mb-3">Low Stability, High Plasticity</p>
                                <div className="text-sm text-white/60 space-y-2">
                                    <p><strong>Parameters:</strong> θ<sub>C</sub> = 0.3, θ<sub>N</sub> = 0.8, θ<sub>O</sub> = 0.9</p>
                                    <p><strong>Gate Dynamics:</strong> Reset Gate high (flooding with associations), Update Gate low (labile)</p>
                                    <p><strong>Result:</strong> System exhibits Phase Transitions. Massive production of S₂ (Knowledge). Subject generates endless "theories" but finds no anchor point (S₁).</p>
                                </div>
                            </div>

                            {/* Psychotic */}
                            <div className="p-6 rounded-xl border border-red-500/20 bg-red-500/5">
                                <h4 className="text-xl font-bold mb-3 text-red-400">Simulation C: Psychotic Structure (Foreclosure)</h4>
                                <p className="text-sm text-white/50 mb-3">Topology Failure</p>
                                <div className="text-sm text-white/60 space-y-2">
                                    <p><strong>Parameters:</strong> θ<sub>N</sub> = 1.0, θ<sub>C</sub> = 0.0</p>
                                    <p><strong>Topology:</strong> Edge v<sub>pro</sub> → v<sub>tru</sub> severed. Name-of-the-Father (S₁) rejected from Agent position.</p>
                                    <p><strong>Result:</strong> Vector space collapses. Distance metric becomes meaningless. Attention weights saturate. Exploding Gradients. Free Energy approaches infinity. Hallucinations.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Section 7: Discussion */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">7. Discussion: Implications of the L-gGNN</h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 my-6">
                            <h4 className="font-bold mb-3 text-emerald-400">Second-Order Insight: The Necessity of Resistance</h4>
                            <p className="text-sm text-white/60">
                                A crucial insight: <strong>Subjectivity requires Resistance</strong>. A GNN with perfect transmission (z<sub>t</sub> = 0, r<sub>t</sub> = 1) is a trivial machine with no interiority, no "unconscious." The Lacanian subject emerges precisely from the <em>failure</em> of the network to be transparent. It is the friction of the Update Gate (Fixation) and shadow of the Reset Gate (Repression) that creates the "depth" of the psyche.
                            </p>
                        </div>

                        <div className="p-6 rounded-xl border border-pink-500/20 bg-pink-500/5 my-6">
                            <h4 className="font-bold mb-3 text-pink-400">Third-Order Insight: The Real as Adversarial Limit</h4>
                            <p className="text-sm text-white/60">
                                The L-gGNN reveals that the <strong>Real</strong> is not mystical but computational: it is the <strong>Adversarial Example</strong>. It is the input that exists in high-dimensional vector space but cannot be mapped to the symbolic manifold of the network (S₂). The encounter with the Real is the encounter with the limits of the system's own topology. The "Cut" is the only logical response—a forced stop acknowledging the incompleteness of the algorithm.
                            </p>
                        </div>

                        <WikiCallout type="success" title="Future Outlook: Desiring Machines">
                            This research paves the way for <strong>Computational Psychodynamics</strong>. By adopting the structured, topological approach of the L-gGNN, we can model not just "intelligence" (problem-solving) but "desire" (the recursive pursuit of a missing object). Future work will involve training these L-gGNNs in interactive environments, potentially giving rise to emergent intersubjective structures (Culture).
                        </WikiCallout>
                    </div>
                </section>

                {/* Technical Appendix */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Code className="w-6 h-6 text-emerald-400" />
                        8. Technical Appendix: Implementation Specifications
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">A.1 Adjacency Permutations for Discourses</h4>

                        <div className="p-6 rounded-xl border border-white/10 bg-white/5 my-6">
                            <div className="font-mono text-xs bg-black/50 p-4 rounded space-y-1">
                                <code className="text-emerald-400">Master:     X<sub>M</sub> = [S₁, S₂, a, $]ᵀ</code><br />
                                <code className="text-emerald-400">University: X<sub>U</sub> = [S₂, a, $, S₁]ᵀ</code><br />
                                <code className="text-emerald-400">Hysteric:   X<sub>H</sub> = [$, S₁, S₂, a]ᵀ</code><br />
                                <code className="text-emerald-400">Analyst:    X<sub>A</sub> = [a, $, S₁, S₂]ᵀ</code>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">A.2 The L-GRU Cell (PyTorch Pseudo-code)</h4>

                        <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 my-6">
                            <pre className="text-xs bg-black/50 p-4 rounded overflow-x-auto">
                                <code className="text-emerald-400">{`class LacanianGRUCell(nn.Module):
    def __init__(self, input_size, hidden_size, personality_vector):
        super().__init__()
        self.O, self.C, self.E, self.A, self.N = personality_vector

        # Standard GRU weights
        self.W_z = nn.Linear(input_size + hidden_size, hidden_size)
        self.W_r = nn.Linear(input_size + hidden_size, hidden_size)
        self.W_h = nn.Linear(input_size + hidden_size, hidden_size)

    def forward(self, x, h_prev):
        combined = torch.cat([x, h_prev], dim=1)

        # Reset Gate (Plasticity - Openness)
        bias_r = self.O * SCALING_FACTOR_O
        r_t = torch.sigmoid(self.W_r(combined) + bias_r)

        # Update Gate (Stability - Conscientiousness/Neuroticism)
        bias_z = (self.C * SCALING_FACTOR_C) - (self.N * SCALING_FACTOR_N)
        noise = torch.randn_like(h_prev) * self.N * NOISE_SCALE
        z_t = torch.sigmoid(self.W_z(combined) + bias_z + noise)

        # Candidate State
        combined_reset = torch.cat([x, r_t * h_prev], dim=1)
        h_tilde = torch.tanh(self.W_h(combined_reset)) * (1 + self.E * GAIN_FACTOR)

        # Final State
        h_new = (1 - z_t) * h_tilde + z_t * h_prev
        return h_new`}</code>
                            </pre>
                        </div>
                    </div>
                </section>

                {/* Conclusion */}
                <section className="mb-16 p-6 rounded-xl border border-purple-500/20 bg-purple-500/5">
                    <h3 className="text-xl font-bold mb-4 text-purple-400">Conclusion</h3>
                    <p className="text-white/70">
                        The "Calculus of the Subject" is computable. By integrating the topology of Lacan, the energetics of Cybernetic Big Five Theory, and the architecture of Gated Graph Neural Networks, we have derived a robust simulation framework for the unconscious. The L-gGNN demonstrates that the subject is not an ineffable ghost, but a precise topological effect of the signifier's movement through a gated network. The equations of the L-GRU—modulating memory and fixation through the parameters of plasticity and stability—provide the first rigorous "physics" of the psychoanalytic subject.
                    </p>
                </section>

                {/* References */}
                <section className="mb-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-xl font-semibold mb-4">Works Cited</h3>
                    <div className="text-xs text-white/50 space-y-2">
                        <p>1. Li, Y., et al. (2015). Gated Graph Sequence Neural Networks. Microsoft Research</p>
                        <p>2. DeYoung, C. G. (2014). Cybernetic Big Five Theory</p>
                        <p>3. Hirsh, J., et al. (2012). Psychological Entropy: A Framework for Understanding Uncertainty-Related Anxiety</p>
                        <p>4. Lacan, J. (1969-1970). Seminar XVII: The Other Side of Psychoanalysis</p>
                        <p>5. Friston, K. (2010). The free-energy principle: a unified brain theory</p>
                        <p>6. Thom, R. (1972). Structural Stability and Morphogenesis</p>
                        <p className="text-white/40 mt-4">Full bibliography available in source paper</p>
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/theory/mckenney-lacan/calculus-of-subject" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">Paper I: Calculus of the Subject</h4>
                            <p className="text-xs text-white/50 mt-1">Theoretical foundations</p>
                        </Link>
                        <Link href="/wiki/theory/mckenney-lacan/unified-codex" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-amber-400">Paper III: Unified Codex</h4>
                            <p className="text-xs text-white/50 mt-1">Music-Math-Cyber synthesis</p>
                        </Link>
                        <Link href="/wiki/theory/implementation-mapping" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-emerald-400">Implementation Mapping</h4>
                            <p className="text-xs text-white/50 mt-1">Theory → Code</p>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • Simulating the Calculus via gGNN</span>
                    <span>Updated 2026-02-05</span>
                </div>
            </footer>
        </div>
    );
}
