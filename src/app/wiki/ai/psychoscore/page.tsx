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
 * Updated: 2026-02-04 03:15 NZDT
 * Version: 2.1.0 (Cyborg Conductor + ACE-Step)
 * 
 * CHANGE LOG:
 * - 2026-02-04: v2.1 ACE-Step integration, v3 Roadmap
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

                {/* ACE-Step Integration (NEW) */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-yellow-400" />
                        ACE-Step Integration (v3 Upgrade Path)
                    </h3>
                    <InfoBox title="Why ACE-Step?" variant="success">
                        ACE-Step offers <strong>27x faster generation</strong> (1 min audio in 2.2s),
                        <strong>&lt;4GB VRAM</strong> requirements, and native Apple Silicon support with MPS.
                    </InfoBox>
                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                        <div className="p-4 bg-gradient-to-br from-purple-900/20 to-pink-900/20 rounded-lg border border-purple-500/30">
                            <h4 className="font-semibold text-purple-300 mb-2">PSYCHOSCORE → ACE-Step Pipeline</h4>
                            <ul className="text-sm text-white/70 space-y-1">
                                <li>• 57D psychometric input (DISC, OCEAN, RSI, McKenney-Lacan)</li>
                                <li>• Trauma → Mood/Key mapping (major/minor)</li>
                                <li>• Entropy → Complexity/Tempo modulation</li>
                                <li>• RSI → Instrument selection (Real/Symbolic/Imaginary)</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-gradient-to-br from-blue-900/20 to-cyan-900/20 rounded-lg border border-blue-500/30">
                            <h4 className="font-semibold text-blue-300 mb-2">ACE-Step LoRA Training</h4>
                            <ul className="text-sm text-white/70 space-y-1">
                                <li>• LoRA r=16, α=32 configuration</li>
                                <li>• Text prompts from psychometric profiles</li>
                                <li>• Multi-instrument orchestral generation</li>
                                <li>• Flow-matching diffusion (faster than autoregressive)</li>
                            </ul>
                        </div>
                    </div>
                    <CodeBlock code={`# Example: trauma=0.8, entropy=0.3, rsi=real, disc=D
python psychoscore_prompt_generator.py --trauma 0.8 --entropy 0.3 --rsi real --disc D

# Output: orchestral film score, melancholic, dark, moderate complexity, 
#         cello, bass clarinet, timpani, staccato, 82 bpm, fortissimo`} language="bash" />
                </section>

                {/* v3 Roadmap (NEW) */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4">PSYCHOSCORE v3 Roadmap</h3>
                    <div className="space-y-3">
                        <div className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-6 h-6 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400 text-xs font-bold">1</div>
                            <div>
                                <h4 className="font-semibold">Performance Optimizations</h4>
                                <p className="text-sm text-white/60">N+1 query fixes, memory leak patches, intelligent caching layer</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-xs font-bold">2</div>
                            <div>
                                <h4 className="font-semibold">Orchestral Instrument Database</h4>
                                <p className="text-sm text-white/60">Full 57D psychometric mappings for 128 GM instruments + orchestral families</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">3</div>
                            <div>
                                <h4 className="font-semibold">Intelligent Instrument Selection</h4>
                                <p className="text-sm text-white/60">RSI-weighted orchestration with Dark Triad influence on timbre</p>
                            </div>
                        </div>
                        <div className="flex items-start gap-3 p-3 bg-white/5 rounded-lg border border-white/10">
                            <div className="w-6 h-6 rounded-full bg-purple-500/20 flex items-center justify-center text-purple-400 text-xs font-bold">4</div>
                            <div>
                                <h4 className="font-semibold">Real-time Instrument Routing</h4>
                                <p className="text-sm text-white/60">Dynamic MIDI channel assignment based on scene emotional state</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Wizard Integration (NEW v3.7) */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Music className="w-5 h-5 text-cyan-400" />
                        Wizard Integration (v3.7 Enhancement)
                    </h3>
                    <InfoBox title="Production Feature" variant="success">
                        PSYCHOSCORE v2 is now integrated into the interactive wizard system with enhanced
                        genre/style parameter support, intelligent caching, and retry mechanisms.
                    </InfoBox>

                    <div className="mt-6 space-y-6">
                        <div>
                            <h4 className="font-semibold text-[#FFD700] mb-3">Genre and Style Parameter Support</h4>
                            <p className="text-white/70 mb-4">
                                The wizard passes genre and style selections directly to PSYCHOSCORE for contextually
                                appropriate music generation. Parameters are mapped from the genre selection interface.
                            </p>
                            <CodeBlock code={`// Genre parameter mapping
const genreParams = {
  classical: { complexity: 0.7, structure: 'sonata' },
  jazz: { complexity: 0.8, structure: 'improvisation' },
  ambient: { complexity: 0.3, structure: 'texture' },
  electronic: { complexity: 0.6, structure: 'loop-based' }
};

// API call with genre context
const response = await client.generate({
  trauma: 0.7,
  entropy: 0.5,
  style: 'jazz',        // ← New parameter
  genre: 'modal',       // ← New parameter
  max_bars: 32
});`} language="typescript" />
                        </div>

                        <div>
                            <h4 className="font-semibold text-[#FFD700] mb-3">Intelligent Caching Layer</h4>
                            <p className="text-white/70 mb-4">
                                LRU cache with 100-entry capacity reduces redundant generations for identical
                                psychometric profiles, improving response time by 15-30s per cached hit.
                            </p>
                            <div className="grid md:grid-cols-2 gap-4">
                                <div className="p-4 bg-black/40 rounded border border-white/10">
                                    <h5 className="text-emerald-400 font-bold mb-2">Cache Strategy</h5>
                                    <ul className="text-xs text-white/60 space-y-1">
                                        <li>• LRU eviction policy</li>
                                        <li>• 100 entry capacity</li>
                                        <li>• Profile-based key generation</li>
                                        <li>• Thread-safe with locks</li>
                                    </ul>
                                </div>
                                <div className="p-4 bg-black/40 rounded border border-white/10">
                                    <h5 className="text-blue-400 font-bold mb-2">Performance Impact</h5>
                                    <ul className="text-xs text-white/60 space-y-1">
                                        <li>• Cached: &lt;100ms response</li>
                                        <li>• Uncached: ~15s (MPS)</li>
                                        <li>• Cache hit rate: ~40%</li>
                                        <li>• Memory overhead: ~50MB</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h4 className="font-semibold text-[#FFD700] mb-3">Retry Logic with Exponential Backoff</h4>
                            <p className="text-white/70 mb-4">
                                Production-grade error handling with automatic retry for transient failures,
                                protecting against network issues and temporary model unavailability.
                            </p>
                            <CodeBlock code={`// Retry configuration
const RETRY_CONFIG = {
  maxRetries: 3,
  initialDelay: 1000,      // 1s
  maxDelay: 10000,         // 10s
  backoffMultiplier: 2
};

// Exponential backoff sequence
// Attempt 1: immediate
// Attempt 2: wait 1s
// Attempt 3: wait 2s
// Attempt 4: wait 4s`} language="typescript" />
                        </div>

                        <div>
                            <h4 className="font-semibold text-[#FFD700] mb-3">Generation Queue System</h4>
                            <p className="text-white/70 mb-4">
                                Concurrent generation requests are queued and processed sequentially to prevent
                                GPU memory exhaustion, with status polling for user feedback.
                            </p>
                            <div className="p-4 bg-gradient-to-r from-purple-900/20 to-pink-900/20 rounded-lg border border-purple-500/30">
                                <CodeBlock code={`// Queue status example
{
  "status": "queued",
  "position": 2,
  "estimatedWait": "30s"
}

// Processing status
{
  "status": "processing",
  "progress": 0.65,
  "step": "Denoising (13/20)"
}

// Completion
{
  "status": "completed",
  "audioUrl": "/api/audio/abc123.wav"
}`} language="json" />
                            </div>
                        </div>
                    </div>
                </section>

                {/* API Usage Examples */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4">Enhanced API Usage</h3>
                    <div className="space-y-4">
                        <div>
                            <h4 className="font-semibold text-white/80 mb-2">TypeScript Client with Wizard Integration</h4>
                            <CodeBlock code={`import { getPsychoscoreClient } from '@/lib/psychoscore_client';

const client = getPsychoscoreClient();

// Generate with genre and style context
const result = await client.generate({
  trauma: wizardState.trauma,
  entropy: wizardState.entropy,
  rsi: wizardState.rsi,
  style: wizardState.selectedGenre,      // e.g., "jazz"
  genre: wizardState.selectedSubgenre,   // e.g., "modal"
  max_bars: 32,
  temperature: 0.85
});

if (result.success) {
  console.log('Generated:', result.parameters);
  // Play audio or display in wizard
}`} language="typescript" />
                        </div>

                        <div>
                            <h4 className="font-semibold text-white/80 mb-2">Health Check Polling</h4>
                            <CodeBlock code={`// Wizard polls health before generation
const isReady = await client.healthCheck();

if (!isReady) {
  showError('PSYCHOSCORE service unavailable');
  // Fallback to algorithmic generation
}`} language="typescript" />
                        </div>
                    </div>
                </section>

                {/* Docker Troubleshooting (NEW) */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-orange-400" />
                        Docker Troubleshooting
                    </h3>
                    <InfoBox title="spaCy ARM64 Wheel Issue (Apple Silicon)" variant="warning">
                        <p className="mb-2"><strong>Problem:</strong> spacy==3.8.4 (and some 3.8.x versions) lack pre-built wheels for linux/arm64 (aarch64), causing pip build failures in Docker on Apple Silicon.</p>
                        <p className="mb-2"><strong>Root Cause:</strong> spaCy simplified their build process to use GitHub-hosted runners, which delayed ARM64 Linux wheel support until Q1 2025.</p>
                        <p><strong>Fix:</strong> Use <code className="bg-black/50 px-1 rounded">spacy&gt;=3.8.11</code> which includes linux/arm64 wheels (musllinux_2_aarch64.whl).</p>
                    </InfoBox>
                    <div className="grid md:grid-cols-2 gap-4 mt-4">
                        <div className="p-4 bg-gradient-to-br from-red-900/20 to-orange-900/20 rounded-lg border border-red-500/30">
                            <h4 className="font-semibold text-red-300 mb-2">❌ Don&apos;t Use</h4>
                            <CodeBlock code={`# requirements.txt - These versions lack ARM64 wheels
spacy==3.8.0
spacy==3.8.4
spacy<3.8.11`} language="text" />
                        </div>
                        <div className="p-4 bg-gradient-to-br from-green-900/20 to-emerald-900/20 rounded-lg border border-green-500/30">
                            <h4 className="font-semibold text-green-300 mb-2">✅ Use Instead</h4>
                            <CodeBlock code={`# requirements.txt - ARM64 compatible
spacy>=3.8.11

# Or for cross-platform fallback:
spacy>=3.7.0,<3.8.0; platform_machine == "aarch64"
spacy>=3.8.11; platform_machine == "x86_64"`} language="text" />
                        </div>
                    </div>
                    <div className="mt-4 p-4 bg-white/5 rounded-lg border border-white/10">
                        <h4 className="font-semibold mb-2">Key Files Reference</h4>
                        <table className="w-full text-sm">
                            <tbody>
                                <tr className="border-b border-white/10"><td className="py-1 text-white/60">ACE-Step Source</td><td className="py-1 font-mono text-cyan-300">/ml/ace_step/acestep/</td></tr>
                                <tr className="border-b border-white/10"><td className="py-1 text-white/60">FastAPI Server</td><td className="py-1 font-mono text-cyan-300">/ml/ace_step/infer-api.py</td></tr>
                                <tr className="border-b border-white/10"><td className="py-1 text-white/60">Prompt Generator</td><td className="py-1 font-mono text-cyan-300">/ml/ace_step/psychoscore_prompt_generator.py</td></tr>
                                <tr className="border-b border-white/10"><td className="py-1 text-white/60">MPS Dockerfile</td><td className="py-1 font-mono text-cyan-300">/ml/ace_step/Dockerfile.mps</td></tr>
                                <tr><td className="py-1 text-white/60">CUDA Dockerfile</td><td className="py-1 font-mono text-cyan-300">/ml/ace_step/Dockerfile</td></tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mb-12 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Pages</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/ai/psychoscore/api" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">API Reference</h4>
                            <p className="text-xs text-white/50 mt-1">Enhanced endpoint documentation</p>
                        </Link>
                        <Link href="/wiki/features/wizard/genre-selection" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Genre Selection Wizard</h4>
                            <p className="text-xs text-white/50 mt-1">Genre parameter interface</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore/architecture" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">System Architecture</h4>
                            <p className="text-xs text-white/50 mt-1">Enhanced client architecture</p>
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
