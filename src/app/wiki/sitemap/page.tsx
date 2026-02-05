'use client';

import React from 'react';
import Link from 'next/link';
import {
    Book, Layers, Music, Cpu, Database, Server, GitBranch, FileText, Lightbulb,
    ChevronDown, ChevronRight, ArrowLeft
} from 'lucide-react';
import { useState } from 'react';
import Breadcrumb from '@/components/Breadcrumb';

interface SitemapSection {
    id: string;
    title: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    pages: SitemapPage[];
}

interface SitemapPage {
    title: string;
    path: string;
    description: string;
}

const SITEMAP_SECTIONS: SitemapSection[] = [
    {
        id: 'architecture',
        title: 'System Architecture',
        description: 'System design, data flows, and component relationships',
        icon: <Layers className="w-5 h-5" />,
        color: 'emerald',
        pages: [
            { title: 'Overview', path: '/wiki/architecture/overview', description: 'High-level system design and stack' },
            { title: 'Data Flow', path: '/wiki/architecture/data-flow', description: 'Complete data pipeline from input to output' },
            { title: 'Components', path: '/wiki/architecture/components', description: 'Module relationships and dependencies' },
            { title: 'Production Audio', path: '/wiki/architecture/production-audio', description: 'Dockerized ML pipeline & ACE-Step integration' },
        ]
    },
    {
        id: 'features',
        title: 'Core Features',
        description: 'MPN capabilities and transformation systems',
        icon: <Music className="w-5 h-5" />,
        color: 'amber',
        pages: [
            { title: 'Leitmotif System', path: '/wiki/features/leitmotif', description: 'Williams/Shore professional techniques' },
            { title: 'Physics Frameworks', path: '/wiki/features/physics', description: 'Hamiltonian, Ising, Granovetter, Lyapunov' },
            { title: '40+ Frameworks', path: '/wiki/features/frameworks', description: 'Grand Unified Codex integration' },
            { title: 'Psychometric Calculus', path: '/wiki/features/psychometric', description: 'ψ → ♪ transformation engine' },
            { title: 'Orchestration Modes', path: '/wiki/features/orchestration', description: '15 distinct musical styles' },
            { title: 'Export Capabilities', path: '/wiki/features/export', description: 'MIDI, WAV, PDF conductor scores' },
        ]
    },
    {
        id: 'ai',
        title: 'AI Integration',
        description: 'Machine learning models and AI-powered features',
        icon: <Cpu className="w-5 h-5" />,
        color: 'purple',
        pages: [
            { title: 'PSYCHOSCORE System', path: '/wiki/ai/psychoscore', description: 'Custom transformer for ψ→MIDI with ACE-Step audio synthesis' },
            { title: 'PSYCHOSCORE › API', path: '/wiki/ai/psychoscore/api', description: 'Integration endpoints and usage' },
            { title: 'PSYCHOSCORE › Architecture', path: '/wiki/ai/psychoscore/architecture', description: 'System design and model structure' },
            { title: 'PSYCHOSCORE › Dimensions', path: '/wiki/ai/psychoscore/dimensions', description: '57-dimensional psychometric model' },
            { title: 'PSYCHOSCORE › Training', path: '/wiki/ai/psychoscore/training', description: 'Model training and data preparation' },
            { title: 'Audio Models', path: '/wiki/ai/audio-models', description: 'ACE-Step v1.5 production engine, 27× RTF, 10-min duration' },
            { title: 'Voice System', path: '/wiki/ai/voice', description: 'Multi-provider speech synthesis' },
            { title: 'ElevenLabs API', path: '/wiki/ai/elevenlabs-api', description: 'Voice provider API reference' },
        ]
    },
    {
        id: 'database',
        title: 'Database & Storage',
        description: 'PostgreSQL schema, pgvector, and optimization',
        icon: <Database className="w-5 h-5" />,
        color: 'cyan',
        pages: [
            { title: 'Schema Design', path: '/wiki/database/schema', description: 'Tables, indexes, and relationships' },
            { title: 'Query Optimization', path: '/wiki/database/optimization', description: 'B-tree indexes, full-text search' },
            { title: 'JSONB Optimization', path: '/wiki/database/jsonb-optimization', description: 'GIN indexes for psychometric metadata' },
            { title: 'Vector Embeddings', path: '/wiki/database/pgvector', description: 'pgvector setup and usage' },
        ]
    },
    {
        id: 'deployment',
        title: 'Setup & Deployment',
        description: 'Installation, configuration, and operations',
        icon: <Server className="w-5 h-5" />,
        color: 'blue',
        pages: [
            { title: 'Quick Start', path: '/wiki/deployment/quickstart', description: '5-minute setup walkthrough' },
            { title: 'Docker Deployment', path: '/wiki/deployment/docker', description: 'Container orchestration guide' },
            { title: 'Environment Config', path: '/wiki/deployment/env-config', description: 'API keys and settings' },
        ]
    },
    {
        id: 'troubleshooting',
        title: 'Troubleshooting',
        description: 'Common issues, debugging, and optimization',
        icon: <GitBranch className="w-5 h-5" />,
        color: 'red',
        pages: [
            { title: 'Common Issues', path: '/wiki/troubleshooting/common-issues', description: 'FAQ and quick fixes' },
            { title: 'Audio Debugging', path: '/wiki/troubleshooting/audio', description: 'Tone.js and synthesis issues' },
            { title: 'Performance Tuning', path: '/wiki/troubleshooting/performance', description: 'WebWorker and optimization' },
        ]
    },
    {
        id: 'development',
        title: 'Development',
        description: 'Implementation progress, phases, and history',
        icon: <GitBranch className="w-5 h-5" />,
        color: 'violet',
        pages: [
            { title: 'Phase Audit', path: '/wiki/development/phase-audit', description: 'ICE-scored implementation status' },
            { title: 'Timeline', path: '/wiki/development/implementation-timeline', description: 'Development history from Jan 1' },
            { title: 'Tasks History', path: '/wiki/development/tasks-history', description: 'Detailed task breakdown' },
            { title: 'Test Suite', path: '/wiki/testing', description: '16 procedures, 7 categories, ACE-Step integration tests' },
        ]
    },
    {
        id: 'reference',
        title: 'Reference',
        description: 'System vocabulary and theory mapping',
        icon: <FileText className="w-5 h-5" />,
        color: 'yellow',
        pages: [
            { title: 'System Glossary', path: '/wiki/reference/glossary', description: 'Exhaustive vocabulary of MPN terms' },
        ]
    },
    {
        id: 'theory',
        title: 'Theory',
        description: 'McKenney-Lacan theoretical framework',
        icon: <Book className="w-5 h-5" />,
        color: 'indigo',
        pages: [
            { title: 'McKenney-Lacan Framework', path: '/wiki/theory/mckenney-lacan-overview', description: 'Complete framework introduction' },
            { title: 'Calculus of the Subject', path: '/wiki/theory/calculus-of-the-subject', description: 'Paper 1: Mathematical foundations' },
            { title: 'gGNN Simulation', path: '/wiki/theory/ggnn-simulation', description: 'Paper 2: Graph neural networks' },
            { title: 'Unified Codex', path: '/wiki/theory/unified-codex', description: 'Paper 3: Comprehensive integration' },
            { title: 'PhD Review & Critique', path: '/wiki/theory/phd-review-critique', description: 'Peer review and evaluation' },
            { title: 'Development Roadmap', path: '/wiki/theory/development-roadmap', description: 'Research agenda and future directions' },
            { title: 'Implementation Mapping', path: '/wiki/theory/implementation-mapping', description: 'Rosetta Stone: Theory to Code' },
        ]
    },
];

const colorClasses = {
    emerald: 'from-emerald-500/20 to-emerald-400/5 border-emerald-500/30 hover:border-emerald-500/50',
    amber: 'from-amber-500/20 to-amber-400/5 border-amber-500/30 hover:border-amber-500/50',
    purple: 'from-purple-500/20 to-purple-400/5 border-purple-500/30 hover:border-purple-500/50',
    cyan: 'from-cyan-500/20 to-cyan-400/5 border-cyan-500/30 hover:border-cyan-500/50',
    blue: 'from-blue-500/20 to-blue-400/5 border-blue-500/30 hover:border-blue-500/50',
    red: 'from-red-500/20 to-red-400/5 border-red-500/30 hover:border-red-500/50',
    violet: 'from-violet-500/20 to-violet-400/5 border-violet-500/30 hover:border-violet-500/50',
    yellow: 'from-yellow-500/20 to-yellow-400/5 border-yellow-500/30 hover:border-yellow-500/50',
    indigo: 'from-indigo-500/20 to-indigo-400/5 border-indigo-500/30 hover:border-indigo-500/50',
};

export default function WikiSitemapPage() {
    const [expandedSections, setExpandedSections] = useState<string[]>(
        SITEMAP_SECTIONS.map(s => s.id)
    );

    const toggleSection = (id: string) => {
        setExpandedSections(prev =>
            prev.includes(id)
                ? prev.filter(s => s !== id)
                : [...prev, id]
        );
    };

    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center gap-4">
                    <Link href="/wiki" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                        <ArrowLeft className="w-4 h-4" />
                        <span className="text-sm">Back to Wiki</span>
                    </Link>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Breadcrumb */}
                <Breadcrumb />

                {/* Hero */}
                <div className="text-center mb-16">
                    <h1 className="text-4xl font-bold mb-4">
                        <span className="text-[#FFD700]">Wiki</span> Sitemap
                    </h1>
                    <p className="text-lg text-white/60 max-w-2xl mx-auto">
                        Complete map of all documentation pages, organized by topic with relationships and cross-references.
                    </p>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
                    <div className="p-4 rounded-lg border border-white/10 bg-white/5">
                        <div className="text-3xl font-bold text-[#FFD700]">40+</div>
                        <div className="text-sm text-white/60">Total Pages</div>
                    </div>
                    <div className="p-4 rounded-lg border border-white/10 bg-white/5">
                        <div className="text-3xl font-bold text-emerald-400">9</div>
                        <div className="text-sm text-white/60">Categories</div>
                    </div>
                    <div className="p-4 rounded-lg border border-white/10 bg-white/5">
                        <div className="text-3xl font-bold text-purple-400">150+</div>
                        <div className="text-sm text-white/60">Cross-References</div>
                    </div>
                    <div className="p-4 rounded-lg border border-white/10 bg-white/5">
                        <div className="text-3xl font-bold text-blue-400">100+</div>
                        <div className="text-sm text-white/60">Glossary Terms</div>
                    </div>
                </div>

                {/* Sitemap */}
                <div className="space-y-6 mb-16">
                    {SITEMAP_SECTIONS.map((section) => (
                        <div
                            key={section.id}
                            className={`border rounded-lg transition-all ${colorClasses[section.color as keyof typeof colorClasses]}`}
                        >
                            {/* Section Header */}
                            <button
                                onClick={() => toggleSection(section.id)}
                                className="w-full p-6 flex items-center justify-between hover:bg-white/5 transition"
                            >
                                <div className="flex items-center gap-4 text-left flex-1">
                                    <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
                                        {section.icon}
                                    </div>
                                    <div>
                                        <h2 className="text-xl font-semibold text-white/90">
                                            {section.title}
                                        </h2>
                                        <p className="text-sm text-white/60 mt-1">
                                            {section.description} • {section.pages.length} pages
                                        </p>
                                    </div>
                                </div>
                                <ChevronDown
                                    className={`w-5 h-5 text-white/60 transition-transform flex-shrink-0 ${expandedSections.includes(section.id) ? 'rotate-180' : ''}`}
                                />
                            </button>

                            {/* Section Content */}
                            {expandedSections.includes(section.id) && (
                                <div className="px-6 pb-6 pt-0 border-t border-white/5">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {section.pages.map((page) => (
                                            <Link
                                                key={page.path}
                                                href={page.path}
                                                className="group p-3 rounded-lg bg-white/5 hover:bg-white/10 transition border border-white/5 hover:border-white/10"
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="font-semibold text-white/90 group-hover:text-white transition line-clamp-1">
                                                            {page.title}
                                                        </h3>
                                                        <p className="text-xs text-white/50 group-hover:text-white/70 transition mt-1 line-clamp-2">
                                                            {page.description}
                                                        </p>
                                                    </div>
                                                    <ChevronRight className="w-4 h-4 text-white/30 group-hover:text-white/70 transition flex-shrink-0 mt-0.5" />
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Navigation Guide */}
                <div className="p-6 rounded-lg border border-white/10 bg-white/5">
                    <div className="flex items-center gap-3 mb-4">
                        <Lightbulb className="w-5 h-5 text-[#FFD700]" />
                        <h3 className="text-lg font-semibold">Navigation Tips</h3>
                    </div>
                    <ul className="space-y-3 text-sm text-white/70">
                        <li className="flex items-start gap-3">
                            <span className="text-[#FFD700] font-bold">1.</span>
                            <span><strong>Breadcrumb Navigation</strong>: Use the breadcrumb trail at the top of each page to understand your location and navigate to parent categories</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="text-[#FFD700] font-bold">2.</span>
                            <span><strong>Related Pages</strong>: Each page includes related pages grouped by type (prerequisite, related, advanced, reference)</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="text-[#FFD700] font-bold">3.</span>
                            <span><strong>Glossary Links</strong>: Technical terms throughout are linked to the System Glossary for quick definitions</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="text-[#FFD700] font-bold">4.</span>
                            <span><strong>Learning Path</strong>: Start with Architecture Overview, then explore specific features or AI systems</span>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="text-[#FFD700] font-bold">5.</span>
                            <span><strong>Quick Start</strong>: For getting started, go to Deployment → Quick Start for immediate setup</span>
                        </li>
                    </ul>
                </div>

                {/* Suggested Starting Points */}
                <div className="mt-12 p-6 rounded-lg border border-[#FFD700]/30 bg-[#FFD700]/5">
                    <h3 className="text-lg font-semibold mb-4 text-[#FFD700]">Suggested Starting Points</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <h4 className="font-semibold text-white/90 mb-2">New Users</h4>
                            <ol className="space-y-1 text-sm text-white/70">
                                <li>1. Deployment → Quick Start</li>
                                <li>2. Architecture → Overview</li>
                                <li>3. Features → Orchestration</li>
                            </ol>
                        </div>
                        <div>
                            <h4 className="font-semibold text-white/90 mb-2">Architects</h4>
                            <ol className="space-y-1 text-sm text-white/70">
                                <li>1. Theory → Implementation Mapping</li>
                                <li>2. Architecture → Data Flow</li>
                                <li>3. Architecture → Components</li>
                            </ol>
                        </div>
                        <div>
                            <h4 className="font-semibold text-white/90 mb-2">Developers</h4>
                            <ol className="space-y-1 text-sm text-white/70">
                                <li>1. Architecture → Components</li>
                                <li>2. AI → PSYCHOSCORE</li>
                                <li>3. Database → Schema</li>
                            </ol>
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-white/10 px-6 py-8 mt-16">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-white/40">
                        MPN Conductor Wiki • Sitemap with 150+ cross-references
                    </div>
                    <div className="flex items-center gap-6 text-xs">
                        <Link href="/wiki" className="text-white/60 hover:text-[#FFD700] transition">Documentation Hub</Link>
                        <Link href="/wiki/reference/glossary" className="text-white/60 hover:text-[#FFD700] transition">Glossary</Link>
                        <Link href="/mpn-conductor" className="text-white/60 hover:text-[#FFD700] transition">Conductor</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
