'use client';

import Link from 'next/link';
import { ArrowLeft, Book, Download, ExternalLink, Container, Server } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

export default function DataFlowPage() {
    // Mermaid loader
    const initialized = useRef(false);
    useEffect(() => {
        if (initialized.current) return;
        initialized.current = true;
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/mermaid@10/dist/mermaid.min.js';
        script.async = true;
        // @ts-ignore
        script.onload = () => window.mermaid?.initialize({ startOnLoad: true, theme: 'dark' });
        document.head.appendChild(script);
    }, []);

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
                        <h1 className="text-lg font-bold">Data Flow Architecture</h1>
                    </div>
                    <div className="text-xs text-white/40">
                        Updated: 2026-01-20
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4 text-[#FFD700]">System Data Flow</h2>
                    <p className="text-lg text-white/60">
                        Mapping the journey from User Input → Neural Inference → Audio Output.
                    </p>
                </div>

                <WikiCallout type="note" title="Container Boundaries">
                    The v2 Architecture splits the application into two distinct Docker containers.
                    Data is passed via HTTP JSON (Control) and Shared Volumes (Audio Files).
                </WikiCallout>

                {/* Main Flow Diagram */}
                <section className="mb-16">
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <div className="mermaid">
                            {`flowchart TB
    subgraph Container1["CONTAINER 1: Node.js (Frontend)"]
        UI[Next.js UI]
        API[API Routes]
    end

    subgraph Container2["CONTAINER 2: Python (ML Service)"]
        FastAPI[FastAPI Server]
        Planner[DPO Planner]
        AudioLDM[AudioLDM]
    end

    subgraph Volume["SHARED VOLUME"]
        WavFiles[output/*.wav]
    end

    UI --"POST /generate"--> API
    API --"HTTP Request"--> FastAPI
    FastAPI --> Planner
    Planner --> AudioLDM
    AudioLDM --"Write File"--> WavFiles
    WavFiles -. "Read File" .- UI`}
                        </div>
                    </div>
                </section>

                <WikiCallout type="warning" title="Critical Path">
                    The <strong>Shared Volume</strong> is the single point of failure for audio playback. If Docker permissions are incorrect, the UI will receive a valid 200 OK response but fail to load the audio file.
                </WikiCallout>

            </main>
        </div>
    );
}
