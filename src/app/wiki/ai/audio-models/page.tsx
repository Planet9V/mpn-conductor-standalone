'use client';

import Link from 'next/link';
import { ArrowLeft, Cpu, Music, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * AI Audio Models Documentation
 * 
 * Detailed analysis of the neural audio engines used in MPN.
 * Covers the transition from MusicGen -> AudioLDM and future roadmap.
 * 
 * Updated: 2026-01-21 09:10 CST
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
                                <p className="text-xs text-white/40">AI Integration → Audio Engines</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">Updated: 2026-01-21</span>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        The <span className="text-emerald-400">Audio Engine</span> Evolution
                    </h2>
                    <p className="text-lg text-white/60 max-w-3xl">
                        A technical deep-dive into the neural rendering backends powering the Cyborg Conductor.
                        Documenting the architectural pivot from MusicGen to AudioLDM to ensure cross-platform stability.
                    </p>
                </div>

                {/* Current Architecture */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-emerald-500" />
                        Current Production Model: AudioLDM v1
                    </h3>

                    <div className="grid md:grid-cols-2 gap-8">
                        <div>
                            <p className="text-white/70 mb-4 leading-relaxed">
                                <strong>AudioLDM v1</strong> is the currently deployed text-to-audio diffusion model.
                                Selected for its robust support of Apple Silicon (MPS) and independence from the
                                problematic `xformers` library.
                            </p>
                            <ul className="space-y-2 text-sm text-white/60">
                                <li className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Architecture:</strong> Latent Diffusion Model (LDM)</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Checkpoint:</strong> `cvssp/audioldm-l-full`</span>
                                </li>
                                <li className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span><strong>Inference:</strong> ~15s for 10s audio (MPS)</span>
                                </li>
                            </ul>
                        </div>
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="text-sm font-semibold text-white/40 mb-4 uppercase tracking-widest">Inference Pipeline</h4>
                            <div className="mermaid">
                                {`graph LR
    User[Text Prompt] --> CLAP[CLAP Encoder]
    CLAP --> U-Net
    
    Noise((Gaussian Noise)) --> U-Net
    U-Net --Denoising Steps--> Latent[Latent Audio]
    Latent --> VAE[VAE Decoder]
    VAE --> Mel[Mel Spectrogram]
    Mel --> Vocoder[HiFi-GAN]
    Vocoder --> Wave[Waveform .wav]`}
                            </div>
                        </div>
                    </div>
                </section>

                {/* The Pivot Analysis (Deep Knowledge) */}
                <section className="mb-16 p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2 text-amber-400">
                        <AlertTriangle className="w-5 h-5" />
                        Legacy Analysis: Why not MusicGen?
                    </h3>
                    <p className="text-white/70 mb-4">
                        <strong>MusicGen</strong> (by Meta) was the initial candidate due to its superior musical coherence
                        and ability to condition on melody. However, it was deprecated in <strong>v2.0.0</strong> due to
                        critical dependency conflicts on macOS.
                    </p>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead>
                                <tr className="border-b border-white/10 text-white/40">
                                    <th className="py-2 px-4">Feature</th>
                                    <th className="py-2 px-4 text-emerald-400">AudioLDM v1 (Active)</th>
                                    <th className="py-2 px-4 text-amber-400">MusicGen (Deprecated)</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/5">
                                    <td className="py-3 px-4 font-semibold text-white/60">Dependency</td>
                                    <td className="py-3 px-4">Standard `torch` + `diffusers`</td>
                                    <td className="py-3 px-4">Requires `xformers` (CUDA-centric)</td>
                                </tr>
                                <tr className="border-b border-white/5">
                                    <td className="py-3 px-4 font-semibold text-white/60">Apple Silicon</td>
                                    <td className="py-3 px-4 font-mono text-emerald-400">NATIVE (MPS)</td>
                                    <td className="py-3 px-4 font-mono text-red-400">BROKEN (Memory Leak)</td>
                                </tr>
                                <tr className="border-b border-white/5">
                                    <td className="py-3 px-4 font-semibold text-white/60">Output Type</td>
                                    <td className="py-3 px-4">Atmospheric, Texture-heavy</td>
                                    <td className="py-3 px-4">Structured, Melodic</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div className="mt-4 p-3 bg-black/40 rounded border border-white/10 text-xs font-mono text-amber-200/80">
                        <strong>Developer Note:</strong> The `xformers` library provides optimized attention mechanisms for NVIDIA GPUs.
                        On Apple Silicon (M1/M2/M3), it fails to compile correctly or falls back to slow paths that cause OOM (Out of Memory)
                        errors even on 64GB machines.
                    </div>
                </section>

                {/* Future Roadmap */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-blue-400" />
                        Future Roadmap: Stable Audio Open
                    </h3>
                    <div className="grid md:grid-cols-3 gap-6">
                        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <h4 className="font-semibold text-blue-300 mb-2">Timing</h4>
                            <p className="text-sm text-white/60">Scheduled for v2.5 (May 2025)</p>
                        </div>
                        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <h4 className="font-semibold text-blue-300 mb-2">Advantage</h4>
                            <p className="text-sm text-white/60">Autoencoder-based timing means arbitrary length generation (not limited to 30s clips).</p>
                        </div>
                        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/20">
                            <h4 className="font-semibold text-blue-300 mb-2">Requirement</h4>
                            <p className="text-sm text-white/60">Requires `stable-audio-tools` which is currently in beta for MPS.</p>
                        </div>
                    </div>
                </section>

                {/* Technical References */}
                <section>
                    <h3 className="text-xl font-semibold mb-4">Technical References</h3>
                    <div className="space-y-2">
                        <Link href="https://github.com/huggingface/diffusers" className="block p-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 transition">
                            <div className="flex justify-between items-center text-sm">
                                <span>HuggingFace Diffusers Library</span>
                                <span className="text-white/40">v0.29.0</span>
                            </div>
                        </Link>
                        <Link href="https://github.com/haoheliu/AudioLDM" className="block p-3 rounded bg-white/5 hover:bg-white/10 border border-white/10 transition">
                            <div className="flex justify-between items-center text-sm">
                                <span>AudioLDM Original Paper</span>
                                <span className="text-white/40">Liu et al.</span>
                            </div>
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
