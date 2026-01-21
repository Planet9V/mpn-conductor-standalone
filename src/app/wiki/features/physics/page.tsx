'use client';

import Link from 'next/link';
import { ArrowLeft, Activity, Zap, Cpu } from 'lucide-react';
import { WikiCallout } from '@/components/wiki/WikiCallout';

export default function PhysicsPage() {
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
                        <h1 className="text-lg font-bold">Psychometric Physics (v2)</h1>
                    </div>
                    <div className="text-xs text-white/40">
                        Updated: 2026-01-20
                    </div>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4 text-pink-400">
                        The Physics of <span className="text-white">Desire</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        The Cyborg Conductor mimics human emotion using a Control Theory framework.
                        We model the psyche not as a static state, but as a dynamic system seeking equilibrium.
                    </p>
                </div>

                {/* Core Equation: Trauma */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white">1. The Trauma Function ($\tau$)</h3>
                    <p className="text-white/70 mb-4">
                        Trauma is modeled as an asymptotic barrier. As trauma approaches 1.0, the "emotional mass" of the system becomes infinite,
                        requiring infinite energy (musical complexity) to shift the mood.
                    </p>

                    <WikiCallout type="math" title="Hyperbolic Trauma Mapping">
                        The mood function $\mu(\tau)$ is defined as a hyperbolic singularity:
                        <br /><br />
                        <code className="text-pink-300 text-lg">
                            {`$$\\mu(\\tau) = \\lim_{\\tau \\to 1} \\frac{-1}{1 - \\tau}$$`}
                        </code>
                        <br /><br />
                        This ensures that high-trauma states result in "Heavy" musical textures (Dark Ambient, Drone).
                    </WikiCallout>

                    <WikiCallout type="citation" title="Code Reference">
                        See <code>ml/psychoscore_v2/models/advanced_extensions.py</code> Line 45: `calculate_trauma_coefficient`.
                    </WikiCallout>
                </section>

                {/* Core Equation: Entropy */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white">2. Shannon Entropy ($H$)</h3>
                    <p className="text-white/70 mb-4">
                        We use Shannon Entropy to measure the "predictability" of the generated music.
                        High trauma often correlates with high entropy (chaos) or extremely low entropy (catatonia).
                    </p>

                    <WikiCallout type="math" title="Information Density">
                        <code className="text-emerald-300 text-lg">
                            {`$$H(X) = -\\sum_{i=1}^n p(x_i) \\log p(x_i)$$`}
                        </code>
                    </WikiCallout>

                    <WikiCallout type="tip" title="Production Note">
                        In v2, Entropy is mapped directly to the "Guidance Scale" of the Diffusion Model.
                        Higher Entropy = Lower Guidance (More Hallucination).
                    </WikiCallout>
                </section>

                {/* Stability Analysis */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-4 text-white">3. Lyapunov Stability</h3>

                    <WikiCallout type="critical" title="System Warning">
                        The v1 system was prone to "Feedback Loops" where generated sad music made the system sadder.
                        v2 implements a <strong>Lyapunov Controller</strong> to dampen this positive feedback.
                    </WikiCallout>

                    <div className="p-6 rounded-xl border border-white/10 bg-white/5 space-y-4">
                        <div className="flex items-start gap-4">
                            <Activity className="w-6 h-6 text-purple-400 mt-1" />
                            <div>
                                <h4 className="font-bold text-white mb-1">Damping Factor ($\zeta$)</h4>
                                <p className="text-sm text-white/60">
                                    We inject a "Damping Factor" into the Recurrent Neural Network (RNN) state.
                                    If $\Delta\tau &gt; 0.3$ per frame, $\zeta$ forces a decay toward the baseline.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

            </main>
        </div>
    );
}
