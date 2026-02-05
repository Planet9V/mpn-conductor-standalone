'use client';

import Link from 'next/link';
import { ArrowLeft, Divide, Activity, Brain, Zap, GitBranch, Music, Calculator, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

/**
 * Theory-to-Implementation Mapping (The Rosetta Stone)
 * 
 * Complete guide mapping McKenney-Lacan Calculus to PSYCHOSCORE v2.
 * 
 * Updated: 2026-02-04
 * Version: 3.0.0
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

function MappingRow({ input, equation, output, file }: {
    input: string;
    equation: string;
    output: string;
    file: string;
}) {
    return (
        <tr className="border-b border-white/5 hover:bg-white/5 transition">
            <td className="py-3 px-4 font-medium text-amber-300">{input}</td>
            <td className="py-3 px-4 font-mono text-xs text-pink-400 bg-black/20">{equation}</td>
            <td className="py-3 px-4 text-emerald-400">{output}</td>
            <td className="py-3 px-4 text-white/40 text-xs font-mono">{file}</td>
        </tr>
    );
}

export default function MappingPage() {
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
                            <div className="w-8 h-8 rounded-lg bg-pink-500/20 flex items-center justify-center">
                                <Divide className="w-4 h-4 text-pink-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Theory → Implementation</h1>
                                <p className="text-xs text-white/40">The Rosetta Stone • v3.0</p>
                            </div>
                        </div>
                    </div>
                    <div className="text-xs text-white/40">Updated: 2026-02-04</div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-12">
                {/* Introduction */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        <span className="text-pink-400">McKenney-Lacan Calculus</span> → <span className="text-emerald-400">PSYCHOSCORE v2</span>
                    </h2>
                    <p className="text-lg text-white/60 max-w-5xl">
                        This page documents how the theoretical equations from the McKenney-Lacan Calculus
                        are implemented in production code. The system uses a <strong className="text-[#FFD700]">57-dimensional psychometric vector</strong> that
                        transforms into musical parameters via the <strong className="text-pink-400">Φ (Phi) Transform</strong>.
                    </p>
                </div>

                <WikiCallout type="note" title="Implementation Status">
                    <strong>900+ lines</strong> of mathematical code across two modules: <code>mckenney_lacan_calculus.py</code> (581 lines)
                    and <code>advanced_extensions.py</code> (541 lines). Theory integration is <strong>95% complete</strong>.
                </WikiCallout>

                {/* The Phi Transform */}
                <section className="mb-16 mt-10">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Calculator className="w-5 h-5 text-pink-400" />
                        The Φ (Phi) Transform
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <div className="mermaid">
                            {`flowchart TB
    subgraph Input["PSYCHOMETRIC VECTOR (57D)"]
        DISC["DISC (4D)"]
        OCEAN["OCEAN (5D)"]
        RSI["RSI (3D)"]
        Core["τ + H (2D)"]
        DT["Dark Triad (3D)"]
        Physics["Physics (4D)"]
        Biases["Cognitive Biases (36D)"]
    end

    subgraph Phi["Φ TRANSFORM (McKenney-Lacan Calculus)"]
        Eq1["τ → v(τ) = 20 + 107τ"]
        Eq2["H → T(H,σ)"]
        Eq3["RSI → M(r,s,i)"]
        Eq4["DISC → I(D,I,S,C)"]
        Eq5["λ = (τ+H-0.5)/2"]
    end

    subgraph Output["MUSICAL PARAMETERS"]
        Vel["Velocity: 20-127"]
        Tempo["Tempo: 40-180 BPM"]
        Mode["Mode: Ionian/Phrygian/Lydian"]
        Inst["Instruments: GM 0-127"]
        Stab["Stability Zone"]
    end

    DISC --> Eq4
    RSI --> Eq3
    Core --> Eq1
    Core --> Eq2
    Core --> Eq5
    
    Eq1 --> Vel
    Eq2 --> Tempo
    Eq3 --> Mode
    Eq4 --> Inst
    Eq5 --> Stab`}
                        </div>
                    </div>
                </section>

                {/* Core Equations Table */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Zap className="w-5 h-5 text-amber-400" />
                        Core Equation Mappings
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-white/5 text-white/40 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4">Input</th>
                                    <th className="py-3 px-4">Equation</th>
                                    <th className="py-3 px-4">Output</th>
                                    <th className="py-3 px-4">Implementation</th>
                                </tr>
                            </thead>
                            <tbody>
                                <MappingRow
                                    input="trauma (τ)"
                                    equation="v(τ) = 20 + 107τ"
                                    output="MIDI Velocity 20-127"
                                    file="trauma_to_velocity()"
                                />
                                <MappingRow
                                    input="trauma (τ)"
                                    equation="δ(τ) → dynamics"
                                    output="ppp → fff"
                                    file="trauma_to_dynamic()"
                                />
                                <MappingRow
                                    input="entropy (H)"
                                    equation="T(H,σ) = T_min + H×ΔT"
                                    output="Tempo 40-180 BPM"
                                    file="entropy_to_tempo()"
                                />
                                <MappingRow
                                    input="entropy (H)"
                                    equation="μ(H) → time sig"
                                    output="4/4, 5/4, 7/8, free"
                                    file="entropy_to_time_signature()"
                                />
                                <MappingRow
                                    input="RSI (r,s,i)"
                                    equation="M(r,s,i) → mode"
                                    output="Ionian/Phrygian/Lydian"
                                    file="rsi_to_mode()"
                                />
                                <MappingRow
                                    input="DISC (D,I,S,C)"
                                    equation="I(DISC) → family"
                                    output="Brass/Strings/Keys"
                                    file="disc_to_instrument_family()"
                                />
                                <MappingRow
                                    input="τ, H"
                                    equation="λ = (τ+H-0.5)/2"
                                    output="Lyapunov Exponent"
                                    file="lyapunov_exponent()"
                                />
                                <MappingRow
                                    input="RSI balance"
                                    equation="BSI = 1 - max(r,s,i)"
                                    output="Borromean Stability"
                                    file="borromean_stability_index()"
                                />
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Advanced Extensions */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-purple-400" />
                        Advanced Extensions (v2.0)
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-5 rounded-xl border border-purple-500/20 bg-purple-500/5">
                            <h4 className="font-bold text-purple-400 mb-3 flex items-center gap-2">
                                <Brain className="w-4 h-4" />
                                Dark Triad → ADSR Envelope
                            </h4>
                            <p className="text-sm text-white/60 mb-3">
                                Machiavellianism, Narcissism, Psychopathy modulate Attack/Decay/Sustain/Release.
                            </p>
                            <code className="block bg-black/50 p-3 rounded text-xs text-emerald-400">
                                dark_triad_to_adsr(profile)
                            </code>
                            <ul className="mt-3 text-xs text-white/50 space-y-1">
                                <li>• Machiavellianism → slow attack, long sustain</li>
                                <li>• Narcissism → instant attack, never releases</li>
                                <li>• Psychopathy → cold, mechanical, no vibrato</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-blue-500/20 bg-blue-500/5">
                            <h4 className="font-bold text-blue-400 mb-3 flex items-center gap-2">
                                <Activity className="w-4 h-4" />
                                Object Petit A → Unresolved Tension
                            </h4>
                            <p className="text-sm text-white/60 mb-3">
                                The "structural lack" - the impossible remainder that manifests as deceptive cadences.
                            </p>
                            <code className="block bg-black/50 p-3 rounded text-xs text-emerald-400">
                                object_petit_a(system_coverage, threat_coverage)
                            </code>
                            <ul className="mt-3 text-xs text-white/50 space-y-1">
                                <li>• Deceptive cadence probability</li>
                                <li>• Suspended chord preference</li>
                                <li>• Avoids final resolution if a &gt; 0.7</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-orange-500/20 bg-orange-500/5">
                            <h4 className="font-bold text-orange-400 mb-3 flex items-center gap-2">
                                <GitBranch className="w-4 h-4" />
                                Ising Hamiltonian → Group Energy
                            </h4>
                            <p className="text-sm text-white/60 mb-3">
                                Multi-agent orchestral synchronization via statistical physics.
                            </p>
                            <code className="block bg-black/50 p-3 rounded text-xs text-emerald-400">
                                ising_hamiltonian(agents, J_ij, h_i)
                            </code>
                            <ul className="mt-3 text-xs text-white/50 space-y-1">
                                <li>• H = -Σ J_ij × σ_i × σ_j - μ Σ h_i × σ_i</li>
                                <li>• High |H| = strong synchronization</li>
                                <li>• Low |H| = chaotic ensemble</li>
                            </ul>
                        </div>

                        <div className="p-5 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                            <h4 className="font-bold text-emerald-400 mb-3 flex items-center gap-2">
                                <Music className="w-4 h-4" />
                                Cognitive Biases → Audio Effects
                            </h4>
                            <p className="text-sm text-white/60 mb-3">
                                BSS (Bias Susceptibility Score) triggers DSP effects.
                            </p>
                            <code className="block bg-black/50 p-3 rounded text-xs text-emerald-400">
                                BiasProfile.bss → audio_effects
                            </code>
                            <ul className="mt-3 text-xs text-white/50 space-y-1">
                                <li>• Confirmation bias → low-pass filter</li>
                                <li>• Dunning-Kruger → gain boost + pitch drift</li>
                                <li>• Optimism bias → transpose minor→major</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Complete Transformation Chain */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6">Complete Transformation Chain</h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                        <div className="mermaid">
                            {`flowchart LR
    subgraph UI["USER INPUT"]
        Wizard["ProcessingWizard.tsx"]
    end

    subgraph Vector["57D PSYCHOMETRIC VECTOR"]
        P["[DISC(4) + OCEAN(5) + RSI(3) + τ + H + DarkTriad(3) + Physics(4) + Biases(36)]"]
    end

    subgraph Calculus["McKENNEY-LACAN CALCULUS"]
        Phi["Φ Transform"]
        Ext["Advanced Extensions"]
    end

    subgraph Music["MUSICAL OUTPUT"]
        MIDI["MIDI (v1)"]
        Audio["Audio via MusicGen (v2)"]
    end

    Wizard --> P
    P --> Phi
    P --> Ext
    Phi --> MIDI
    Ext --> MIDI
    MIDI --> Audio`}
                        </div>
                    </div>
                </section>

                {/* File References */}
                <section className="grid md:grid-cols-2 gap-6">
                    <div className="p-6 rounded-xl border border-pink-500/20 bg-pink-500/5">
                        <h4 className="font-bold text-pink-400 mb-2">Core Calculus</h4>
                        <p className="text-sm text-white/60 mb-2">581 lines • Complete equation implementation</p>
                        <code className="block bg-black/50 p-2 rounded text-xs">
                            ml/psychoscore_v2/models/mckenney_lacan_calculus.py
                        </code>
                    </div>
                    <div className="p-6 rounded-xl border border-purple-500/20 bg-purple-500/5">
                        <h4 className="font-bold text-purple-400 mb-2">Advanced Extensions</h4>
                        <p className="text-sm text-white/60 mb-2">541 lines • Dark Triad, Biases, Object A, Ising</p>
                        <code className="block bg-black/50 p-2 rounded text-xs">
                            ml/psychoscore_v2/models/advanced_extensions.py
                        </code>
                    </div>
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                        <h4 className="font-bold text-emerald-400 mb-2">Inference Server</h4>
                        <p className="text-sm text-white/60 mb-2">476 lines • Chain-of-Thought + Hybrid Engine</p>
                        <code className="block bg-black/50 p-2 rounded text-xs">
                            ml/psychoscore_v2/inference/server_v2.py
                        </code>
                    </div>
                    <div className="p-6 rounded-xl border border-amber-500/20 bg-amber-500/5">
                        <h4 className="font-bold text-amber-400 mb-2">Full Mapping Reference</h4>
                        <p className="text-sm text-white/60 mb-2">270 lines • Complete API→Theory documentation</p>
                        <code className="block bg-black/50 p-2 rounded text-xs">
                            ml/psychoscore/data/training_set_enhancement/14_theory_to_application_mapping.md
                        </code>
                    </div>
                </section>

                {/* Related Links */}
                <section className="mt-16 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4">Related Documentation</h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">PSYCHOSCORE System</h4>
                            <p className="text-xs text-white/50 mt-1">Complete AI architecture</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore/dimensions" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">57 Dimensions</h4>
                            <p className="text-xs text-white/50 mt-1">Full psychometric specification</p>
                        </Link>
                        <Link href="/wiki/features/wizard" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Processing Wizard</h4>
                            <p className="text-xs text-white/50 mt-1">UI integration with theory</p>
                        </Link>
                        <Link href="/wiki/theory/calculus-of-subject" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-pink-400">McKenney Calculus of the Subject</h4>
                            <p className="text-xs text-white/50 mt-1">Theoretical foundations and equations</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore/ggnn-simulation" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-purple-400">Graphical Neural Network</h4>
                            <p className="text-xs text-white/50 mt-1">gGNN simulation details</p>
                        </Link>
                        <Link href="/wiki/features/psychometric" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-cyan-400">Psychometric Calculus</h4>
                            <p className="text-xs text-white/50 mt-1">57D vector and mappings</p>
                        </Link>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 px-6 py-6 mt-16">
                <div className="max-w-7xl mx-auto flex items-center justify-between text-xs text-white/40">
                    <span>MPN Wiki • Theory Implementation Mapping</span>
                    <span>v3.0.0 • Updated 2026-02-04</span>
                </div>
            </footer>
        </div>
    );
}
