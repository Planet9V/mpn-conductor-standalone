'use client';

import Link from 'next/link';
import { ArrowLeft, Cpu, Music, AlertTriangle, CheckCircle, Clock, Zap, Server, Layers } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * AI Audio Models Documentation - ACE-Step Edition
 * 
 * Comprehensive documentation of the ACE-Step music generation engine.
 * Includes architecture, performance benchmarks, and integration details.
 * 
 * Updated: 2026-02-05 06:55 NZDT
 * Version: 3.0.0 - ACE-Step Production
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

export default function AudioModelsPage() {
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
                            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                <Music className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Neural Audio Models</h1>
                                <p className="text-xs text-white/40">AI Integration → ACE-Step Engine</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">v3.0.0 | 2026-02-05</span>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        <span className="text-emerald-400">ACE-Step</span>: Production Audio Engine
                    </h2>
                    <p className="text-lg text-white/60 max-w-3xl">
                        A comprehensive analysis of the ACE-Step music generation model—the primary neural audio backend
                        powering the MPN Conductor v3. Featuring 27× real-time generation, 10-minute durations, and
                        native Apple Silicon support.
                    </p>
                </div>

                {/* ACE-Step Overview */}
                <section className="mb-16 p-6 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-emerald-400">
                        <Zap className="w-5 h-5" />
                        ACE-Step: Hybrid LM+DiT Architecture
                    </h3>

                    <div className="grid md:grid-cols-2 gap-8">
                        <div>
                            <p className="text-white/70 mb-4 leading-relaxed">
                                <strong>ACE-Step</strong> (Audio Creation Engine with Staged Training, Efficient Processing)
                                is a state-of-the-art music generation model combining a Linear Transformer backbone with
                                flow-matching diffusion. Selected for MPN v3 due to superior speed, controllability, and
                                Apple Silicon compatibility.
                            </p>
                            <div className="space-y-2 text-sm text-white/60">
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Parameters:</strong> 3.5 billion</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Checkpoints:</strong> v1.5 (7.7GB)</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Sample Rate:</strong> 48kHz stereo</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Max Duration:</strong> 10 minutes</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>License:</strong> Apache 2.0 (commercial use OK)</span>
                                </div>
                            </div>
                        </div>

                        <div className="p-4 rounded-xl border border-white/10 bg-black/40">
                            <h4 className="text-sm font-semibold text-white/40 mb-4 uppercase tracking-widest">Architecture</h4>
                            <div className="mermaid text-xs">
                                {`graph TB
    subgraph Input["Input Processing"]
        Text[Text Prompt] --> CLAP[CLAP Encoder]
        Lyrics[Optional Lyrics] --> TE[Text Encoder]
    end
    
    subgraph Core["Core Generation"]
        CLAP --> LT[Linear Transformer<br/>1920x Compression]
        TE --> LT
        LT --> FM[Flow-Matching<br/>Diffusion]
    end
    
    subgraph Output["Audio Decoding"]
        FM --> VAE[VAE Decoder]
        VAE --> Audio[48kHz Stereo<br/>Waveform]
    end
    
    style LT fill:#10b981,color:#000
    style FM fill:#6366f1,color:#fff`}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Performance Benchmarks */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-blue-400" />
                        Performance Benchmarks
                    </h3>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead>
                                <tr className="border-b border-white/20 bg-white/5">
                                    <th className="py-3 px-4 text-[#FFD700]">Hardware</th>
                                    <th className="py-3 px-4 text-[#FFD700]">RTF (Real-Time Factor)</th>
                                    <th className="py-3 px-4 text-[#FFD700]">1-min Audio Time</th>
                                    <th className="py-3 px-4 text-[#FFD700]">VRAM</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold">NVIDIA A100 (80GB)</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">27.33×</td>
                                    <td className="py-3 px-4">2.2 seconds</td>
                                    <td className="py-3 px-4">~12GB</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold">NVIDIA RTX 4090</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">~20×</td>
                                    <td className="py-3 px-4">~3 seconds</td>
                                    <td className="py-3 px-4">~10GB</td>
                                </tr>
                                <tr className="border-b border-white/10 bg-emerald-500/5">
                                    <td className="py-3 px-4 font-semibold">Apple M2 Max (MPS)</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">2.27×</td>
                                    <td className="py-3 px-4">~26 seconds</td>
                                    <td className="py-3 px-4">Unified Memory</td>
                                </tr>
                                <tr className="border-b border-white/10 bg-emerald-500/5">
                                    <td className="py-3 px-4 font-semibold">Apple M4 Pro (MPS)</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">~3×</td>
                                    <td className="py-3 px-4">~20 seconds</td>
                                    <td className="py-3 px-4">Unified Memory</td>
                                </tr>
                                <tr>
                                    <td className="py-3 px-4 font-semibold">CPU-only (Intel i9)</td>
                                    <td className="py-3 px-4 font-mono text-amber-400">0.3×</td>
                                    <td className="py-3 px-4">~200 seconds</td>
                                    <td className="py-3 px-4">N/A</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded text-sm text-emerald-200/80">
                        <strong>Note:</strong> RTF calculated with 32 inference steps (default). Higher step counts improve quality but reduce speed proportionally.
                    </div>
                </section>

                {/* API Integration */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Server className="w-5 h-5 text-purple-400" />
                        API Integration
                    </h3>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                            <h4 className="font-semibold text-purple-300 mb-3">Docker Deployment</h4>
                            <pre className="text-xs font-mono text-white/70 overflow-x-auto">
                                {`# docker-compose.yml
ace-step:
  build:
    context: ./ml/ace_step
    dockerfile: Dockerfile.mps
  ports:
    - "8000:8000"  # FastAPI
    - "7865:7865"  # Gradio
  volumes:
    - ./ml/ace_step/checkpoints:/app/checkpoints
  shm_size: '8gb'`}
                            </pre>
                        </div>

                        <div className="p-4 rounded-lg bg-white/5 border border-white/10">
                            <h4 className="font-semibold text-purple-300 mb-3">Generation Request</h4>
                            <pre className="text-xs font-mono text-white/70 overflow-x-auto">
                                {`POST /generate-from-psychometrics
Content-Type: application/json

{
  "trauma": 0.5,
  "entropy": 0.3,
  "rsi": {"real": 0.4, "symbolic": 0.4, "imaginary": 0.2},
  "disc": {"D": 0.6, "I": 0.4, "S": 0.5, "C": 0.3},
  "dark_triad": {"mach": 0.1, "narc": 0.2, "psych": 0.1},
  "character_name": "Hamlet",
  "duration_seconds": 60
}`}
                            </pre>
                        </div>
                    </div>

                    <div className="mt-6 p-4 rounded-lg bg-gradient-to-br from-purple-900/20 to-pink-900/20 border border-purple-500/30">
                        <h4 className="font-semibold text-purple-300 mb-3">Psychometric → Prompt Mapping</h4>
                        <div className="mermaid text-xs">
                            {`flowchart LR
    subgraph Input["Psychometric Input"]
        RSI[RSI Vector] 
        Trauma[Trauma Score]
        DISC[DISC Profile]
    end
    
    subgraph Transform["McKenney-Lacan Calculus"]
        Modal[Modal Selection]
        Orch[Orchestration Level]
        Frag[Fragmentation]
    end
    
    subgraph Output["ACE-Step Prompt"]
        Tags[Style Tags]
        Prompt[Text Description]
        Lyrics[Optional Lyrics]
    end
    
    RSI --> Modal
    Trauma --> Orch
    Trauma --> Frag
    
    Modal --> Tags
    Orch --> Tags
    Frag --> Prompt
    
    style Transform fill:#7c3aed,color:#fff`}
                        </div>
                    </div>
                </section>

                {/* Model Comparison */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Layers className="w-5 h-5 text-cyan-400" />
                        Model Comparison Matrix
                    </h3>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead>
                                <tr className="border-b border-white/20 bg-white/5">
                                    <th className="py-3 px-4 text-[#FFD700]">Feature</th>
                                    <th className="py-3 px-4 text-emerald-400">ACE-Step (Active)</th>
                                    <th className="py-3 px-4 text-white/40">MusicGen</th>
                                    <th className="py-3 px-4 text-white/40">AudioLDM</th>
                                    <th className="py-3 px-4 text-white/40">Stable Audio</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold text-white/60">Max Duration</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">10 min</td>
                                    <td className="py-3 px-4">30s</td>
                                    <td className="py-3 px-4">10s</td>
                                    <td className="py-3 px-4">47s</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold text-white/60">Sample Rate</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">48kHz stereo</td>
                                    <td className="py-3 px-4">32kHz mono</td>
                                    <td className="py-3 px-4">16kHz mono</td>
                                    <td className="py-3 px-4">44.1kHz stereo</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold text-white/60">RTF (A100)</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">27×</td>
                                    <td className="py-3 px-4">~10×</td>
                                    <td className="py-3 px-4">~5×</td>
                                    <td className="py-3 px-4">~8×</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold text-white/60">Apple MPS</td>
                                    <td className="py-3 px-4"><CheckCircle className="w-4 h-4 text-emerald-400 inline" /></td>
                                    <td className="py-3 px-4"><span aria-label="Broken"><AlertTriangle className="w-4 h-4 text-red-400 inline" /></span></td>
                                    <td className="py-3 px-4"><CheckCircle className="w-4 h-4 text-emerald-400 inline" /></td>
                                    <td className="py-3 px-4"><span aria-label="Beta"><AlertTriangle className="w-4 h-4 text-amber-400 inline" /></span></td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold text-white/60">LoRA Support</td>
                                    <td className="py-3 px-4"><CheckCircle className="w-4 h-4 text-emerald-400 inline" /> Native</td>
                                    <td className="py-3 px-4">No</td>
                                    <td className="py-3 px-4">No</td>
                                    <td className="py-3 px-4">No</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4 font-semibold text-white/60">License</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">Apache 2.0</td>
                                    <td className="py-3 px-4">MIT</td>
                                    <td className="py-3 px-4">Apache 2.0</td>
                                    <td className="py-3 px-4">Research</td>
                                </tr>
                                <tr>
                                    <td className="py-3 px-4 font-semibold text-white/60">Lyrics Support</td>
                                    <td className="py-3 px-4"><CheckCircle className="w-4 h-4 text-emerald-400 inline" /></td>
                                    <td className="py-3 px-4">No</td>
                                    <td className="py-3 px-4">No</td>
                                    <td className="py-3 px-4">No</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Legacy Models */}
                <section className="mb-16 p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-amber-400">
                        <AlertTriangle className="w-5 h-5" />
                        Legacy Models (Deprecated)
                    </h3>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-4 rounded-lg bg-black/40 border border-white/10">
                            <h4 className="font-semibold text-amber-300 mb-2">AudioLDM v1 (v2.0 - v2.9)</h4>
                            <p className="text-sm text-white/60 mb-3">
                                Latent Diffusion Model used for MPS compatibility during v2.x development.
                                Limited to 10-second clips with atmospheric/texture-heavy output.
                            </p>
                            <div className="text-xs text-amber-200/60">
                                <strong>Replaced:</strong> v3.0.0 (2026-02) | <strong>Reason:</strong> Duration limits, inferior speed
                            </div>
                        </div>

                        <div className="p-4 rounded-lg bg-black/40 border border-white/10">
                            <h4 className="font-semibold text-amber-300 mb-2">MusicGen (Evaluated, Not Deployed)</h4>
                            <p className="text-sm text-white/60 mb-3">
                                Meta's autoregressive model with superior melodic coherence. Rejected due to
                                xformers dependency causing memory leaks and OOM errors on Apple Silicon.
                            </p>
                            <div className="text-xs text-amber-200/60">
                                <strong>Status:</strong> Never deployed | <strong>Reason:</strong> MPS incompatibility
                            </div>
                        </div>
                    </div>
                </section>

                {/* Tone.js Integration */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Music className="w-5 h-5 text-purple-400" />
                        Local Synthesis: Tone.js
                    </h3>

                    <div className="p-4 rounded-lg bg-purple-500/10 border border-purple-500/20 mb-6">
                        <p className="text-white/70">
                            <strong>Tone.js</strong> provides zero-latency client-side playback in the Processing Wizard.
                            While ACE-Step generates production-quality audio, Tone.js enables instant preview of
                            MIDI sequences during composition without server round-trips.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-4 bg-gradient-to-br from-emerald-900/20 to-cyan-900/20 rounded-lg border border-emerald-500/30">
                            <h5 className="font-semibold text-emerald-300 mb-2">Use Cases</h5>
                            <ul className="text-sm text-white/70 space-y-1">
                                <li>• Real-time MIDI preview during editing</li>
                                <li>• Offline playback when server unavailable</li>
                                <li>• Interactive wizard step feedback</li>
                                <li>• Low-latency (&lt;10ms) user interaction</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-gradient-to-br from-amber-900/20 to-orange-900/20 rounded-lg border border-amber-500/30">
                            <h5 className="font-semibold text-amber-300 mb-2">Limitations</h5>
                            <ul className="text-sm text-white/70 space-y-1">
                                <li>• Synthetic instruments (not neural audio)</li>
                                <li>• Sample loading required (2-5MB)</li>
                                <li>• No orchestral expressiveness</li>
                                <li>• Limited to MIDI input</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Technical References */}
                <section>
                    <h3 className="text-xl font-semibold mb-4">Technical References</h3>
                    <div className="space-y-2">
                        <a href="https://github.com/ace-step/ace-step" target="_blank" rel="noopener noreferrer" className="block p-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 transition">
                            <div className="flex justify-between items-center text-sm">
                                <span>ACE-Step GitHub Repository</span>
                                <span className="text-emerald-400">v1.5 (Production)</span>
                            </div>
                        </a>
                        <a href="https://arxiv.org/abs/2602.00744" target="_blank" rel="noopener noreferrer" className="block p-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 transition">
                            <div className="flex justify-between items-center text-sm">
                                <span>ACE-Step: A Step Towards Music Generation Foundation Model</span>
                                <span className="text-white/40">ArXiv 2602.00744</span>
                            </div>
                        </a>
                        <Link href="https://tonejs.github.io/" className="block p-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 transition">
                            <div className="flex justify-between items-center text-sm">
                                <span>Tone.js Documentation</span>
                                <span className="text-white/40">v14.8+</span>
                            </div>
                        </Link>
                        <Link href="https://huggingface.co/ace-step/ace-step" className="block p-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 transition">
                            <div className="flex justify-between items-center text-sm">
                                <span>Hugging Face Model Hub</span>
                                <span className="text-white/40">ace-step/ace-step</span>
                            </div>
                        </Link>
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mt-12 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Pages</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/features/wizard/playback-controls" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Playback Controls</h4>
                            <p className="text-xs text-white/50 mt-1">Tone.js integration in wizard</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">PSYCHOSCORE API</h4>
                            <p className="text-xs text-white/50 mt-1">Psychometric generation service</p>
                        </Link>
                        <Link href="/wiki/reference/glossary" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">System Glossary</h4>
                            <p className="text-xs text-white/50 mt-1">ACE-Step terminology</p>
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
