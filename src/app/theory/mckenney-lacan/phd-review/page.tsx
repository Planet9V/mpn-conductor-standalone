'use client';

import Link from 'next/link';
import { ArrowLeft, AlertCircle, CheckCircle, AlertTriangle, Info, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * McKenney-Lacan PhD Review & Critique
 *
 * Critical assessment of "The Calculus of the Subject" dissertation.
 * Based on doctoral-level review conducted February 2026.
 *
 * Updated: 2026-02-05
 * Version: 1.0.0
 */

function CollapsibleSection({
    title,
    children,
    icon: Icon,
    defaultOpen = false
}: {
    title: string;
    children: React.ReactNode;
    icon: any;
    defaultOpen?: boolean
}) {
    const [isOpen, setIsOpen] = useState(defaultOpen);

    return (
        <div className="border border-white/10 rounded-xl overflow-hidden mb-4">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full p-5 flex items-center justify-between bg-white/5 hover:bg-white/10 transition"
            >
                <div className="flex items-center gap-3">
                    <Icon className="w-5 h-5" />
                    <h3 className="text-lg font-semibold text-left">{title}</h3>
                </div>
                {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            </button>
            {isOpen && (
                <div className="p-6 bg-black/20">
                    {children}
                </div>
            )}
        </div>
    );
}

function SWOTCard({
    type,
    items
}: {
    type: 'strength' | 'weakness' | 'opportunity' | 'threat';
    items: { id: string; title: string; description: string }[]
}) {
    const colors = {
        strength: { border: 'border-emerald-500/20', bg: 'bg-emerald-500/5', text: 'text-emerald-400', icon: CheckCircle },
        weakness: { border: 'border-red-500/20', bg: 'bg-red-500/5', text: 'text-red-400', icon: AlertCircle },
        opportunity: { border: 'border-amber-500/20', bg: 'bg-amber-500/5', text: 'text-amber-400', icon: Info },
        threat: { border: 'border-orange-500/20', bg: 'bg-orange-500/5', text: 'text-orange-400', icon: AlertTriangle }
    };

    const { border, bg, text, icon: Icon } = colors[type];
    const labels = { strength: 'STRENGTHS', weakness: 'WEAKNESSES', opportunity: 'OPPORTUNITIES', threat: 'THREATS' };

    return (
        <div className={`p-6 rounded-xl border ${border} ${bg}`}>
            <h3 className={`font-bold ${text} mb-4 flex items-center gap-2`}>
                <Icon className="w-5 h-5" />
                {labels[type]}
            </h3>
            <div className="space-y-4">
                {items.map(item => (
                    <div key={item.id} className="pb-4 border-b border-white/5 last:border-0">
                        <h4 className="font-semibold text-white mb-2">{item.id}: {item.title}</h4>
                        <p className="text-sm text-white/60">{item.description}</p>
                    </div>
                ))}
            </div>
        </div>
    );
}

export default function PhDReviewPage() {
    const strengths = [
        {
            id: 'S1',
            title: 'Genuine Interdisciplinary Synthesis',
            description: 'Meaningful integration across psychoanalytic theory, personality psychology, nonlinear dynamics, topology, and machine learning. Shows deep engagement with source materials from each field.'
        },
        {
            id: 'S2',
            title: 'Mathematical Formalization Attempt',
            description: 'Provides differential equations, explicit GNN architecture specifications, catastrophe theory potential functions. Makes theory potentially testable - a crucial advance over unfalsifiable psychoanalytic claims.'
        },
        {
            id: 'S3',
            title: 'Novel Conceptual Mappings',
            description: 'DISC ↔ Four Discourses and Personality ↔ RNN Gates mappings are genuinely original and generate testable hypotheses about personality-discourse correlations.'
        },
        {
            id: 'S4',
            title: 'Strong Citation Base',
            description: 'Demonstrates genuine scholarship with DeYoung, Gottman, Lacan, catastrophe theory, and GNN literature properly integrated into the argument.'
        },
        {
            id: 'S5',
            title: 'Clear, Sophisticated Writing',
            description: 'Well-structured, mathematically precise, accessible to interdisciplinary readers. Writing quality is PhD-level and demonstrates intellectual maturity.'
        }
    ];

    const weaknesses = [
        {
            id: 'W1',
            title: '🔴 FATAL FLAW - Zero Empirical Validation',
            description: 'NOT a completed PhD thesis. ZERO participants recruited, conversations recorded, models implemented, hypotheses tested, or data analyzed. Makes empirical claims without empirical evidence.'
        },
        {
            id: 'W2',
            title: '🔴 CRITICAL ERROR - False Isomorphism Claim',
            description: 'Asserts mathematical isomorphism between Musical Scores and Cyber Logs without proper proof. Shows function composition exists, NOT bijective structure-preserving isomorphism.'
        },
        {
            id: 'W3',
            title: 'Gottman Equations - Misapplication',
            description: 'Uses equations as window dressing without actual parameter values, data fitting, or validation. This is mathematical theater, not rigorous application.'
        },
        {
            id: 'W4',
            title: 'Catastrophe Theory - Unjustified Application',
            description: 'No operational definitions of control parameters, no data fitting, no demonstration that model fits better than alternatives. Repeats 1970s over-application mistakes.'
        },
        {
            id: 'W5',
            title: 'Personality-as-Hyperparameters - Category Error',
            description: 'Conflates inter-individual personality variation with intra-network hyperparameters. Fundamental conceptual error about what traits are.'
        },
        {
            id: 'W6',
            title: 'The "Subject" is Undefined Across Ontologies',
            description: 'Oscillates between incompatible definitions: trajectory, void, vector, node position. Never resolves this ontological confusion.'
        },
        {
            id: 'W7',
            title: 'Missing Critical Sections',
            description: 'No Methods, Results, Limitations, or Ethical Considerations sections. For a PhD thesis, these omissions are fatal.'
        },
        {
            id: 'W8',
            title: 'Grandiose Unsubstantiated Claims',
            description: '"We have built the bridge between the Two Cultures" and "The theorem is complete" without peer review, replication, or empirical validation.'
        },
        {
            id: 'W9',
            title: 'No Engagement with Critiques',
            description: 'No discussion of critics of psychoanalytic formalization (Grünbaum, Sokal & Bricmont), alternative models, or Lacan\'s own anti-empiricism.'
        },
        {
            id: 'W10',
            title: 'Reproducibility Crisis Vulnerabilities',
            description: '13+ free parameters without pre-registration, held-out test sets, or comparison to baselines. Could appear to work on one dataset and fail completely on another.'
        }
    ];

    const opportunities = [
        {
            id: 'O1',
            title: 'Computational Psychodynamics is Underexplored',
            description: 'Very few researchers attempt computational models of psychoanalytic theory. If properly empirically grounded, this work could pioneer a new subfield.'
        },
        {
            id: 'O2',
            title: 'DISC-Four Discourses Mapping is Testable',
            description: 'Generates specific hypotheses: Do high-D individuals use more imperatives? Do high-I individuals ask more questions? Doable with 30-50 participants in 3-6 months.'
        },
        {
            id: 'O3',
            title: 'GNN for Discourse Modeling is Legitimate',
            description: 'Using graph neural networks for conversational dynamics is a growing field. The core GNN approach has merit even without psychoanalytic interpretation.'
        },
        {
            id: 'O4',
            title: 'Catastrophe Theory for Phase Transitions',
            description: 'With real data (coded transcripts with timestamped shifts), catastrophe models COULD provide explanatory power for sudden conversational shifts.'
        },
        {
            id: 'O5',
            title: 'Personality-Parameterized Models',
            description: 'The idea that different personality profiles process conversation differently IS testable. Either correlation exists (supports theory) or doesn\'t (falsifies theory) - both publishable.'
        }
    ];

    const threats = [
        {
            id: 'T1',
            title: 'Pseudoscience Risk',
            description: 'Combination of contested psychoanalysis, complex mathematics, and zero data creates serious risk of dismissal as pseudoscience - echoes the Sokal Hoax pattern.'
        },
        {
            id: 'T2',
            title: 'Disciplinary Rejection from ALL Sides',
            description: 'Psychoanalysts reject quantification, psychologists reject lack of data, mathematicians reject loose formalism, ML researchers reject unimplemented model. Falls between ALL disciplinary stools.'
        },
        {
            id: 'T3',
            title: 'Reproducibility Crisis',
            description: 'Overfitting risk (13+ parameters), researcher degrees of freedom, no pre-registration, bold claims creating pressure to find supporting evidence.'
        },
        {
            id: 'T4',
            title: 'Ethical Concerns Unaddressed',
            description: 'Modeling "the unconscious" has implications: reification, pathologization, privacy, consent, determinism, weaponization. A thesis touching human subjectivity MUST address these.'
        }
    ];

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
                            <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                                <FileText className="w-4 h-4 text-red-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">PhD Review & Critique</h1>
                                <p className="text-xs text-white/40">McKenney-Lacan Framework Assessment</p>
                            </div>
                        </div>
                    </div>
                    <div className="text-xs text-white/40">Updated: 2026-02-05</div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Executive Summary */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        Critical Assessment of the McKenney-Lacan Theoretical Framework
                    </h2>
                    <p className="text-lg text-white/60 max-w-5xl mb-6">
                        Doctoral dissertation review of "The Calculus of the Subject" and associated works.
                        Conducted as pre-submission PhD committee evaluation (February 2026).
                    </p>

                    <div className="grid md:grid-cols-3 gap-4 mb-8">
                        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5">
                            <h3 className="text-red-400 font-bold mb-2">Recommendation</h3>
                            <p className="text-2xl font-bold text-red-400">MAJOR REVISIONS</p>
                            <p className="text-xs text-white/50 mt-2">Cannot pass in current form</p>
                        </div>
                        <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
                            <h3 className="text-amber-400 font-bold mb-2">Additional Work</h3>
                            <p className="text-2xl font-bold text-amber-400">6-12 Months</p>
                            <p className="text-xs text-white/50 mt-2">Substantial empirical component needed</p>
                        </div>
                        <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <h3 className="text-blue-400 font-bold mb-2">Documents Reviewed</h3>
                            <p className="text-2xl font-bold text-blue-400">~33,000 words</p>
                            <p className="text-xs text-white/50 mt-2">Three papers analyzed</p>
                        </div>
                    </div>

                    <WikiCallout type="warning" title="Verdict">
                        This dissertation presents an intellectually ambitious attempt to synthesize Lacanian psychoanalysis with computational personality theory.
                        However, it suffers from <strong>fatal methodological flaws</strong>: zero empirical validation, mathematical errors, premature formalization,
                        and category confusion. <strong>This is an excellent PhD proposal, NOT yet a completed PhD thesis.</strong>
                    </WikiCallout>
                </div>

                {/* Core Problems */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">Core Problems</h3>
                    <div className="grid gap-4">
                        <div className="p-6 rounded-xl border border-red-500/20 bg-red-500/5">
                            <h4 className="text-red-400 font-bold mb-2 flex items-center gap-2">
                                <AlertCircle className="w-5 h-5" />
                                🔴 Zero Empirical Validation
                            </h4>
                            <p className="text-white/70">
                                Not a single data point collected, analyzed, or reported. No participants, no conversations recorded,
                                no transcripts coded, no questionnaires administered, no models implemented. Makes empirical claims without empirical evidence.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-red-500/20 bg-red-500/5">
                            <h4 className="text-red-400 font-bold mb-2 flex items-center gap-2">
                                <AlertCircle className="w-5 h-5" />
                                🔴 False Isomorphism Claim
                            </h4>
                            <p className="text-white/70">
                                Asserts mathematical isomorphism Φ: L → M (logs to music) without proper proof. Shows function composition exists,
                                NOT bijective structure-preserving mapping. This error undermines credibility with mathematicians.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-orange-500/20 bg-orange-500/5">
                            <h4 className="text-orange-400 font-bold mb-2 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5" />
                                🟡 Category Error: Personality as Hyperparameters
                            </h4>
                            <p className="text-white/70">
                                Conflates inter-individual personality variation (differences between people) with intra-network hyperparameters
                                (settings within one model). Fundamental conceptual error about what traits are.
                            </p>
                        </div>
                        <div className="p-6 rounded-xl border border-orange-500/20 bg-orange-500/5">
                            <h4 className="text-orange-400 font-bold mb-2 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5" />
                                🟡 Missing Critical Sections
                            </h4>
                            <p className="text-white/70">
                                No Methods section, no Results section, no Limitations section, no Ethical Considerations.
                                For a PhD thesis, these omissions are fatal.
                            </p>
                        </div>
                    </div>
                </section>

                {/* SWOT Analysis */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">Detailed SWOT Analysis</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <SWOTCard type="strength" items={strengths} />
                        <SWOTCard type="weakness" items={weaknesses} />
                        <SWOTCard type="opportunity" items={opportunities} />
                        <SWOTCard type="threat" items={threats} />
                    </div>
                </section>

                {/* Mathematical Errors */}
                <CollapsibleSection title="Critical Mathematical Errors to Fix" icon={AlertCircle}>
                    <div className="space-y-6">
                        <div>
                            <h4 className="font-bold text-red-400 mb-3">Error 1: Free Energy Equation</h4>
                            <div className="bg-black/50 p-4 rounded mb-2">
                                <p className="text-sm text-white/50 mb-2">Current (Incorrect):</p>
                                <code className="text-red-400">F = E_q[ln q(θ) - ln p(θ, data)]</code>
                            </div>
                            <div className="bg-black/50 p-4 rounded">
                                <p className="text-sm text-white/50 mb-2">Correct:</p>
                                <code className="text-emerald-400">F = E_q[ln q(θ) - ln p(θ|data)] = KL(q||p) + Constant</code>
                            </div>
                            <p className="text-sm text-white/60 mt-3">
                                The difference: p(θ, data) is the JOINT distribution. p(θ|data) is the CONDITIONAL (posterior).
                                Variational Free Energy is about approximating the posterior, not the joint.
                            </p>
                        </div>

                        <div>
                            <h4 className="font-bold text-red-400 mb-3">Error 2: Isomorphism Claim</h4>
                            <div className="bg-black/50 p-4 rounded mb-2">
                                <p className="text-sm text-white/50 mb-2">Current (Incorrect):</p>
                                <code className="text-red-400">"We assert that there exists an isomorphism Φ: L → M"</code>
                            </div>
                            <p className="text-sm text-white/60 mt-3">
                                Problems: Not proven, likely false (mapping loses information), "proof sketch" only shows composition exists.
                            </p>
                            <div className="bg-black/50 p-4 rounded mt-3">
                                <p className="text-sm text-white/50 mb-2">Fix:</p>
                                <code className="text-emerald-400">Change to "interpretative correspondence" or "homomorphism"</code>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-bold text-red-400 mb-3">Error 3: Bifurcation Set Application</h4>
                            <div className="bg-black/50 p-4 rounded mb-2">
                                <code className="text-amber-400">27α² - 4β³ = 0 (mentioned but not applied)</code>
                            </div>
                            <p className="text-sm text-white/60 mt-3">
                                Problems: Never shown how to calculate α and β from data. Never shown where bifurcation actually occurs.
                                No empirical validation. Need operational definitions: α = f(conversation_data).
                            </p>
                        </div>
                    </div>
                </CollapsibleSection>

                {/* Three Paths Forward */}
                <CollapsibleSection title="Three Paths Forward" icon={Info} defaultOpen={true}>
                    <div className="space-y-6">
                        <div className="p-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                            <h4 className="font-bold text-emerald-400 mb-3 flex items-center gap-2">
                                <CheckCircle className="w-5 h-5" />
                                Path A: Embrace Empirical Psychology (Recommended)
                            </h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>• Implement the model in actual PyTorch code</li>
                                <li>• Collect pilot data (even 10-20 participants)</li>
                                <li>• Report results honestly (even null findings are publishable)</li>
                                <li>• Build incrementally toward full validation</li>
                                <li>• Timeline: 6-12 months</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5">
                            <h4 className="font-bold text-amber-400 mb-3 flex items-center gap-2">
                                <Info className="w-5 h-5" />
                                Path B: Clearly Frame as Theoretical/Philosophical Work
                            </h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>• Retitle as "theoretical framework for future research"</li>
                                <li>• Acknowledge speculative status throughout</li>
                                <li>• Provide detailed empirical research proposals</li>
                                <li>• Submit to theoretical/philosophical journals</li>
                                <li>• Timeline: 3-6 months</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <h4 className="font-bold text-blue-400 mb-3 flex items-center gap-2">
                                <FileText className="w-5 h-5" />
                                Path C: Split into Three Papers
                            </h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>• Paper 1: Theoretical synthesis (philosophical/conceptual)</li>
                                <li>• Paper 2: Computational architecture (implementation details)</li>
                                <li>• Paper 3: Empirical validation (pilot + full study results)</li>
                                <li>• Timeline: 12-18 months for full sequence</li>
                            </ul>
                        </div>
                    </div>
                </CollapsibleSection>

                {/* Publication Strategy */}
                <CollapsibleSection title="Publication Strategy" icon={FileText}>
                    <div className="space-y-6">
                        <div>
                            <h4 className="font-bold text-red-400 mb-3">Current Status: UNPUBLISHABLE</h4>
                            <div className="grid md:grid-cols-2 gap-3">
                                <div className="p-3 rounded border border-red-500/20 bg-red-500/5 text-sm">
                                    <span className="text-red-400">❌</span> Psychology journals (no data)
                                </div>
                                <div className="p-3 rounded border border-red-500/20 bg-red-500/5 text-sm">
                                    <span className="text-red-400">❌</span> Cognitive Science (no experiments)
                                </div>
                                <div className="p-3 rounded border border-red-500/20 bg-red-500/5 text-sm">
                                    <span className="text-red-400">❌</span> ML conferences (no implementation)
                                </div>
                                <div className="p-3 rounded border border-red-500/20 bg-red-500/5 text-sm">
                                    <span className="text-red-400">❌</span> Top psychoanalytic journals (violates anti-empiricism)
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-bold text-amber-400 mb-3">After Phase 1-2 Revisions (Theoretical)</h4>
                            <div className="grid md:grid-cols-2 gap-3">
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> Theory & Psychology
                                </div>
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> New Ideas in Psychology
                                </div>
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> Philosophical Psychology
                                </div>
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> Synthese
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-bold text-emerald-400 mb-3">After Phase 4 (Full Implementation + Data)</h4>
                            <div className="grid md:grid-cols-2 gap-3">
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> Computational Psychiatry
                                </div>
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> PLOS ONE
                                </div>
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> Journal of Mathematical Psychology
                                </div>
                                <div className="p-3 rounded border border-emerald-500/20 bg-emerald-500/5 text-sm">
                                    <span className="text-emerald-400">✅</span> Cognitive Science
                                </div>
                            </div>
                        </div>
                    </div>
                </CollapsibleSection>

                {/* Final Verdict */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">Final Verdict & Assessment</h3>
                    <div className="p-8 rounded-xl border border-amber-500/20 bg-amber-500/5">
                        <h4 className="text-2xl font-bold text-amber-400 mb-4">This is an excellent PhD PROPOSAL.</h4>
                        <h4 className="text-2xl font-bold text-red-400 mb-6">It is NOT yet a completed PhD THESIS.</h4>

                        <div className="space-y-4 text-white/70">
                            <p>
                                Despite harsh critique, you HAVE achieved something valuable: identified a genuine research gap,
                                proposed a novel synthesis, specified testable hypotheses, demonstrated technical competence,
                                and written at PhD level.
                            </p>
                            <p className="font-semibold text-white">
                                The core insight is valuable: Personality may modulate conversational processing through parameters
                                analogous to neural network gates. This deserves rigorous empirical testing.
                            </p>
                            <p>
                                With 6-12 months of additional empirical work, this could become a significant contribution to
                                computational psychodynamics. Without empirical validation, it remains an interesting speculation.
                            </p>
                            <p className="text-lg font-bold text-amber-400 mt-6">
                                The choice is yours.
                            </p>
                        </div>

                        <div className="mt-8 p-6 rounded-lg bg-black/50 border border-white/10">
                            <table className="w-full text-sm">
                                <thead className="text-white/40 text-xs uppercase">
                                    <tr>
                                        <th className="text-left pb-2">Criterion</th>
                                        <th className="text-center pb-2">Grade</th>
                                        <th className="text-left pb-2">Comments</th>
                                    </tr>
                                </thead>
                                <tbody className="text-white/70">
                                    <tr className="border-t border-white/5">
                                        <td className="py-2">Theoretical Contribution</td>
                                        <td className="text-center text-emerald-400">B+</td>
                                        <td>Interesting synthesis with novel mappings</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-2">Mathematical Rigor</td>
                                        <td className="text-center text-amber-400">C</td>
                                        <td>Errors (isomorphism, Free Energy); incomplete proofs</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-2">Empirical Support</td>
                                        <td className="text-center text-red-400">F</td>
                                        <td>Zero data collected or analyzed</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-2">Writing Quality</td>
                                        <td className="text-center text-emerald-400">B+</td>
                                        <td>Clear, well-structured, sophisticated</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-2">Literature Engagement</td>
                                        <td className="text-center text-blue-400">B</td>
                                        <td>Good breadth but missing critics and alternatives</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-2">Methodological Soundness</td>
                                        <td className="text-center text-orange-400">D</td>
                                        <td>No methods section; no reproducibility plan</td>
                                    </tr>
                                    <tr className="border-t border-white/5">
                                        <td className="py-2 font-bold">Overall</td>
                                        <td className="text-center text-amber-400 font-bold">C+/B-</td>
                                        <td className="font-bold">Impressive proposal, incomplete thesis</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Related Links */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/theory/mckenney-lacan/development-roadmap" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-emerald-400">Development Roadmap</h4>
                            <p className="text-xs text-white/50 mt-1">6-12 month improvement plan</p>
                        </Link>
                        <Link href="/wiki/theory/implementation-mapping" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Theory → Implementation</h4>
                            <p className="text-xs text-white/50 mt-1">Current working implementation</p>
                        </Link>
                        <Link href="/wiki/features/psychometric" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Psychometric System</h4>
                            <p className="text-xs text-white/50 mt-1">57D vector specification</p>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • PhD Review & Critique</span>
                    <span>v1.0.0 • Updated 2026-02-05</span>
                </div>
            </footer>
        </div>
    );
}
