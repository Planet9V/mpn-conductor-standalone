'use client';

import Link from 'next/link';
import { ArrowLeft, Zap, Gauge } from 'lucide-react';

export default function PerformanceTroubleshootingPage() {
    return (
        <div className="min-h-screen bg-black">
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to Wiki</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <h1 className="text-lg font-bold">Performance Tuning</h1>
                    </div>
                </div>
            </header>
            <main className="max-w-4xl mx-auto px-6 py-12">
                <h2 className="text-3xl font-bold mb-4 text-emerald-400">Optimization Guide</h2>
                <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="font-semibold mb-2 flex items-center gap-2"><Gauge className="w-5 h-5" /> Slow Generation</h3>
                    <p className="text-white/70 text-sm mb-4">On MPS (Mac), typical generation time is 15s. If &gt;30s, check thermal throttling.</p>
                </div>
            </main>
        </div>
    );
}
