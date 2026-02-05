'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/branding/PageHeader';
import { OXOTLogo } from '@/components/branding/OXOTLogo';
import Link from 'next/link';
import { ArrowRight, Check, AlertCircle, BookOpen, Volume2, Play, Music, Settings, Eye, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

export default function CreateFirstScorePage() {
    const [expandedStep, setExpandedStep] = useState<number | null>(0);

    const toggleStep = (idx: number) => {
        setExpandedStep(expandedStep === idx ? null : idx);
    };

    const tutorialSteps = [
        {
            num: 1,
            title: 'Navigate to the Wizard Interface',
            subtitle: 'Finding the MPN Lab',
            duration: '30 seconds',
            instructions: [
                'Go to the Music Conductor home page',
                'Click the dashboard or navigation menu',
                'Select "MPN Lab" from the available options',
                'Look for the "Upload Script" or "Start Wizard" button',
                'The interface should display the script validation panel'
            ],
            screenshot: 'Step 1: Navigate to MPN Lab',
            expectedResult: 'You should see a file upload dialog with instructions. The page title reads "MPN Lab - Processing Wizard".'
        },
        {
            num: 2,
            title: 'Prepare & Upload Your Script',
            subtitle: 'Using Hamlet Act 1, Scene 5 (Example)',
            duration: '1 minute',
            instructions: [
                'Create a new .txt file on your computer',
                'Copy this example script (or use your own dialogue):',
                'HAMLET: To be, or not to be, that is the question',
                'OPHELIA: My lord, what troubles you?',
                'HAMLET: I am but mad north-north-west',
                'OPHELIA: Are you certain?',
                'Save the file as "hamlet_example.txt"',
                'Return to the wizard and click "Choose File"',
                'Select your .txt file and click "Upload"',
                'The system validates speaker names and dialogue structure'
            ],
            screenshot: 'Step 2: Upload Script',
            expectedResult: 'The validation panel shows "✓ Script Valid". Character names appear: Hamlet, Ophelia. You can proceed to Step 3.'
        },
        {
            num: 3,
            title: 'Select Musical Style',
            subtitle: 'Choose Your Musical Foundation',
            duration: '1 minute',
            instructions: [
                'The style selector displays 15 preset options',
                'Each style has a name, description, and audio preview button',
                'For this Hamlet example, try "Baroque" (philosophical, intricate)',
                'Read the style description: "Classical counterpoint with intricate voice leading"',
                'Click the play icon to preview a short sample of that style',
                'Once selected, the style highlights in gold',
                'Click "Continue" to move to Step 4'
            ],
            screenshot: 'Step 3: Style Selection',
            tips: [
                'Darker characters (Hamlet, Claudius) → Baroque, Avant Garde, or Wagnerian',
                'Vulnerable characters (Ophelia) → Chamber Death or Impressionist',
                'Balanced drama → Orchestral (safe default)'
            ],
            expectedResult: 'Baroque style is selected and highlighted. The preview plays for 5 seconds. You can see the style characteristics displayed.'
        },
        {
            num: 4,
            title: 'Configure Characters & Instruments',
            subtitle: 'Map Personalities to Musical Voices',
            duration: '2–3 minutes',
            instructions: [
                'Each character from your script appears as a configuration card',
                'For HAMLET:',
                '  - Assign instrument: "Strings" (introspective, philosophical)',
                '  - Voice profile: Select from available ElevenLabs voices',
                '  - Psychometrics: Set Aggression 60%, Vulnerability 40%, Intelligence 80%, Dominance 70%',
                'For OPHELIA:',
                '  - Assign instrument: "Flute" (ethereal, delicate)',
                '  - Voice profile: Choose a lighter, higher voice',
                '  - Psychometrics: Set Aggression 20%, Vulnerability 80%, Intelligence 60%, Dominance 30%',
                'Click voice preview button to hear each voice option',
                'Adjust sliders to fine-tune character psychology',
                'Click "Continue" when satisfied'
            ],
            screenshot: 'Step 4: Character Configuration',
            tips: [
                'Aggression → Higher instrument pitch and dynamic intensity',
                'Vulnerability → Softer timbre and legato articulation',
                'Intelligence → More complex harmonic movements',
                'Dominance → Louder dynamics and longer note durations'
            ],
            expectedResult: 'Two character cards are configured. Each shows selected instrument, voice, and psychometric values. Previews play when buttons are clicked.'
        },
        {
            num: 5,
            title: 'Adjust Musical Parameters',
            subtitle: 'Fine-Tune Tempo, Key, & Dynamics',
            duration: '1–2 minutes',
            instructions: [
                'The parameters editor organizes controls by category',
                'Global Controls (top):',
                '  - Key: Select "D Minor" (philosophical, contemplative)',
                '  - Tempo: Set to 80 BPM (moderate, thoughtful pace)',
                'Harmony Section:',
                '  - Mode: "Dorian" (creates minor tonality with raised 6th)',
                '  - Chord progression type: "Chromatic" (adds tension)',
                'Dynamics Section:',
                '  - Default dynamic: "mp" (mezzo-piano, soft)',
                '  - Dynamic range: "Wide" (expressive variation)',
                'Texture Section:',
                '  - Polyphony: "4-voice" (classic quartet arrangement)',
                '  - Voicing density: "Rich" (full, complex textures)',
                'You can see preset buttons for common configurations (Calm, Tense, Dramatic)',
                'Click "Continue" to proceed to generation'
            ],
            screenshot: 'Step 5: Musical Parameters',
            tips: [
                'D Minor is Romantic era standard for introspection (Beethoven, Mozart used this key)',
                'Dorian mode adds mystery and slight darkness',
                'Slower tempos (60–90 BPM) work well for philosophical dialogue'
            ],
            expectedResult: 'All parameter fields show your selections. The "Music Parameters" section displays Key=D Minor, Tempo=80 BPM, Mode=Dorian, etc.'
        },
        {
            num: 6,
            title: 'Generation Preview',
            subtitle: 'Watch the System Compose Music',
            duration: '3–10 seconds (depends on complexity)',
            instructions: [
                'After clicking "Continue" from Step 5, the wizard initiates score generation',
                'The loading indicator shows "Generating musical score..."',
                'Behind the scenes, the PSYCHOSCORE v2 system is:',
                '  - Analyzing character psychometrics',
                '  - Generating melodic lines per character using trauma/entropy parameters',
                '  - Orchestrating harmony based on selected style',
                '  - Creating leitmotifs (signature themes) for each character',
                'Wait for the score to render. VexFlow displays the musical notation:',
                '  - Multiple staves (one per character/instrument)',
                '  - Time signature: 4/4 (standard)',
                '  - Clef symbols matching each instrument',
                '  - Notes arranged across measures',
                'You can view three modes:',
                '  - Score View: Traditional musical notation',
                '  - Graph View: Network of character relationships',
                '  - Meters View: Real-time psychometric graphs',
                'Select your preferred view and review the generated score',
                'Click "Continue" to proceed to playback'
            ],
            screenshot: 'Step 6: Generated Score',
            tips: [
                'The score typically shows 4 measures (4 bars) for quick preview',
                'Each measure represents one dialogue line or emotional beat',
                'Red notes indicate high-trauma moments; green indicates stability'
            ],
            expectedResult: 'A musical score displays with multiple staves. Hamlet\'s line shows flowing strings with wider intervals. Ophelia\'s line shows lighter flute writing. You can click between view modes to see different perspectives.'
        },
        {
            num: 7,
            title: 'Test Space Bar Playback',
            subtitle: 'Hear Your Generated Score',
            duration: '1–2 minutes',
            instructions: [
                'The playback controller appears below the score',
                'You see control buttons: Play, Pause, Rewind, Forward, Tempo control, Volume slider',
                'Enable audio first:',
                '  - Click the speaker icon in the control panel',
                '  - You should see it change from gray to green with an "Audio ON" indicator',
                '  - A loading message may appear: "Loading Samples..." (takes 2–3 seconds)',
                'Press the SPACEBAR on your keyboard to start playback',
                'Expected audio behavior:',
                '  - You hear the orchestral arrangement of your script',
                '  - Strings for Hamlet play first, followed by flute for Ophelia',
                '  - The tempo matches your 80 BPM setting',
                '  - Dynamics build and release naturally',
                'The playhead visually moves across the score',
                'Try keyboard navigation:',
                '  - Press SPACEBAR again to pause',
                '  - Press LEFT ARROW to go back 1 bar',
                '  - Press RIGHT ARROW to go forward 1 bar',
                '  - Press + key to speed up (increase tempo)',
                '  - Press − key to slow down',
                'Adjust the volume slider while playing',
                'Press SPACEBAR to stop and exit playback'
            ],
            screenshot: 'Step 7: Playback Controls',
            troubleshoot: [
                'No sound? Click speaker icon again or refresh the page. Browser requires user interaction before audio.',
                'Score not displaying? Wait 5 seconds, then refresh. Complex scores take time to render.',
                'Keyboard controls not working? Click inside the score area to ensure focus.'
            ],
            expectedResult: 'You hear a complete 4-measure orchestral arrangement. Strings and flute parts interweave. Tempo is moderate and contemplative. Volume slider adjusts audio level smoothly. Pressing spacebar pauses and resumes playback.'
        },
        {
            num: 8,
            title: 'Export Your Score',
            subtitle: 'Save Your Composition',
            duration: '30 seconds',
            instructions: [
                'After playback testing, you have several export options:',
                'MIDI Export (Ctrl+E):',
                '  - Downloads a .mid file compatible with DAWs (Ableton, Logic, Reaper)',
                '  - Perfect for further editing in music software',
                'PDF Export (Ctrl+Shift+E):',
                '  - Generates printable sheet music',
                '  - Suitable for sharing with musicians',
                '  - Shows all notation details (clefs, time signatures, dynamics)',
                'Audio Export (Ctrl+Alt+E):',
                '  - Renders to MP3 using your current playback settings',
                '  - Takes 10–30 seconds depending on score length',
                'Link Share (Ctrl+L):',
                '  - Generates a shareable URL',
                '  - Others can view and play your score without uploading',
                'For this tutorial, click "Export MIDI" to download your score',
                'The file downloads as "hamlet_example_score.mid"'
            ],
            screenshot: 'Step 8: Export Options',
            tips: [
                'MIDI is universal – any DAW or notation software can open it',
                'PDF export is best for printing or sharing with orchestras',
                'Audio MP3 is ideal for sharing via email or social media'
            ],
            expectedResult: 'A .mid file downloads to your computer (usually in Downloads folder). You can open it in music software like Noteflight, Musescore, or your DAW.'
        }
    ];

    return (
        <main className="min-h-screen bg-gradient-to-b from-gray-950 via-black to-gray-950">
            {/* Header */}
            <section className="border-b border-white/10 px-6 py-12">
                <div className="max-w-5xl mx-auto">
                    <div className="flex items-center gap-3 mb-6">
                        <OXOTLogo className="w-8 h-8" />
                        <span className="text-xs uppercase tracking-widest text-gold">Tutorial</span>
                    </div>
                    <PageHeader
                        title="Create Your First Score"
                        subtitle="Step-by-step guide to transform dialogue into orchestral music"
                        variant="section"
                        accent="gold"
                    />
                    <p className="text-gray-400 mt-4 max-w-2xl">
                        This tutorial walks through creating a complete score using the Hamlet example. You'll upload a script, configure characters, adjust musical parameters, and generate playable music—all in about 10 minutes.
                    </p>
                </div>
            </section>

            {/* Timeline Overview */}
            <section className="px-6 py-12 border-b border-white/10 bg-gradient-to-r from-gold/5 to-transparent">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-lg font-bold text-white mb-6">Tutorial Roadmap</h2>
                    <div className="flex items-center justify-between gap-2 overflow-x-auto pb-2">
                        {tutorialSteps.map((step, idx) => (
                            <div key={idx} className="flex items-center gap-2 flex-shrink-0">
                                <button
                                    onClick={() => toggleStep(idx)}
                                    className="w-12 h-12 rounded-full bg-gray-900 border-2 border-white/20 hover:border-gold transition-colors flex items-center justify-center text-sm font-bold text-white hover:text-gold"
                                    title={step.title}
                                >
                                    {step.num}
                                </button>
                                {idx < tutorialSteps.length - 1 && (
                                    <div className="w-6 h-1 bg-gray-700 flex-shrink-0" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Detailed Steps */}
            <section className="px-6 py-12">
                <div className="max-w-5xl mx-auto space-y-4">
                    {tutorialSteps.map((step, idx) => (
                        <motion.div
                            key={idx}
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: true }}
                            className="bg-gray-900/50 border border-white/10 rounded-lg overflow-hidden"
                        >
                            {/* Step Header */}
                            <button
                                onClick={() => toggleStep(idx)}
                                className="w-full flex items-start justify-between p-6 hover:bg-gray-900/70 transition-colors"
                            >
                                <div className="flex items-start gap-4 text-left flex-1">
                                    <div className="w-10 h-10 rounded-full bg-gold text-black font-bold flex items-center justify-center flex-shrink-0 mt-1">
                                        {step.num}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white mb-1">{step.title}</h3>
                                        <p className="text-sm text-gray-400">{step.subtitle}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3 flex-shrink-0">
                                    <span className="text-xs text-gray-500 bg-black/50 px-3 py-1 rounded">
                                        {step.duration}
                                    </span>
                                    <ChevronDown
                                        className={`w-5 h-5 text-gray-400 transition-transform ${
                                            expandedStep === idx ? 'rotate-180' : ''
                                        }`}
                                    />
                                </div>
                            </button>

                            {/* Expanded Content */}
                            {expandedStep === idx && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                    className="px-6 pb-6 border-t border-white/10 bg-black/30"
                                >
                                    {/* Instructions */}
                                    <div className="mb-6">
                                        <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                                            <Music className="w-4 h-4 text-gold" />
                                            Instructions
                                        </h4>
                                        <ol className="space-y-2 text-sm text-gray-300">
                                            {step.instructions.map((instruction, instIdx) => (
                                                <li key={instIdx} className="flex gap-3">
                                                    <span className="text-gold font-bold flex-shrink-0">
                                                        {String(instIdx + 1).padStart(2, '0')}.
                                                    </span>
                                                    <span className="whitespace-pre-wrap">{instruction}</span>
                                                </li>
                                            ))}
                                        </ol>
                                    </div>

                                    {/* Tips */}
                                    {step.tips && (
                                        <div className="mb-6 bg-blue-500/10 border border-blue-500/20 rounded p-4">
                                            <h4 className="font-semibold text-blue-300 mb-2 text-sm">
                                                💡 Tips
                                            </h4>
                                            <ul className="space-y-1 text-xs text-gray-300">
                                                {step.tips.map((tip, tipIdx) => (
                                                    <li key={tipIdx} className="flex gap-2">
                                                        <span className="text-blue-400">→</span>
                                                        <span>{tip}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Troubleshooting */}
                                    {step.troubleshoot && (
                                        <div className="mb-6 bg-amber-500/10 border border-amber-500/20 rounded p-4">
                                            <h4 className="font-semibold text-amber-300 mb-2 text-sm flex items-center gap-2">
                                                <AlertCircle className="w-4 h-4" />
                                                Troubleshooting
                                            </h4>
                                            <ul className="space-y-1 text-xs text-gray-300">
                                                {step.troubleshoot.map((issue, issIdx) => (
                                                    <li key={issIdx} className="flex gap-2">
                                                        <span className="text-amber-400">•</span>
                                                        <span>{issue}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}

                                    {/* Expected Result */}
                                    <div className="bg-green-500/10 border border-green-500/20 rounded p-4">
                                        <h4 className="font-semibold text-green-300 mb-2 text-sm flex items-center gap-2">
                                            <Check className="w-4 h-4" />
                                            Expected Result
                                        </h4>
                                        <p className="text-xs text-gray-300">{step.expectedResult}</p>
                                    </div>
                                </motion.div>
                            )}
                        </motion.div>
                    ))}
                </div>
            </section>

            {/* Full Example Timeline */}
            <section className="px-6 py-12 border-t border-white/10 bg-gradient-to-r from-purple-500/5 to-pink-500/5">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-8">Complete Example Timeline</h2>

                    <div className="space-y-3">
                        {[
                            { time: '0:00', action: 'Start – Navigate to MPN Lab', icon: '🚀' },
                            { time: '0:30', action: 'Upload Hamlet script', icon: '📄' },
                            { time: '1:30', action: 'Select Baroque style', icon: '🎼' },
                            { time: '2:30', action: 'Configure Hamlet and Ophelia characters', icon: '🎭' },
                            { time: '4:30', action: 'Adjust musical parameters (tempo, key)', icon: '⚙️' },
                            { time: '5:30', action: 'Generate score (PSYCHOSCORE v2)', icon: '✨' },
                            { time: '6:00', action: 'Review generated score visualization', icon: '👀' },
                            { time: '7:00', action: 'Enable audio and test playback', icon: '🔊' },
                            { time: '8:00', action: 'Experiment with playback controls', icon: '▶️' },
                            { time: '9:00', action: 'Export as MIDI/PDF', icon: '💾' },
                            { time: '10:00', action: 'Complete! Share or edit further', icon: '🎉' }
                        ].map((item, idx) => (
                            <div key={idx} className="flex items-center gap-4 py-3 px-4 rounded-lg bg-gray-900/30 border border-white/5 hover:border-white/10 transition-colors">
                                <span className="text-2xl">{item.icon}</span>
                                <div className="flex-1">
                                    <span className="font-mono text-gold font-bold text-sm">{item.time}</span>
                                    <span className="text-gray-300 text-sm ml-4">{item.action}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                    <p className="text-sm text-gray-400 mt-8 text-center">
                        Total time: ~10 minutes for the complete flow. Actual time may vary based on generation complexity.
                    </p>
                </div>
            </section>

            {/* Sample Script Section */}
            <section className="px-6 py-12 border-t border-white/10">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
                        <BookOpen className="w-6 h-6 text-gold" />
                        Sample Script (Copy & Use)
                    </h2>

                    <div className="bg-gray-900/50 border border-white/10 rounded-lg p-6 mb-6">
                        <p className="text-xs text-gray-500 uppercase tracking-widest mb-4">
                            Hamlet Act 1, Scene 5 (Dialogue Format)
                        </p>
                        <div className="bg-black/50 border border-white/10 rounded p-4 font-mono text-sm text-green-400 space-y-2 mb-4 max-h-80 overflow-y-auto">
                            <div>HAMLET: To be, or not to be, that is the question</div>
                            <div>OPHELIA: My lord, what troubles you so greatly?</div>
                            <div>HAMLET: Whether 'tis nobler in the mind to suffer</div>
                            <div>OPHELIA: I fear for your sanity, noble prince</div>
                            <div>HAMLET: The slings and arrows of outrageous fortune</div>
                            <div>OPHELIA: Come, let us return to the castle</div>
                            <div>HAMLET: Or to take arms against a sea of troubles</div>
                            <div>OPHELIA: Speak not such dark words!</div>
                        </div>

                        <button
                            onClick={() => {
                                const text = `HAMLET: To be, or not to be, that is the question
OPHELIA: My lord, what troubles you so greatly?
HAMLET: Whether 'tis nobler in the mind to suffer
OPHELIA: I fear for your sanity, noble prince
HAMLET: The slings and arrows of outrageous fortune
OPHELIA: Come, let us return to the castle
HAMLET: Or to take arms against a sea of troubles
OPHELIA: Speak not such dark words!`;
                                navigator.clipboard.writeText(text);
                                alert('Script copied to clipboard!');
                            }}
                            className="bg-gold hover:bg-yellow-400 text-black font-bold px-4 py-2 rounded text-sm transition-colors"
                        >
                            Copy to Clipboard
                        </button>
                    </div>

                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                        <p className="text-sm text-gray-300">
                            <span className="font-semibold text-blue-300">How to use:</span> Paste this text into a .txt file, save it, and upload to the wizard. You can modify speaker names and dialogue to test with your own script.
                        </p>
                    </div>
                </div>
            </section>

            {/* Next Steps */}
            <section className="px-6 py-12 border-t border-white/10 bg-gray-900/30">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-8">What's Next?</h2>

                    <div className="grid md:grid-cols-2 gap-6">
                        <Link
                            href="/wiki/getting-started/keyboard-shortcuts"
                            className="bg-gray-900/50 border border-gold/20 rounded-lg p-6 hover:border-gold/50 transition-colors group"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <h3 className="font-bold text-white mb-2 group-hover:text-gold transition-colors">
                                        Master Keyboard Shortcuts
                                    </h3>
                                    <p className="text-sm text-gray-400">
                                        Learn all the keyboard controls for faster navigation and playback control
                                    </p>
                                </div>
                                <ArrowRight className="w-4 h-4 text-gold opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        </Link>

                        <Link
                            href="/mpn-lab/ab-test"
                            className="bg-gray-900/50 border border-gold/20 rounded-lg p-6 hover:border-gold/50 transition-colors group"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <h3 className="font-bold text-white mb-2 group-hover:text-gold transition-colors">
                                        Try It Now
                                    </h3>
                                    <p className="text-sm text-gray-400">
                                        Start the wizard and create your first score using this tutorial
                                    </p>
                                </div>
                                <ArrowRight className="w-4 h-4 text-gold opacity-0 group-hover:opacity-100 transition-opacity" />
                            </div>
                        </Link>
                    </div>

                    <div className="mt-8 bg-gradient-to-r from-green-500/10 to-blue-500/10 border border-green-500/20 rounded-lg p-6">
                        <h3 className="font-bold text-white mb-3">Pro Tips After Your First Score</h3>
                        <ul className="space-y-2 text-sm text-gray-300">
                            <li className="flex gap-2">
                                <span className="text-green-400">✓</span>
                                <span>Try different musical styles to see how they affect the same script</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-green-400">✓</span>
                                <span>Experiment with psychometric sliders to dramatically change character expression</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-green-400">✓</span>
                                <span>Use keyboard shortcuts (Space, arrows, +/−) for faster workflow</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-green-400">✓</span>
                                <span>Export multiple versions (MIDI + PDF) for different uses</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="text-green-400">✓</span>
                                <span>Try the different view modes (Score, Graph, Meters, Waveform) to understand the data</span>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <section className="border-t border-white/10 px-6 py-8 bg-gray-900/50">
                <div className="max-w-5xl mx-auto">
                    <p className="text-sm text-gray-400 text-center">
                        Questions? See the <Link href="/wiki/getting-started/wizard-quickstart" className="text-gold hover:text-yellow-300 transition-colors">Quickstart Guide</Link> or <Link href="/mpn-reference" className="text-gold hover:text-yellow-300 transition-colors">Complete Reference</Link>
                    </p>
                </div>
            </section>
        </main>
    );
}
