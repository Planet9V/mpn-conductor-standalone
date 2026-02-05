'use client';

import Link from 'next/link';
import { ArrowLeft, Cpu, Layers, Database, Zap, Server, Code, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * PSYCHOSCORE Architecture Documentation
 * 
 * Detailed system architecture, model structure, and inference pipeline.
 * 
 * Updated: 2026-01-05 07:10 CST
 * Version: 1.0.0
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

function CodeBlock({ code, language = 'typescript' }: { code: string; language?: string }) {
    return (
        <pre className="bg-black/60 border border-white/10 rounded-lg p-4 overflow-x-auto">
            <code className="text-sm text-emerald-300 font-mono whitespace-pre">{code}</code>
        </pre>
    );
}

export default function ArchitecturePage() {
    useMermaid();

    return (
        <div className="min-h-screen bg-black">
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki/ai/psychoscore" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to PSYCHOSCORE</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                <Cpu className="w-4 h-4 text-purple-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">System Architecture</h1>
                                <p className="text-xs text-white/40">PSYCHOSCORE → Architecture</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-6 py-12">
                {/* Title */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        <span className="text-purple-400">System</span> Architecture
                    </h2>
                    <p className="text-lg text-white/60">
                        Complete technical architecture of the PSYCHOSCORE model, training infrastructure,
                        and inference pipeline.
                    </p>
                </div>

                {/* Theoretical Foundations */}
                <section className="mb-12 p-6 rounded-xl border border-pink-500/20 bg-pink-500/5">
                    <h3 className="text-lg font-semibold mb-3 text-pink-400">Theoretical Foundations</h3>
                    <p className="text-sm text-white/60 mb-4">
                        The PSYCHOSCORE architecture implements the McKenney-Lacan Calculus for converting psychological profiles into musical parameters.
                        This system is grounded in mathematical frameworks combining Lacanian psychoanalysis with cybernetic systems theory.
                    </p>
                    <div className="flex gap-3 flex-wrap">
                        <Link href="/wiki/theory/calculus-of-subject" className="text-xs px-3 py-2 bg-pink-600 text-white rounded hover:bg-pink-700 transition">
                            McKenney-Lacan Framework
                        </Link>
                        <Link href="/wiki/ai/psychoscore/ggnn-simulation" className="text-xs px-3 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 transition">
                            Graph Neural Simulation
                        </Link>
                        <Link href="/wiki/theory/implementation-mapping" className="text-xs px-3 py-2 bg-amber-600 text-white rounded hover:bg-amber-700 transition">
                            Implementation Mapping
                        </Link>
                    </div>
                </section>

                {/* High-Level Architecture */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">1</span>
                        High-Level Architecture
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                        <div className="mermaid">
                            {`flowchart TB
    subgraph Client["🖥️ CLIENT LAYER"]
        Frontend["Next.js Frontend"]
        TSClient["PsychoscoreClient.ts"]
    end

    subgraph API["🌐 API LAYER"]
        FastAPI["FastAPI Server"]
        Health["/health"]
        Generate["/generate"]
    end

    subgraph Model["🧠 MODEL LAYER"]
        Tokenizer["PsychoscoreTokenizer"]
        GPT2["GPT-2 Base Model"]
        LoRA["QLoRA Adapters"]
        Decoder["MIDI Decoder"]
    end

    subgraph Infra["🐳 INFRASTRUCTURE"]
        Docker["Docker Container"]
        CUDA["CUDA 13.0"]
        GPU["RTX 5060 Ti"]
    end

    Frontend --> TSClient
    TSClient -->|HTTP POST| FastAPI
    FastAPI --> Health
    FastAPI --> Generate
    Generate --> Tokenizer
    Tokenizer --> GPT2
    GPT2 --> LoRA
    LoRA --> Decoder
    
    Docker --> FastAPI
    Docker --> Model
    CUDA --> GPU
    GPU --> Model`}
                        </div>
                    </div>
                </section>

                {/* Model Architecture */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">2</span>
                        Model Architecture
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
                        <div className="mermaid">
                            {`flowchart LR
    subgraph Input["INPUT"]
        Profile["Psychometric Profile (57D)"]
    end

    subgraph Encoding["ENCODING"]
        TokenEmbed["Token Embedding (768D)"]
        PosEmbed["Position Embedding"]
    end

    subgraph Transformer["GPT-2 TRANSFORMER"]
        direction TB
        Block1["Transformer Block 1"]
        Block2["Transformer Block 2"]
        BlockN["... (12 blocks)"]
        Block1 --> Block2 --> BlockN
    end

    subgraph LoRA["QLoRA ADAPTERS"]
        LoraQ["LoRA Q-proj (r=16)"]
        LoraV["LoRA V-proj (r=16)"]
    end

    subgraph Output["OUTPUT"]
        LMHead["LM Head"]
        MIDI["MIDI Tokens"]
    end

    Profile --> TokenEmbed
    TokenEmbed --> PosEmbed
    PosEmbed --> Block1
    BlockN --> LMHead
    LoRA -.-> Transformer
    LMHead --> MIDI`}
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/20">
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Component</th>
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Specification</th>
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Parameters</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">Base Model</td>
                                    <td className="py-3 px-4 font-mono">GPT-2 (openai-community/gpt2)</td>
                                    <td className="py-3 px-4">124M</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">Hidden Dimension</td>
                                    <td className="py-3 px-4 font-mono">768</td>
                                    <td className="py-3 px-4">-</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">Attention Heads</td>
                                    <td className="py-3 px-4 font-mono">12</td>
                                    <td className="py-3 px-4">-</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">Transformer Blocks</td>
                                    <td className="py-3 px-4 font-mono">12</td>
                                    <td className="py-3 px-4">-</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">LoRA Rank (r)</td>
                                    <td className="py-3 px-4 font-mono">16</td>
                                    <td className="py-3 px-4">6.35M trainable</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">LoRA Alpha</td>
                                    <td className="py-3 px-4 font-mono">32</td>
                                    <td className="py-3 px-4">-</td>
                                </tr>
                                <tr>
                                    <td className="py-3 px-4">Target Modules</td>
                                    <td className="py-3 px-4 font-mono">c_attn, c_proj</td>
                                    <td className="py-3 px-4">Q, K, V projections</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* File Structure */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">3</span>
                        Project File Structure
                    </h3>
                    <CodeBlock code={`ml/psychoscore/
├── Dockerfile                          # CUDA 13.0 + Python 3.11
├── docker-compose.yml                  # GPU-enabled services
├── requirements.txt                    # Python dependencies + midiutil
├── .env                                # API keys (HuggingFace, W&B)
│
├── tokenizer/
│   ├── __init__.py
│   └── psychoscore_tokenizer.py        # 1,700+ token vocabulary
│       ├── PsychometricProfile         # Pydantic model for 57D input
│       ├── PsychoscoreTokenizer        # Encode/decode logic
│       └── Token vocabulary            # DISC, OCEAN, RSI, biases
│
├── data/
│   └── generate_synthetic_pairs.py     # MPN theory → music rules
│
├── scripts/
│   ├── download_datasets.sh            # EMOPIA + Lakh MIDI
│   └── run_training_pipeline.py        # 5-phase orchestrator
│
├── train/
│   ├── config.yaml                     # 16GB GPU optimized config
│   └── train_psychoscore.py            # QLoRA training script
│       ├── create_quantization_config  # 4-bit NF4
│       ├── create_lora_config          # r=16, alpha=32
│       └── train()                     # Training loop
│
├── inference/
│   └── server.py                       # FastAPI inference server
│       ├── /health                     # GPU/model status
│       ├── /generate                   # MIDI generation endpoint
│       └── Rule-based MIDI generator   # Psychometric → MIDI mapping
│
├── checkpoints/
│   └── psychoscore/
│       └── final/                      # Trained model (180MB)
│           ├── adapter_config.json
│           ├── adapter_model.safetensors
│           └── tokenizer files
│
└── tests/
    ├── __init__.py
    └── test_server.py                  # Pytest (16 tests)`} language="plaintext" />
                </section>

                {/* Inference Pipeline */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">4</span>
                        Inference Pipeline
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
                        <div className="mermaid">
                            {`sequenceDiagram
    participant C as Client
    participant S as FastAPI Server
    participant T as Tokenizer
    participant M as Model (GPU)
    participant G as MIDI Generator
    
    C->>S: POST /generate {profile}
    S->>S: Validate request
    S->>T: Encode profile
    T->>T: Map to tokens
    T-->>S: input_ids
    S->>M: Generate (autoregressive)
    M->>M: GPT-2 + LoRA forward
    M-->>S: output tokens
    S->>G: Rule-based MIDI generation
    G->>G: Map trauma/entropy → notes
    G->>G: Map RSI → mode/scale
    G-->>S: MIDI binary
    S->>S: Base64 encode
    S-->>C: {success, midi_base64, parameters}`}
                        </div>
                    </div>
                    <p className="text-white/60 text-sm">
                        <strong>Note:</strong> Current implementation uses rule-based MIDI generation from
                        psychometric parameters. Future versions will decode learned MIDI tokens directly
                        from model output using REMI tokenization.
                    </p>
                </section>

                {/* Docker Infrastructure */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">5</span>
                        Docker Infrastructure
                    </h3>
                    <CodeBlock code={`# docker-compose.yml (inference profile)
services:
  psychoscore-inference:
    build: .
    profiles: ["inference"]
    ports:
      - "8001:8000"           # External:Internal
    volumes:
      - ./checkpoints:/app/checkpoints:ro
      - ./inference:/app/inference:ro
    environment:
      - MODEL_PATH=/app/checkpoints/psychoscore/final
      - DEVICE=cuda
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    command: python -m uvicorn inference.server:app --host 0.0.0.0 --port 8000`} language="yaml" />
                    <div className="mt-4 grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                            <div className="flex items-center gap-2 mb-2">
                                <Server className="w-4 h-4 text-emerald-400" />
                                <span className="font-medium text-emerald-400">Production</span>
                            </div>
                            <p className="text-xs text-white/60">Port 8001, GPU-accelerated, ~30ms latency</p>
                        </div>
                        <div className="p-4 rounded-lg bg-blue-500/10 border border-blue-500/30">
                            <div className="flex items-center gap-2 mb-2">
                                <Code className="w-4 h-4 text-blue-400" />
                                <span className="font-medium text-blue-400">Development</span>
                            </div>
                            <p className="text-xs text-white/60">Hot-reload, debug logging, CPU fallback</p>
                        </div>
                    </div>
                </section>

                {/* Hardware Requirements */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">6</span>
                        Hardware Requirements
                    </h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-white/20">
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Component</th>
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Minimum</th>
                                    <th className="text-left py-3 px-4 text-[#FFD700]">Recommended</th>
                                </tr>
                            </thead>
                            <tbody className="text-white/80">
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">GPU VRAM</td>
                                    <td className="py-3 px-4">8GB</td>
                                    <td className="py-3 px-4 text-emerald-400">16GB (RTX 5060 Ti)</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">CUDA Version</td>
                                    <td className="py-3 px-4">12.0</td>
                                    <td className="py-3 px-4 text-emerald-400">13.0 (Blackwell)</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">PyTorch</td>
                                    <td className="py-3 px-4">2.0+</td>
                                    <td className="py-3 px-4 text-emerald-400">2.9.1</td>
                                </tr>
                                <tr className="border-b border-white/10">
                                    <td className="py-3 px-4">System RAM</td>
                                    <td className="py-3 px-4">16GB</td>
                                    <td className="py-3 px-4">32GB</td>
                                </tr>
                                <tr>
                                    <td className="py-3 px-4">Disk Space</td>
                                    <td className="py-3 px-4">5GB</td>
                                    <td className="py-3 px-4">20GB (with datasets)</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Enhanced Client Architecture (v3.7) */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">7</span>
                        Enhanced Client Architecture (v3.7)
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
                        <div className="mermaid">
                            {`flowchart TB
    subgraph Wizard["🧙 WIZARD UI"]
        GenreSelect[Genre Selection]
        ProfileConfig[Psychometric Config]
        GenerateBtn[Generate Button]
    end

    subgraph Client["📱 PSYCHOSCORE CLIENT (Enhanced)"]
        HealthCheck{Health Check}
        Cache[(LRU Cache<br/>100 entries)]
        RetryLogic[Retry Logic<br/>Exponential Backoff]
        Queue[Generation Queue]
    end

    subgraph Server["🖥️ FASTAPI SERVER"]
        Validate[Validate Request]
        Generate[Generate MIDI/WAV]
        CacheWrite[Cache Write]
    end

    Wizard --> HealthCheck
    HealthCheck -->|Available| Cache
    HealthCheck -->|Unavailable| Fallback[Algorithmic Fallback]

    Cache -->|Hit| FastReturn[Return Cached<br/><100ms]
    Cache -->|Miss| Queue

    Queue --> RetryLogic
    RetryLogic --> Validate
    Validate --> Generate
    Generate --> CacheWrite
    CacheWrite --> Queue
    Queue --> Wizard`}
                        </div>
                    </div>
                    <p className="text-white/60 text-sm">
                        The enhanced client architecture adds production-grade features including intelligent caching,
                        retry logic with exponential backoff, and queue management for concurrent requests.
                    </p>
                </section>

                {/* Queue System Architecture */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">8</span>
                        Generation Queue System
                    </h3>
                    <div className="space-y-4">
                        <p className="text-white/70">
                            To prevent GPU memory exhaustion from concurrent generation requests, PSYCHOSCORE implements
                            a server-side queue with status polling for real-time user feedback.
                        </p>

                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-semibold text-white/80 mb-3">Queue States</h4>
                                <div className="space-y-2">
                                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-amber-400" />
                                            <span className="font-mono text-amber-300 text-sm">queued</span>
                                        </div>
                                        <p className="text-xs text-white/60">Request waiting in queue</p>
                                    </div>
                                    <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-blue-400" />
                                            <span className="font-mono text-blue-300 text-sm">processing</span>
                                        </div>
                                        <p className="text-xs text-white/60">Model actively generating</p>
                                    </div>
                                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-emerald-400" />
                                            <span className="font-mono text-emerald-300 text-sm">completed</span>
                                        </div>
                                        <p className="text-xs text-white/60">Generation finished successfully</p>
                                    </div>
                                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded">
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className="w-2 h-2 rounded-full bg-red-400" />
                                            <span className="font-mono text-red-300 text-sm">failed</span>
                                        </div>
                                        <p className="text-xs text-white/60">Error during generation</p>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h4 className="font-semibold text-white/80 mb-3">Polling Strategy</h4>
                                <CodeBlock code={`// Client-side polling
async function pollQueueStatus(requestId: string) {
  let attempts = 0;
  const maxAttempts = 120; // 2 minutes

  while (attempts < maxAttempts) {
    const status = await fetch(
      \`/api/queue/status/\${requestId}\`
    ).then(r => r.json());

    if (status.state === 'completed') {
      return status.result;
    }

    if (status.state === 'failed') {
      throw new Error(status.error);
    }

    // Progressive backoff
    const delay = Math.min(
      1000 + attempts * 100,
      5000
    );
    await sleep(delay);
    attempts++;
  }

  throw new Error('Queue timeout');
}`} language="typescript" />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Fallback Mechanisms */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-[#FFD700]/20 flex items-center justify-center text-sm">9</span>
                        Fallback Mechanisms
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
                        <div className="mermaid">
                            {`flowchart LR
    Request[Generation Request] --> HealthCheck{PSYCHOSCORE<br/>Available?}

    HealthCheck -->|Yes| PSYCHOSCORE[Neural Generation<br/>PSYCHOSCORE v2]
    HealthCheck -->|No| Algorithmic[Algorithmic Fallback<br/>Rule-based MIDI]

    PSYCHOSCORE -->|Success| Result[Return Audio/MIDI]
    PSYCHOSCORE -->|Failure| Retry{Retry Count<br/><3?}

    Retry -->|Yes| PSYCHOSCORE
    Retry -->|No| Algorithmic

    Algorithmic --> Result

    style PSYCHOSCORE fill:#10b981,stroke:#059669
    style Algorithmic fill:#f59e0b,stroke:#d97706
    style Result fill:#3b82f6,stroke:#2563eb`}
                        </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="p-4 bg-gradient-to-br from-emerald-900/20 to-cyan-900/20 rounded-lg border border-emerald-500/30">
                            <h4 className="font-semibold text-emerald-300 mb-2">Primary: PSYCHOSCORE v2</h4>
                            <ul className="text-sm text-white/70 space-y-1">
                                <li>• Neural audio generation</li>
                                <li>• Full 57D psychometric support</li>
                                <li>• ~15s generation time (MPS)</li>
                                <li>• High-quality orchestral output</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-gradient-to-br from-amber-900/20 to-orange-900/20 rounded-lg border border-amber-500/30">
                            <h4 className="font-semibold text-amber-300 mb-2">Fallback: Algorithmic</h4>
                            <ul className="text-sm text-white/70 space-y-1">
                                <li>• Rule-based MIDI generation</li>
                                <li>• Trauma/Entropy only</li>
                                <li>• &lt;100ms generation time</li>
                                <li>• Guaranteed availability</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Health Check Polling */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-cyan-400" />
                        Health Check Polling System
                    </h3>
                    <div className="space-y-4">
                        <p className="text-white/70">
                            The client periodically polls the PSYCHOSCORE health endpoint to detect service availability
                            and automatically switch to fallback generation when needed.
                        </p>

                        <div className="grid md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-semibold text-white/80 mb-3">Polling Configuration</h4>
                                <CodeBlock code={`const HEALTH_CHECK_CONFIG = {
  interval: 30000,        // 30s
  timeout: 5000,          // 5s
  retryOnFailure: true,
  consecutiveFailures: 3  // Switch to fallback
};

// Health check response
interface HealthResponse {
  status: 'healthy' | 'degraded' | 'unavailable';
  model_loaded: boolean;
  device: 'mps' | 'cuda' | 'cpu';
  queue_length: number;
  avg_generation_time_ms: number;
}`} language="typescript" />
                            </div>
                            <div>
                                <h4 className="font-semibold text-white/80 mb-3">Status Indicators</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3 p-2 bg-emerald-500/10 border border-emerald-500/30 rounded">
                                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                                        <div>
                                            <div className="font-mono text-emerald-300 text-sm">healthy</div>
                                            <div className="text-xs text-white/60">Model ready, queue clear</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-2 bg-amber-500/10 border border-amber-500/30 rounded">
                                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                                        <div>
                                            <div className="font-mono text-amber-300 text-sm">degraded</div>
                                            <div className="text-xs text-white/60">High queue length (&gt;5)</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 p-2 bg-red-500/10 border border-red-500/30 rounded">
                                        <XCircle className="w-4 h-4 text-red-400" />
                                        <div>
                                            <div className="font-mono text-red-300 text-sm">unavailable</div>
                                            <div className="text-xs text-white/60">Service offline or crashed</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Related */}
                <section className="p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/ai/psychoscore/api" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Enhanced API</h4>
                            <p className="text-xs text-white/50 mt-1">New parameters and caching</p>
                        </Link>
                        <Link href="/wiki/features/wizard/playback-controls" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Playback Controls</h4>
                            <p className="text-xs text-white/50 mt-1">Audio integration details</p>
                        </Link>
                        <Link href="/wiki/architecture/components" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Component Architecture</h4>
                            <p className="text-xs text-white/50 mt-1">System-wide design patterns</p>
                        </Link>
                        <Link href="/wiki/theory/calculus-of-subject" className="p-4 rounded-lg hover:bg-white/5 border border-pink-500/20 transition">
                            <h4 className="font-medium text-pink-400">McKenney-Lacan Calculus</h4>
                            <p className="text-xs text-white/50 mt-1">Theoretical mathematics foundation</p>
                        </Link>
                        <Link href="/wiki/theory/implementation-mapping" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Theory → Implementation</h4>
                            <p className="text-xs text-white/50 mt-1">How equations map to code</p>
                        </Link>
                        <Link href="/wiki/features/psychometric" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Psychometric Calculus</h4>
                            <p className="text-xs text-white/50 mt-1">57D vector specification</p>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • PSYCHOSCORE Architecture</span>
                    <span>Last updated: 2026-02-04</span>
                </div>
            </footer>
        </div>
    );
}
