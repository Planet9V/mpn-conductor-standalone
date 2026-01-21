'use client';

import Link from 'next/link';
import { ArrowLeft, Wrench, AlertCircle, Terminal, HelpCircle, CheckCircle } from 'lucide-react';

/**
 * Common Issues & Troubleshooting
 * 
 * Aggregated solutions for known production issues.
 * 
 * Updated: 2026-01-21 10:15 CST
 * Version: 2.0.0
 */

function IssueCard({ title, symptom, solution, command }: { title: string; symptom: string; solution: string; command?: string }) {
    return (
        <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
            <h4 className="font-semibold text-white mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                {title}
            </h4>
            <div className="mb-4">
                <p className="text-xs text-white/40 uppercase font-bold mb-1">Symptom</p>
                <p className="text-sm text-white/70">{symptom}</p>
            </div>
            <div>
                <p className="text-xs text-white/40 uppercase font-bold mb-1">Solution</p>
                <p className="text-sm text-white/70 mb-2">{solution}</p>
                {command && (
                    <div className="bg-black/50 p-3 rounded-lg border border-white/10">
                        <code className="text-emerald-300 font-mono text-xs whitespace-pre-wrap">{command}</code>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function CommonIssuesPage() {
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
                                <Wrench className="w-4 h-4 text-red-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Common Issues</h1>
                                <p className="text-xs text-white/40">Troubleshooting → FAQ</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">Updated: 2026-01-21</span>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        Troubleshooting <span className="text-red-400">Database</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        Solutions for the most frequent deployment and runtime errors encountered in the Cyborg Conductor stack.
                    </p>
                </div>

                {/* Categories */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Database & Docker</h3>
                    <IssueCard
                        title="Connection Refused (5432)"
                        symptom="Node.js app crashes with ECONNREFUSED on startup."
                        solution="The PostgreSQL container isn't ready when the app tries to connect. The pre-packaged `wait-for-it` script handles this, but manual restarts may be needed."
                        command="docker compose restart mpn-app"
                    />
                    <IssueCard
                        title="PgVector Extension Missing"
                        symptom="Error: type 'vector' does not exist during migration."
                        solution="You are likely using the wrong Postgres image. Ensure you are using `pgvector/pgvector:pg16` and not the standard `postgres:16` image."
                        command="docker compose pull mpn-postgres"
                    />
                </section>

                <section>
                    <h3 className="text-xl font-semibold mb-6">Python & ML</h3>
                    <IssueCard
                        title="MPS Backend Mismatch"
                        symptom="RuntimeError: Placeholder storage has not been allocated on MPS device."
                        solution="PyTorch on Mac has strict memory handling. This usually means a tensor was created on CPU and moved incorrectly. Ensure `PYTORCH_ENABLE_MPS_FALLBACK=1` is set."
                        command="export PYTORCH_ENABLE_MPS_FALLBACK=1"
                    />
                    <IssueCard
                        title="AudioLDM OOM (Exit 137)"
                        symptom="Inference container dies silently during generation."
                        solution="Docker Desktop for Mac defaults to 2GB RAM. AudioLDM requires 8GB+. Increase limit in Docker Dashboard -> Settings -> Resources."
                        command="# Increase RAM to 12GB in Docker Desktop"
                    />
                </section>
            </main>
        </div>
    );
}
