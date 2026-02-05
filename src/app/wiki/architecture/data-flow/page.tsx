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
                        Updated: 2026-02-04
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

                {/* Wizard System Flow */}
                <section className="mb-16">
                    <h3 className="text-2xl font-semibold mb-6 text-[#FFD700]">Wizard System Data Flow</h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <div className="mermaid">
                            {`flowchart TB
    subgraph UserInput["USER INTERACTION"]
        User[User]
        Wizard[Wizard Container]
    end

    subgraph StateManagement["STATE MANAGEMENT"]
        Zustand[Zustand Store]
        Zundo[Zundo Temporal]
        WizardState[Wizard State]
    end

    subgraph Processing["SCORE PROCESSING"]
        Orchestrator[Score Orchestrator]
        GeniusComposer[Genius Composer]
        PSYCHOSCORE[PSYCHOSCORE v2]
    end

    subgraph Playback["AUDIO PLAYBACK"]
        ToneJS[Tone.js Engine]
        Samplers[Instrument Samplers]
        AudioContext[Browser AudioContext]
    end

    subgraph Visualization["VISUALIZATION"]
        VexFlow[VexFlow Renderer]
        Canvas[Score Canvas]
    end

    User --"Genre/Style/Tempo"--> Wizard
    Wizard --"Update State"--> Zustand
    Zustand --> Zundo
    Zustand --> WizardState
    WizardState --"Configuration"--> Orchestrator
    Orchestrator --> GeniusComposer
    GeniusComposer --> PSYCHOSCORE
    PSYCHOSCORE --"MIDI Data"--> ToneJS
    ToneJS --> Samplers
    Samplers --> AudioContext
    PSYCHOSCORE --"Notation"--> VexFlow
    VexFlow --> Canvas`}
                        </div>
                    </div>

                    <div className="grid md:grid-cols-3 gap-4 mb-6">
                        <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/30">
                            <h4 className="font-semibold text-blue-400 mb-2">Step 1: User Input</h4>
                            <p className="text-sm text-white/70">
                                User selects genre, style, instruments, tempo, and duration through wizard interface
                            </p>
                        </div>
                        <div className="p-4 bg-purple-500/10 rounded-lg border border-purple-500/30">
                            <h4 className="font-semibold text-purple-400 mb-2">Step 2: State Management</h4>
                            <p className="text-sm text-white/70">
                                Zustand manages current state, Zundo provides undo/redo history, validation checks
                            </p>
                        </div>
                        <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/30">
                            <h4 className="font-semibold text-green-400 mb-2">Step 3: Processing</h4>
                            <p className="text-sm text-white/70">
                                Configuration feeds into orchestrator → composer → PSYCHOSCORE for generation
                            </p>
                        </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-orange-500/10 rounded-lg border border-orange-500/30">
                            <h4 className="font-semibold text-orange-400 mb-2">Step 4: Playback</h4>
                            <p className="text-sm text-white/70">
                                MIDI data → Tone.js → Instrument samplers → Browser AudioContext for real-time playback
                            </p>
                        </div>
                        <div className="p-4 bg-pink-500/10 rounded-lg border border-pink-500/30">
                            <h4 className="font-semibold text-pink-400 mb-2">Step 5: Visualization</h4>
                            <p className="text-sm text-white/70">
                                Parallel notation rendering via VexFlow to score canvas for visual feedback
                            </p>
                        </div>
                    </div>
                </section>

                {/* Main Flow Diagram */}
                <section className="mb-16">
                    <h3 className="text-2xl font-semibold mb-6 text-[#FFD700]">Container Architecture Data Flow</h3>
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

                {/* Related Documentation */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/architecture/overview" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Architecture Overview</h4>
                            <p className="text-xs text-white/50 mt-1">High-level system design</p>
                        </Link>
                        <Link href="/wiki/architecture/components" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Component Dependencies</h4>
                            <p className="text-xs text-white/50 mt-1">Component dependency matrix</p>
                        </Link>
                        <Link href="/wiki/architecture/production-audio" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Production Audio</h4>
                            <p className="text-xs text-white/50 mt-1">Tone.js playback architecture</p>
                        </Link>
                        <Link href="/wiki/features/wizard" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Wizard System</h4>
                            <p className="text-xs text-white/50 mt-1">Interactive composition wizard</p>
                        </Link>
                        <Link href="/wiki/features/wizard/state-management" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">State Management</h4>
                            <p className="text-xs text-white/50 mt-1">Zustand + Zundo integration</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">PSYCHOSCORE</h4>
                            <p className="text-xs text-white/50 mt-1">AI music generation</p>
                        </Link>
                    </div>
                </section>

            </main>
        </div>
    );
}
