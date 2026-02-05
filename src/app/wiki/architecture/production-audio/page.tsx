'use client';

import Link from 'next/link';
import { ArrowLeft, Book, Server, Cpu, Database, CheckCircle, AlertTriangle, Layers } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * Production Audio Architecture v2 Documentation
 * 
 * Updated: 2026-01-21 09:00 AEDT
 * Version: 2.0.0 (Cyborg Conductor)
 * 
 * Includes:
 * - Docker-Compose Multi-Container Strategy
 * - AudioLDM vs MusicGen Decision Matrix
 * - McKenney-Lacan Psychometric Mapping
 */

// Mermaid loader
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
            window.mermaid?.initialize({
                startOnLoad: true,
                theme: 'dark',
                themeVariables: {
                    primaryColor: '#FFD700',
                    primaryTextColor: '#000',
                    primaryBorderColor: '#B8860B',
                    lineColor: '#7C7C7C',
                    secondaryColor: '#1A1A1A',
                    tertiaryColor: '#0a0a0a',
                    background: '#0a0a0a',
                    mainBkg: '#1A1A1A',
                    nodeBorder: '#FFD700',
                    clusterBkg: '#111',
                }
            });
            // @ts-ignore
            window.mermaid?.run();
        };
        document.head.appendChild(script);

        return () => {
            document.head.removeChild(script);
        };
    }, []);
}

export default function ProductionAudioPage() {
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
                            <div className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center">
                                <Layers className="w-4 h-4 text-[#FFD700]" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Production Audio Architecture</h1>
                                <p className="text-xs text-white/40">Architecture → Audio Pipeline</p>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                        <span className="text-white/40">Updated: 2026-01-21</span>
                        <span className="px-2 py-1 rounded bg-[#FFD700]/20 text-[#FFD700]">v2.0.0</span>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        Cyborg <span className="text-[#FFD700]">Conductor</span> Pipeline
                    </h2>
                    <p className="text-lg text-white/60 max-w-3xl">
                        A production-ready, multi-container architecture for neural audio rendering.
                        Replaces monolithic local dependencies with a scalable Docker service structure,
                        enabling high-fidelity audio generation on both macOS (MPS) and Linux (CUDA).
                    </p>
                </div>

                {/* Executive Summary */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">1</span>
                        Architecture Overview
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <div className="mermaid">
                            {`flowchart TB
    subgraph Client["DOCKER CONTAINER 1 (NPM App)"]
        UI[Next.js Frontend]
        API[API Gateway]
        Player[Audio Player]
    end

    subgraph MLService["DOCKER CONTAINER 2 (ML Backend)"]
        FastAPI[FastAPI Server]
        Planner[DPO Planner]
        AudioLDM[AudioLDM v1]
    end

    subgraph Hardware["HARDWARE LAYER"]
        GPU_Local[macOS MPS (Dev)]
        GPU_Prod[NVIDIA 5070Ti (Prod)]
    end

    User((User)) --> UI
    UI --> API
    API --HTTP/JSON--> FastAPI
    FastAPI --> Planner
    Planner --Symbolic Skeleton--> AudioLDM
    AudioLDM --Audio Waveform--> FastAPI
    FastAPI --Result URL--> API
    
    MLService -.-> GPU_Local
    MLService -.-> GPU_Prod`}
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                            <h4 className="font-semibold text-emerald-400 mb-2 flex items-center gap-2">
                                <CheckCircle className="w-4 h-4" /> Solved Limitations
                            </h4>
                            <ul className="text-sm text-white/70 space-y-2">
                                <li>• Eliminated <strong>xformers</strong> dependency (blocked MusicGen on Mac).</li>
                                <li>• Decoupled ML inference from the main Node.js application.</li>
                                <li>• Enabled development on Apple Silicon via <strong>MPS</strong> support.</li>
                            </ul>
                        </div>
                        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                            <h4 className="font-semibold text-blue-400 mb-2 flex items-center gap-2">
                                <Server className="w-4 h-4" /> Deployment Strategy
                            </h4>
                            <ul className="text-sm text-white/70 space-y-2">
                                <li>• <strong>Dev Profile:</strong> Dockerfile.mps (macOS/CPU)</li>
                                <li>• <strong>Prod Profile:</strong> Dockerfile.gpu (Linux/CUDA)</li>
                                <li>• <strong>Microservice:</strong> REST API on port 8000</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Model Decision Matrix */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">2</span>
                        Model Decision Matrix
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/20 bg-white/5">
                                    <th className="text-left py-3 px-4 font-semibold text-[#FFD700]">Model</th>
                                    <th className="text-left py-3 px-4 font-semibold text-[#FFD700]">MPS Support</th>
                                    <th className="text-left py-3 px-4 font-semibold text-[#FFD700]">Quality</th>
                                    <th className="text-left py-3 px-4 font-semibold text-[#FFD700]">Status</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/10 bg-emerald-500/5">
                                    <td className="py-3 px-4 font-medium text-emerald-400">AudioLDM v1</td>
                                    <td className="py-3 px-4">✅ Native</td>
                                    <td className="py-3 px-4">Good</td>
                                    <td className="py-3 px-4"><strong>DEPLOYED</strong></td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">AudioLDM v2</td>
                                    <td className="py-3 px-4">❌ Broken (GPT2 API)</td>
                                    <td className="py-3 px-4">Better</td>
                                    <td className="py-3 px-4 text-white/40">Incompatible</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">MusicGen</td>
                                    <td className="py-3 px-4">❌ Broken (xformers)</td>
                                    <td className="py-3 px-4">Excellent</td>
                                    <td className="py-3 px-4 text-white/40">Blocked on Mac</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">Stable Audio Open</td>
                                    <td className="py-3 px-4">✅ Native (ARM)</td>
                                    <td className="py-3 px-4">High</td>
                                    <td className="py-3 px-4 text-blue-400">Upgrade Candidate</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    <p className="mt-4 text-xs text-white/50">
                        * Research verified 2026-01-21 via Multi-Persona Sequential Analysis. AudioLDM v1 was selected for immediate stability without mocks.
                    </p>
                </section>

                {/* McKenney-Lacan Alignment */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">3</span>
                        McKenney-Lacan Psychometric Map
                    </h3>
                    <p className="text-white/60 mb-6 max-w-3xl">
                        The neural rendering engine translates the abstract "Skeleton" into high-fidelity audio by mapping
                        psychometric dimensions (Trauma, Entropy, RSI) to acoustic descriptors used in the Latent Diffusion prompts.
                    </p>

                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="text-[#FFD700] font-semibold mb-4">Prompt Construction Logic</h4>
                            <div className="space-y-4">
                                <div className="border-l-2 border-red-500 pl-4">
                                    <span className="text-xs text-red-400 uppercase tracking-widest block mb-1">Trauma (τ)</span>
                                    <div className="text-sm">
                                        <code>τ &gt; 0.6</code> → "melancholic, introspective, minor key"<br />
                                        <code>τ &lt; 0.4</code> → "uplifting, hopeful, major key"
                                    </div>
                                </div>
                                <div className="border-l-2 border-blue-500 pl-4">
                                    <span className="text-xs text-blue-400 uppercase tracking-widest block mb-1">Entropy (H)</span>
                                    <div className="text-sm">
                                        <code>H &gt; 0.6</code> → "complex, chaotic, dense layering"<br />
                                        <code>H &lt; 0.4</code> → "minimalist, structured, clear"
                                    </div>
                                </div>
                                <div className="border-l-2 border-purple-500 pl-4">
                                    <span className="text-xs text-purple-400 uppercase tracking-widest block mb-1">RSI Register</span>
                                    <div className="text-sm">
                                        <code>Real</code> → "heavy bass, percussive"<br />
                                        <code>Symbolic</code> → "clear melody, harmonic resolution"<br />
                                        <code>Imaginary</code> → "ethereal pads, soaring dynamics"
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                            <div className="mermaid">
                                {`graph LR
    P[Profile Input] --> Planner
    Planner --> Skel[Symbolic Skeleton]
    Planner --> Desc[Audio Descriptors]
    
    Desc --> Prompt[Diffusion Prompt]
    Skel --> MIDI[MIDI Conditioning]
    
    Prompt --> Diff[AudioLDM]
    MIDI --> Diff
    
    Diff --> Wav[High-Fidelity Audio]`}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Data Persistence & Volume Strategy */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Database className="w-5 h-5 text-emerald-400" />
                        Data Persistence & Volume Strategy
                    </h3>
                    <div className="p-6 rounded-xl border border-red-500/20 bg-red-500/5 mb-6">
                        <h4 className="font-bold text-red-300 mb-2 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4" />
                            Critical Implementation Detail: Volume Mounting
                        </h4>
                        <p className="text-white/70 text-sm mb-4">
                            The Docker container is ephemeral. To play generated audio in the NPM Frontend, the <code>output</code> directory
                            MUST be mounted to the host and served appropriately (or proxied).
                        </p>
                        <div className="bg-black/50 p-4 rounded-lg border border-red-500/10 font-mono text-xs text-red-200">
                            -v ./ml/psychoscore_v2/output:/app/output
                        </div>
                    </div>
                </section>

                {/* Alternatives & Suboptimal Choices (ADR-001) */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <span className="text-white/40">ADR-001 |</span> Alternatives Considered
                    </h3>
                    <div className="space-y-6">
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5 opacity-60 hover:opacity-100 transition">
                            <h4 className="text-lg font-bold text-white mb-2">Alternative A: MusicGen (Meta)</h4>
                            <p className="text-white/70 text-sm mb-2">
                                <strong>Why it was rejected:</strong> Critical dependency on `xformers` causes kernel panics
                                (OOM) on Apple Silicon (MPS) backends at batch size &gt; 1.
                            </p>
                            <p className="text-emerald-400 text-xs font-bold uppercase">Verdict: Suboptimal Stability</p>
                        </div>
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5 opacity-60 hover:opacity-100 transition">
                            <h4 className="text-lg font-bold text-white mb-2">Alternative B: AudioLDM v2</h4>
                            <p className="text-white/70 text-sm mb-2">
                                <strong>Why it was rejected:</strong> Uses a GPT-2 projection layer that conflicts with
                                the `transformers` library version required by the DPO Planner. "Dependency Hell".
                            </p>
                            <p className="text-emerald-400 text-xs font-bold uppercase">Verdict: Dependency Conflict</p>
                        </div>
                    </div>
                </section>



                {/* Inference API Reference */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">4</span>
                        Inference API Reference
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 font-mono text-sm">
                        <div className="mb-4 text-white/50">POST /generate</div>
                        <pre className="text-emerald-400 bg-black/50 p-4 rounded-lg overflow-x-auto">
                            {`{
  "trauma": 0.85,
  "entropy": 0.2,
  "rsi": {
    "real": 0.1,
    "symbolic": 0.1,
    "imaginary": 0.8
  },
  "duration": 15.0
}`}
                        </pre>
                        <div className="mt-4 mb-2 text-white/50">Response</div>
                        <pre className="text-blue-400 bg-black/50 p-4 rounded-lg overflow-x-auto">
                            {`{
  "skeleton": "TimeShift_120 Pitch_60 NoteOn_64...",
  "audio_url": "/output/cyborg_composition.wav",
  "model_used": "audioldm-v1"
}`}
                        </pre>
                    </div>
                </section>

                {/* Tone.js Playback Engine */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">5</span>
                        Tone.js Playback Engine
                    </h3>

                    <div className="grid md:grid-cols-2 gap-6 mb-6">
                        <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                            <h4 className="text-emerald-400 font-semibold mb-4">Browser Audio Architecture</h4>
                            <ul className="text-sm text-white/70 space-y-2">
                                <li>• <strong>Tone.js</strong> - Web Audio API abstraction layer</li>
                                <li>• <strong>Samplers</strong> - High-quality instrument samples</li>
                                <li>• <strong>AudioContext</strong> - Browser autoplay policy handling</li>
                                <li>• <strong>Pre-scheduling</strong> - CPU-efficient playback</li>
                            </ul>
                        </div>

                        <div className="p-6 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <h4 className="text-blue-400 font-semibold mb-4">Instrument Loading Strategy</h4>
                            <ul className="text-sm text-white/70 space-y-2">
                                <li>• <strong>Lazy Loading</strong> - Load samples on demand</li>
                                <li>• <strong>Sample Caching</strong> - Persistent browser storage</li>
                                <li>• <strong>Multi-layer Samples</strong> - Velocity-sensitive playback</li>
                                <li>• <strong>Format Support</strong> - MP3, OGG, WAV</li>
                            </ul>
                        </div>
                    </div>

                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <h4 className="text-[#FFD700] font-semibold mb-4">Performance Optimization</h4>
                        <div className="grid md:grid-cols-2 gap-4 text-sm">
                            <div className="border-l-2 border-green-500 pl-4">
                                <span className="text-xs text-green-400 uppercase tracking-widest block mb-1">Pre-Scheduling</span>
                                <div className="text-white/70">
                                    Notes are scheduled ahead of playback time using Tone.Transport.schedule(), reducing CPU spikes during real-time playback.
                                </div>
                            </div>
                            <div className="border-l-2 border-blue-500 pl-4">
                                <span className="text-xs text-blue-400 uppercase tracking-widest block mb-1">CPU Usage</span>
                                <div className="text-white/70">
                                    Target: 10-15% CPU utilization. Achieved through Web Workers for score processing and efficient sample management.
                                </div>
                            </div>
                            <div className="border-l-2 border-purple-500 pl-4">
                                <span className="text-xs text-purple-400 uppercase tracking-widest block mb-1">Autoplay Policy</span>
                                <div className="text-white/70">
                                    Browser requires user interaction before audio. Wizard system handles AudioContext initialization on first user action.
                                </div>
                            </div>
                            <div className="border-l-2 border-orange-500 pl-4">
                                <span className="text-xs text-orange-400 uppercase tracking-widest block mb-1">Sample Management</span>
                                <div className="text-white/70">
                                    Dynamic sample loading based on selected instruments. Unload unused samples to manage memory efficiently.
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                        <h4 className="font-bold text-amber-300 mb-2 flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4" />
                            Browser Autoplay Policy
                        </h4>
                        <p className="text-white/70 text-sm mb-4">
                            Modern browsers require user interaction before allowing audio playback. The wizard system handles this by:
                        </p>
                        <ol className="text-white/70 text-sm space-y-2 ml-4 list-decimal">
                            <li>Initializing AudioContext on first button click</li>
                            <li>Displaying clear "Click to Enable Audio" prompts</li>
                            <li>Resuming AudioContext if suspended</li>
                            <li>Providing fallback for unsupported browsers</li>
                        </ol>
                    </div>
                </section>

                {/* Future Roadmap */}
                <section className="mb-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-amber-500" />
                        Roadmap & Future Enhancements
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="p-4 bg-white/5 rounded-lg">
                            <h4 className="font-semibold text-white/90 mb-2">Stable Audio Upgrade</h4>
                            <p className="text-xs text-white/60">Transition to "Stable Audio Open Small" (May 2025 release) for faster ARM inference and higher audio fidelity.</p>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg">
                            <h4 className="font-semibold text-white/90 mb-2">MIDI ControlNet</h4>
                            <p className="text-xs text-white/60">Implement direct MIDI conditioning for diffusion models to ensure note-for-note accuracy in the neural texture.</p>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg">
                            <h4 className="font-semibold text-white/90 mb-2">Hybrid Ensemble</h4>
                            <p className="text-xs text-white/60">Parallel rendering of FluidSynth (Symbolic) and Diffusion (Neural) mixed via an intelligent blending layer.</p>
                        </div>
                    </div>
                </section>

            </main>

            {/* Footer */}
            <footer className="border-t border-white/10 px-6 py-8 mt-16">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-white/40">
                    <div>
                        Cyborg Conductor Architecture • McKenney-Lacan Project • Updated: 2026-02-04
                    </div>
                    <div className="flex items-center gap-6">
                        <Link href="/wiki" className="hover:text-[#FFD700] transition">Wiki Home</Link>
                        <Link href="/wiki/architecture/data-flow" className="hover:text-[#FFD700] transition">Data Flow</Link>
                        <Link href="/wiki/ai/audio-models" className="hover:text-[#FFD700] transition">AI Models</Link>
                        <Link href="/wiki/features/wizard/playback-controls" className="hover:text-[#FFD700] transition">Wizard Playback</Link>
                    </div>
                </div>
            </footer>
        </div >
    );
}
