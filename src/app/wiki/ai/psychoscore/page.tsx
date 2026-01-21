'use client';

import Link from 'next/link';
import { ArrowLeft, Brain, Cpu, Music, Database, Zap, ChevronRight, Binary, Waves } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * PSYCHOSCORE System Documentation
 * 
 * Comprehensive academic-style documentation for the PSYCHOSCORE v2
 * hybrid neural-symbolic music generation system.
 * 
 * Updated: 2026-01-21 10:00 CST
 * Version: 2.0.0 (Cyborg Conductor)
 * 
 * CHANGE LOG:
 * - 2026-01-21: v2 Architecture (DPO + AudioLDM)
 * - 2026-01-05: Initial v1 release (GPT-2 MIDI Only)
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

function CodeBlock({ code, language = 'bash' }: { code: string; language?: string }) {
    return (
        <pre className="bg-black/60 border border-white/10 rounded-lg p-4 overflow-x-auto">
            <code className="text-sm text-emerald-300 font-mono whitespace-pre">{code}</code>
        </pre>
    );
}

function InfoBox({ title, children, variant = 'info' }: { title: string; children: React.ReactNode; variant?: 'info' | 'warning' | 'success' }) {
    const colors = {
        info: 'border-blue-500/30 bg-blue-500/10 text-blue-200',
        warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
        success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    };
    return (
        <div className={`p-4 rounded-lg border ${colors[variant]} my-4`}>
            <h4 className="font-semibold mb-2">{title}</h4>
            <div className="text-sm opacity-90">{children}</div>
        </div>
    );
}

export default function PsychoscorePage() {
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
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                                <Brain className="w-4 h-4 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">PSYCHOSCORE</h1>
                                <p className="text-xs text-white/40">v2.0.0 (Cyborg Hybrid)</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">Updated: 2026-01-21</span>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Title Section */}
                <div className="mb-12">
                    <h2 className="text-4xl font-bold mb-4">
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">PSYCHOSCORE v2</span>
                    </h2>
                    <p className="text-xl text-white/60 mb-6">
                        Hybrid Neuro-Symbolic Generation Engine: DPO Planner + AudioLDM Neural Rendering
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs">DPO Optimized</span>
                        <span className="px-3 py-1 rounded-full bg-pink-500/20 text-pink-300 text-xs">Symbolic Planner</span>
                        <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs">Neural Audio v1</span>
                        <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs">FastAPI/Docker</span>
                    </div>
                </div>

                {/* Abstract */}
                <section className="mb-12 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4 text-[#FFD700]">Architecture Transition (v1 → v2)</h3>
                    <p className="text-white/70 leading-relaxed mb-4">
                        The PSYCHOSCORE system has evolved from a purely symbolic MIDI generator (v1) to a
                        <strong> Cyborg Hybrid Architecture (v2)</strong>. This new approach decouples the "Compositional Will"
                        (Planner) from the "Acoustic Realization" (Orchestra).
                    </p>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-black/40 rounded border border-white/10">
                            <h4 className="text-purple-400 font-bold mb-2 flex items-center gap-2">
                                <Binary className="w-4 h-4" /> The Planner (Mind)
                            </h4>
                            <p className="text-xs text-white/60">
                                A DPO-aligned Large Language Model that maps psychometric data (Trauma, Entropy) into a high-level
                                <strong> Symbolic Skeleton</strong>. It makes structural decisions (Key, Mode, Tempo).
                            </p>
                        </div>
                        <div className="p-4 bg-black/40 rounded border border-white/10">
                            <h4 className="text-blue-400 font-bold mb-2 flex items-center gap-2">
                                <Waves className="w-4 h-4" /> The Orchestra (Body)
                            </h4>
                            <p className="text-xs text-white/60">
                                <strong>AudioLDM v1</strong> (Latent Diffusion) takes the Skeleton and rendering instructions to generate
                                high-fidelity audio waveforms, conditioned on the "Mood" and "Complexity" derived from the profile.
                            </p>
                        </div>
                    </div>
                </section>

                {/* System Overview Diagram */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4">v2 Data Flow</h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                        <div className="mermaid">
                            {`flowchart LR
    Input[Profile Request] --> Planner[DPO Planner]
    
    subgraph "Logical Mapping"
        Trauma[Trauma] --> Mood{Mood Logic}
        Entropy[Entropy] --> Complexity{Complexity Logic}
    end
    
    Planner --> Skeleton[Symbolic Skeleton]
    Mood --> Prompt[Prompt Builder]
    Complexity --> Prompt
    Skeleton --> Prompt
    
    Prompt --"A melancholic piano..."--> AudioLDM[AudioLDM v1]
    AudioLDM --> Wav[.wav File]`}
                        </div>
                    </div>
                </section>

                {/* Logic Mapping */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4">Psychometric-to-Audio Mapping</h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/20 bg-white/5">
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Dimension</th>
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Threshold</th>
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Musical Outcome</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-mono text-pink-400">Trauma (τ)</td>
                                    <td className="py-3 px-4">&gt; 0.6</td>
                                    <td className="py-3 px-4">"Melancholic, introspective, minor key"</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-mono text-pink-400">Trauma (τ)</td>
                                    <td className="py-3 px-4">&lt; 0.4</td>
                                    <td className="py-3 px-4">"Uplifting, hopeful, major key"</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-mono text-blue-400">Entropy (H)</td>
                                    <td className="py-3 px-4">&gt; 0.6</td>
                                    <td className="py-3 px-4">"Complex, chaotic, dense layering"</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-mono text-blue-400">Entropy (H)</td>
                                    <td className="py-3 px-4">&lt; 0.4</td>
                                    <td className="py-3 px-4">"Structured, orderly, minimalist"</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Quick Start */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4">Quick Start</h3>
                    <InfoBox title="Port Change Alert" variant="warning">
                        PSYCHOSCORE v2 runs on <strong>Port 8000</strong> (previously 8001). Ensure your `.env` is updated.
                    </InfoBox>
                    <CodeBlock code={`# Start the stack (Auto-detects MPS/CUDA)
docker compose up -d

# Verify Health
curl http://localhost:8000/health
# {"status":"healthy","model":"audioldm-v1"}

# Generate (Note format change to WAV URL)
curl -X POST http://localhost:8000/generate \\
  -H "Content-Type: application/json" \\
  -d '{
    "trauma": 0.8,
    "entropy": 0.2,
    "duration": 10.0
  }'`} language="bash" />
                </section>

                {/* Key Metrics */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4">Performance Specifications</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <h4 className="text-white/60 text-xs uppercase font-bold">Inference Time (MPS)</h4>
                            <p className="text-2xl font-mono text-emerald-400 mt-1">~15s</p>
                            <p className="text-xs text-white/40 mt-1">per 10s audio</p>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <h4 className="text-white/60 text-xs uppercase font-bold">VRAM Usage</h4>
                            <p className="text-2xl font-mono text-blue-400 mt-1">~8GB</p>
                            <p className="text-xs text-white/40 mt-1">Peak load (AudioLDM)</p>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <h4 className="text-white/60 text-xs uppercase font-bold">Model Size</h4>
                            <p className="text-2xl font-mono text-purple-400 mt-1">4.2GB</p>
                            <p className="text-xs text-white/40 mt-1">FP16 Weights</p>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
