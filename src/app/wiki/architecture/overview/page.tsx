'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki Page: Architecture Overview
 * 
 * High-level system design, technology stack, and component summary.
 */
export default function ArchitectureOverviewPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/architecture/data-flow" className="text-blue-600 hover:underline">
                    Data Flow →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Architecture Overview</h1>
            <p className="text-gray-600 mb-8">
                High-level system design of the MPN Music Conductor application.
            </p>

            {/* System Diagram */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">System Diagram</h2>
                <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-green-400 text-sm">
                        {`┌─────────────────────────────────────────────────────────────────────────────┐
│                           MPN MUSIC CONDUCTOR                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐        │
│  │   Next.js 15    │────▶│   FastAPI ML    │────▶│   PostgreSQL    │        │
│  │   Frontend      │     │   Server        │     │   + pgvector    │        │
│  │   (React 19)    │     │   (Python 3.14) │     │   (pg16)        │        │
│  └────────┬────────┘     └────────┬────────┘     └─────────────────┘        │
│           │                       │                                          │
│           │              ┌────────┴────────┐                                 │
│           │              │                 │                                 │
│           ▼              ▼                 ▼                                 │
│  ┌─────────────────┐   ┌─────────────────┐   ┌─────────────────┐            │
│  │   Tone.js       │   │   PSYCHOSCORE   │   │   AudioLDM      │            │
│  │   Synthesis     │   │   Transformer   │   │   MusicGen      │            │
│  │   (Browser)     │   │   (MPS/CUDA)    │   │   (LoRA)        │            │
│  └─────────────────┘   └─────────────────┘   └─────────────────┘            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘`}
                    </pre>
                </div>
            </section>

            {/* Technology Stack */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Technology Stack</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">🖥️ Frontend</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>Next.js 15 (App Router)</li>
                            <li>React 19</li>
                            <li>TailwindCSS + shadcn/ui</li>
                            <li>Tone.js (Audio)</li>
                            <li>TypeScript</li>
                        </ul>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">⚙️ Backend</h3>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>FastAPI (ML Server)</li>
                            <li>Next.js API Routes</li>
                            <li>Python 3.14</li>
                            <li>PyTorch 2.9.1</li>
                            <li>Docker + Docker Compose</li>
                        </ul>
                    </div>

                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">🧠 AI/ML</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>PSYCHOSCORE v2 (Custom)</li>
                            <li>MusicGen (LoRA)</li>
                            <li>AudioLDM v1</li>
                            <li>CLAP (Embeddings)</li>
                            <li>Wav2Vec2 (Speech)</li>
                        </ul>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                    <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                        <h3 className="font-semibold text-orange-800 mb-2">💾 Data</h3>
                        <ul className="text-sm text-orange-700 space-y-1">
                            <li>PostgreSQL 16</li>
                            <li>pgvector (Embeddings)</li>
                            <li>JSONB (Psychometrics)</li>
                            <li>Redis (Cache/Sessions)</li>
                        </ul>
                    </div>

                    <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                        <h3 className="font-semibold text-red-800 mb-2">🔧 DevOps</h3>
                        <ul className="text-sm text-red-700 space-y-1">
                            <li>Docker (Containers)</li>
                            <li>Vitest (Testing)</li>
                            <li>Playwright (E2E)</li>
                            <li>GitHub Actions (CI/CD)</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Component Summary */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Component Summary</h2>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Component</th>
                                <th className="px-4 py-2 text-left">Responsibility</th>
                                <th className="px-4 py-2 text-left">Port/Path</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr><td className="px-4 py-2 font-medium">Next.js App</td><td className="px-4 py-2">UI, Routing, API</td><td className="px-4 py-2 font-mono">:3000</td></tr>
                            <tr><td className="px-4 py-2 font-medium">FastAPI ML Server</td><td className="px-4 py-2">Model inference, Generation</td><td className="px-4 py-2 font-mono">:8000</td></tr>
                            <tr><td className="px-4 py-2 font-medium">PostgreSQL</td><td className="px-4 py-2">Persistent storage</td><td className="px-4 py-2 font-mono">:5432</td></tr>
                            <tr><td className="px-4 py-2 font-medium">Redis</td><td className="px-4 py-2">Sessions, Caching</td><td className="px-4 py-2 font-mono">:6379</td></tr>
                            <tr><td className="px-4 py-2 font-medium">Tone.js</td><td className="px-4 py-2">Browser audio synthesis</td><td className="px-4 py-2 font-mono">Client-side</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Wizard System Architecture */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Wizard System Architecture</h2>

                <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto mb-6">
                    <pre className="text-green-400 text-sm">
                        {`┌─────────────────────────────────────────────────────────────────────────────┐
│                      WIZARD SYSTEM DATA FLOW                                │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  User Input       Wizard Steps           State Mgmt        Audio Engine     │
│  ──────────      ─────────────          ───────────       ────────────      │
│      │                                                                       │
│      ▼                                                                       │
│  ┌─────────┐                                                                │
│  │ Welcome │──────┐                                                         │
│  │  Step   │      │                                                         │
│  └─────────┘      ▼                                                         │
│               ┌─────────────┐      ┌──────────────┐                         │
│               │ Genre/Style │─────▶│   Zustand    │                         │
│               │  Selector   │      │ + Zundo      │                         │
│               └─────────────┘      │ (Time Travel)│                         │
│                     │              └──────┬───────┘                         │
│                     ▼                     │                                 │
│               ┌─────────────┐            │                                  │
│               │  Timbre &   │────────────┤                                  │
│               │ Instrument  │            │                                  │
│               └─────────────┘            ▼                                  │
│                     │              ┌──────────────┐      ┌──────────────┐   │
│                     ▼              │ Orchestrator │─────▶│   Tone.js    │   │
│               ┌─────────────┐     │   (Score)    │      │  Playback    │   │
│               │   Tempo &   │     └──────────────┘      └──────────────┘   │
│               │  Duration   │                                               │
│               └─────────────┘                                               │
│                     │                                                       │
│                     ▼                                                       │
│               ┌─────────────┐                                               │
│               │Customization│                                               │
│               │  Options    │                                               │
│               └─────────────┘                                               │
│                     │                                                       │
│                     ▼                                                       │
│               ┌─────────────┐                                               │
│               │   Review &  │                                               │
│               │   Generate  │                                               │
│               └─────────────┘                                               │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘`}
                    </pre>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                        <h3 className="font-semibold text-indigo-800 mb-2">🎨 Component Architecture</h3>
                        <ul className="text-sm text-indigo-700 space-y-1">
                            <li>WizardContainer (Main orchestrator)</li>
                            <li>14 Step Components</li>
                            <li>Zustand + Zundo (State + History)</li>
                            <li>Real-time Preview System</li>
                        </ul>
                    </div>

                    <div className="bg-violet-50 p-4 rounded-lg border border-violet-200">
                        <h3 className="font-semibold text-violet-800 mb-2">🔄 State Management</h3>
                        <ul className="text-sm text-violet-700 space-y-1">
                            <li>Temporal state (undo/redo)</li>
                            <li>Step validation & navigation</li>
                            <li>Live audio preview</li>
                            <li>Persistent user preferences</li>
                        </ul>
                    </div>
                </div>

                <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-700">
                        <strong>Integration:</strong> The wizard system feeds directly into the existing orchestrator pipeline,
                        generating psychometric profiles and musical parameters that are then processed by ScoreOrchestrator →
                        GeniusComposer → MPNSynthesizer → Tone.js for real-time audio playback.
                    </p>
                </div>
            </section>

            {/* Data Flow Overview */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Data Flow Overview</h2>

                <div className="bg-gray-50 p-4 rounded-lg">
                    <ol className="space-y-3">
                        <li className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">1</span>
                            <div>
                                <strong>Input:</strong> User provides psychometric profile via Wizard (DISC, OCEAN, RSI, Trauma, Entropy) or direct entry
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">2</span>
                            <div>
                                <strong>Projection:</strong> 57D vector → 768D MusicGen embedding space (Projector)
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">3</span>
                            <div>
                                <strong>Generation:</strong> PSYCHOSCORE v2 generates MIDI tokens conditioned on embedding
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">4</span>
                            <div>
                                <strong>Synthesis:</strong> MIDI → Audio via MusicGen LoRA or Tone.js (browser)
                            </div>
                        </li>
                        <li className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-6 h-6 bg-blue-500 text-white rounded-full flex items-center justify-center text-sm font-bold">5</span>
                            <div>
                                <strong>Export:</strong> MIDI, WAV, or PDF score delivered to user
                            </div>
                        </li>
                    </ol>
                </div>
            </section>

            {/* Key Metrics */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Key Metrics</h2>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-bold text-blue-600">57D</div>
                        <div className="text-sm text-blue-700">Psychometric Vector</div>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-bold text-green-600">768D</div>
                        <div className="text-sm text-green-700">Embedding Space</div>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-bold text-purple-600">84</div>
                        <div className="text-sm text-purple-700">Tests Passing</div>
                    </div>
                    <div className="bg-orange-50 p-4 rounded-lg text-center">
                        <div className="text-3xl font-bold text-orange-600">22</div>
                        <div className="text-sm text-orange-700">Dev Phases</div>
                    </div>
                </div>
            </section>

            {/* Related Links */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Detailed Documentation</h2>
                <ul className="space-y-2">
                    <li>
                        <Link href="/wiki/architecture/data-flow" className="text-blue-600 hover:underline">
                            Data Flow Architecture →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/architecture/components" className="text-blue-600 hover:underline">
                            Component Dependency Matrix →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/architecture/production-audio" className="text-blue-600 hover:underline">
                            Production Audio Architecture →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/ai/psychoscore" className="text-blue-600 hover:underline">
                            PSYCHOSCORE Documentation →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/features/wizard" className="text-blue-600 hover:underline">
                            Wizard System Overview →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/features/wizard/playback-controls" className="text-blue-600 hover:underline">
                            Wizard Playback Controls →
                        </Link>
                    </li>
                </ul>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
            </div>
        </div>
    );
}
