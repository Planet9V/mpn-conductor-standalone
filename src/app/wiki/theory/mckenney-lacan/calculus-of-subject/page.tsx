'use client';

import Link from 'next/link';
import { ArrowLeft, Calculator, Brain, TrendingUp, GitBranch, Zap } from 'lucide-react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * The Calculus of the Subject
 *
 * A Unified Theory of Lacanian Topology, Cybernetic Psychometrics,
 * and the Non-Linear Dynamics of Discourse
 *
 * Complete academic paper converting McKenney-Lacan theory into
 * computational framework.
 *
 * Last Updated: 2026-02-05
 */

export default function CalculusOfSubject() {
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
                            <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
                                <Calculator className="w-4 h-4 text-pink-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">The Calculus of the Subject</h1>
                                <p className="text-xs text-white/40">Paper I • McKenney-Lacan Framework</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Paper Title */}
                <div className="mb-12 pb-8 border-b border-white/10">
                    <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
                        The Calculus of the Subject
                    </h2>
                    <p className="text-xl text-white/70 mb-6">
                        A Unified Theory of Lacanian Topology, Cybernetic Psychometrics, and the Non-Linear Dynamics of Discourse
                    </p>
                    <div className="flex flex-wrap gap-3 text-sm">
                        <span className="px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400">Lacanian Topology</span>
                        <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400">Cybernetic Big Five</span>
                        <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400">Catastrophe Theory</span>
                        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">Differential Equations</span>
                    </div>
                </div>

                {/* Table of Contents */}
                <WikiCallout type="info" title="Table of Contents">
                    <nav className="space-y-2 text-sm">
                        <a href="#intro" className="block text-cyan-400 hover:text-cyan-300">1. Introduction: The Geometrization of the Psyche</a>
                        <a href="#cybernetic" className="block text-cyan-400 hover:text-cyan-300">2. The Cybernetic Architecture of the Self</a>
                        <a href="#topology" className="block text-cyan-400 hover:text-cyan-300">3. The Topological Calculus: Lacan's Structural Algebra</a>
                        <a href="#conversation" className="block text-cyan-400 hover:text-cyan-300">4. The Mathematics of Conversation</a>
                        <a href="#dialectics" className="block text-cyan-400 hover:text-cyan-300">5. The Dialectics of Conversation</a>
                        <a href="#synthesis" className="block text-cyan-400 hover:text-cyan-300">6. Synthesis: The Physics of Subjectivity</a>
                    </nav>
                </WikiCallout>

                {/* Section 1: Introduction */}
                <section id="intro" className="mt-12 mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Brain className="w-6 h-6 text-pink-400" />
                        1. Introduction: The Geometrization of the Psyche
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            The history of psychological theory is bifurcated by a profound epistemological schism. On one bank stands the Galilean tradition of <strong className="text-amber-400">Psychometrics</strong>, exemplified by the Five-Factor Model (Big Five) and the cybernetic theories of personality espoused by researchers such as Colin DeYoung and Jordan Peterson. This tradition posits the human subject as a measurable entity, a cluster of stable traits that can be quantified, statistically analyzed, and mapped onto a Cartesian "board" of personality.
                        </p>

                        <p>
                            On the opposite bank stands the structuralist and post-structuralist tradition of <strong className="text-pink-400">Lacanian Psychoanalysis</strong>. For Jacques Lacan, the subject is not an object of measurement but an effect of the signifier—a discontinuity, a void, or a "cut" in the Real. Lacan famously declared that "mathemes are not measurement," rejecting the metric quantification of the ego in favor of <strong>Topology</strong>—the study of surfaces, knots, and holes that retain their structural integrity under deformation.
                        </p>

                        <WikiCallout type="success" title="Radical Synthesis">
                            This paper proposes a <strong>Calculus of the Subject</strong> that integrates the regulatory parameters of cybernetic personality theory with the topological structuralism of Lacan. By treating personality traits as the "initial conditions" and "control parameters" of a dynamical system, we construct a rigorous mathematical model of human subjectivity.
                        </WikiCallout>

                        <p>
                            The model aligns the "board" of the Big Five with Lacan's <strong>Four Discourses</strong>, interprets the "Dark Factor" of personality through the lens of <strong>jouissance</strong>, and formalizes the "dialectics" of conversation as a trajectory through a non-linear phase space.
                        </p>
                    </div>
                </section>

                {/* Section 2: Cybernetic Architecture */}
                <section id="cybernetic" className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <TrendingUp className="w-6 h-6 text-amber-400" />
                        2. The Cybernetic Architecture of the Self
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            To bridge the gap between the measurable trait and the elusive subject, we must first reground the Big Five in physics and information theory. The most robust theoretical framework for this is <strong className="text-amber-400">Cybernetic Big Five Theory (CB5T)</strong>, which redefines personality traits as parameters of evolved cybernetic mechanisms designed to manage information and pursue goals.
                        </p>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">2.1 The Thermodynamic Basis: Psychological Entropy</h4>

                        <p>
                            The fundamental problem of any biological or cognitive system is the management of <strong>Entropy</strong>. In thermodynamics, entropy is a measure of disorder; in information theory (Shannon entropy), it measures the uncertainty of a signal. Jordan Peterson posits that the psychological equivalent of entropy is <strong className="text-red-400">Anxiety</strong>.
                        </p>

                        <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5 my-6">
                            <h5 className="font-bold mb-3 text-amber-400">Utility Function with Entropic Term</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded overflow-x-auto">
                                <code className="text-emerald-400">
                                    U(g) = U(x̂) + β
                                    <br />
                                    <span className="text-white/50">where β = χN</span>
                                </code>
                            </div>
                            <p className="text-sm text-white/60 mt-3">
                                Here, <code className="text-pink-400">N</code> is the quantity of psychological entropy (uncertainty/complexity) and <code className="text-pink-400">χ</code> is the subject's preference for entropy—the mathematical formalization of <strong>Openness/Intellect</strong>.
                            </p>
                        </div>

                        <ul className="list-disc list-inside space-y-2 my-4">
                            <li><strong className="text-emerald-400">High Openness (χ &gt; 0):</strong> The subject possesses a dopaminergic system that treats information—even chaotic information—as an incentive reward. They are "entropy-philic."</li>
                            <li><strong className="text-red-400">High Neuroticism (χ &lt; 0):</strong> The subject possesses a hyper-sensitive error-detection system. Prediction error signals existential threat. They are "entropy-phobic."</li>
                        </ul>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">2.2 The "Board" as a Cybernetic Phase Space</h4>

                        <p>
                            Peterson's "UnderstandMyself" report visualizes personality as a "board" of sliders representing the ten aspects of the Big Five. This "board" is conceptually a <strong className="text-purple-400">Phase Space definition</strong> for the dynamical system of the self—it sets the "gain parameters" for the differential equations governing behavior.
                        </p>

                        {/* Big Five Table */}
                        <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5 my-6">
                            <table className="w-full text-sm">
                                <thead className="bg-white/5 text-white/60 text-xs uppercase">
                                    <tr>
                                        <th className="py-3 px-4 text-left">Trait</th>
                                        <th className="py-3 px-4 text-left">Aspects</th>
                                        <th className="py-3 px-4 text-left">Cybernetic Function</th>
                                        <th className="py-3 px-4 text-left">Entropic Role</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white/70">
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-bold text-red-400">Neuroticism</td>
                                        <td className="py-3 px-4">Withdrawal, Volatility</td>
                                        <td className="py-3 px-4">Error Sensitivity/Reactivity</td>
                                        <td className="py-3 px-4">Entropy Monitor & Amplification</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-bold text-blue-400">Conscientiousness</td>
                                        <td className="py-3 px-4">Industriousness, Orderliness</td>
                                        <td className="py-3 px-4">Goal Prioritization, Boundary Maintenance</td>
                                        <td className="py-3 px-4">Entropy Reduction & Exclusion</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-bold text-yellow-400">Extraversion</td>
                                        <td className="py-3 px-4">Enthusiasm, Assertiveness</td>
                                        <td className="py-3 px-4">Reward Prediction, Social Dominance</td>
                                        <td className="py-3 px-4">Energy Input & Social Ordering</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-bold text-green-400">Agreeableness</td>
                                        <td className="py-3 px-4">Compassion, Politeness</td>
                                        <td className="py-3 px-4">Empathic Resonance, Norm Compliance</td>
                                        <td className="py-3 px-4">Social Entropy Damping</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4 font-bold text-purple-400">Openness</td>
                                        <td className="py-3 px-4">Intellect, Openness</td>
                                        <td className="py-3 px-4">Semantic Processing, Aesthetic Engagement</td>
                                        <td className="py-3 px-4">Entropy Resolution & Immersion</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">2.3 The Geometry of Order and Chaos</h4>

                        <p>
                            Peterson's narrative dichotomy of "Order and Chaos" is not metaphysical dualism but a cybernetic necessity described by <strong>Self-Organized Criticality</strong>:
                        </p>

                        <ul className="list-disc list-inside space-y-2 my-4">
                            <li><strong className="text-blue-400">Order:</strong> The domain where P(Error) ≈ 0</li>
                            <li><strong className="text-red-400">Chaos:</strong> The domain where P(Error) → 1</li>
                            <li><strong className="text-amber-400">The Zone of Proximal Development (Meaning):</strong> The boundary layer</li>
                        </ul>

                        <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 my-6">
                            <h5 className="font-bold mb-3 text-purple-400">The Heroic Trajectory</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded">
                                <code className="text-emerald-400">
                                    dKnowledge/dt = f(Chaos) - f(Anxiety)
                                </code>
                            </div>
                            <p className="text-sm text-white/60 mt-3">
                                The subject must expose themselves to enough Chaos to update their map (learning) but not so much that the error signal (Anxiety/Neuroticism) overwhelms the system and causes a collapse of the goal hierarchy.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Section 3: Topological Calculus */}
                <section id="topology" className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <GitBranch className="w-6 h-6 text-pink-400" />
                        3. The Topological Calculus: Lacan's Structural Algebra
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            While psychometrics measures the <em>parameters</em> of the ego, Lacanian psychoanalysis formalizes the <em>logic</em> of the subject ($). Lacan argues that the subject is not a sphere (a consistent unity) but a <strong className="text-pink-400">Topological Object</strong> defined by a lack.
                        </p>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">3.1 Topology vs. Metric: The Geometry of the Void</h4>

                        <p>
                            Lacan critiques the "exact sciences" for relying on measurement, which assumes a stable object. The subject of the unconscious is an "effect of the signifier"—it appears only as a fading, a gap, or a discontinuity. To model this, Lacan utilizes <strong>Topology</strong>, specifically the geometry of surfaces like the <strong>Torus</strong>, the <strong>Möbius Strip</strong>, and the <strong>Klein Bottle</strong>.
                        </p>

                        <div className="grid md:grid-cols-2 gap-6 my-6">
                            <div className="p-5 rounded-xl border border-pink-500/20 bg-pink-500/5">
                                <h5 className="font-bold text-pink-400 mb-3">The Torus</h5>
                                <ul className="space-y-2 text-sm text-white/60">
                                    <li>• <strong>Demand:</strong> The repetitive cycle of articulating needs, circles winding around the body of the torus</li>
                                    <li>• <strong>Desire:</strong> The central void or hole. No matter how many times one circles the body (satisfying demands), one never enters the central void</li>
                                    <li>• <strong>Implication:</strong> The Big Five measures the "texture" of the torus's surface. It cannot measure Desire, which is the topology of the void itself</li>
                                </ul>
                            </div>

                            <div className="p-5 rounded-xl border border-purple-500/20 bg-purple-500/5">
                                <h5 className="font-bold text-purple-400 mb-3">The Möbius Strip</h5>
                                <ul className="space-y-2 text-sm text-white/60">
                                    <li>• Has only one side and one edge</li>
                                    <li>• Models the <strong>Extimacy</strong> of the subject</li>
                                    <li>• The "internal" unconscious is continuous with the "external" Other</li>
                                    <li>• There is no deep inside; the subject is a surface effect</li>
                                </ul>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">3.2 The Rotational Calculus of the Four Discourses</h4>

                        <p>
                            Lacan's theory of the <strong className="text-pink-400">Four Discourses</strong> acts as a "rotational calculus" of social bonds. It is a formal algebraic system where four terms rotate through four positions.
                        </p>

                        <div className="p-6 rounded-xl border border-pink-500/20 bg-pink-500/5 my-6">
                            <h5 className="font-bold mb-4 text-pink-400">The Elements</h5>
                            <div className="grid md:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <strong className="text-white">S₁ (Master Signifier):</strong>
                                    <p className="text-white/60 mt-1">The anchoring point, the command, the identity</p>
                                </div>
                                <div>
                                    <strong className="text-white">S₂ (Knowledge):</strong>
                                    <p className="text-white/60 mt-1">The system, the bureaucracy, the network of signifiers</p>
                                </div>
                                <div>
                                    <strong className="text-white">$ (The Barred Subject):</strong>
                                    <p className="text-white/60 mt-1">The divided, anxious subject; the entropy of the system</p>
                                </div>
                                <div>
                                    <strong className="text-white">a (Objet petit a):</strong>
                                    <p className="text-white/60 mt-1">The surplus enjoyment, the cause of desire, the "remainder"</p>
                                </div>
                            </div>
                        </div>

                        {/* Four Discourses Table */}
                        <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5 my-6">
                            <table className="w-full text-sm">
                                <thead className="bg-white/5 text-white/60 text-xs uppercase">
                                    <tr>
                                        <th className="py-3 px-4 text-left">Discourse</th>
                                        <th className="py-3 px-4 text-left">DISC Profile</th>
                                        <th className="py-3 px-4 text-left">Big Five Cluster</th>
                                        <th className="py-3 px-4 text-left">Entropic State</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white/70">
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4">
                                            <strong className="text-red-400">Master</strong>
                                            <div className="text-xs text-white/40 mt-1">S₁ → S₂</div>
                                        </td>
                                        <td className="py-3 px-4">Dominance (D)</td>
                                        <td className="py-3 px-4">High E, Low A</td>
                                        <td className="py-3 px-4">Low Entropy (Rigid Order)</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4">
                                            <strong className="text-blue-400">University</strong>
                                            <div className="text-xs text-white/40 mt-1">S₂ → a</div>
                                        </td>
                                        <td className="py-3 px-4">Conscientiousness (C)</td>
                                        <td className="py-3 px-4">High C, Low O</td>
                                        <td className="py-3 px-4">Regulated Entropy</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4">
                                            <strong className="text-purple-400">Hysteric</strong>
                                            <div className="text-xs text-white/40 mt-1">$ → S₁</div>
                                        </td>
                                        <td className="py-3 px-4">Influence (I)</td>
                                        <td className="py-3 px-4">High E, High N, High O</td>
                                        <td className="py-3 px-4">High Entropy (Questioning)</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-3 px-4">
                                            <strong className="text-green-400">Analyst</strong>
                                            <div className="text-xs text-white/40 mt-1">a → $</div>
                                        </td>
                                        <td className="py-3 px-4">Steadiness (S)</td>
                                        <td className="py-3 px-4">High A, Low E, Low N</td>
                                        <td className="py-3 px-4">Entropy Catalyst</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">3.3 The Dark Factor (D) and Transgressive Jouissance</h4>

                        <p>
                            Modern psychometrics identifies the <strong className="text-red-400">D-Factor</strong> (Dark Factor) as the core of the Dark Triad (Psychopathy, Narcissism, Machiavellianism). Lacanian theory provides the structural logic for this trait: <strong>Perversion</strong>.
                        </p>

                        <ul className="list-disc list-inside space-y-2 my-4">
                            <li><strong>The Neurotic:</strong> Sacrifices their jouissance (enjoyment) to the Law (S₁) to maintain the social bond</li>
                            <li><strong>The Pervert:</strong> Disavows the Law. They position themselves as the Instrument of the Other's Jouissance</li>
                            <li><strong>The Calculus of D:</strong> The D-factor individual treats the Other not as a subject ($) but as an object (a) to be consumed</li>
                        </ul>

                        <WikiCallout type="warning" title="Entropy Pump">
                            The Dark personality acts as an <strong>Entropy Pump</strong>. They export entropy (chaos/pain) into the environment to maintain their own rigid internal stability.
                        </WikiCallout>
                    </div>
                </section>

                {/* Section 4: Mathematics of Conversation */}
                <section id="conversation" className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Zap className="w-6 h-6 text-amber-400" />
                        4. The Mathematics of Conversation
                    </h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            Having defined the "statical" structures (Board/Topology), we must now model the <strong>Kinematics</strong> of conversation. How do these subjects interact in real-time? A conversation is a non-linear dynamical system characterized by feedback loops, hysteresis, and phase transitions.
                        </p>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">4.1 Differential Equations of Dyadic Interaction</h4>

                        <p>
                            John Gottman, alongside mathematicians like James Murray, developed a system of <strong>Coupled Non-Linear Difference Equations</strong> to model the flow of affect in conversation.
                        </p>

                        <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5 my-6">
                            <h5 className="font-bold mb-3 text-amber-400">Gottman-Murray Equations</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded space-y-2">
                                <code className="text-emerald-400">
                                    W<sub>t+1</sub> = I<sub>W</sub>(W<sub>t</sub>) + R<sub>HW</sub>(H<sub>t</sub>) + A
                                </code>
                                <br />
                                <code className="text-emerald-400">
                                    H<sub>t+1</sub> = I<sub>H</sub>(H<sub>t</sub>) + R<sub>WH</sub>(W<sub>t</sub>) + B
                                </code>
                            </div>
                            <div className="mt-4 text-sm text-white/60 space-y-2">
                                <p><strong>I (Inertia):</strong> Emotional rigidity—High Neuroticism correlates with high negative inertia</p>
                                <p><strong>R (Influence Function):</strong> Coupling term—how much does one speaker affect the other</p>
                                <p><strong>A, B (Set Point):</strong> Resting state determined by Extraversion and Agreeableness</p>
                            </div>
                        </div>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">4.2 Catastrophe Theory: Modeling Topic Shifts and Scansion</h4>

                        <p>
                            Standard calculus models continuous change. However, conversations are marked by <strong>Discontinuities</strong>: sudden realizations, abrupt topic shifts, or explosions of rage. To model this, we require <strong className="text-purple-400">Catastrophe Theory</strong> (René Thom).
                        </p>

                        <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5 my-6">
                            <h5 className="font-bold mb-3 text-purple-400">The Cusp Catastrophe Model</h5>
                            <div className="font-mono text-sm bg-black/50 p-4 rounded mb-3">
                                <code className="text-emerald-400">
                                    V(z) = ¼z⁴ - ½βz² - αz
                                </code>
                            </div>
                            <div className="text-sm text-white/60 space-y-2">
                                <p><strong>z (State Variable):</strong> Conversational Flow or Consensus</p>
                                <p><strong>α (Normal Factor):</strong> Information/Logic—linear accumulation of facts (S₂)</p>
                                <p><strong>β (Splitting Factor):</strong> Emotional Tension/Entropy (The Real/Anxiety)</p>
                            </div>
                        </div>

                        <WikiCallout type="info" title="The Catastrophe">
                            When tension (β) is high, the system enters <strong>Bistability</strong>—simultaneously "Polite" and "Hostile." As Information (α) pushes the system to the edge, the state suddenly drops from the Upper to the Lower sheet. This is the "Topic Shift" or "Outburst"—a trivial comment triggers massive structural collapse because underlying entropy was critical.
                        </WikiCallout>

                        <h4 className="text-xl font-semibold mt-8 mb-4 text-white">4.3 The Lacanian "Cut" (Scansion) as Mathematical Operator</h4>

                        <p>
                            In Lacanian practice, the analyst uses <strong>Scansion</strong> (the variable-length session) to punctuate the discourse. The session does not end by the clock (chronological time) but by the logic of the signifier (logical time).
                        </p>

                        <p>
                            Mathematically, Scansion acts as a <strong className="text-pink-400">Dirac Delta Function</strong> (δ(t)) applied to the flow of speech. The Cut stops the "sliding" of the signified under the signifier, collapsing the wave function of meaning and forcing the subject to retroactively fix the meaning of their speech.
                        </p>
                    </div>
                </section>

                {/* Section 5: Dialectics */}
                <section id="dialectics" className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">5. The Dialectics of Conversation</h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <div className="grid md:grid-cols-2 gap-6 my-6">
                            <div className="p-5 rounded-xl border border-blue-500/20 bg-blue-500/5">
                                <h5 className="font-bold text-blue-400 mb-3">Hegelian Dialectics</h5>
                                <p className="text-sm text-white/60 mb-2"><strong>Formula:</strong> Thesis → Antithesis → Synthesis</p>
                                <p className="text-sm text-white/60 mb-2"><strong>Phase Space:</strong> Trajectory towards a Stable Fixed Point</p>
                                <p className="text-sm text-white/60"><strong>Conversation:</strong> Contradictions are sublated into higher truth. Entropy decreases over time as integration increases.</p>
                            </div>

                            <div className="p-5 rounded-xl border border-pink-500/20 bg-pink-500/5">
                                <h5 className="font-bold text-pink-400 mb-3">Lacanian Dialectics</h5>
                                <p className="text-sm text-white/60 mb-2"><strong>Formula:</strong> S₁ → S₂ → a (Remainder)</p>
                                <p className="text-sm text-white/60 mb-2"><strong>Phase Space:</strong> Trajectory towards a Strange Attractor</p>
                                <p className="text-sm text-white/60"><strong>Conversation:</strong> No Synthesis. Dialogue produces a Remainder (Object a)—something that cannot be said, a misunderstanding that persists.</p>
                            </div>
                        </div>

                        <WikiCallout type="note" title="Sexual Relationship Does Not Exist">
                            The "Sexual Relationship does not exist" means there is no equation that resolves two subjects into unity. A "Lacanian" conversation does not aim for agreement (homeostasis) but for the isolation of the core non-linearity (the Sinthome) that organizes the subject's chaos.
                        </WikiCallout>
                    </div>
                </section>

                {/* Section 6: Synthesis */}
                <section id="synthesis" className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">6. Synthesis: The Physics of Subjectivity</h3>

                    <div className="prose prose-invert max-w-none space-y-4 text-white/70">
                        <p>
                            By integrating these domains, we arrive at a unified <strong className="text-purple-400">"Physics of Subjectivity"</strong>:
                        </p>

                        <ol className="list-decimal list-inside space-y-3 my-6">
                            <li>The <strong>Subject</strong> is a topological surface (Torus) structured by a lack</li>
                            <li><strong>Personality</strong> (Big Five) is the set of Elastic Moduli of this surface—how rigid (Conscientious) or flexible (Open) it is in response to the pressure of the Real (Entropy)</li>
                            <li><strong>Conversation</strong> is the Coupled Oscillation of two such surfaces</li>
                        </ol>

                        <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5 my-6">
                            <h5 className="font-bold mb-4 text-emerald-400">Actionable Conclusion for the "Board"</h5>
                            <div className="space-y-3 text-sm text-white/60">
                                <p>
                                    <strong className="text-red-400">High Neuroticism:</strong> You inhabit a landscape with deep "wells" (negative attractors). You need high "Activation Energy" (Extraversion/Will) to escape them.
                                </p>
                                <p>
                                    <strong className="text-purple-400">High Openness:</strong> You inhabit a flat, chaotic landscape. You need artificial "Walls" (Conscientious habits) to prevent entropy death (dissipation).
                                </p>
                                <p>
                                    <strong className="text-amber-400">The Hero's Journey:</strong> The algorithmic process of voluntarily moving from a Fixed Point (Order) into the Chaotic Region to extract information, and returning to establish a new, more complex Fixed Point.
                                </p>
                            </div>
                        </div>

                        <p className="text-lg font-semibold text-white">
                            The "Calculus of the Subject" is thus the mathematics of navigating the void, using the coordinates of personality to steer the vessel of the ego through the turbulent flows of the Real.
                        </p>
                    </div>
                </section>

                {/* References */}
                <section className="mb-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-xl font-semibold mb-4">Works Cited</h3>
                    <div className="text-xs text-white/50 space-y-2">
                        <p>1. DeYoung, C. G. (2014). Cybernetic Big Five Theory. <em>Journal of Research in Personality</em></p>
                        <p>2. Hirsh, J., Mar, R. A., & Peterson, J. B. (2012). Psychological entropy: A framework for understanding uncertainty-related anxiety</p>
                        <p>3. DeYoung, C. G. (2013). The neuromodulator of exploration: A unifying theory of the role of dopamine in personality</p>
                        <p>4. Peterson, J. B. (1999). Maps of Meaning: The Architecture of Belief</p>
                        <p>5. Lacan, J. (Multiple works on topology and psychoanalysis)</p>
                        <p>6. Gottman, J. M., & Murray, J. D. (1999). The mathematics of marital conflict</p>
                        <p>7. Thom, R. (1972). Structural Stability and Morphogenesis</p>
                        <p className="text-white/40 mt-4">Full bibliography available in source paper</p>
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/theory/mckenney-lacan/ggnn-simulation" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-purple-400">Paper II: gGNN Simulation</h4>
                            <p className="text-xs text-white/50 mt-1">Computational implementation</p>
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
                    <span>MPN Wiki • The Calculus of the Subject</span>
                    <span>Updated 2026-02-05</span>
                </div>
            </footer>
        </div>
    );
}
