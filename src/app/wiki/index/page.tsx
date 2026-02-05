'use client';

import Link from 'next/link';
import { Book, ArrowLeft, ChevronRight, Search, Zap, Grid3x3, BookOpen } from 'lucide-react';
import { useState } from 'react';

/**
 * Wiki Master Index - Comprehensive Sitemap
 *
 * Updated: 2026-02-04
 * Version: 3.7.0
 *
 * Complete sitemap of all 34+ wiki pages organized by category
 * with search, quick links, and navigation helpers.
 */

interface WikiPage {
    title: string;
    path: string;
    description: string;
    category: string;
    tags: string[];
    updated: string;
}

interface WikiCategory {
    name: string;
    description: string;
    pages: WikiPage[];
    color: string;
    icon: string;
}

const WIKI_CATEGORIES: WikiCategory[] = [
    {
        name: 'Architecture',
        description: 'System design, data flows, and component relationships',
        color: 'from-emerald-500 to-teal-600',
        icon: '🏗️',
        pages: [
            {
                title: 'Architecture Overview',
                path: '/wiki/architecture/overview',
                description: 'High-level system design and technology stack',
                category: 'Architecture',
                tags: ['core', 'design', 'intro'],
                updated: '2026-01-04'
            },
            {
                title: 'Data Flow Architecture',
                path: '/wiki/architecture/data-flow',
                description: 'Complete data pipeline from input to output with flow diagrams',
                category: 'Architecture',
                tags: ['core', 'design', 'important'],
                updated: '2026-01-04'
            },
            {
                title: 'Component Dependency Matrix',
                path: '/wiki/architecture/components',
                description: 'Module relationships, dependencies, and interaction patterns',
                category: 'Architecture',
                tags: ['core', 'design', 'reference'],
                updated: '2026-01-04'
            },
            {
                title: 'Production Audio Architecture',
                path: '/wiki/architecture/production-audio',
                description: 'Dockerized ML pipeline with ACE-Step integration and MPS optimization',
                category: 'Architecture',
                tags: ['advanced', 'audio', 'deployment'],
                updated: '2026-01-21'
            }
        ]
    },
    {
        name: 'Core Features',
        description: 'Detailed documentation of Musical Psychometric Notation capabilities',
        color: 'from-purple-500 to-pink-600',
        icon: '🎵',
        pages: [
            {
                title: 'Leitmotif Transformation System',
                path: '/wiki/features/leitmotif',
                description: 'Professional film score techniques from John Williams and Howard Shore',
                category: 'Core Features',
                tags: ['features', 'core', 'music-theory'],
                updated: '2026-01-04'
            },
            {
                title: 'Physics Frameworks',
                path: '/wiki/features/physics',
                description: 'Hamiltonian, Ising, Granovetter, Lyapunov dynamical systems',
                category: 'Core Features',
                tags: ['features', 'theory', 'advanced'],
                updated: '2026-01-04'
            },
            {
                title: '40+ Theoretical Frameworks',
                path: '/wiki/features/frameworks',
                description: 'Grand Unified Codex integration across disciplines',
                category: 'Core Features',
                tags: ['features', 'reference', 'comprehensive'],
                updated: '2026-01-04'
            },
            {
                title: 'Psychometric Calculus',
                path: '/wiki/features/psychometric',
                description: 'ψ → ♪ transformation engine and mathematical foundations',
                category: 'Core Features',
                tags: ['features', 'core', 'theory'],
                updated: '2026-01-04'
            },
            {
                title: 'Orchestration Modes',
                path: '/wiki/features/orchestration',
                description: '15 distinct musical styles and orchestration algorithms',
                category: 'Core Features',
                tags: ['features', 'music', 'reference'],
                updated: '2026-01-04'
            },
            {
                title: 'Export Capabilities',
                path: '/wiki/features/export',
                description: 'MIDI, WAV, PDF conductor scores, and audio export formats',
                category: 'Core Features',
                tags: ['features', 'integration', 'user-guide'],
                updated: '2026-01-22'
            }
        ]
    },
    {
        name: 'AI & Machine Learning',
        description: 'AI models, neural networks, and intelligent systems',
        color: 'from-blue-500 to-cyan-600',
        icon: '🤖',
        pages: [
            {
                title: 'PSYCHOSCORE System',
                path: '/wiki/ai/psychoscore',
                description: 'Custom transformer for ψ→MIDI with ACE-Step integration',
                category: 'AI & ML',
                tags: ['ai', 'core', 'important'],
                updated: '2026-02-04'
            },
            {
                title: 'PSYCHOSCORE Architecture',
                path: '/wiki/ai/psychoscore/architecture',
                description: 'Deep technical architecture of PSYCHOSCORE transformer',
                category: 'AI & ML',
                tags: ['ai', 'advanced', 'technical'],
                updated: '2026-02-04'
            },
            {
                title: 'PSYCHOSCORE Dimensions',
                path: '/wiki/ai/psychoscore/dimensions',
                description: '57-dimensional psychometric space and feature mappings',
                category: 'AI & ML',
                tags: ['ai', 'reference', 'detailed'],
                updated: '2026-02-04'
            },
            {
                title: 'PSYCHOSCORE Training',
                path: '/wiki/ai/psychoscore/training',
                description: 'Training procedures, loss functions, and optimization strategies',
                category: 'AI & ML',
                tags: ['ai', 'advanced', 'technical'],
                updated: '2026-02-04'
            },
            {
                title: 'PSYCHOSCORE API',
                path: '/wiki/ai/psychoscore/api',
                description: 'API reference and integration guide for PSYCHOSCORE',
                category: 'AI & ML',
                tags: ['ai', 'reference', 'integration'],
                updated: '2026-02-04'
            },
            {
                title: 'Neural Audio Models',
                path: '/wiki/ai/audio-models',
                description: 'ACE-Step v1.5 production engine: 27× RTF, 10-min duration, Apple MPS support',
                category: 'AI & ML',
                tags: ['ai', 'audio', 'ace-step', 'technical'],
                updated: '2026-02-05'
            },
            {
                title: 'Emotional Text-to-Speech',
                path: '/wiki/ai/voice',
                description: 'Multi-provider speech synthesis with emotional modulation',
                category: 'AI & ML',
                tags: ['ai', 'audio', 'integration'],
                updated: '2026-01-05'
            },
            {
                title: 'ElevenLabs API',
                path: '/wiki/ai/elevenlabs-api',
                description: 'Audio Tags, SSML, voice settings, and emotion mapping',
                category: 'AI & ML',
                tags: ['ai', 'reference', 'integration'],
                updated: '2026-01-05'
            }
        ]
    },
    {
        name: 'Database & Storage',
        description: 'PostgreSQL schema, indexing, and data optimization',
        color: 'from-orange-500 to-red-600',
        icon: '🗄️',
        pages: [
            {
                title: 'Database Schema',
                path: '/wiki/database/schema',
                description: 'Complete database tables, indexes, and relationships',
                category: 'Database',
                tags: ['database', 'reference', 'technical'],
                updated: '2026-01-04'
            },
            {
                title: 'JSONB Optimization',
                path: '/wiki/database/jsonb-optimization',
                description: 'GIN indexes for psychometric metadata and query optimization',
                category: 'Database',
                tags: ['database', 'performance', 'advanced'],
                updated: '2026-01-05'
            },
            {
                title: 'Query Optimization',
                path: '/wiki/database/optimization',
                description: 'B-tree indexes, full-text search, and query tuning',
                category: 'Database',
                tags: ['database', 'performance', 'advanced'],
                updated: '2026-01-04'
            },
            {
                title: 'Vector Embeddings',
                path: '/wiki/database/pgvector',
                description: 'pgvector setup, semantic search, and embeddings configuration',
                category: 'Database',
                tags: ['database', 'ai', 'technical'],
                updated: '2026-01-04'
            }
        ]
    },
    {
        name: 'Setup & Deployment',
        description: 'Installation, configuration, and operations',
        color: 'from-green-500 to-emerald-600',
        icon: '🚀',
        pages: [
            {
                title: 'Quick Start Guide',
                path: '/wiki/deployment/quickstart',
                description: '5-minute setup walkthrough for new users',
                category: 'Deployment',
                tags: ['deployment', 'getting-started', 'beginner'],
                updated: '2026-01-04'
            },
            {
                title: 'Docker Deployment',
                path: '/wiki/deployment/docker',
                description: 'Container orchestration and multi-container setup',
                category: 'Deployment',
                tags: ['deployment', 'docker', 'advanced'],
                updated: '2026-01-04'
            },
            {
                title: 'Environment Configuration',
                path: '/wiki/deployment/env-config',
                description: 'API keys, environment variables, and configuration setup',
                category: 'Deployment',
                tags: ['deployment', 'configuration', 'reference'],
                updated: '2026-01-04'
            }
        ]
    },
    {
        name: 'Troubleshooting',
        description: 'Common issues, debugging guides, and solutions',
        color: 'from-yellow-500 to-amber-600',
        icon: '🔧',
        pages: [
            {
                title: 'Common Issues',
                path: '/wiki/troubleshooting/common-issues',
                description: 'FAQ, quick fixes, and common problem solutions',
                category: 'Troubleshooting',
                tags: ['troubleshooting', 'beginner', 'quick-fix'],
                updated: '2026-01-04'
            },
            {
                title: 'Audio Debugging',
                path: '/wiki/troubleshooting/audio',
                description: 'Tone.js synthesis issues, audio pipeline debugging',
                category: 'Troubleshooting',
                tags: ['troubleshooting', 'audio', 'technical'],
                updated: '2026-01-04'
            },
            {
                title: 'Performance Tuning',
                path: '/wiki/troubleshooting/performance',
                description: 'WebWorker optimization, browser profiling, and tuning',
                category: 'Troubleshooting',
                tags: ['troubleshooting', 'performance', 'advanced'],
                updated: '2026-01-04'
            }
        ]
    },
    {
        name: 'Development',
        description: 'Implementation progress, phase tracking, and development history',
        color: 'from-indigo-500 to-blue-600',
        icon: '💻',
        pages: [
            {
                title: 'Phase Audit',
                path: '/wiki/development/phase-audit',
                description: 'ICE-scored implementation status for all 22 development phases',
                category: 'Development',
                tags: ['development', 'progress', 'reference'],
                updated: '2026-01-22'
            },
            {
                title: 'Implementation Timeline',
                path: '/wiki/development/implementation-timeline',
                description: 'Complete development history and milestone tracking from Jan 1',
                category: 'Development',
                tags: ['development', 'history', 'reference'],
                updated: '2026-01-22'
            },
            {
                title: 'Tasks History',
                path: '/wiki/development/tasks-history',
                description: 'Detailed task breakdown, completion status, and delivery tracking',
                category: 'Development',
                tags: ['development', 'history', 'detailed'],
                updated: '2026-01-22'
            },
            {
                title: 'Test Suite Documentation',
                path: '/wiki/testing',
                description: '16 test procedures (TP-001 to TP-016), 7 categories including ACE-Step integration',
                category: 'Development',
                tags: ['development', 'testing', 'ace-step', 'reference'],
                updated: '2026-02-05'
            }
        ]
    },
    {
        name: 'Reference',
        description: 'System vocabulary, glossary, and terminology',
        color: 'from-rose-500 to-pink-600',
        icon: '📚',
        pages: [
            {
                title: 'System Glossary',
                path: '/wiki/reference/glossary',
                description: 'Exhaustive vocabulary of Musical Psychometric Notation terms',
                category: 'Reference',
                tags: ['reference', 'glossary', 'comprehensive'],
                updated: '2026-01-21'
            }
        ]
    },
    {
        name: 'Theory',
        description: 'McKenney-Lacan theoretical framework and academic foundations',
        color: 'from-violet-500 to-purple-600',
        icon: '🧠',
        pages: [
            {
                title: 'McKenney-Lacan Framework Overview',
                path: '/wiki/theory/mckenney-lacan-overview',
                description: 'Complete introduction to McKenney-Lacan theoretical framework',
                category: 'Theory',
                tags: ['theory', 'academic', 'research', 'framework'],
                updated: '2026-02-05'
            },
            {
                title: 'Calculus of the Subject',
                path: '/wiki/theory/calculus-of-the-subject',
                description: 'Paper 1: Mathematical foundations for Lacanian psychoanalytic theory',
                category: 'Theory',
                tags: ['theory', 'academic', 'research', 'mathematics', 'advanced'],
                updated: '2026-02-05'
            },
            {
                title: 'gGNN Simulation',
                path: '/wiki/theory/ggnn-simulation',
                description: 'Paper 2: Generative Graph Neural Networks for psychological subject modeling',
                category: 'Theory',
                tags: ['theory', 'academic', 'research', 'neural-networks', 'advanced'],
                updated: '2026-02-05'
            },
            {
                title: 'Unified Codex',
                path: '/wiki/theory/unified-codex',
                description: 'Paper 3: Comprehensive integration of music theory, psychology, and mathematics',
                category: 'Theory',
                tags: ['theory', 'academic', 'research', 'comprehensive', 'advanced'],
                updated: '2026-02-05'
            },
            {
                title: 'PhD Review & Critique',
                path: '/wiki/theory/phd-review-critique',
                description: 'Peer review and academic evaluation of McKenney-Lacan theoretical contributions',
                category: 'Theory',
                tags: ['theory', 'academic', 'research', 'review', 'advanced'],
                updated: '2026-02-05'
            },
            {
                title: 'Development Roadmap',
                path: '/wiki/theory/development-roadmap',
                description: 'Research agenda and future directions for theoretical development',
                category: 'Theory',
                tags: ['theory', 'academic', 'research', 'planning', 'advanced'],
                updated: '2026-02-05'
            },
            {
                title: 'Implementation Mapping',
                path: '/wiki/theory/implementation-mapping',
                description: 'Rosetta Stone: Complete theory-to-code mapping documentation',
                category: 'Theory',
                tags: ['theory', 'reference', 'comprehensive'],
                updated: '2026-01-21'
            }
        ]
    }
];

export default function WikiIndexPage() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTag, setSelectedTag] = useState<string | null>(null);
    const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

    // Flatten all pages for search
    const allPages = WIKI_CATEGORIES.flatMap(cat =>
        cat.pages.map(page => ({ ...page, categoryName: cat.name }))
    );

    // Get all unique tags
    const allTags = Array.from(new Set(allPages.flatMap(p => p.tags))).sort();

    // Filter pages based on search and tags
    const filteredPages = allPages.filter(page => {
        const matchesSearch = searchQuery === '' ||
            page.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            page.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            page.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesTag = selectedTag === null || page.tags.includes(selectedTag);

        return matchesSearch && matchesTag;
    });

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
                                <Grid3x3 className="w-6 h-6 text-black" />
                            </div>
                            <div>
                                <h1 className="text-xl font-bold">
                                    <span className="text-[#FFD700]">Wiki</span>
                                    <span className="text-white/60 ml-2">Index</span>
                                </h1>
                                <p className="text-xs text-white/40">Complete Sitemap: 40+ Pages</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="text-center mb-12">
                    <h2 className="text-4xl font-bold mb-4">
                        Complete <span className="text-[#FFD700]">Wiki</span> Index
                    </h2>
                    <p className="text-lg text-white/60 max-w-2xl mx-auto">
                        Navigate all 40+ documentation pages organized by 9 categories.
                        Use search and filters to find exactly what you need.
                    </p>
                </div>

                {/* Search and Filters */}
                <div className="mb-12 space-y-4">
                    {/* Search Bar */}
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                        <input
                            type="text"
                            placeholder="Search pages by title, description, or tags..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 rounded-xl border border-white/10 bg-white/5 text-white placeholder-white/40 focus:outline-none focus:border-[#FFD700]/50 transition"
                        />
                    </div>

                    {/* Tag Filters */}
                    <div className="flex flex-wrap gap-2">
                        <button
                            onClick={() => setSelectedTag(null)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${selectedTag === null
                                ? 'bg-[#FFD700] text-black'
                                : 'bg-white/10 text-white/60 hover:bg-white/20'
                                }`}
                        >
                            All Tags
                        </button>
                        {allTags.map(tag => (
                            <button
                                key={tag}
                                onClick={() => setSelectedTag(tag)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${selectedTag === tag
                                    ? 'bg-[#FFD700] text-black'
                                    : 'bg-white/10 text-white/60 hover:bg-white/20'
                                    }`}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>

                    {/* Results Summary */}
                    <div className="text-xs text-white/40">
                        Showing {filteredPages.length} of {allPages.length} pages
                        {selectedTag && ` tagged with "${selectedTag}"`}
                        {searchQuery && ` matching "${searchQuery}"`}
                    </div>
                </div>

                {/* Search Results View */}
                {(searchQuery || selectedTag) && (
                    <div className="mb-12">
                        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Zap className="w-5 h-5 text-[#FFD700]" />
                            Search Results
                        </h3>
                        <div className="space-y-3">
                            {filteredPages.length > 0 ? (
                                filteredPages.map((page) => (
                                    <Link
                                        key={page.path}
                                        href={page.path}
                                        className="block p-4 rounded-xl border border-white/10 hover:border-[#FFD700]/50 bg-white/5 hover:bg-white/10 transition-all group"
                                    >
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <h4 className="font-semibold text-white group-hover:text-[#FFD700] transition">{page.title}</h4>
                                                <p className="text-sm text-white/60 mt-1">{page.description}</p>
                                                <div className="flex items-center gap-3 mt-2 flex-wrap">
                                                    <span className="text-xs text-white/40">{page.categoryName}</span>
                                                    <span className="text-xs text-white/40">•</span>
                                                    <span className="text-xs text-white/40">Updated {page.updated}</span>
                                                    <div className="flex gap-1 flex-wrap">
                                                        {page.tags.map(tag => (
                                                            <span key={tag} className="text-xs px-2 py-0.5 rounded bg-white/10 text-white/60">
                                                                {tag}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                            <ChevronRight className="w-5 h-5 text-white/20 group-hover:text-[#FFD700] transition mt-1 flex-shrink-0" />
                                        </div>
                                    </Link>
                                ))
                            ) : (
                                <div className="text-center py-12">
                                    <p className="text-white/40">No pages match your search criteria.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Category Grid View */}
                {!searchQuery && !selectedTag && (
                    <div className="space-y-8">
                        {WIKI_CATEGORIES.map((category) => (
                            <div key={category.name}>
                                <button
                                    onClick={() => setExpandedCategory(
                                        expandedCategory === category.name ? null : category.name
                                    )}
                                    className="w-full flex items-center justify-between p-4 rounded-xl border border-white/10 hover:border-[#FFD700]/30 bg-gradient-to-r hover:from-white/10 hover:to-white/5 transition-all group mb-4"
                                >
                                    <div className="flex items-center gap-4 text-left">
                                        <div className="text-3xl">{category.icon}</div>
                                        <div>
                                            <h3 className="text-lg font-semibold">{category.name}</h3>
                                            <p className="text-sm text-white/60">{category.pages.length} pages • {category.description}</p>
                                        </div>
                                    </div>
                                    <ChevronRight className={`w-5 h-5 text-white/40 group-hover:text-[#FFD700] transition-transform ${expandedCategory === category.name ? 'rotate-90' : ''
                                        }`} />
                                </button>

                                {/* Category Pages */}
                                {expandedCategory === category.name && (
                                    <div className="space-y-3 pl-4">
                                        {category.pages.map((page) => (
                                            <Link
                                                key={page.path}
                                                href={page.path}
                                                className="flex items-start gap-4 p-4 rounded-lg border border-white/10 hover:border-[#FFD700]/30 bg-white/5 hover:bg-white/10 transition-all group"
                                            >
                                                <div className="flex-1">
                                                    <h4 className="font-medium text-white group-hover:text-[#FFD700] transition">{page.title}</h4>
                                                    <p className="text-sm text-white/60 mt-1">{page.description}</p>
                                                    <div className="flex items-center gap-2 mt-2 flex-wrap">
                                                        <span className="text-xs text-white/40">Updated {page.updated}</span>
                                                        <div className="flex gap-1 flex-wrap">
                                                            {page.tags.map(tag => (
                                                                <span key={tag} className="text-xs px-1.5 py-0.5 rounded bg-white/10 text-white/60">
                                                                    {tag}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                                <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-[#FFD700] transition mt-1 flex-shrink-0" />
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {/* Quick Stats */}
                <div className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <BookOpen className="w-5 h-5 text-[#FFD700]" />
                        Wiki Statistics
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                            <p className="text-2xl font-bold text-[#FFD700]">{allPages.length}+</p>
                            <p className="text-sm text-white/60">Total Pages</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#FFD700]">{WIKI_CATEGORIES.length}</p>
                            <p className="text-sm text-white/60">Categories</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#FFD700]">{allTags.length}</p>
                            <p className="text-sm text-white/60">Tags</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-[#FFD700]">3.7.0</p>
                            <p className="text-sm text-white/60">Documentation</p>
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className="border-t border-white/10 px-6 py-8 mt-16">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="text-xs text-white/40">
                        MPN Wiki Index • Navigation • v3.7.0
                    </div>
                    <div className="flex items-center gap-6 text-xs">
                        <Link href="/wiki" className="text-white/60 hover:text-[#FFD700] transition">Wiki Home</Link>
                        <Link href="/wiki/navigation" className="text-white/60 hover:text-[#FFD700] transition">Navigation</Link>
                        <Link href="/mpn-conductor" className="text-white/60 hover:text-[#FFD700] transition">Conductor</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
