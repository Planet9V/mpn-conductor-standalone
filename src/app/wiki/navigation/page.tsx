'use client';

import Link from 'next/link';
import { ArrowLeft, Map, BookOpen, Lightbulb, ChevronRight, Target, Layers, Compass, Grid3X3 } from 'lucide-react';

/**
 * Wiki Navigation Guide - How to Use the Documentation
 *
 * Updated: 2026-02-04
 * Version: 3.7.0
 *
 * Guide to effective wiki navigation, learning paths, and related documentation clusters.
 */

interface LearningPath {
    title: string;
    description: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    pages: Array<{ title: string; path: string }>;
    estimatedTime: string;
}

const LEARNING_PATHS: LearningPath[] = [
    {
        title: 'Getting Started (First-Time Users)',
        description: 'Essential overview for new users to understand what MPN is and how to set it up.',
        difficulty: 'Beginner',
        estimatedTime: '15 minutes',
        pages: [
            { title: 'Quick Start Guide', path: '/wiki/deployment/quickstart' },
            { title: 'Architecture Overview', path: '/wiki/architecture/overview' },
            { title: 'Common Issues', path: '/wiki/troubleshooting/common-issues' }
        ]
    },
    {
        title: 'Core Features Deep Dive',
        description: 'Comprehensive understanding of MPN core capabilities and music transformation features.',
        difficulty: 'Intermediate',
        estimatedTime: '45 minutes',
        pages: [
            { title: 'Data Flow Architecture', path: '/wiki/architecture/data-flow' },
            { title: 'Leitmotif Transformation System', path: '/wiki/features/leitmotif' },
            { title: 'Psychometric Calculus', path: '/wiki/features/psychometric' },
            { title: 'Orchestration Modes', path: '/wiki/features/orchestration' },
            { title: 'Export Capabilities', path: '/wiki/features/export' }
        ]
    },
    {
        title: 'AI & Neural Systems',
        description: 'Understanding AI integration, neural models, and machine learning capabilities.',
        difficulty: 'Intermediate',
        estimatedTime: '30 minutes',
        pages: [
            { title: 'PSYCHOSCORE System', path: '/wiki/ai/psychoscore' },
            { title: 'Neural Audio Models', path: '/wiki/ai/audio-models' },
            { title: 'Emotional Text-to-Speech', path: '/wiki/ai/voice' },
            { title: 'ElevenLabs API', path: '/wiki/ai/elevenlabs-api' }
        ]
    },
    {
        title: 'System Architecture for Developers',
        description: 'Complete technical understanding of MPN architecture and system design.',
        difficulty: 'Advanced',
        estimatedTime: '60 minutes',
        pages: [
            { title: 'Architecture Overview', path: '/wiki/architecture/overview' },
            { title: 'Data Flow Architecture', path: '/wiki/architecture/data-flow' },
            { title: 'Component Dependency Matrix', path: '/wiki/architecture/components' },
            { title: 'Production Audio Architecture', path: '/wiki/architecture/production-audio' },
            { title: 'PSYCHOSCORE Architecture', path: '/wiki/ai/psychoscore/architecture' }
        ]
    },
    {
        title: 'Database & Performance Optimization',
        description: 'Deep dive into database schema, optimization, and performance tuning.',
        difficulty: 'Advanced',
        estimatedTime: '45 minutes',
        pages: [
            { title: 'Database Schema', path: '/wiki/database/schema' },
            { title: 'Query Optimization', path: '/wiki/database/optimization' },
            { title: 'JSONB Optimization', path: '/wiki/database/jsonb-optimization' },
            { title: 'Vector Embeddings', path: '/wiki/database/pgvector' },
            { title: 'Performance Tuning', path: '/wiki/troubleshooting/performance' }
        ]
    },
    {
        title: 'Deployment & DevOps',
        description: 'Production deployment, Docker setup, and operational configuration.',
        difficulty: 'Advanced',
        estimatedTime: '40 minutes',
        pages: [
            { title: 'Docker Deployment', path: '/wiki/deployment/docker' },
            { title: 'Environment Configuration', path: '/wiki/deployment/env-config' },
            { title: 'Production Audio Architecture', path: '/wiki/architecture/production-audio' }
        ]
    },
    {
        title: 'Theoretical Foundations',
        description: 'Understanding the McKenney-Lacan framework and theoretical underpinnings.',
        difficulty: 'Advanced',
        estimatedTime: '90 minutes',
        pages: [
            { title: 'Implementation Mapping', path: '/wiki/theory/implementation-mapping' },
            { title: 'Physics Frameworks', path: '/wiki/features/physics' },
            { title: '40+ Theoretical Frameworks', path: '/wiki/features/frameworks' },
            { title: 'System Glossary', path: '/wiki/reference/glossary' }
        ]
    }
];

interface DocumentationCluster {
    title: string;
    description: string;
    pages: Array<{ title: string; path: string; description: string }>;
}

const DOCUMENTATION_CLUSTERS: DocumentationCluster[] = [
    {
        title: 'Getting Started',
        description: 'Essential resources for new users',
        pages: [
            { title: 'Quick Start Guide', path: '/wiki/deployment/quickstart', description: '5-minute setup' },
            { title: 'Common Issues', path: '/wiki/troubleshooting/common-issues', description: 'FAQ & fixes' },
            { title: 'Architecture Overview', path: '/wiki/architecture/overview', description: 'System intro' }
        ]
    },
    {
        title: 'Music & Features',
        description: 'Documentation on music transformation and features',
        pages: [
            { title: 'Leitmotif System', path: '/wiki/features/leitmotif', description: 'Film score techniques' },
            { title: 'Psychometric Calculus', path: '/wiki/features/psychometric', description: 'ψ→♪ transform' },
            { title: 'Orchestration Modes', path: '/wiki/features/orchestration', description: '15 styles' },
            { title: 'Export Capabilities', path: '/wiki/features/export', description: 'MIDI/WAV/PDF export' }
        ]
    },
    {
        title: 'AI & ML Systems',
        description: 'AI models and machine learning integration',
        pages: [
            { title: 'PSYCHOSCORE System', path: '/wiki/ai/psychoscore', description: 'ψ→MIDI transformer' },
            { title: 'Neural Audio Models', path: '/wiki/ai/audio-models', description: 'ACE-Step production engine' },
            { title: 'Voice Integration', path: '/wiki/ai/voice', description: 'TTS + emotions' },
            { title: 'ElevenLabs API', path: '/wiki/ai/elevenlabs-api', description: 'Speech synthesis' }
        ]
    },
    {
        title: 'Technical Architecture',
        description: 'System design and technical deep dives',
        pages: [
            { title: 'Data Flow Architecture', path: '/wiki/architecture/data-flow', description: 'Pipeline diagram' },
            { title: 'Component Dependencies', path: '/wiki/architecture/components', description: 'Module matrix' },
            { title: 'Production Audio', path: '/wiki/architecture/production-audio', description: 'Docker ML pipeline' }
        ]
    },
    {
        title: 'Database & Performance',
        description: 'Database schema and optimization',
        pages: [
            { title: 'Database Schema', path: '/wiki/database/schema', description: 'Tables & indexes' },
            { title: 'Query Optimization', path: '/wiki/database/optimization', description: 'Tuning guide' },
            { title: 'JSONB Optimization', path: '/wiki/database/jsonb-optimization', description: 'GIN indexes' },
            { title: 'Vector Embeddings', path: '/wiki/database/pgvector', description: 'pgvector setup' }
        ]
    },
    {
        title: 'Troubleshooting & Support',
        description: 'Debugging and problem-solving resources',
        pages: [
            { title: 'Common Issues', path: '/wiki/troubleshooting/common-issues', description: 'FAQ' },
            { title: 'Audio Debugging', path: '/wiki/troubleshooting/audio', description: 'Tone.js issues' },
            { title: 'Performance Tuning', path: '/wiki/troubleshooting/performance', description: 'Optimization' }
        ]
    },
    {
        title: 'Deployment & Operations',
        description: 'Setup, configuration, and deployment',
        pages: [
            { title: 'Docker Deployment', path: '/wiki/deployment/docker', description: 'Container setup' },
            { title: 'Environment Config', path: '/wiki/deployment/env-config', description: 'API keys & vars' }
        ]
    },
    {
        title: 'Reference & Theory',
        description: 'Comprehensive reference materials and theory',
        pages: [
            { title: 'System Glossary', path: '/wiki/reference/glossary', description: 'Complete vocabulary' },
            { title: 'Theory Mapping', path: '/wiki/theory/implementation-mapping', description: 'Theory→Code' },
            { title: 'Phase Audit', path: '/wiki/development/phase-audit', description: 'Implementation status' }
        ]
    }
];

export default function WikiNavigationPage() {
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
                            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#FFD700] to-yellow-600 flex items-center justify-center">
                                <Compass className="w-6 h-6 text-black" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold">
                                    <span className="text-[#FFD700]">Navigation</span>
                                    <span className="text-white/60 ml-2">Guide</span>
                                </h1>
                                <p className="text-xs text-white/40">How to use the wiki effectively</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="text-center mb-16">
                    <h2 className="text-4xl font-bold mb-4">
                        <span className="text-[#FFD700]">Navigate</span> the Wiki Effectively
                    </h2>
                    <p className="text-lg text-white/60 max-w-2xl mx-auto">
                        Find exactly what you're looking for with learning paths, documentation clusters,
                        and smart navigation tools.
                    </p>
                </div>

                {/* Quick Navigation Tips */}
                <div className="mb-16 p-6 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-emerald-400">
                        <Lightbulb className="w-5 h-5" />
                        Wiki Navigation Tips
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div>
                            <h4 className="font-semibold mb-2">Finding Specific Topics</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Use the Wiki Index (/wiki/index) for full sitemap with search</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Filter by tags (e.g., "core", "advanced", "audio")</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Search across all page titles and descriptions</span>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold mb-2">Following Learning Paths</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Choose a learning path below based on your role/experience</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Follow pages in order for progressive understanding</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Use breadcrumbs at top of each page to backtrack</span>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold mb-2">Understanding Content Organization</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>9 main categories organized by function</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Pages tagged with role (beginner/advanced) and topic</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Related pages cross-linked within each page</span>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold mb-2">Quick Navigation Features</h4>
                            <ul className="space-y-2 text-sm text-white/70">
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Breadcrumbs show your location in wiki hierarchy</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>"Back to Wiki" link on each page for easy return</span>
                                </li>
                                <li className="flex gap-2">
                                    <span className="text-emerald-400">•</span>
                                    <span>Quick links to main categories from wiki homepage</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>

                {/* Learning Paths */}
                <div className="mb-16">
                    <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                        <Target className="w-6 h-6 text-[#FFD700]" />
                        Learning Paths by Role & Experience
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        {LEARNING_PATHS.map((path, index) => (
                            <div key={index} className="p-6 rounded-xl border border-white/10 bg-white/5 hover:border-[#FFD700]/30 transition-all">
                                <div className="flex items-start justify-between mb-3">
                                    <h4 className="font-semibold text-lg">{path.title}</h4>
                                    <span className={`text-xs px-2 py-1 rounded font-medium ${path.difficulty === 'Beginner' ? 'bg-green-500/20 text-green-400' :
                                        path.difficulty === 'Intermediate' ? 'bg-yellow-500/20 text-yellow-400' :
                                            'bg-red-500/20 text-red-400'
                                        }`}>
                                        {path.difficulty}
                                    </span>
                                </div>
                                <p className="text-sm text-white/70 mb-4">{path.description}</p>
                                <div className="mb-4 text-xs text-white/50">
                                    Estimated: {path.estimatedTime}
                                </div>
                                <div className="space-y-2">
                                    {path.pages.map((page, idx) => (
                                        <Link
                                            key={idx}
                                            href={page.path}
                                            className="flex items-center justify-between p-2 rounded hover:bg-white/10 transition group"
                                        >
                                            <span className="text-sm flex items-center gap-2">
                                                <span className="text-[#FFD700]">{idx + 1}.</span>
                                                <span className="group-hover:text-[#FFD700]">{page.title}</span>
                                            </span>
                                            <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-[#FFD700] transition" />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Documentation Clusters */}
                <div className="mb-16">
                    <h3 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                        <Layers className="w-6 h-6 text-[#FFD700]" />
                        Documentation Clusters (Related Topics)
                    </h3>
                    <div className="space-y-6">
                        {DOCUMENTATION_CLUSTERS.map((cluster, index) => (
                            <div key={index} className="p-6 rounded-xl border border-white/10 bg-white/5 hover:border-[#FFD700]/30 transition-all">
                                <h4 className="font-semibold text-lg mb-2">{cluster.title}</h4>
                                <p className="text-sm text-white/60 mb-4">{cluster.description}</p>
                                <div className="grid md:grid-cols-2 gap-3">
                                    {cluster.pages.map((page, idx) => (
                                        <Link
                                            key={idx}
                                            href={page.path}
                                            className="flex items-start justify-between p-3 rounded-lg border border-white/10 hover:border-[#FFD700]/50 bg-white/5 hover:bg-white/10 transition group"
                                        >
                                            <div className="flex-1">
                                                <div className="font-medium text-sm group-hover:text-[#FFD700] transition">{page.title}</div>
                                                <div className="text-xs text-white/50 mt-0.5">{page.description}</div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-[#FFD700] transition flex-shrink-0 mt-0.5 ml-2" />
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Wiki Structure */}
                <div className="p-6 rounded-xl border border-blue-500/30 bg-blue-500/5 mb-16">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-blue-400">
                        <Map className="w-5 h-5" />
                        9 Main Wiki Categories
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🏗️ Architecture</h4>
                            <p className="text-xs text-white/60">System design, data flows, components</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🎵 Core Features</h4>
                            <p className="text-xs text-white/60">Music transformation and orchestration</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🤖 AI & ML</h4>
                            <p className="text-xs text-white/60">Neural models and intelligent systems</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🗄️ Database</h4>
                            <p className="text-xs text-white/60">Schema, indexing, and optimization</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🚀 Setup & Deployment</h4>
                            <p className="text-xs text-white/60">Installation and configuration</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🔧 Troubleshooting</h4>
                            <p className="text-xs text-white/60">Common issues and debugging</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">💻 Development</h4>
                            <p className="text-xs text-white/60">Progress tracking and history</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">📚 Reference</h4>
                            <p className="text-xs text-white/60">Glossary and terminology</p>
                        </div>
                        <div>
                            <h4 className="font-semibold text-sm mb-2">🧠 Theory</h4>
                            <p className="text-xs text-white/60">McKenney-Lacan framework</p>
                        </div>
                    </div>
                </div>

                {/* Navigation Tools */}
                <div className="grid md:grid-cols-3 gap-6">
                    <Link href="/wiki" className="p-6 rounded-xl border border-white/10 hover:border-[#FFD700]/30 bg-white/5 hover:bg-white/10 transition-all group">
                        <div className="w-10 h-10 rounded-lg bg-[#FFD700]/20 flex items-center justify-center mb-3 group-hover:bg-[#FFD700]/30 transition">
                            <BookOpen className="w-5 h-5 text-[#FFD700]" />
                        </div>
                        <h4 className="font-semibold mb-2">Wiki Home</h4>
                        <p className="text-sm text-white/60">Main wiki landing page with quick links</p>
                    </Link>

                    <Link href="/wiki/index" className="p-6 rounded-xl border border-white/10 hover:border-[#FFD700]/30 bg-white/5 hover:bg-white/10 transition-all group">
                        <div className="w-10 h-10 rounded-lg bg-[#FFD700]/20 flex items-center justify-center mb-3 group-hover:bg-[#FFD700]/30 transition">
                            <Grid3X3 className="w-5 h-5 text-[#FFD700]" />
                        </div>
                        <h4 className="font-semibold mb-2">Wiki Index</h4>
                        <p className="text-sm text-white/60">Complete sitemap with search and filters</p>
                    </Link>

                    <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                        <div className="w-10 h-10 rounded-lg bg-[#FFD700]/20 flex items-center justify-center mb-3">
                            <Compass className="w-5 h-5 text-[#FFD700]" />
                        </div>
                        <h4 className="font-semibold mb-2">This Guide</h4>
                        <p className="text-sm text-white/60">Navigation tips and learning paths</p>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-white/10 px-6 py-8 mt-16">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-white/40">
                        MPN Wiki Navigation Guide • v3.7.0
                    </div>
                    <div className="flex items-center gap-6 text-xs">
                        <Link href="/wiki" className="text-white/60 hover:text-[#FFD700] transition">Wiki Home</Link>
                        <Link href="/wiki/index" className="text-white/60 hover:text-[#FFD700] transition">Index</Link>
                        <Link href="/mpn-conductor" className="text-white/60 hover:text-[#FFD700] transition">Conductor</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
