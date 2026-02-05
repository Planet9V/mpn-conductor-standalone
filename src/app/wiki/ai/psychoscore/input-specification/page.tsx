'use client';

import Link from 'next/link';
import { ArrowLeft, Layers, Database, Binary, Cpu, Music, Sparkles, Compass } from 'lucide-react';
import { useEffect, useRef } from 'react';

/**
 * PSYCHOSCORE 57-Dimensional Input Specification
 * 
 * Complete technical documentation of all 57 psychometric dimensions
 * used by the PSYCHOSCORE tokenizer and generation system.
 * 
 * Created: 2026-02-04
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

function DimensionTable({ title, dimensions, tokenRange, color }: {
    title: string;
    dimensions: Array<{ name: string; range: string; tokens: number; description: string }>;
    tokenRange: string;
    color: string;
}) {
    return (
        <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
                <h4 className={`font-semibold text-lg ${color}`}>{title}</h4>
                <span className="text-xs text-white/40 font-mono">{tokenRange}</span>
            </div>
            <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b border-white/20 bg-white/5">
                            <th className="text-left py-2 px-3 text-white/60">Dimension</th>
                            <th className="text-left py-2 px-3 text-white/60">Range</th>
                            <th className="text-left py-2 px-3 text-white/60">Tokens</th>
                            <th className="text-left py-2 px-3 text-white/60">Musical Mapping</th>
                        </tr>
                    </thead>
                    <tbody className="text-white/80">
                        {dimensions.map((dim, i) => (
                            <tr key={i} className="border-b border-white/5">
                                <td className="py-2 px-3 font-mono text-sm">{dim.name}</td>
                                <td className="py-2 px-3 text-white/60">{dim.range}</td>
                                <td className="py-2 px-3 text-emerald-400">{dim.tokens}</td>
                                <td className="py-2 px-3 text-white/50 text-xs">{dim.description}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function InputSpecificationPage() {
    useMermaid();

    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki/ai/psychoscore" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to PSYCHOSCORE</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-500 flex items-center justify-center">
                                <Layers className="w-4 h-4 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">57D Input Specification</h1>
                                <p className="text-xs text-white/40">Complete Tokenizer Reference</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">v1.0.0 | 2026-02-04</span>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 py-12">
                {/* Overview */}
                <section className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-400">
                            57-Dimensional Psychometric Input
                        </span>
                    </h2>
                    <p className="text-lg text-white/60 mb-6">
                        The PSYCHOSCORE tokenizer encodes human psychological profiles into a structured
                        token sequence that conditions AI music generation. This page documents every
                        dimension, its valid range, token encoding, and musical semantics.
                    </p>

                    {/* Summary Stats */}
                    <div className="grid md:grid-cols-4 gap-4 mb-8">
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <div className="text-3xl font-mono text-cyan-400">57</div>
                            <div className="text-xs text-white/40">Input Dimensions</div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <div className="text-3xl font-mono text-purple-400">285</div>
                            <div className="text-xs text-white/40">Unique Tokens</div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <div className="text-3xl font-mono text-pink-400">8</div>
                            <div className="text-xs text-white/40">Dimension Categories</div>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <div className="text-3xl font-mono text-emerald-400">0.1</div>
                            <div className="text-xs text-white/40">Quantization Step</div>
                        </div>
                    </div>
                </section>

                {/* Dimension Categories */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Database className="w-5 h-5 text-cyan-400" />
                        Dimension Categories
                    </h3>

                    {/* DISC */}
                    <DimensionTable
                        title="DISC Behavioral Profile"
                        color="text-red-400"
                        tokenRange="Tokens 10000-10043"
                        dimensions={[
                            { name: "D (Dominance)", range: "0.0 - 1.0", tokens: 11, description: "Assertive, forceful → Brass intensity, forte dynamics" },
                            { name: "I (Influence)", range: "0.0 - 1.0", tokens: 11, description: "Outgoing, enthusiastic → Major keys, bright timbres" },
                            { name: "S (Steadiness)", range: "0.0 - 1.0", tokens: 11, description: "Patient, stable → Sustained notes, legato phrasing" },
                            { name: "C (Conscientiousness)", range: "0.0 - 1.0", tokens: 11, description: "Analytical, precise → Structured forms, counterpoint" },
                        ]}
                    />

                    {/* OCEAN */}
                    <DimensionTable
                        title="OCEAN (Big Five) Personality"
                        color="text-blue-400"
                        tokenRange="Tokens 10100-10154"
                        dimensions={[
                            { name: "O (Openness)", range: "0.0 - 1.0", tokens: 11, description: "Creative, curious → Modal variety, exotic scales" },
                            { name: "C (Conscientiousness)", range: "0.0 - 1.0", tokens: 11, description: "Organized, disciplined → Clear structure, regular phrases" },
                            { name: "E (Extraversion)", range: "0.0 - 1.0", tokens: 11, description: "Energetic, talkative → Fast tempo, full orchestration" },
                            { name: "A (Agreeableness)", range: "0.0 - 1.0", tokens: 11, description: "Cooperative, trusting → Consonant harmony, soft dynamics" },
                            { name: "N (Neuroticism)", range: "0.0 - 1.0", tokens: 11, description: "Anxious, moody → Minor keys, dissonance, rubato" },
                        ]}
                    />

                    {/* RSI */}
                    <DimensionTable
                        title="Lacanian RSI Registers"
                        color="text-purple-400"
                        tokenRange="Tokens 10200-10242"
                        dimensions={[
                            { name: "RSI_DOM (Dominant)", range: "enum", tokens: 3, description: "REAL_DOM, SYMBOLIC_DOM, IMAGINARY_DOM marker" },
                            { name: "R (Real)", range: "0.0 - 1.0", tokens: 11, description: "Raw, unmediated → Percussive, atonal, primal rhythms" },
                            { name: "S (Symbolic)", range: "0.0 - 1.0", tokens: 11, description: "Structured, linguistic → Melodic, tonal, narrative form" },
                            { name: "I (Imaginary)", range: "0.0 - 1.0", tokens: 11, description: "Fantasy, mirror → Ethereal, pads, reverb, ambiguous" },
                        ]}
                    />

                    {/* McKenney-Lacan */}
                    <DimensionTable
                        title="McKenney-Lacan Extensions"
                        color="text-pink-400"
                        tokenRange="Tokens 10300-10321"
                        dimensions={[
                            { name: "τ (Trauma)", range: "0.0 - 1.0", tokens: 11, description: "Psychological burden → Minor keys, slow tempo, dark timbre" },
                            { name: "H (Entropy)", range: "0.0 - 1.0", tokens: 11, description: "System disorder → Complexity, layering, irregular meter" },
                        ]}
                    />

                    {/* Dark Triad */}
                    <DimensionTable
                        title="Dark Triad Traits"
                        color="text-amber-400"
                        tokenRange="Tokens 10400-10432"
                        dimensions={[
                            { name: "Machiavellianism", range: "0.0 - 1.0", tokens: 11, description: "Manipulative → Chromatic lines, deceptive cadences" },
                            { name: "Narcissism", range: "0.0 - 1.0", tokens: 11, description: "Self-focused → Solo instruments, virtuosic passages" },
                            { name: "Psychopathy", range: "0.0 - 1.0", tokens: 11, description: "Callous → Harsh timbres, aggressive dynamics, staccato" },
                        ]}
                    />

                    {/* Cognitive Biases */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="font-semibold text-lg text-green-400">Cognitive Biases (Kahneman-Tversky)</h4>
                            <span className="text-xs text-white/40 font-mono">Tokens 10500-10529</span>
                        </div>
                        <p className="text-white/60 text-sm mb-4">
                            30 binary bias tokens (present/absent). Up to 5 biases encoded per profile.
                            Each bias influences tension, resolution patterns, and harmonic choices.
                        </p>
                        <div className="grid md:grid-cols-3 gap-2">
                            {[
                                'authority', 'scarcity', 'social_proof', 'confirmation',
                                'anchoring', 'availability', 'loss_aversion', 'hindsight',
                                'dunning_kruger', 'bandwagon', 'recency', 'halo', 'framing',
                                'sunk_cost', 'optimism', 'pessimism', 'groupthink', 'blind_spot',
                                'self_serving', 'fundamental_attribution', 'negativity',
                                'positivity', 'status_quo', 'attribution', 'projection',
                                'actor_observer', 'false_consensus', 'illusion_control',
                                'just_world', 'spotlight'
                            ].map((bias, i) => (
                                <div key={i} className="px-2 py-1 bg-white/5 rounded text-xs font-mono text-white/60">
                                    BIAS_{bias.toUpperCase()}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Physics Framework */}
                    <DimensionTable
                        title="Physics Framework State"
                        color="text-cyan-400"
                        tokenRange="Tokens 10600-10641"
                        dimensions={[
                            { name: "Hamiltonian Energy", range: "0.0 - 1.0", tokens: 11, description: "System energy → Overall intensity, dynamic ceiling" },
                            { name: "Ising Spin", range: "+/-", tokens: 2, description: "Binary state → Major/minor tendency, tension/release" },
                            { name: "Granovetter Threshold", range: "0.0 - 1.0", tokens: 11, description: "Cascade susceptibility → Transition sharpness, climax timing" },
                            { name: "Lyapunov Exponent", range: "-0.5 - 0.5", tokens: 11, description: "Chaos measure → Predictability, phrase regularity" },
                        ]}
                    />

                    {/* Music Context */}
                    <DimensionTable
                        title="Musical Context (Optional)"
                        color="text-emerald-400"
                        tokenRange="Tokens 10700-10738"
                        dimensions={[
                            { name: "Key", range: "C, Db, D, ... B", tokens: 12, description: "Tonal center for generated music" },
                            { name: "Mode", range: "Ionian...Locrian", tokens: 7, description: "Modal character (major/minor variants)" },
                            { name: "Tempo", range: "40-200 BPM", tokens: 9, description: "Tempo constraint (40, 60, 80, 100, 120, 140, 160, 180, 200)" },
                        ]}
                    />
                </section>

                {/* Token Encoding */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Binary className="w-5 h-5 text-purple-400" />
                        Token Encoding Format
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                        <div className="mermaid">
                            {`sequenceDiagram
    participant P as Profile Input
    participant T as Tokenizer
    participant M as Model
    
    P->>T: PsychometricProfile
    T->>T: Quantize (0.1 steps)
    T->>T: PSYCH_START
    T->>T: DISC_D:0.7, DISC_I:0.3...
    T->>T: OCEAN_O:0.8, OCEAN_C:0.5...
    T->>T: RSI_SYMBOLIC_DOM
    T->>T: RSI_R:0.2, RSI_S:0.5, RSI_I:0.3
    T->>T: TRAUMA:0.6, ENTROPY:0.4
    T->>T: DARK_MACH:0.1...
    T->>T: BIAS_CONFIRMATION...
    T->>T: HAMILTONIAN:0.7...
    T->>T: KEY_Am, MODE_Aeolian, TEMPO_80
    T->>T: PSYCH_END
    T->>M: [10800, 10007, 10014, ...]`}
                        </div>
                    </div>

                    <div className="mt-6 p-4 bg-gradient-to-r from-purple-900/20 to-pink-900/20 rounded-lg border border-purple-500/30">
                        <h4 className="font-semibold text-purple-300 mb-2">Token Sequence Structure</h4>
                        <pre className="text-xs text-white/70 font-mono overflow-x-auto">
                            {`[PSYCH_START] [DISC×4] [OCEAN×5] [RSI_DOM] [RSI×3] [McKenney×2] 
[DarkTriad×3] [Biases×0-5] [Physics×4] [Music×0-3] [PSYCH_END]

Example: 50-100 tokens depending on active biases and music context`}
                        </pre>
                    </div>
                </section>

                {/* LoRA Training Configuration */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Cpu className="w-5 h-5 text-emerald-400" />
                        LoRA Training Configuration
                    </h3>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="font-semibold text-[#FFD700] mb-4">Current Checkpoint (v2)</h4>
                            <table className="w-full text-sm">
                                <tbody className="text-white/80">
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">File</td>
                                        <td className="py-2 font-mono">adapter_model.safetensors</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">Size</td>
                                        <td className="py-2 font-mono text-emerald-400">63 MB (FP16)</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">LoRA Rank (r)</td>
                                        <td className="py-2 font-mono">16</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">LoRA Alpha (α)</td>
                                        <td className="py-2 font-mono">32</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">Dropout</td>
                                        <td className="py-2 font-mono">0.1</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">Target Modules</td>
                                        <td className="py-2 font-mono text-xs">out_proj, linear1, linear2</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 text-white/60">Base Model</td>
                                        <td className="py-2 font-mono text-xs">audiocraft.models.lm.LMModel</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                            <h4 className="font-semibold text-[#FFD700] mb-4">ACE-Step Config (v3)</h4>
                            <table className="w-full text-sm">
                                <tbody className="text-white/80">
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">Architecture</td>
                                        <td className="py-2 font-mono">Flow-Matching Diffusion</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">LoRA Rank (r)</td>
                                        <td className="py-2 font-mono">16</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">LoRA Alpha (α)</td>
                                        <td className="py-2 font-mono">32</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">Generation Speed</td>
                                        <td className="py-2 font-mono text-emerald-400">2.2s/min (27x RT)</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">VRAM Required</td>
                                        <td className="py-2 font-mono">&lt;4GB</td>
                                    </tr>
                                    <tr className="border-b border-white/10">
                                        <td className="py-2 text-white/60">Mac MPS</td>
                                        <td className="py-2 text-emerald-400">✓ Native Support</td>
                                    </tr>
                                    <tr>
                                        <td className="py-2 text-white/60">Multi-Instrument</td>
                                        <td className="py-2 text-emerald-400">✓ Orchestral</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>

                {/* Instrument Database */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Music className="w-5 h-5 text-pink-400" />
                        Instrument Database (128 GM)
                    </h3>
                    <div className="p-6 rounded-xl border border-white/10 bg-white/5">
                        <p className="text-white/60 mb-4">
                            Each of the 128 GM instruments has a psychometric profile with affinities for
                            trauma, entropy, RSI register, and DISC type. Instruments are selected using
                            weighted scoring based on profile match.
                        </p>
                        <div className="grid md:grid-cols-4 gap-4">
                            <div className="p-3 bg-black/40 rounded border border-white/10">
                                <h5 className="text-emerald-400 font-bold mb-2">Strings (8)</h5>
                                <ul className="text-xs text-white/60 space-y-1">
                                    <li>• Violin, Viola, Cello</li>
                                    <li>• Contrabass, Harp</li>
                                    <li>• Tremolo, Pizzicato</li>
                                </ul>
                            </div>
                            <div className="p-3 bg-black/40 rounded border border-white/10">
                                <h5 className="text-blue-400 font-bold mb-2">Brass (8)</h5>
                                <ul className="text-xs text-white/60 space-y-1">
                                    <li>• Trumpet, Trombone</li>
                                    <li>• Tuba, French Horn</li>
                                    <li>• Brass Section, Synth</li>
                                </ul>
                            </div>
                            <div className="p-3 bg-black/40 rounded border border-white/10">
                                <h5 className="text-purple-400 font-bold mb-2">Woodwinds (8)</h5>
                                <ul className="text-xs text-white/60 space-y-1">
                                    <li>• Flute, Piccolo</li>
                                    <li>• Oboe, Clarinet</li>
                                    <li>• Bassoon, Sax family</li>
                                </ul>
                            </div>
                            <div className="p-3 bg-black/40 rounded border border-white/10">
                                <h5 className="text-amber-400 font-bold mb-2">+ 104 More</h5>
                                <ul className="text-xs text-white/60 space-y-1">
                                    <li>• Piano, Organ, Guitar</li>
                                    <li>• Synths, Pads, FX</li>
                                    <li>• Ethnic, Percussion</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Voice Database */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-cyan-400" />
                        Voice Database (16 Profiles)
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <h5 className="text-pink-400 font-bold mb-2">Female Voices</h5>
                            <ul className="text-xs text-white/60 space-y-1">
                                <li>• Soprano Soloist (τ: 0.3-0.8)</li>
                                <li>• Mezzo-Soprano (τ: 0.4-0.8)</li>
                                <li>• Alto Singer (τ: 0.5-0.9)</li>
                                <li>• Female Pop (τ: 0.2-0.6)</li>
                                <li>• Female Jazz (τ: 0.3-0.7)</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <h5 className="text-blue-400 font-bold mb-2">Male Voices</h5>
                            <ul className="text-xs text-white/60 space-y-1">
                                <li>• Tenor Soloist (τ: 0.3-0.8)</li>
                                <li>• Baritone (τ: 0.4-0.8)</li>
                                <li>• Bass Singer (τ: 0.5-0.9)</li>
                                <li>• Male Pop (τ: 0.2-0.6)</li>
                                <li>• Male Rock (τ: 0.4-0.8)</li>
                            </ul>
                        </div>
                        <div className="p-4 bg-white/5 rounded-lg border border-white/10">
                            <h5 className="text-emerald-400 font-bold mb-2">Narrators & Choirs</h5>
                            <ul className="text-xs text-white/60 space-y-1">
                                <li>• Epic Narrator (τ: 0.5-0.9)</li>
                                <li>• Intimate Narrator (τ: 0.3-0.6)</li>
                                <li>• Documentary Voice (τ: 0.2-0.5)</li>
                                <li>• Children&apos;s Choir (τ: 0.1-0.5)</li>
                                <li>• Gospel/Chamber Choir</li>
                            </ul>
                        </div>
                    </div>
                </section>

                {/* Related Pages */}
                <section className="mb-12 p-6 rounded-xl border border-white/10 bg-white/5">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Compass className="w-5 h-5" />
                        Related Documentation
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                        <Link href="/wiki/ai/psychoscore" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">PSYCHOSCORE Overview</h4>
                            <p className="text-xs text-white/50 mt-1">System architecture and v2/v3 roadmap</p>
                        </Link>
                        <Link href="/wiki/features/wizard" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">Wizard System</h4>
                            <p className="text-xs text-white/50 mt-1">Interactive score generation wizard</p>
                        </Link>
                        <Link href="/wiki/ai/psychoscore/api" className="p-4 rounded-lg hover:bg-white/5 border border-white/10 transition">
                            <h4 className="font-medium text-[#FFD700]">API Reference</h4>
                            <p className="text-xs text-white/50 mt-1">REST endpoints and client usage</p>
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
