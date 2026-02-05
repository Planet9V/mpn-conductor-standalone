'use client';

import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';
import { usePathname } from 'next/navigation';

interface BreadcrumbItem {
    label: string;
    href: string;
}

const BREADCRUMB_MAP: Record<string, BreadcrumbItem[]> = {
    // Architecture
    '/wiki/architecture/overview': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Architecture', href: '/wiki/architecture' },
        { label: 'Overview', href: '/wiki/architecture/overview' }
    ],
    '/wiki/architecture/data-flow': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Architecture', href: '/wiki/architecture' },
        { label: 'Data Flow', href: '/wiki/architecture/data-flow' }
    ],
    '/wiki/architecture/components': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Architecture', href: '/wiki/architecture' },
        { label: 'Components', href: '/wiki/architecture/components' }
    ],
    '/wiki/architecture/production-audio': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Architecture', href: '/wiki/architecture' },
        { label: 'Production Audio', href: '/wiki/architecture/production-audio' }
    ],

    // Features
    '/wiki/features/leitmotif': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Features', href: '/wiki/features' },
        { label: 'Leitmotif', href: '/wiki/features/leitmotif' }
    ],
    '/wiki/features/physics': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Features', href: '/wiki/features' },
        { label: 'Physics', href: '/wiki/features/physics' }
    ],
    '/wiki/features/frameworks': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Features', href: '/wiki/features' },
        { label: 'Frameworks', href: '/wiki/features/frameworks' }
    ],
    '/wiki/features/psychometric': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Features', href: '/wiki/features' },
        { label: 'Psychometric Calculus', href: '/wiki/features/psychometric' }
    ],
    '/wiki/features/orchestration': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Features', href: '/wiki/features' },
        { label: 'Orchestration', href: '/wiki/features/orchestration' }
    ],
    '/wiki/features/export': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Features', href: '/wiki/features' },
        { label: 'Export', href: '/wiki/features/export' }
    ],

    // AI
    '/wiki/ai/psychoscore': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' }
    ],
    '/wiki/ai/psychoscore/api': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' },
        { label: 'API', href: '/wiki/ai/psychoscore/api' }
    ],
    '/wiki/ai/psychoscore/architecture': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' },
        { label: 'Architecture', href: '/wiki/ai/psychoscore/architecture' }
    ],
    '/wiki/ai/psychoscore/dimensions': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' },
        { label: 'Dimensions', href: '/wiki/ai/psychoscore/dimensions' }
    ],
    '/wiki/ai/psychoscore/training': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' },
        { label: 'Training', href: '/wiki/ai/psychoscore/training' }
    ],
    '/wiki/ai/audio-models': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'Audio Models', href: '/wiki/ai/audio-models' }
    ],
    '/wiki/ai/voice': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'Voice', href: '/wiki/ai/voice' }
    ],
    '/wiki/ai/elevenlabs-api': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'AI Integration', href: '/wiki/ai' },
        { label: 'ElevenLabs API', href: '/wiki/ai/elevenlabs-api' }
    ],

    // Database
    '/wiki/database/schema': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Database', href: '/wiki/database' },
        { label: 'Schema', href: '/wiki/database/schema' }
    ],
    '/wiki/database/jsonb-optimization': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Database', href: '/wiki/database' },
        { label: 'JSONB Optimization', href: '/wiki/database/jsonb-optimization' }
    ],
    '/wiki/database/optimization': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Database', href: '/wiki/database' },
        { label: 'Optimization', href: '/wiki/database/optimization' }
    ],
    '/wiki/database/pgvector': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Database', href: '/wiki/database' },
        { label: 'Vector Embeddings', href: '/wiki/database/pgvector' }
    ],

    // Deployment
    '/wiki/deployment/quickstart': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Deployment', href: '/wiki/deployment' },
        { label: 'Quick Start', href: '/wiki/deployment/quickstart' }
    ],
    '/wiki/deployment/docker': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Deployment', href: '/wiki/deployment' },
        { label: 'Docker', href: '/wiki/deployment/docker' }
    ],
    '/wiki/deployment/env-config': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Deployment', href: '/wiki/deployment' },
        { label: 'Environment Config', href: '/wiki/deployment/env-config' }
    ],

    // Troubleshooting
    '/wiki/troubleshooting/common-issues': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Troubleshooting', href: '/wiki/troubleshooting' },
        { label: 'Common Issues', href: '/wiki/troubleshooting/common-issues' }
    ],
    '/wiki/troubleshooting/audio': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Troubleshooting', href: '/wiki/troubleshooting' },
        { label: 'Audio', href: '/wiki/troubleshooting/audio' }
    ],
    '/wiki/troubleshooting/performance': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Troubleshooting', href: '/wiki/troubleshooting' },
        { label: 'Performance', href: '/wiki/troubleshooting/performance' }
    ],

    // Development
    '/wiki/development/phase-audit': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Development', href: '/wiki/development' },
        { label: 'Phase Audit', href: '/wiki/development/phase-audit' }
    ],
    '/wiki/development/implementation-timeline': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Development', href: '/wiki/development' },
        { label: 'Timeline', href: '/wiki/development/implementation-timeline' }
    ],
    '/wiki/development/tasks-history': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Development', href: '/wiki/development' },
        { label: 'Tasks History', href: '/wiki/development/tasks-history' }
    ],

    // Reference
    '/wiki/reference/glossary': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Reference', href: '/wiki/reference' },
        { label: 'Glossary', href: '/wiki/reference/glossary' }
    ],

    // Theory
    '/wiki/theory/mckenney-lacan-overview': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'McKenney-Lacan Framework', href: '/wiki/theory/mckenney-lacan-overview' }
    ],
    '/wiki/theory/calculus-of-the-subject': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'Calculus of the Subject', href: '/wiki/theory/calculus-of-the-subject' }
    ],
    '/wiki/theory/ggnn-simulation': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'gGNN Simulation', href: '/wiki/theory/ggnn-simulation' }
    ],
    '/wiki/theory/unified-codex': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'Unified Codex', href: '/wiki/theory/unified-codex' }
    ],
    '/wiki/theory/phd-review-critique': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'PhD Review & Critique', href: '/wiki/theory/phd-review-critique' }
    ],
    '/wiki/theory/development-roadmap': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'Development Roadmap', href: '/wiki/theory/development-roadmap' }
    ],
    '/wiki/theory/implementation-mapping': [
        { label: 'Wiki', href: '/wiki' },
        { label: 'Theory', href: '/wiki/theory' },
        { label: 'Implementation Mapping', href: '/wiki/theory/implementation-mapping' }
    ],
};

export default function Breadcrumb() {
    const pathname = usePathname();
    const breadcrumbs = BREADCRUMB_MAP[pathname] || [];

    if (breadcrumbs.length === 0) {
        return null;
    }

    return (
        <nav className="flex items-center gap-2 text-sm mb-8 pb-4 border-b border-white/10">
            <Link
                href="/wiki"
                className="flex items-center gap-1 text-white/60 hover:text-[#FFD700] transition"
            >
                <Home className="w-4 h-4" />
            </Link>

            {breadcrumbs.map((item, index) => (
                <div key={item.href} className="flex items-center gap-2">
                    <ChevronRight className="w-4 h-4 text-white/30" />
                    {index === breadcrumbs.length - 1 ? (
                        <span className="text-white/80 font-medium">{item.label}</span>
                    ) : (
                        <Link
                            href={item.href}
                            className="text-white/60 hover:text-[#FFD700] transition"
                        >
                            {item.label}
                        </Link>
                    )}
                </div>
            ))}
        </nav>
    );
}
