'use client';

import React from 'react';
import { PageHeader } from '@/components/branding/PageHeader';
import { OXOTLogo } from '@/components/branding/OXOTLogo';
import Link from 'next/link';
import { ArrowRight, Check, AlertCircle, Clock, Zap, Headphones, Play, Music } from 'lucide-react';
import { motion } from 'framer-motion';

export default function WizardQuickstartPage() {
    return (
        <main className="min-h-screen bg-gradient-to-b from-gray-950 via-black to-gray-950">
            {/* Header */}
            <section className="border-b border-white/10 px-6 py-12">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center gap-3 mb-6">
                        <OXOTLogo className="w-8 h-8" />
                        <span className="text-xs uppercase tracking-widest text-gold">Getting Started</span>
                    </div>
                    <PageHeader
                        title="Wizard Quickstart"
                        subtitle="Transform scripts into music in 5 minutes"
                        variant="section"
                        accent="gold"
                    />
                    <p className="text-gray-400 mt-4 max-w-2xl">
                        This guide walks you through the complete wizard flow from script validation to playback. You'll transform a dramatic dialogue into living orchestral music.
                    </p>
                </div>
            </section>

            {/* Requirements */}
            <section className="px-6 py-12 border-b border-white/10">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                        <Zap className="w-6 h-6 text-gold" />
                        Installation Requirements
                    </h2>
                    <div className="grid md:grid-cols-3 gap-4">
                        {[
                            {
                                title: 'Modern Browser',
                                desc: 'Chrome, Firefox, Safari, or Edge (2024+)',
                                icon: '🌐'
                            },
                            {
                                title: 'Speaker/Headphones',
                                desc: 'Audio playback (Test your sound)',
                                icon: '🔊'
                            },
                            {
                                title: 'Script File',
                                desc: '.txt with dialogue and speaker names',
                                icon: '📄'
                            }
                        ].map((req, idx) => (
                            <div key={idx} className="bg-gray-900/50 border border-white/10 rounded-lg p-4">
                                <div className="text-2xl mb-2">{req.icon}</div>
                                <h3 className="font-bold text-white mb-1">{req.title}</h3>
                                <p className="text-sm text-gray-400">{req.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* 5-Minute Quickstart */}
            <section className="px-6 py-12 border-b border-white/10">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center gap-3 mb-8">
                        <Clock className="w-6 h-6 text-gold" />
                        <h2 className="text-2xl font-bold text-white">5-Minute Quickstart</h2>
                    </div>

                    <div className="space-y-6">
                        {/* Step 1 */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            className="bg-gradient-to-r from-gold/10 to-transparent border border-gold/20 rounded-lg p-6"
                        >
                            <div className="flex items-start gap-4">
                                <div className="w-8 h-8 rounded-full bg-gold text-black font-bold flex items-center justify-center flex-shrink-0 mt-1">
                                    1
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-white mb-2">
                                        Navigate to the Wizard
                                    </h3>
                                    <p className="text-gray-300 mb-3">
                                        Go to <span className="font-mono text-gold">/mpn-lab/ab-test</span> and click the <span className="text-white font-semibold">"Upload Script"</span> button.
                                    </p>
                                    <div className="bg-black/50 border border-white/10 rounded p-3 text-sm font-mono text-green-400">
                                        → Opens the Validation step
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        {/* Step 2 */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.1 }}
                            className="bg-gradient-to-r from-blue-500/10 to-transparent border border-blue-500/20 rounded-lg p-6"
                        >
                            <div className="flex items-start gap-4">
                                <div className="w-8 h-8 rounded-full bg-blue-500 text-black font-bold flex items-center justify-center flex-shrink-0 mt-1">
                                    2
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-white mb-2">
                                        Upload Your Script
                                    </h3>
                                    <p className="text-gray-300 mb-3">
                                        Select a <span className="text-white font-semibold">.txt file</span> with dialogue. Format: speaker names followed by dialogue lines.
                                    </p>
                                    <div className="bg-black/50 border border-white/10 rounded p-3 text-sm font-mono mb-3">
                                        HAMLET: To be or not to be
                                        <br />
                                        OPHELIA: What troubles thee?
                                    </div>
                                    <p className="text-xs text-gray-400">
                                        The system validates speaker consistency and dialogue structure automatically.
                                    </p>
                                </div>
                            </div>
                        </motion.div>

                        {/* Step 3 */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.2 }}
                            className="bg-gradient-to-r from-purple-500/10 to-transparent border border-purple-500/20 rounded-lg p-6"
                        >
                            <div className="flex items-start gap-4">
                                <div className="w-8 h-8 rounded-full bg-purple-500 text-black font-bold flex items-center justify-center flex-shrink-0 mt-1">
                                    3
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-white mb-2">
                                        Select Musical Style
                                    </h3>
                                    <p className="text-gray-300 mb-3">
                                        Choose from <span className="text-white font-semibold">15 preset styles</span> (Orchestral, Jazz Noir, Chamber Death, etc.). The AI can recommend based on character psychology.
                                    </p>
                                    <div className="grid grid-cols-2 gap-2 text-sm">
                                        <div className="bg-black/50 border border-white/10 rounded p-2 text-gray-300">
                                            ✓ Orchestral
                                        </div>
                                        <div className="bg-black/50 border border-white/10 rounded p-2 text-gray-300">
                                            ✓ Jazz Noir
                                        </div>
                                        <div className="bg-black/50 border border-white/10 rounded p-2 text-gray-300">
                                            ✓ Avant Garde
                                        </div>
                                        <div className="bg-black/50 border border-white/10 rounded p-2 text-gray-300">
                                            ✓ Baroque
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>

                        {/* Step 4 */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.3 }}
                            className="bg-gradient-to-r from-green-500/10 to-transparent border border-green-500/20 rounded-lg p-6"
                        >
                            <div className="flex items-start gap-4">
                                <div className="w-8 h-8 rounded-full bg-green-500 text-black font-bold flex items-center justify-center flex-shrink-0 mt-1">
                                    4
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-white mb-2">
                                        Configure Instruments & Parameters
                                    </h3>
                                    <p className="text-gray-300 mb-3">
                                        Assign instruments to characters and adjust musical parameters:
                                    </p>
                                    <ul className="space-y-2 text-sm text-gray-300 mb-3">
                                        <li className="flex items-center gap-2">
                                            <Check className="w-4 h-4 text-green-400" />
                                            Tempo (40–200 BPM)
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-4 h-4 text-green-400" />
                                            Key (C Major, G Minor, etc.)
                                        </li>
                                        <li className="flex items-center gap-2">
                                            <Check className="w-4 h-4 text-green-400" />
                                            Psychometric profiles (Aggression, Vulnerability, Intelligence, Dominance)
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </motion.div>

                        {/* Step 5 */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: 0.4 }}
                            className="bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/20 rounded-lg p-6"
                        >
                            <div className="flex items-start gap-4">
                                <div className="w-8 h-8 rounded-full bg-amber-500 text-black font-bold flex items-center justify-center flex-shrink-0 mt-1">
                                    5
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-lg font-bold text-white mb-2">
                                        Test Space Bar Playback
                                    </h3>
                                    <p className="text-gray-300 mb-3">
                                        The wizard generates your score and opens the playback interface. Press the <span className="text-white font-semibold">spacebar</span> to play!
                                    </p>
                                    <div className="bg-black/50 border border-white/10 rounded p-3 text-sm">
                                        <p className="text-gray-300 mb-2">Control Keys:</p>
                                        <div className="space-y-1 font-mono text-green-400 text-xs">
                                            <div>Space → Play/Pause</div>
                                            <div>← → → Seek backwards/forwards by 1 bar</div>
                                            <div>Home → Return to start</div>
                                            <div>+ / − → Adjust tempo</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Common First-Time Issues */}
            <section className="px-6 py-12 border-b border-white/10">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-8 flex items-center gap-3">
                        <AlertCircle className="w-6 h-6 text-amber-500" />
                        Common First-Time Issues & Solutions
                    </h2>

                    <div className="space-y-4">
                        {[
                            {
                                issue: 'No audio when pressing space bar',
                                solution: 'Click the speaker icon in the control bar to enable audio. Browser requires explicit user interaction before playing sound.',
                                hint: 'Audio may take 2-3 seconds to initialize on first use'
                            },
                            {
                                issue: 'Score not displaying or looks blank',
                                solution: 'Wait 5-10 seconds for generation to complete. Check browser console (F12) for any error messages. Try refreshing the page.',
                                hint: 'Complex scores with many characters may take longer to render'
                            },
                            {
                                issue: 'Script validation fails with "duplicate speaker" error',
                                solution: 'Ensure each speaker name is consistent throughout the file. "Hamlet" and "HAMLET" are treated as different speakers.',
                                hint: 'Proofread speaker names carefully, especially capitalization'
                            },
                            {
                                issue: 'Keyboard shortcuts not responding (spacebar, arrows)',
                                solution: 'Click inside the score area to ensure the page has focus. If using a browser extension, disable it temporarily.',
                                hint: 'Some browser extensions intercept keyboard events'
                            },
                            {
                                issue: 'Generation takes too long or times out',
                                solution: 'Reduce script length to 5-10 dialogue lines for testing. Large scripts with 20+ characters take longer to generate.',
                                hint: 'AI model generation scales with script complexity'
                            }
                        ].map((item, idx) => (
                            <div key={idx} className="bg-gray-900/50 border border-amber-500/20 rounded-lg p-4">
                                <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                                    <span className="w-5 h-5 rounded-full bg-amber-500 text-black text-xs flex items-center justify-center font-bold">
                                        ?
                                    </span>
                                    {item.issue}
                                </h4>
                                <p className="text-gray-300 text-sm mb-2">{item.solution}</p>
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                    <span>💡</span>
                                    {item.hint}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Testing the Playback */}
            <section className="px-6 py-12 border-b border-white/10">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                        <Headphones className="w-6 h-6 text-green-400" />
                        Testing Space Bar Playback
                    </h2>

                    <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-6">
                        <h3 className="font-bold text-white mb-4">Quick Playback Test</h3>
                        <ol className="space-y-3 text-gray-300">
                            <li className="flex gap-3">
                                <span className="font-bold text-green-400">1.</span>
                                <span>Once the score loads, you should see a multi-stave display with musical notation</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-green-400">2.</span>
                                <span>Check the volume control in the upper right – enable audio if it's off</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-green-400">3.</span>
                                <span>Press the <span className="font-mono text-white">spacebar</span> – you should see the play button change to a pause icon</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-green-400">4.</span>
                                <span>Listen for orchestral music playing through your speakers/headphones</span>
                            </li>
                            <li className="flex gap-3">
                                <span className="font-bold text-green-400">5.</span>
                                <span>Press spacebar again to pause. The playhead should stay at the current position</span>
                            </li>
                        </ol>

                        <div className="mt-6 p-4 bg-black/50 border border-green-500/20 rounded">
                            <p className="text-sm text-gray-400 mb-2">Expected behavior:</p>
                            <ul className="text-sm space-y-1 text-green-400 font-mono">
                                <li>✓ Musical notation displays with clear staves</li>
                                <li>✓ Playback controls are visible and responsive</li>
                                <li>✓ Audio plays without stuttering or distortion</li>
                                <li>✓ Tempo and volume controls work smoothly</li>
                                <li>✓ Keyboard shortcuts respond without delay</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* Next Steps */}
            <section className="px-6 py-12">
                <div className="max-w-4xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-8">Next Steps & Resources</h2>

                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                        <Link
                            href="/wiki/getting-started/keyboard-shortcuts"
                            className="bg-gray-900/50 border border-gold/20 rounded-lg p-6 hover:border-gold/50 transition-colors group"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <h3 className="font-bold text-white mb-2 group-hover:text-gold transition-colors">
                                        Complete Keyboard Shortcut Reference
                                    </h3>
                                    <p className="text-sm text-gray-400">
                                        Master all keyboard controls including navigation, playback, and advanced shortcuts
                                    </p>
                                </div>
                                <ArrowRight className="w-4 h-4 text-gold opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        </Link>

                        <Link
                            href="/wiki/tutorials/create-first-score"
                            className="bg-gray-900/50 border border-gold/20 rounded-lg p-6 hover:border-gold/50 transition-colors group"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <h3 className="font-bold text-white mb-2 group-hover:text-gold transition-colors">
                                        Create Your First Score
                                    </h3>
                                    <p className="text-sm text-gray-400">
                                        Step-by-step tutorial walking through a complete example from script to playback
                                    </p>
                                </div>
                                <ArrowRight className="w-4 h-4 text-gold opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        </Link>
                    </div>

                    <div className="bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-lg p-6">
                        <h3 className="font-bold text-white mb-4">Learn the Framework</h3>
                        <p className="text-gray-300 mb-4">
                            The wizard uses advanced music theory and psychology to generate scores:
                        </p>
                        <ul className="space-y-2 text-sm">
                            <li className="flex gap-2">
                                <span className="text-gold">•</span>
                                <span className="text-gray-300">
                                    <span className="text-white">DISC Psychometrics</span> – Maps character personality to musical voice
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-gold">•</span>
                                <span className="text-gray-300">
                                    <span className="text-white">Dark Triad Analysis</span> – Detects psychological traits (Machiavellianism, Narcissism, Psychopathy)
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-gold">•</span>
                                <span className="text-gray-300">
                                    <span className="text-white">Lacanian Registers</span> – Real (physics), Symbolic (language), Imaginary (perception)
                                </span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-gold">•</span>
                                <span className="text-gray-300">
                                    <span className="text-white">Leitmotif Generation</span> – Creates unique musical themes for each character
                                </span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <section className="border-t border-white/10 px-6 py-8 bg-gray-900/30">
                <div className="max-w-4xl mx-auto">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-400">
                        <span>Questions? Check the troubleshooting guides or contact support</span>
                        <Link href="/mpn-reference" className="text-gold hover:text-yellow-300 transition-colors">
                            View Complete Reference →
                        </Link>
                    </div>
                </div>
            </section>
        </main>
    );
}
