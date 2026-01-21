'use client';

import Link from 'next/link';
import { ArrowLeft, Server, Container, Terminal, Cpu, Layers, AlertCircle, Check } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * Docker Deployment Guide
 * 
 * Exhaustive documentation for the multi-container architecture.
 * Covers MPS (Mac) and CUDA (Linux) profiles.
 * 
 * Updated: 2026-01-21 09:30 CST
 * Version: 2.0.0
 */

function useMermaid() {
    const initialized = useRef(false);
    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
        script.async = true;
        script.onload = () => {
            // @ts-ignore
            window.mermaid?.initialize({ startOnLoad: true, theme: 'dark' });
            // @ts-ignore
            window.mermaid?.run();
        };
        document.head.appendChild(script);
    }, []);
}

function CodeBlock({ code, language = 'bash', title }: { code: string; language?: string; title?: string }) {
    return (
        <div className="rounded-lg border border-white/10 bg-black/50 overflow-hidden my-4">
            {title && (
                <div className="px-4 py-2 bg-white/5 border-b border-white/10 text-xs text-white/50 font-mono">
                    {title}
                </div>
            )}
            <pre className="p-4 overflow-x-auto">
                <code className={`language-${language} text-sm font-mono text-emerald-300`}>{code}</code>
            </pre>
        </div>
    );
}

export default function DockerPage() {
    useMermaid();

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
                                <Container className="w-4 h-4 text-blue-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Docker Deployment</h1>
                                <p className="text-xs text-white/40">Deployment → Orchestration</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">Updated: 2026-01-21</span>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        Multi-Container <span className="text-blue-400">Orchestration</span>
                    </h2>
                    <p className="text-lg text-white/60 max-w-3xl">
                        A unified strategy for deploying the hybrid Node.js/Python architecture across varying hardware topologies.
                        Supports Apple Silicon (MPS) for development and NVIDIA CUDA for production via Docker Profiles.
                    </p>
                </div>

                {/* Architecture Overview */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Layers className="w-5 h-5 text-blue-400" />
                        Container Topography
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <div className="mermaid">
                            {`graph TB
    subgraph Host["Host Machine (Dev or Prod)"]
        direction TB
        
        subgraph Net["mpn-internal (Bridge Network)"]
            App[mpn-app (Node.js Next.js)]
            DB[(mpn-postgres (PgVector))]
            ML[psychoscore-inference (Python FastAPI)]
        end
        
        Vol1[Postgres Data Volume]
        Vol2[HuggingFace Cache Volume]
    end
    
    App --HTTP:8000--> ML
    App --TCP:5432--> DB
    DB <--> Vol1
    ML <--> Vol2
    
    User((User)) --HTTP:3000--> App`}
                        </div>
                    </div>
                </section>

                {/* Profiles Strategy */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-purple-400" />
                        Hardware Profiles
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        {/* Apple Silicon Profile */}
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5 relative overflow-hidden group hover:border-white/20 transition">
                            <div className="absolute top-0 right-0 p-4 opacity-50">
                                <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-mono">DEFAULT</span>
                            </div>
                            <h4 className="text-lg font-bold mb-2 text-white">Apple Silicon (MPS)</h4>
                            <p className="text-sm text-white/60 mb-4">Legacy "Mac" profile for M1/M2/M3 chips.</p>

                            <ul className="space-y-2 text-sm text-white/70 mb-6">
                                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Reference: `Dockerfile.mps`</li>
                                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Acceleration: Metal Performance Shaders</li>
                                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-500" /> Base: `python:3.11-slim`</li>
                            </ul>

                            <CodeBlock title="Start Command" code="docker compose up -d" />
                        </div>

                        {/* NVIDIA CUDA Profile */}
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5 relative overflow-hidden group hover:border-green-500/30 transition">
                            <div className="absolute top-0 right-0 p-4 opacity-50">
                                <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-400 text-xs font-mono">PROFILE: gpu</span>
                            </div>
                            <h4 className="text-lg font-bold mb-2 text-green-400">NVIDIA CUDA (Prod)</h4>
                            <p className="text-sm text-white/60 mb-4">High-performance production profile.</p>

                            <ul className="space-y-2 text-sm text-white/70 mb-6">
                                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Reference: `Dockerfile.gpu`</li>
                                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Acceleration: CUDA 12.2</li>
                                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-green-500" /> Base: `nvidia/cuda:12.2-runtime`</li>
                            </ul>

                            <CodeBlock title="Start Command" code="docker compose --profile gpu up -d" />
                        </div>
                    </div>
                </section>

                {/* Common Operations */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Terminal className="w-5 h-5 text-white/80" />
                        Operational Commands
                    </h3>

                    <div className="space-y-6">
                        <div>
                            <h4 className="font-semibold text-white/90 mb-2">1. Fresh Rebuild</h4>
                            <p className="text-sm text-white/60 mb-2">Force a rebuild of the containers (useful after specialized dependencies updates).</p>
                            <CodeBlock code="docker compose build --no-cache" />
                        </div>

                        <div>
                            <h4 className="font-semibold text-white/90 mb-2">2. View Logs</h4>
                            <p className="text-sm text-white/60 mb-2">Follow the logs of the inference service to see Pytorch initialization.</p>
                            <CodeBlock code="docker compose logs -f psychoscore-inference" />
                        </div>

                        <div>
                            <h4 className="font-semibold text-white/90 mb-2">3. Shell Access</h4>
                            <p className="text-sm text-white/60 mb-2">Enter the running container for debugging.</p>
                            <CodeBlock code="docker compose exec psychoscore-inference /bin/bash" />
                        </div>
                    </div>
                </section>

                {/* Troubleshooting */}
                <section className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                    <h3 className="text-lg font-semibold mb-4 text-amber-400 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5" />
                        Docker Known Issues
                    </h3>
                    <div className="space-y-4">
                        <div className="p-4 bg-black/40 rounded border border-white/5">
                            <h4 className="text-sm font-bold text-white mb-1">Port Conflict (8000)</h4>
                            <p className="text-xs text-white/60">If `uvicorn` fails to bind, ensure no local Python process is using port 8000. Use `lsof -i :8000` to check.</p>
                        </div>
                        <div className="p-4 bg-black/40 rounded border border-white/5">
                            <h4 className="text-sm font-bold text-white mb-1">OOM Killer (Exit Code 137)</h4>
                            <p className="text-xs text-white/60">AudioLDM requires ~8GB RAM. If Docker limit is set to 2GB (default on Mac), it will crash. Increase Docker Desktop RAM allocation to 12GB+.</p>
                        </div>
                        <div className="p-4 bg-black/40 rounded border border-white/5">
                            <h4 className="text-sm font-bold text-white mb-1">Architecture Mismatch</h4>
                            <p className="text-xs text-white/60">Building `Dockerfile.mps` on an Intel/AMD Linux machine will fail. It relies on `arm64` wheels. Use `Dockerfile.gpu` for Linux.</p>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
