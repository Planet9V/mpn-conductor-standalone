'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen, Lightbulb, Zap } from 'lucide-react';

interface RelatedPage {
    title: string;
    href: string;
    description: string;
    type: 'prerequisite' | 'related' | 'advanced' | 'reference';
}

interface RelatedPagesProps {
    pages: RelatedPage[];
}

const typeConfig = {
    prerequisite: {
        icon: BookOpen,
        label: 'Prerequisite',
        color: 'from-blue-500/20 to-blue-400/10 border-blue-500/20',
        textColor: 'text-blue-400',
    },
    related: {
        icon: Lightbulb,
        label: 'Related',
        color: 'from-amber-500/20 to-amber-400/10 border-amber-500/20',
        textColor: 'text-amber-400',
    },
    advanced: {
        icon: Zap,
        label: 'Advanced',
        color: 'from-purple-500/20 to-purple-400/10 border-purple-500/20',
        textColor: 'text-purple-400',
    },
    reference: {
        icon: BookOpen,
        label: 'Reference',
        color: 'from-emerald-500/20 to-emerald-400/10 border-emerald-500/20',
        textColor: 'text-emerald-400',
    },
};

export default function RelatedPages({ pages }: RelatedPagesProps) {
    if (pages.length === 0) {
        return null;
    }

    // Group pages by type
    const grouped = pages.reduce((acc, page) => {
        if (!acc[page.type]) {
            acc[page.type] = [];
        }
        acc[page.type].push(page);
        return acc;
    }, {} as Record<string, RelatedPage[]>);

    return (
        <section className="mt-16 pt-8 border-t border-white/10">
            <h2 className="text-2xl font-semibold mb-6 text-white/90">Related Pages</h2>

            <div className="space-y-8">
                {Object.entries(grouped).map(([typeKey, typePages]) => {
                    const config = typeConfig[typeKey as keyof typeof typeConfig];
                    const IconComponent = config.icon;

                    return (
                        <div key={typeKey}>
                            <div className="flex items-center gap-2 mb-3">
                                <IconComponent className={`w-5 h-5 ${config.textColor}`} />
                                <h3 className={`text-lg font-semibold ${config.textColor}`}>
                                    {config.label} Pages
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {typePages.map((page) => (
                                    <Link
                                        key={page.href}
                                        href={page.href}
                                        className={`group p-4 rounded-lg border bg-gradient-to-br ${config.color} hover:border-opacity-100 hover:bg-opacity-100 transition-all`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1">
                                                <h4 className="font-semibold text-white/90 group-hover:text-white transition mb-1">
                                                    {page.title}
                                                </h4>
                                                <p className="text-sm text-white/60 group-hover:text-white/80 transition">
                                                    {page.description}
                                                </p>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-white/40 group-hover:text-white/80 transition mt-1 flex-shrink-0" />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
