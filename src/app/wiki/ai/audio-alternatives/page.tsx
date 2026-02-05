'use client';

import React from 'react';
import Link from 'next/link';
import {
    Music, Zap, AlertTriangle, CheckCircle, XCircle,
    TrendingUp, Shield, Target, Lightbulb, ExternalLink,
    Mic, Volume2, Waves, Database, Sparkles
} from 'lucide-react';

/**
 * Wiki Page: AI Audio Generation Alternatives
 * 
 * Comprehensive SWOT analysis of AI audio generation platforms
 * with APA-style citations and integration recommendations.
 * 
 * @updated 2026-02-05 08:04 NZDT
 * @references See citations at bottom of page
 */

interface SwotAnalysis {
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
    threats: string[];
}

interface Platform {
    name: string;
    description: string;
    apiAvailable: boolean | 'unofficial' | 'beta';
    selfHostable: boolean;
    vocals: boolean;
    psychometricSupport: 'native' | 'via-prompt' | 'none';
    pricing: string;
    swot: SwotAnalysis;
    useCase: string;
    citation: string;
}

const PLATFORMS: Platform[] = [
    {
        name: 'ACE-Step',
        description: 'Diffusion-based music generation model optimized for MPS/CUDA. Current production system for MPN Conductor.',
        apiAvailable: true,
        selfHostable: true,
        vocals: false,
        psychometricSupport: 'via-prompt',
        pricing: 'Open source (self-hosted)',
        swot: {
            strengths: [
                'Full local control and data privacy',
                'No API costs or rate limits',
                'Customizable inference parameters',
                'Excellent MPS (Apple Silicon) support'
            ],
            weaknesses: [
                'Requires GPU resources (12GB+ RAM)',
                'Model loading latency (60-180s cold start)',
                'Instrumental only, no vocals',
                'Limited community support'
            ],
            opportunities: [
                'Fine-tuning on psychometric-labeled data',
                'Integration with DISC/OCEAN mapping',
                'Custom checkpoint training',
                'Batch generation for library building'
            ],
            threats: [
                'Rapid advancement of cloud APIs',
                'Hardware requirements may limit adoption',
                'Dependency on upstream model updates'
            ]
        },
        useCase: 'Primary production engine for psychometric-to-music transformation',
        citation: 'ACE-Step. (2025). ACE-Step: A step towards controlled generation of music. GitHub. https://github.com/ace-step/ACE-Step'
    },
    {
        name: 'Suno AI (v3/v4)',
        description: 'Commercial AI music platform generating full songs with vocals, lyrics, and instrumentals from text prompts.',
        apiAvailable: 'unofficial',
        selfHostable: false,
        vocals: true,
        psychometricSupport: 'via-prompt',
        pricing: 'Credit-based; unofficial APIs vary',
        swot: {
            strengths: [
                'Full songs with vocals and lyrics (2-8 min)',
                'High production quality',
                'Wide genre coverage',
                'Smart prompt system for style control'
            ],
            weaknesses: [
                'No official public API',
                'Third-party APIs lack stability guarantees',
                'Limited fine-grained control',
                'Commercial terms unclear for API usage'
            ],
            opportunities: [
                'Official API may launch in future',
                'Lyric generation for narrative music',
                'Character voice consistency for storytelling'
            ],
            threats: [
                'Unofficial API shutdown risk',
                'Terms of service violations',
                'Unpredictable pricing changes'
            ]
        },
        useCase: 'Full vocal song generation when character voices are needed',
        citation: 'Suno AI. (2024). Introducing Suno v3. Suno Blog. https://suno.com/blog/v3'
    },
    {
        name: 'Stable Audio Open',
        description: 'Open-source audio generation model from Stability AI, supporting text-to-audio with extensive customization.',
        apiAvailable: true,
        selfHostable: true,
        vocals: false,
        psychometricSupport: 'via-prompt',
        pricing: 'Open source (Apache 2.0)',
        swot: {
            strengths: [
                'Fully open source with permissive license',
                'Self-hostable with full control',
                'High-quality 44.1kHz stereo output',
                'Active research community'
            ],
            weaknesses: [
                'Requires significant GPU resources',
                'No native emotional/psychometric parameters',
                'Shorter clips than commercial alternatives'
            ],
            opportunities: [
                'Fine-tuning for psychometric mapping',
                'Integration as ACE-Step backup',
                'Community model improvements'
            ],
            threats: [
                'Stability AI financial uncertainty',
                'Rapid model obsolescence'
            ]
        },
        useCase: 'Secondary/fallback generation engine with open-source flexibility',
        citation: 'Stability AI. (2024). Stable Audio Open. https://stability.ai/stable-audio'
    },
    {
        name: 'Udio',
        description: 'High-fidelity AI music generation platform with exceptional prompt adherence and genre accuracy.',
        apiAvailable: 'beta',
        selfHostable: false,
        vocals: true,
        psychometricSupport: 'via-prompt',
        pricing: 'Beta access; paid tiers planned',
        swot: {
            strengths: [
                'Exceptional audio quality',
                'Strong prompt adherence',
                'Full vocal and instrumental capability',
                'Advanced genre mixing'
            ],
            weaknesses: [
                'Private beta, limited access',
                'No public API currently',
                'Cloud-only, no self-hosting'
            ],
            opportunities: [
                'API access when publicly launched',
                'Premium quality output for featured content'
            ],
            threats: [
                'Uncertain timeline for API release',
                'Potential high pricing'
            ]
        },
        useCase: 'Premium quality output when API becomes available',
        citation: 'Evolink AI. (2025). Suno API review: Complete guide to AI music generation. https://evolink.ai/blog/suno-api-review'
    },
    {
        name: 'Mubert',
        description: 'Real-time generative music platform with public API, optimized for loopable background audio.',
        apiAvailable: true,
        selfHostable: false,
        vocals: false,
        psychometricSupport: 'via-prompt',
        pricing: 'Paid plans for commercial use',
        swot: {
            strengths: [
                'Public API with good documentation',
                'Real-time streaming capability',
                'Loopable, seamless audio',
                'Mood/genre-based generation'
            ],
            weaknesses: [
                'Background music focus, not full compositions',
                'Limited creative control',
                'Subscription required for commercial use'
            ],
            opportunities: [
                'Ambient textures for scene underscoring',
                'Continuous playback for extended sessions',
                'Integration for background music layer'
            ],
            threats: [
                'Not suitable for primary music generation',
                'Quality may not match production needs'
            ]
        },
        useCase: 'Ambient background textures and loopable environmental audio',
        citation: 'Mubert. (2025). Mubert vs Suno: Which AI music generator is better in 2026. https://mubert.com/blog'
    },
    {
        name: 'AIVA',
        description: 'AI composer specializing in orchestral and classical music with MIDI output and high customization.',
        apiAvailable: true,
        selfHostable: false,
        vocals: false,
        psychometricSupport: 'native',
        pricing: 'Pro plan required for API',
        swot: {
            strengths: [
                'Native emotional presets and control',
                'High-quality orchestral compositions',
                'MIDI export for post-processing',
                'API on Pro plan'
            ],
            weaknesses: [
                'Orchestral/classical focus limits genre range',
                'Pro subscription required for API',
                'Less suitable for contemporary genres'
            ],
            opportunities: [
                'Orchestral scoring for dramatic scenes',
                'MIDI integration with Tone.js',
                'Emotional mapping aligns with psychometrics'
            ],
            threats: [
                'Niche positioning in broader market',
                'Pricing may not scale for high volume'
            ]
        },
        useCase: 'Orchestral and classical compositions with native emotional control',
        citation: 'Wondera AI. (2025). The best AI music API. https://wondera.ai/tools/en/the-best-ai-music-api'
    },
    {
        name: 'ElevenLabs',
        description: 'Industry-leading voice synthesis platform with voice cloning, emotional control, and sound effects generation.',
        apiAvailable: true,
        selfHostable: false,
        vocals: true,
        psychometricSupport: 'native',
        pricing: 'Tiered (Free to Enterprise)',
        swot: {
            strengths: [
                'Best-in-class voice quality',
                'Voice cloning from 20-second samples',
                'Emotional tone control (13 emotions)',
                'Sound effects generation API'
            ],
            weaknesses: [
                'Voice/SFX only, not music generation',
                'Credit-based pricing can be costly',
                'Cloud-only processing'
            ],
            opportunities: [
                'Custom character voices for theatrical pieces',
                'Sound effect library building',
                'Narrator voices for guided experiences',
                'Emotional speech aligned with psychometrics'
            ],
            threats: [
                'Not a replacement for music generation',
                'Usage costs at scale'
            ]
        },
        useCase: 'Custom voice generation, sound effects, narration for enhanced audio experiences',
        citation: 'ElevenLabs. (2025). AI Voice Generator. https://elevenlabs.io'
    },
    {
        name: 'MusicGen (Meta)',
        description: 'Open-source text-to-music model from Meta AI, foundational research model with self-hosting capability.',
        apiAvailable: false,
        selfHostable: true,
        vocals: false,
        psychometricSupport: 'via-prompt',
        pricing: 'Open source (Apache 2.0)',
        swot: {
            strengths: [
                'Fully open source with research support',
                'Self-hostable with Python/PyTorch',
                'Melody conditioning capability',
                'Academic credibility'
            ],
            weaknesses: [
                'Shorter clips (30s typical)',
                'Limited production readiness',
                'Dependency issues on Apple Silicon',
                'Superseded by newer models'
            ],
            opportunities: [
                'Research baseline for comparisons',
                'Fine-tuning experiments'
            ],
            threats: [
                'Becoming outdated',
                'Community moving to newer alternatives'
            ]
        },
        useCase: 'Research reference and baseline comparisons (deprecated for production)',
        citation: 'Meta AI. (2023). MusicGen: Simple and controllable music generation. arXiv:2306.05284.'
    }
];

const CREATIVE_ENHANCEMENTS = [
    {
        title: 'ElevenLabs Voice Library',
        description: 'Generate custom character voices and narrator styles, store with psychometric tags for consistent theatrical experiences.',
        icon: Mic,
        implementation: 'Use ElevenLabs API to create voices → Store to sound_library with DISC/OCEAN mapping → Reuse across productions'
    },
    {
        title: 'Layered Audio Composition',
        description: 'Combine ACE-Step generated music with Mubert ambient textures and ElevenLabs narration for rich soundscapes.',
        icon: Waves,
        implementation: 'Generate base track (ACE-Step) → Add ambient layer (Mubert) → Mix with Web Audio API → Store composite'
    },
    {
        title: 'Psychometric SFX Mapping',
        description: 'Map sound effects to emotional states using DISC/OCEAN parameters for automatic scene scoring.',
        icon: Sparkles,
        implementation: 'Tag SFX library with mood/energy → Query by psychometric profile → Auto-suggest for scene types'
    },
    {
        title: 'Reproducible Generation Pipeline',
        description: 'Store generation prompts and parameters for exact reproduction and iterative refinement.',
        icon: Database,
        implementation: 'Save generation_prompt + generation_params to sound_library → Regenerate with modifications'
    }
];

function SwotCard({ platform }: { platform: Platform }) {
    return (
        <div className="border rounded-lg overflow-hidden mb-8">
            <div className="p-4 bg-gray-100 flex flex-wrap items-center gap-3">
                <Music className="w-6 h-6 text-purple-600" />
                <h3 className="text-xl font-bold">{platform.name}</h3>
                <span className={`px-2 py-0.5 rounded text-xs ${platform.apiAvailable === true ? 'bg-green-100 text-green-800' :
                        platform.apiAvailable === 'unofficial' ? 'bg-amber-100 text-amber-800' :
                            platform.apiAvailable === 'beta' ? 'bg-blue-100 text-blue-800' :
                                'bg-red-100 text-red-800'
                    }`}>
                    API: {platform.apiAvailable === true ? 'Available' :
                        platform.apiAvailable === 'unofficial' ? 'Unofficial' :
                            platform.apiAvailable === 'beta' ? 'Beta' : 'None'}
                </span>
                {platform.selfHostable && (
                    <span className="px-2 py-0.5 rounded text-xs bg-indigo-100 text-indigo-800">Self-Hostable</span>
                )}
                {platform.vocals && (
                    <span className="px-2 py-0.5 rounded text-xs bg-purple-100 text-purple-800">Vocals</span>
                )}
            </div>
            <div className="p-4">
                <p className="text-gray-600 mb-4">{platform.description}</p>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                    <div className="p-3 bg-green-50 rounded">
                        <div className="font-bold text-green-800 mb-2 flex items-center gap-1">
                            <TrendingUp className="w-4 h-4" /> Strengths
                        </div>
                        <ul className="space-y-1 text-green-700">
                            {platform.swot.strengths.map((s, i) => (
                                <li key={i}>• {s}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="p-3 bg-red-50 rounded">
                        <div className="font-bold text-red-800 mb-2 flex items-center gap-1">
                            <AlertTriangle className="w-4 h-4" /> Weaknesses
                        </div>
                        <ul className="space-y-1 text-red-700">
                            {platform.swot.weaknesses.map((w, i) => (
                                <li key={i}>• {w}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="p-3 bg-blue-50 rounded">
                        <div className="font-bold text-blue-800 mb-2 flex items-center gap-1">
                            <Lightbulb className="w-4 h-4" /> Opportunities
                        </div>
                        <ul className="space-y-1 text-blue-700">
                            {platform.swot.opportunities.map((o, i) => (
                                <li key={i}>• {o}</li>
                            ))}
                        </ul>
                    </div>
                    <div className="p-3 bg-amber-50 rounded">
                        <div className="font-bold text-amber-800 mb-2 flex items-center gap-1">
                            <Shield className="w-4 h-4" /> Threats
                        </div>
                        <ul className="space-y-1 text-amber-700">
                            {platform.swot.threats.map((t, i) => (
                                <li key={i}>• {t}</li>
                            ))}
                        </ul>
                    </div>
                </div>
                <div className="mt-4 p-3 bg-gray-50 rounded">
                    <span className="font-semibold">Recommended Use: </span>
                    <span className="text-gray-700">{platform.useCase}</span>
                </div>
            </div>
        </div>
    );
}

export default function AudioAlternativesPage() {
    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8 flex gap-2 text-sm">
                <Link href="/wiki" className="text-blue-600 hover:underline">Wiki</Link>
                <span>→</span>
                <Link href="/wiki/ai" className="text-blue-600 hover:underline">AI</Link>
                <span>→</span>
                <span className="text-gray-600">Audio Alternatives</span>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Volume2 className="w-10 h-10 text-purple-500" />
                AI Audio Generation Alternatives
            </h1>
            <p className="text-gray-600 mb-8">
                Comprehensive SWOT analysis of AI audio generation platforms for psychomusic applications.
                Evaluates API availability, self-hosting, psychometric integration, and creative enhancement potential.
            </p>

            {/* Quick Comparison */}
            <section className="mb-12 overflow-x-auto">
                <h2 className="text-2xl font-semibold mb-4">Platform Comparison Matrix</h2>
                <table className="w-full text-sm border border-gray-300">
                    <thead className="bg-purple-100">
                        <tr>
                            <th className="p-3 text-left">Platform</th>
                            <th className="p-3 text-center">API</th>
                            <th className="p-3 text-center">Self-Host</th>
                            <th className="p-3 text-center">Vocals</th>
                            <th className="p-3 text-center">Psychometric</th>
                            <th className="p-3 text-left">Pricing</th>
                        </tr>
                    </thead>
                    <tbody>
                        {PLATFORMS.map((p) => (
                            <tr key={p.name} className="border-b hover:bg-gray-50">
                                <td className="p-3 font-semibold">{p.name}</td>
                                <td className="p-3 text-center">
                                    {p.apiAvailable === true ? <CheckCircle className="w-4 h-4 text-green-500 inline" /> :
                                        p.apiAvailable === 'unofficial' ? <AlertTriangle className="w-4 h-4 text-amber-500 inline" /> :
                                            p.apiAvailable === 'beta' ? <Zap className="w-4 h-4 text-blue-500 inline" /> :
                                                <XCircle className="w-4 h-4 text-red-400 inline" />}
                                </td>
                                <td className="p-3 text-center">
                                    {p.selfHostable ? <CheckCircle className="w-4 h-4 text-green-500 inline" /> : <XCircle className="w-4 h-4 text-gray-300 inline" />}
                                </td>
                                <td className="p-3 text-center">
                                    {p.vocals ? <CheckCircle className="w-4 h-4 text-green-500 inline" /> : <XCircle className="w-4 h-4 text-gray-300 inline" />}
                                </td>
                                <td className="p-3 text-center text-xs">
                                    <span className={`px-2 py-0.5 rounded ${p.psychometricSupport === 'native' ? 'bg-green-100 text-green-800' :
                                            p.psychometricSupport === 'via-prompt' ? 'bg-blue-100 text-blue-800' :
                                                'bg-gray-100 text-gray-600'
                                        }`}>{p.psychometricSupport}</span>
                                </td>
                                <td className="p-3 text-xs">{p.pricing}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            {/* SWOT Analyses */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-6">Detailed SWOT Analyses</h2>
                {PLATFORMS.map((platform) => (
                    <SwotCard key={platform.name} platform={platform} />
                ))}
            </section>

            {/* Creative Enhancements */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-amber-500" />
                    Creative Enhancement Strategies
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                    {CREATIVE_ENHANCEMENTS.map((enh) => (
                        <div key={enh.title} className="p-4 border rounded-lg">
                            <div className="flex items-center gap-2 mb-2">
                                <enh.icon className="w-5 h-5 text-purple-600" />
                                <h3 className="font-bold">{enh.title}</h3>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{enh.description}</p>
                            <p className="text-xs bg-gray-100 p-2 rounded font-mono">{enh.implementation}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Sound Library Reference */}
            <section className="mb-12 p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
                    <Database className="w-5 h-5 text-indigo-600" />
                    Sound Library System
                </h2>
                <p className="text-sm text-indigo-800 mb-3">
                    All generated and curated audio assets are stored in the PostgreSQL <code>sound_library</code> table
                    with psychometric metadata, mood tags, and file references for reuse across productions.
                </p>
                <div className="text-sm font-mono bg-gray-900 text-green-400 p-3 rounded">
                    public/sounds/&#123;category&#125;/&#123;descriptor&#125;_&#123;variant&#125;.wav
                </div>
            </section>

            {/* References (APA Style) */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">References</h2>
                <div className="text-sm space-y-2 font-serif">
                    {PLATFORMS.map((p) => (
                        <p key={p.name} className="pl-8 -indent-8">{p.citation}</p>
                    ))}
                    <p className="pl-8 -indent-8">
                        WaveSpeed AI. (2025). Best AI music generators 2026. https://wavespeed.ai/blog/posts/best-ai-music-generators-2026
                    </p>
                    <p className="pl-8 -indent-8">
                        APIFrame. (2025). Best AI music model rankings. https://apiframe.ai/rankings/best-ai-music-model
                    </p>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-05 08:04 NZDT</p>
                <div className="flex gap-4 mt-2">
                    <Link href="/wiki/ai/audio-models" className="text-blue-600 hover:underline">← ACE-Step Production</Link>
                    <Link href="/wiki/ai" className="text-blue-600 hover:underline">AI Index →</Link>
                </div>
            </div>
        </div>
    );
}
