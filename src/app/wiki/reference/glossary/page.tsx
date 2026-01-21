'use client';

import Link from 'next/link';
import { ArrowLeft, Book, Search, Tag } from 'lucide-react';

/**
 * System Glossary & Vocabulary
 * 
 * Exhaustive definitions of technical, psychological, and musical terms.
 * Used to anchor the "Deep Knowledge" of the Wiki.
 * 
 * Updated: 2026-01-21 11:00 CST
 * Version: 2.0.0
 */

function Term({ term, definition, tags }: { term: string; definition: string; tags: string[] }) {
    return (
        <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4 group hover:border-emerald-500/30 transition">
            <div className="flex justify-between items-start mb-2">
                <h3 className="text-xl font-bold text-emerald-400 font-mono">{term}</h3>
                <div className="flex gap-2">
                    {tags.map(tag => (
                        <span key={tag} className="px-2 py-0.5 rounded-full bg-white/10 text-white/40 text-[10px] uppercase font-bold tracking-wider">
                            {tag}
                        </span>
                    ))}
                </div>
            </div>
            <p className="text-white/70 leading-relaxed text-sm">{definition}</p>
        </div>
    );
}

export default function GlossaryPage() {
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
                                <Book className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">System Glossary</h1>
                                <p className="text-xs text-white/40">Reference → Vocabulary</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        The <span className="text-emerald-400">Lexicon</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        Definitive encyclopedia of the terminology used within the Cyborg Conductor ecosystem.
                        Spans Psychological Theory, Machine Learning, and Music Theory domains.
                    </p>
                </div>

                <div className="space-y-6">
                    <Term
                        term="DPO (Direct Preference Optimization)"
                        definition="A reinforcement learning technique used to fine-tune the Planner model. Unlike PPO (Proximal Policy Optimization), DPO does not require a separate reward model training loop. It optimizes the policy directly based on a dataset of 'chosen' vs 'rejected' profile-to-skeleton pairings."
                        tags={['AI', 'Training']}
                    />
                    <Term
                        term="Semantic Transduction"
                        definition="The process of converting a quantitative psychometric value (e.g., Trauma = 0.8) into a qualitative semantic instruction (e.g., 'Melancholic'). This layer acts as the bridge between the raw numerical profile and the natural language prompts required by AudioLDM."
                        tags={['Architecture', 'Theory']}
                    />
                    <Term
                        term="Logic Gate Approximation"
                        definition="A simplified implementation of the McKenney-Lacan Calculus used in the v2 Inference Engine. Instead of continuous functions, it uses threshold-based logic (e.g., if x > 0.6) to determine musical characteristics for real-time performance."
                        tags={['Implementation', 'Legacy']}
                    />
                    <Term
                        term="RSI (Real, Symbolic, Imaginary)"
                        definition="The Lacanian triad used to model the user's psyche. 'The Real' represents unprocessable trauma (chaos/noise). 'The Symbolic' represents language and law (structure/melody). 'The Imaginary' represents the ego's self-image (harmony/coherence). The system balances these three forces."
                        tags={['Psychology', 'Theory']}
                    />
                    <Term
                        term="AudioLDM (Latent Diffusion)"
                        definition="A generative AI model that creates audio by diffusing noise in a latent space, conditioned on text prompts and CLAP audio embeddings. Selected for v2 production due to its MPS (Apple Silicon) compatibility, replacing MusicGen."
                        tags={['AI', 'Model']}
                    />
                    <Term
                        term="Latent Audio"
                        definition="A compressed representation of audio waveform data. AudioLDM operates in this 'latent space' (1/64th the size of raw audio) to enable efficient computation before decoding back to a .wav file via a VAE (Variational Auto-Encoder)."
                        tags={['AI', 'Physics']}
                    />
                    <Term
                        term="Object petit a"
                        definition="In Lacanian psychoanalysis, the 'unattainable object of desire'. In the Music Conductor, this is mathematically modeled as a 'missing fundamental' or a resolved cadence that is perpetually delayed, driving the 'Desire Loop' of the composition."
                        tags={['Theory', 'Music']}
                    />
                    <Term
                        term="OctupleMIDI"
                        definition="A tokenization strategy (Protocol 02) that interleaves Bar, Position, Pitch, Duration, Velocity, TimeSignature, Tempo, and Chord tokens. This dense representation allows the Transformer to learn complex musical dependencies more effectively than standard MIDI serialization."
                        tags={['Data', 'Music']}
                    />
                </div>
            </main>
        </div>
    );
}
