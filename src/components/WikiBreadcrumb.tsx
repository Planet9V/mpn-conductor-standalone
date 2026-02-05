'use client';

import Link from 'next/link';
import { ChevronRight, Home } from 'lucide-react';

/**
 * Wiki Breadcrumb Navigation Component
 *
 * Provides hierarchical breadcrumb navigation showing current location in wiki.
 * Usage: <WikiBreadcrumb items={[{ label: 'Features', href: '/wiki/features' }, { label: 'Leitmotif', href: '/wiki/features/leitmotif' }]} />
 */

interface BreadcrumbItem {
    label: string;
    href: string;
}

interface WikiBreadcrumbProps {
    items: BreadcrumbItem[];
    currentPage?: string;
}

export function WikiBreadcrumb({ items, currentPage }: WikiBreadcrumbProps) {
    return (
        <nav className="flex items-center gap-2 text-sm" aria-label="Breadcrumb">
            {/* Home Link */}
            <Link
                href="/wiki"
                className="flex items-center gap-1 px-2 py-1 rounded hover:bg-white/10 text-white/60 hover:text-[#FFD700] transition"
                title="Back to Wiki Home"
            >
                <Home className="w-4 h-4" />
                <span>Wiki</span>
            </Link>

            {/* Navigation Items */}
            {items.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                    <ChevronRight className="w-4 h-4 text-white/20" />
                    <Link
                        href={item.href}
                        className="px-2 py-1 rounded hover:bg-white/10 text-white/60 hover:text-[#FFD700] transition"
                    >
                        {item.label}
                    </Link>
                </div>
            ))}

            {/* Current Page */}
            {currentPage && (
                <div className="flex items-center gap-2">
                    <ChevronRight className="w-4 h-4 text-white/20" />
                    <span className="px-2 py-1 text-[#FFD700] font-medium">{currentPage}</span>
                </div>
            )}
        </nav>
    );
}

/**
 * Usage Examples:
 *
 * // Simple path
 * <WikiBreadcrumb
 *   items={[{ label: 'Features', href: '/wiki/features' }]}
 *   currentPage="Leitmotif"
 * />
 *
 * // Deep path
 * <WikiBreadcrumb
 *   items={[
 *     { label: 'AI', href: '/wiki/ai' },
 *     { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' }
 *   ]}
 *   currentPage="Architecture"
 * />
 *
 * // Just current page (flat)
 * <WikiBreadcrumb items={[]} currentPage="Quick Start" />
 */
