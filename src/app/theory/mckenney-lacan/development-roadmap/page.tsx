'use client';

import Link from 'next/link';
import { ArrowLeft, Target, Calendar, CheckSquare, Square, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * McKenney-Lacan Development Roadmap
 *
 * 6-12 month improvement plan for doctoral dissertation.
 * Interactive checklist with progress tracking and dependencies.
 *
 * Updated: 2026-02-05
 * Version: 1.0.0
 */

type ChecklistItem = {
    id: string;
    title: string;
    description: string;
    priority: 'critical' | 'essential' | 'recommended';
    dependencies?: string[];
    estimatedHours?: number;
};

function PriorityBadge({ priority }: { priority: 'critical' | 'essential' | 'recommended' }) {
    const colors = {
        critical: 'bg-red-500/20 text-red-400 border-red-500/30',
        essential: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
        recommended: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
    };

    const labels = {
        critical: '🔴 Critical',
        essential: '🟡 Essential',
        recommended: '🟢 Recommended'
    };

    return (
        <span className={`inline-block px-2 py-1 rounded text-xs font-semibold border ${colors[priority]}`}>
            {labels[priority]}
        </span>
    );
}

function ChecklistItemCard({
    item,
    isCompleted,
    onToggle
}: {
    item: ChecklistItem;
    isCompleted: boolean;
    onToggle: () => void;
}) {
    return (
        <div className={`p-5 rounded-xl border transition ${
            isCompleted
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : 'border-white/10 bg-white/5'
        }`}>
            <div className="flex items-start gap-4">
                <button
                    onClick={onToggle}
                    className="mt-1 flex-shrink-0 transition hover:scale-110"
                >
                    {isCompleted ? (
                        <CheckSquare className="w-6 h-6 text-emerald-400" />
                    ) : (
                        <Square className="w-6 h-6 text-white/40 hover:text-white/60" />
                    )}
                </button>
                <div className="flex-1">
                    <div className="flex items-start justify-between gap-4 mb-2">
                        <h4 className={`font-semibold ${isCompleted ? 'text-white/50 line-through' : 'text-white'}`}>
                            {item.id}: {item.title}
                        </h4>
                        <PriorityBadge priority={item.priority} />
                    </div>
                    <p className={`text-sm mb-3 ${isCompleted ? 'text-white/40' : 'text-white/60'}`}>
                        {item.description}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-white/40">
                        {item.estimatedHours && (
                            <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {item.estimatedHours}h
                            </span>
                        )}
                        {item.dependencies && item.dependencies.length > 0 && (
                            <span>
                                Depends on: {item.dependencies.join(', ')}
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function PhaseSection({
    title,
    timeframe,
    description,
    items,
    completedItems,
    onToggle,
    icon: Icon
}: {
    title: string;
    timeframe: string;
    description: string;
    items: ChecklistItem[];
    completedItems: Set<string>;
    onToggle: (id: string) => void;
    icon: any;
}) {
    const completed = items.filter(item => completedItems.has(item.id)).length;
    const total = items.length;
    const percentage = Math.round((completed / total) * 100);

    return (
        <section className="mb-12">
            <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                            <Icon className="w-5 h-5 text-blue-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold">{title}</h3>
                            <p className="text-sm text-white/40">{timeframe}</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <div className="text-2xl font-bold text-blue-400">{percentage}%</div>
                        <div className="text-xs text-white/40">{completed}/{total} complete</div>
                    </div>
                </div>
                <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                    />
                </div>
                <p className="text-sm text-white/60 mt-3">{description}</p>
            </div>

            <div className="space-y-3">
                {items.map(item => (
                    <ChecklistItemCard
                        key={item.id}
                        item={item}
                        isCompleted={completedItems.has(item.id)}
                        onToggle={() => onToggle(item.id)}
                    />
                ))}
            </div>
        </section>
    );
}

export default function DevelopmentRoadmapPage() {
    const [completedItems, setCompletedItems] = useState<Set<string>>(new Set());

    const toggleItem = (id: string) => {
        setCompletedItems(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const phase1Items: ChecklistItem[] = [
        {
            id: '1.1',
            title: 'Revise Framing',
            description: 'Add clear disclaimer at beginning: "This dissertation presents a THEORETICAL FRAMEWORK for integrating Lacanian psychoanalysis with computational personality theory. Does NOT yet include empirical validation."',
            priority: 'critical',
            estimatedHours: 4
        },
        {
            id: '1.2',
            title: 'Fix Mathematical Errors',
            description: 'Correct Free Energy definition (cite Friston properly). Change "isomorphism" to "interpretative correspondence". Remove or clearly mark the false proof.',
            priority: 'critical',
            estimatedHours: 8
        },
        {
            id: '1.3',
            title: 'Add Limitations Section',
            description: 'Write 2-3 pages acknowledging: theoretical/speculative status, no empirical validation, mappings are hypothetical, multiple assumptions untested, alternative frameworks exist, ethical considerations need development.',
            priority: 'critical',
            estimatedHours: 6
        },
        {
            id: '1.4',
            title: 'Reduce Grandiose Claims',
            description: 'Replace "theorem complete" with "framework proposed". Change "we have built the bridge" to "this work proposes a bridge". Add appropriate epistemic humility.',
            priority: 'essential',
            estimatedHours: 3
        },
        {
            id: '1.5',
            title: 'Add Research Questions',
            description: 'Explicitly state testable hypotheses and falsification criteria. What would disprove the theory?',
            priority: 'essential',
            estimatedHours: 4
        }
    ];

    const phase2Items: ChecklistItem[] = [
        {
            id: '2.1',
            title: 'Implement Minimal Model',
            description: 'Build 4-node gGNN in PyTorch Geometric. Use standard GRU cells (without personality modulation initially). Train on ANY sequential data (even synthetic). Demonstrate it runs and converges.',
            priority: 'critical',
            dependencies: ['1.2'],
            estimatedHours: 40
        },
        {
            id: '2.2',
            title: 'Expand Literature Review',
            description: 'Add 10-15 pages covering: computational psychodynamic models (Solms, Carhart-Harris), critics (Grünbaum, Sokal), alternative personality-network models, catastrophe theory critiques (Zahler & Sussmann).',
            priority: 'essential',
            estimatedHours: 30
        },
        {
            id: '2.3',
            title: 'Create Visualizations',
            description: 'Generate figures: graph structure (4 nodes, directed edges), message passing flow animation, hypothetical phase portraits, catastrophe manifold with labeled regions, network architecture diagram.',
            priority: 'essential',
            dependencies: ['2.1'],
            estimatedHours: 20
        },
        {
            id: '2.4',
            title: 'Define Operational Procedures',
            description: 'For each construct, specify measurement protocol. Psychological Entropy = -Σ p(w) log p(w). Master Signifier coding scheme with inter-rater reliability κ > 0.70. Create complete codebook.',
            priority: 'critical',
            estimatedHours: 25
        },
        {
            id: '2.5',
            title: 'Add Ethical Review Section',
            description: 'Write 5-7 pages on: informed consent procedures, privacy protections for conversational data, risks of reifying contested constructs, potential for misuse, limits of deterministic models, human agency considerations.',
            priority: 'essential',
            estimatedHours: 15
        },
        {
            id: '2.6',
            title: 'Defend Lacanian Quantification',
            description: 'Explicitly address: "Lacan rejected quantification, BUT we propose..." Provide defense of why this departure is justified. Engage with critics.',
            priority: 'essential',
            dependencies: ['2.2'],
            estimatedHours: 12
        },
        {
            id: '2.7',
            title: 'Create GitHub Repository',
            description: 'Publish runnable code with documentation, requirements.txt, example notebooks, and clear README. Ensure reproducibility.',
            priority: 'recommended',
            dependencies: ['2.1'],
            estimatedHours: 10
        }
    ];

    const phase3Items: ChecklistItem[] = [
        {
            id: '3.1',
            title: 'Collect Pilot Data',
            description: 'Recruit 10-20 dyads. Administer DISC/Big Five assessments. Record 30-minute conversations. Transcribe and code. Test basic correlations: H1: Dominance correlates with Master\'s Discourse (r > .30). H2: Openness correlates with entropy (r > .25). H3: Topic shifts cluster at high-entropy moments (p < .05).',
            priority: 'critical',
            dependencies: ['2.1', '2.4'],
            estimatedHours: 80
        },
        {
            id: '3.2',
            title: 'Pre-Register Next Studies',
            description: 'Post detailed pre-registration on OSF: specific hypotheses, exact analysis plan, sample size justification (power analysis), exclusion criteria, multiple testing corrections.',
            priority: 'essential',
            dependencies: ['3.1'],
            estimatedHours: 12
        },
        {
            id: '3.3',
            title: 'Write Pilot Study Paper',
            description: 'Complete Methods, Results, Discussion sections. Report all findings (including null results). Compare to baselines. Calculate effect sizes.',
            priority: 'critical',
            dependencies: ['3.1'],
            estimatedHours: 40
        },
        {
            id: '3.4',
            title: 'Get IRB Approval',
            description: 'Submit ethics application for human subjects research. Address informed consent, data storage, privacy, potential harms.',
            priority: 'critical',
            dependencies: ['2.5'],
            estimatedHours: 20
        }
    ];

    const phase4Items: ChecklistItem[] = [
        {
            id: '4.1',
            title: 'Full Implementation and Training',
            description: 'Implement personality-modulated gGNN. Collect 100+ conversations. Train models with cross-validation. Compare to baselines (standard GRU, LSTM, Transformer). Report full results with loss curves, convergence analysis, ablation studies.',
            priority: 'critical',
            dependencies: ['3.1', '3.2'],
            estimatedHours: 120
        },
        {
            id: '4.2',
            title: 'Expand to Multiple Papers',
            description: 'Split dissertation: Paper 1 - Theoretical synthesis (current content, revised). Paper 2 - Computational architecture (implementation). Paper 3 - Empirical validation (pilot + full study).',
            priority: 'recommended',
            dependencies: ['3.3', '4.1'],
            estimatedHours: 60
        },
        {
            id: '4.3',
            title: 'Submit for Publication',
            description: 'Target venues: Theory & Psychology (Paper 1), Neural Networks (Paper 2), Cognitive Science or PLOS ONE (Paper 3). Address peer review feedback.',
            priority: 'recommended',
            dependencies: ['4.2'],
            estimatedHours: 80
        }
    ];

    const allItems = [...phase1Items, ...phase2Items, ...phase3Items, ...phase4Items];
    const totalCompleted = allItems.filter(item => completedItems.has(item.id)).length;
    const totalItems = allItems.length;
    const overallPercentage = Math.round((totalCompleted / totalItems) * 100);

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
                            <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                <Target className="w-4 h-4 text-blue-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Development Roadmap</h1>
                                <p className="text-xs text-white/40">6-12 Month Improvement Plan</p>
                            </div>
                        </div>
                    </div>
                    <div className="text-xs text-white/40">Updated: 2026-02-05</div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Overview */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        McKenney-Lacan Framework: Path to Completion
                    </h2>
                    <p className="text-lg text-white/60 max-w-5xl mb-6">
                        Comprehensive development plan to transform theoretical proposal into empirically-validated doctoral dissertation.
                        Interactive checklist with progress tracking, dependencies, and success criteria.
                    </p>

                    <div className="grid md:grid-cols-4 gap-4 mb-8">
                        <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <h3 className="text-blue-400 font-bold mb-2">Overall Progress</h3>
                            <p className="text-3xl font-bold text-blue-400">{overallPercentage}%</p>
                            <p className="text-xs text-white/50 mt-2">{totalCompleted}/{totalItems} tasks</p>
                        </div>
                        <div className="p-4 rounded-xl border border-red-500/20 bg-red-500/5">
                            <h3 className="text-red-400 font-bold mb-2">Critical Items</h3>
                            <p className="text-3xl font-bold text-red-400">
                                {allItems.filter(i => i.priority === 'critical').length}
                            </p>
                            <p className="text-xs text-white/50 mt-2">Must complete</p>
                        </div>
                        <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5">
                            <h3 className="text-amber-400 font-bold mb-2">Essential Items</h3>
                            <p className="text-3xl font-bold text-amber-400">
                                {allItems.filter(i => i.priority === 'essential').length}
                            </p>
                            <p className="text-xs text-white/50 mt-2">Strongly recommended</p>
                        </div>
                        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                            <h3 className="text-emerald-400 font-bold mb-2">Total Time</h3>
                            <p className="text-3xl font-bold text-emerald-400">
                                {allItems.reduce((sum, item) => sum + (item.estimatedHours || 0), 0)}h
                            </p>
                            <p className="text-xs text-white/50 mt-2">~6-12 months</p>
                        </div>
                    </div>

                    <WikiCallout type="info" title="Interactive Roadmap">
                        Click checkboxes to track your progress. Items are color-coded by priority:
                        <strong className="text-red-400"> 🔴 Critical</strong> (must fix),
                        <strong className="text-amber-400"> 🟡 Essential</strong> (strongly recommended),
                        <strong className="text-emerald-400"> 🟢 Recommended</strong> (improves quality).
                        Dependencies are automatically tracked.
                    </WikiCallout>
                </div>

                {/* Timeline Visualization */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <Calendar className="w-6 h-6 text-blue-400" />
                        Timeline Overview
                    </h3>
                    <div className="grid md:grid-cols-4 gap-4">
                        <div className="p-5 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center text-sm font-bold">1</div>
                                <h4 className="font-bold text-blue-400">PHASE 1</h4>
                            </div>
                            <p className="text-sm text-white/60 mb-2">Weeks 1-2</p>
                            <p className="text-xs text-white/50">{phase1Items.length} items • ~{phase1Items.reduce((s,i) => s+(i.estimatedHours||0), 0)}h</p>
                            <p className="text-xs text-white/40 mt-2">Immediate fixes: framing, errors, limitations</p>
                        </div>
                        <div className="p-5 rounded-xl border border-purple-500/20 bg-purple-500/5">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-sm font-bold">2</div>
                                <h4 className="font-bold text-purple-400">PHASE 2</h4>
                            </div>
                            <p className="text-sm text-white/60 mb-2">Months 1-3</p>
                            <p className="text-xs text-white/50">{phase2Items.length} items • ~{phase2Items.reduce((s,i) => s+(i.estimatedHours||0), 0)}h</p>
                            <p className="text-xs text-white/40 mt-2">Implementation, literature, ethics</p>
                        </div>
                        <div className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-sm font-bold">3</div>
                                <h4 className="font-bold text-amber-400">PHASE 3</h4>
                            </div>
                            <p className="text-sm text-white/60 mb-2">Months 4-6</p>
                            <p className="text-xs text-white/50">{phase3Items.length} items • ~{phase3Items.reduce((s,i) => s+(i.estimatedHours||0), 0)}h</p>
                            <p className="text-xs text-white/40 mt-2">Pilot data collection and analysis</p>
                        </div>
                        <div className="p-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                            <div className="flex items-center gap-2 mb-3">
                                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-sm font-bold">4</div>
                                <h4 className="font-bold text-emerald-400">PHASE 4</h4>
                            </div>
                            <p className="text-sm text-white/60 mb-2">Months 7-12</p>
                            <p className="text-xs text-white/50">{phase4Items.length} items • ~{phase4Items.reduce((s,i) => s+(i.estimatedHours||0), 0)}h</p>
                            <p className="text-xs text-white/40 mt-2">Full validation and publication</p>
                        </div>
                    </div>
                </section>

                {/* Phase 1: Immediate */}
                <PhaseSection
                    title="PHASE 1: IMMEDIATE"
                    timeframe="Weeks 1-2"
                    description="Critical fixes to framing, mathematical errors, and limitations. Sets appropriate expectations and eliminates egregious errors that damage credibility."
                    items={phase1Items}
                    completedItems={completedItems}
                    onToggle={toggleItem}
                    icon={AlertCircle}
                />

                {/* Phase 2: Short-term */}
                <PhaseSection
                    title="PHASE 2: SHORT-TERM"
                    timeframe="Months 1-3"
                    description="Implement minimal model, expand literature review, create visualizations, and define operational procedures. Proves technical feasibility and scholarly thoroughness."
                    items={phase2Items}
                    completedItems={completedItems}
                    onToggle={toggleItem}
                    icon={TrendingUp}
                />

                {/* Phase 3: Medium-term */}
                <PhaseSection
                    title="PHASE 3: MEDIUM-TERM"
                    timeframe="Months 4-6"
                    description="Collect pilot data with 10-20 dyads, test basic correlations, pre-register next studies. Transforms from pure theory to empirically-grounded framework."
                    items={phase3Items}
                    completedItems={completedItems}
                    onToggle={toggleItem}
                    icon={Target}
                />

                {/* Phase 4: Long-term */}
                <PhaseSection
                    title="PHASE 4: LONG-TERM"
                    timeframe="Months 7-12"
                    description="Full implementation with 100+ conversations, train models with cross-validation, compare to baselines. Tests theory rigorously and prepares for publication."
                    items={phase4Items}
                    completedItems={completedItems}
                    onToggle={toggleItem}
                    icon={CheckSquare}
                />

                {/* Success Criteria */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6">Success Criteria by Phase</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <h4 className="font-bold text-blue-400 mb-4">Phase 1 Complete When:</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>✓ Disclaimer added to introduction</li>
                                <li>✓ All mathematical errors corrected</li>
                                <li>✓ Limitations section written (2-3 pages)</li>
                                <li>✓ Grandiose claims replaced with appropriate epistemic humility</li>
                                <li>✓ Research questions and falsification criteria stated</li>
                            </ul>
                        </div>
                        <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5">
                            <h4 className="font-bold text-purple-400 mb-4">Phase 2 Complete When:</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>✓ 4-node gGNN runs and converges on test data</li>
                                <li>✓ GitHub repo published with runnable code</li>
                                <li>✓ 5-7 publication-quality figures generated</li>
                                <li>✓ Complete codebook for transcript analysis</li>
                                <li>✓ Literature review expanded to 30+ pages</li>
                                <li>✓ Ethical considerations section written</li>
                            </ul>
                        </div>
                        <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                            <h4 className="font-bold text-amber-400 mb-4">Phase 3 Complete When:</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>✓ IRB approval obtained</li>
                                <li>✓ 10-20 dyads recruited and assessed</li>
                                <li>✓ Conversations recorded, transcribed, coded</li>
                                <li>✓ Basic correlations tested (3 hypotheses)</li>
                                <li>✓ Pilot study paper written with Methods/Results/Discussion</li>
                                <li>✓ Next studies pre-registered on OSF</li>
                            </ul>
                        </div>
                        <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                            <h4 className="font-bold text-emerald-400 mb-4">Phase 4 Complete When:</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li>✓ Personality-modulated gGNN trained on 100+ conversations</li>
                                <li>✓ Cross-validation and ablation studies completed</li>
                                <li>✓ Baseline comparisons reported (GRU, LSTM, Transformer)</li>
                                <li>✓ Full results with effect sizes and significance tests</li>
                                <li>✓ Three papers prepared for submission</li>
                                <li>✓ Ready for thesis defense</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Risk Mitigation */}
                <section className="mb-16">
                    <h3 className="text-2xl font-bold mb-6 flex items-center gap-2">
                        <AlertCircle className="w-6 h-6 text-orange-400" />
                        Risk Mitigation Strategies
                    </h3>
                    <div className="space-y-4">
                        <div className="p-5 rounded-xl border border-red-500/20 bg-red-500/5">
                            <h4 className="font-bold text-red-400 mb-2">T1: Pseudoscience Risk</h4>
                            <p className="text-sm text-white/60 mb-3">
                                Mitigation: Add empirical component immediately (Phase 3). Acknowledge speculative status (Phase 1).
                                Engage with critics explicitly (Phase 2). Follow reproducibility standards (Phases 3-4).
                            </p>
                        </div>
                        <div className="p-5 rounded-xl border border-orange-500/20 bg-orange-500/5">
                            <h4 className="font-bold text-orange-400 mb-2">T2: Disciplinary Rejection</h4>
                            <p className="text-sm text-white/60 mb-3">
                                Mitigation: Target interdisciplinary venues (Cognitive Science, Adaptive Behavior, Synthese).
                                Defend quantification choice (Phase 2). Provide both theoretical and empirical papers (Phase 4).
                            </p>
                        </div>
                        <div className="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5">
                            <h4 className="font-bold text-amber-400 mb-2">T3: Reproducibility Crisis</h4>
                            <p className="text-sm text-white/60 mb-3">
                                Mitigation: Pre-register hypotheses and analysis plan (Phase 3). Use held-out test sets (Phase 4).
                                Report negative results honestly. Share code and data publicly (Phase 2).
                            </p>
                        </div>
                        <div className="p-5 rounded-xl border border-yellow-500/20 bg-yellow-500/5">
                            <h4 className="font-bold text-yellow-400 mb-2">T4: Ethical Concerns</h4>
                            <p className="text-sm text-white/60 mb-3">
                                Mitigation: Add "Ethical Implications" section (Phase 2). Get IRB approval before data collection (Phase 3).
                                Include informed consent procedures. Discuss limitations of deterministic models. Consider misuse scenarios.
                            </p>
                        </div>
                    </div>
                </section>

                {/* Related Links */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/theory/mckenney-lacan/phd-review" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-red-400">PhD Review & Critique</h4>
                            <p className="text-xs text-white/50 mt-1">Detailed assessment and SWOT</p>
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

                {/* Export/Print Helper */}
                <section className="mt-8 p-5 rounded-xl border border-blue-500/20 bg-blue-500/5">
                    <h4 className="font-bold text-blue-400 mb-2">Export Progress</h4>
                    <p className="text-sm text-white/60 mb-3">
                        To track progress offline, you can print this page or take screenshots of your checklist state.
                        Progress is stored locally in your browser session.
                    </p>
                    <button
                        onClick={() => window.print()}
                        className="px-4 py-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 text-sm font-semibold transition"
                    >
                        Print Roadmap
                    </button>
                </section>
            </main>

            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • Development Roadmap</span>
                    <span>v1.0.0 • Updated 2026-02-05</span>
                </div>
            </footer>
        </div>
    );
}
