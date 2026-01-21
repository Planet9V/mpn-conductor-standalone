'use client';

import Link from 'next/link';
import { ArrowLeft, Brain, Code, Divide, X, Activity } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * Theory-to-Implementation Mapping (The Rosetta Stone)
 * 
 * Detailed "Literate Programming" guide that maps the McKenney-Lacan Calculus
 * to the actual Semantic Transduction Layer in the codebase.
 * 
 * Updated: 2026-01-21 11:15 CST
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

function MappingRow({ theory, impl, rationale }: { theory: string | React.ReactNode; impl: string; rationale: string }) {
    return (
        <tr className="border-b border-white/5 hover:bg-white/5 transition group">
            <td className="py-4 px-4 font-serif text-amber-200 text-lg leading-relaxed">{theory}</td>
            <td className="py-4 px-4 font-mono text-emerald-400 text-xs whitespace-pre bg-black/20">{impl}</td>
            <td className="py-4 px-4 text-white/60 text-sm italic">{rationale}</td>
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
                                <h1 className="text-lg font-bold">Theory Mapping</h1>
                                <p className="text-xs text-white/40">The Rosetta Stone</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 py-12">
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        <span className="text-pink-400">Calculus</span> vs <span className="text-emerald-400">Code</span>
                    </h2>
                    <p className="text-lg text-white/60 max-w-4xl">
                        A rigorous comparison between the Theoretical Ideal (McKenney-Lacan Calculus) and the Actual Implementation (Semantic Transduction Layer).
                        This page documents the <strong>Transduction Loss</strong> inherent in discretizing continuous psychological variables into Semantic Tokens.
                    </p>
                </div>

                {/* The Transduction Layer */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Activity className="w-5 h-5 text-blue-400" />
                        The Semantic Transduction Layer
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-6">
                        <div className="mermaid">
                            {`graph LR
    subgraph "The Real (Continuous)"
        Trauma[Variable: Trauma (τ)]
        Entropy[Variable: Entropy (H)]
    end
    
    subgraph "Transduction (Discretization)"
        Gate1{τ > 0.6?}
        Gate2{H > 0.6?}
    end
    
    subgraph "The Symbolic (Semantic)"
        K1["Token: Melancholic"]
        K2["Token: Chaotic"]
        Prompt["'A melancholic, chaotic piano composition...'"]
    end
    
    Trauma --> Gate1
    Entropy --> Gate2
    Gate1 --Yes--> K1
    Gate2 --Yes--> K2
    K1 --> Prompt
    K2 --> Prompt`}
                        </div>
                    </div>
                </section>

                {/* The Rosetta Stone Table */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6">Translation Matrix</h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-white/40 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4 w-1/3">Theoretical Equation ($\psi$)</th>
                                    <th className="py-3 px-4 w-1/3">Implemented Logic (v2.0)</th>
                                    <th className="py-3 px-4 w-1/3">Transduction Rationale</th>
                                </tr>
                            </thead>
                            <tbody>
                                <MappingRow
                                    theory={<span>Let mood {`$\\mu(\\tau) = \\lim_{\\tau \\to 1} \\frac{-1}{1 -\\tau}$`}</span>}
                                    impl={`mood = "melancholic" if trauma > 0.6 else "uplifting"`}
                                    rationale="AudioLDM accepts text tokens, not float vectors. We threshold the asymptote to the dominant semantic keyword."
                                />
                                <MappingRow
                                    theory={<span>Complexity {`$C(H) = \\sum p_i \\log p_i$`}</span>}
                                    impl={`complexity = "chaotic" if entropy > 0.6 else "structured"`}
                                    rationale="High Shannon entropy correlates with 'Chaotic' textural prompts in the diffusion latent space."
                                />
                                <MappingRow
                                    theory={<span>RSI Balance {`$\\beta = \\frac{R \\cdot S \\cdot I}{| R + S + I |}$`}</span>}
                                    impl={`"rsi": profile.rsi or {"real": 0.33...}`}
                                    rationale="Normalized defaults are injected if the upstream sensor input (EEG/Biometrics) fail."
                                />
                                <MappingRow
                                    theory={<span>Tempo {`$T = f(\\text{heart\\_rate})$`}</span>}
                                    impl={`temperature=0.8`}
                                    rationale="Heart rate mapping is planned for v2.5. Currently, 'Temperature' (LLM randomness) acts as a proxy for physiological arousal."
                                />
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* File Reference */}
                <section className="grid grid-cols-2 gap-6">
                    <div className="p-6 rounded-xl border border-pink-500/20 bg-pink-500/5">
                        <h4 className="font-bold text-pink-400 mb-2">Theoretical Source</h4>
                        <p className="text-sm text-white/60 mb-2">Full calculus implementation (Python)</p>
                        <code className="block bg-black/50 p-2 rounded text-xs">ml/psychoscore_v2/models/advanced_extensions.py</code>
                    </div>
                    <div className="p-6 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
                        <h4 className="font-bold text-emerald-400 mb-2">Production Source</h4>
                        <p className="text-sm text-white/60 mb-2">Live inference logic (Logic Gates)</p>
                        <code className="block bg-black/50 p-2 rounded text-xs">ml/psychoscore_v2/scripts/generate_music.py</code>
                    </div>
                </section>
            </main>
        </div>
    );
}
