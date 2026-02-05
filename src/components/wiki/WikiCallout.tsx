'use client';

import { AlertTriangle, Book, CheckCircle, Info, Lightbulb, Calculator, Quote } from 'lucide-react';
import { cn } from '@/lib/utils';

type CalloutType = 'note' | 'info' | 'tip' | 'success' | 'warning' | 'critical' | 'math' | 'citation';

interface WikiCalloutProps {
    type?: CalloutType;
    title?: string;
    children: React.ReactNode;
    className?: string;
}

const VARIANTS = {
    note: {
        icon: Info,
        style: 'border-blue-500/20 bg-blue-500/5',
        iconColor: 'text-blue-400',
        titleColor: 'text-blue-300'
    },
    info: {
        icon: Info,
        style: 'border-blue-500/20 bg-blue-500/5',
        iconColor: 'text-blue-400',
        titleColor: 'text-blue-300'
    },
    tip: {
        icon: Lightbulb,
        style: 'border-emerald-500/20 bg-emerald-500/5',
        iconColor: 'text-emerald-400',
        titleColor: 'text-emerald-300'
    },
    success: {
        icon: CheckCircle,
        style: 'border-emerald-500/20 bg-emerald-500/5',
        iconColor: 'text-emerald-400',
        titleColor: 'text-emerald-300'
    },
    warning: {
        icon: AlertTriangle,
        style: 'border-amber-500/20 bg-amber-500/5',
        iconColor: 'text-amber-400',
        titleColor: 'text-amber-300'
    },
    critical: {
        icon: AlertTriangle,
        style: 'border-red-500/20 bg-red-500/5',
        iconColor: 'text-red-400',
        titleColor: 'text-red-300'
    },
    math: {
        icon: Calculator,
        style: 'border-pink-500/20 bg-pink-500/5',
        iconColor: 'text-pink-400',
        titleColor: 'text-pink-300'
    },
    citation: {
        icon: Quote,
        style: 'border-white/10 bg-white/5 border-l-4 border-l-white/20',
        iconColor: 'text-white/40',
        titleColor: 'text-white/60'
    }
};

export function WikiCallout({ type = 'note', title, children, className }: WikiCalloutProps) {
    const variant = VARIANTS[type];
    const Icon = variant.icon;

    return (
        <div className={cn("p-6 rounded-xl border mb-6", variant.style, className)}>
            {(title || type !== 'citation') && (
                <h4 className={cn("font-bold mb-2 flex items-center gap-2 text-sm uppercase tracking-wide", variant.titleColor)}>
                    <Icon className={cn("w-4 h-4", variant.iconColor)} />
                    {title || type}
                </h4>
            )}
            <div className="text-white/70 text-sm leading-relaxed">
                {children}
            </div>
        </div>
    );
}
