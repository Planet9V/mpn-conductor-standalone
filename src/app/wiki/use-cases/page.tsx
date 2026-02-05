'use client';

import React from 'react';
import Link from 'next/link';
import {
    Users, FileText, Music, Play, Download, Eye,
    Sparkles, Wand2, Theater, BookOpen, Settings,
    ArrowRight, CheckCircle, Palette, Brain, Volume2
} from 'lucide-react';

/**
 * Wiki Page: Use Cases & User Experience
 *
 * Comprehensive documentation of user journeys, feature use cases,
 * and UX patterns for the MPN Conductor application.
 *
 * Updated: 2026-02-04
 */

const USE_CASES = [
    {
        id: 'UC-001',
        name: 'Script Upload & Validation',
        actor: 'Composer / Dramaturg',
        icon: FileText,
        color: 'blue',
        description: 'Upload a theatrical script and validate its structure using AI.',
        preconditions: ['User has a script file (text, PDF, or paste)', 'User is logged in'],
        steps: [
            'Navigate to MPN Lab → Script Processor',
            'Paste or upload script text',
            'Click "Analyze Script"',
            'AI detects format (Shakespeare, modern, screenplay)',
            'Review detected structure (acts, scenes, characters)',
            'Edit/correct any misclassified elements',
            'Approve validated structure'
        ],
        postconditions: ['Script stored in database', 'Structure ready for wizard processing'],
        alternateFlows: [
            'If AI confidence < 70%, fallback parser is used',
            'User can manually edit the Markdown representation'
        ]
    },
    {
        id: 'UC-002',
        name: 'Character Psychometric Assignment',
        actor: 'Composer / Psychologist',
        icon: Brain,
        color: 'purple',
        description: 'Assign DISC/OCEAN/Dark Triad psychometric profiles to characters.',
        preconditions: ['Validated script with detected characters', 'At least one character present'],
        steps: [
            'View character list extracted from script',
            'For each character, set DISC profile (0-100 each)',
            'Optionally set OCEAN Big Five traits',
            'Optionally set Dark Triad modulation (Mach, Narc, Psych)',
            'AI recommends voice profiles based on psychometrics',
            'Preview voice samples',
            'Confirm assignments'
        ],
        postconditions: ['All characters have psychometric vectors', 'Voice profiles assigned'],
        alternateFlows: [
            'AI can auto-detect psychometrics from dialogue analysis',
            'Bulk assignment for ensemble characters'
        ]
    },
    {
        id: 'UC-003',
        name: 'Musical Style Selection',
        actor: 'Composer',
        icon: Palette,
        color: 'amber',
        description: 'Choose a musical style preset for the orchestration.',
        preconditions: ['Characters configured with psychometrics'],
        steps: [
            'View 15 available style presets',
            'See AI recommendation based on aggregate psychometrics',
            'Preview style characteristics (tempo, complexity, dissonance)',
            'View radar chart of style parameters',
            'Select desired style',
            'Confirm style selection'
        ],
        postconditions: ['Style preset applied to processing config'],
        alternateFlows: [
            'Custom style creation (advanced users)',
            'Style comparison view'
        ]
    },
    {
        id: 'UC-004',
        name: 'Instrument Assignment (Timbre Selection)',
        actor: 'Orchestrator / Composer',
        icon: Music,
        color: 'green',
        description: 'Assign orchestral instruments to each character based on DISC profile.',
        preconditions: ['Characters have DISC profiles', 'Style selected'],
        steps: [
            'View DISC → Instrument Family recommendations',
            'For each character, see recommended instruments',
            'Browse 128 GM instruments + 8 genre presets',
            'Preview instrument samples',
            'Manual override if desired',
            'Verify polyphony constraints',
            'Confirm assignments'
        ],
        postconditions: ['All characters have instrument assignments', 'Timbre palette defined'],
        alternateFlows: [
            'Bulk assignment for minor characters',
            'Import instrument preset from previous project'
        ]
    },
    {
        id: 'UC-005',
        name: 'Musical Parameters Configuration',
        actor: 'Composer',
        icon: Settings,
        color: 'indigo',
        description: 'Fine-tune 14 MPN musical parameters for the orchestration.',
        preconditions: ['Style and instruments selected'],
        steps: [
            'View parameter sliders with current values',
            'Adjust tempo range (Largo to Presto)',
            'Set key signature and mode',
            'Configure dynamic levels',
            'Set Dark Triad detuning amounts',
            'Configure Hamiltonian physics parameters',
            'Preview parameter effects',
            'Confirm parameters'
        ],
        postconditions: ['All 14 parameters configured', 'Ready for score generation'],
        alternateFlows: [
            'Reset to style defaults',
            'Load parameters from preset'
        ]
    },
    {
        id: 'UC-006',
        name: 'Score Preview & Playback',
        actor: 'Composer / Director',
        icon: Play,
        color: 'emerald',
        description: 'Preview the generated score with real-time audio playback.',
        preconditions: ['All wizard steps completed', 'Score generated'],
        steps: [
            'View VexFlow notation rendering',
            'Press Spacebar to play/pause',
            'Use arrow keys to navigate frames',
            'See synchronized playback position',
            'Adjust tempo during playback',
            'Review multi-stave arrangement',
            'Identify any issues for re-processing'
        ],
        postconditions: ['User has previewed the score', 'Ready for export or refinement'],
        alternateFlows: [
            'Keyboard shortcut: R to reset to beginning',
            'Click on measure to jump to position'
        ]
    },
    {
        id: 'UC-007',
        name: 'Score Export',
        actor: 'Composer / Producer',
        icon: Download,
        color: 'pink',
        description: 'Export the generated score in various formats.',
        preconditions: ['Score generated and previewed'],
        steps: [
            'Click Export button',
            'Choose format: MIDI, MusicXML, PDF, WAV',
            'Configure export options',
            'For WAV: select AudioLDM quality level',
            'Click Download',
            'File saved to Downloads'
        ],
        postconditions: ['Score file downloaded', 'Ready for external DAW or notation software'],
        alternateFlows: [
            'Direct integration with Ableton/Logic (future)',
            'Cloud storage upload (future)'
        ]
    },
    {
        id: 'UC-008',
        name: 'A/B Testing Evaluation',
        actor: 'Researcher / Evaluator',
        icon: Eye,
        color: 'cyan',
        description: 'Conduct blind A/B tests to evaluate generated music quality.',
        preconditions: ['Multiple generated samples available', 'Evaluator account'],
        steps: [
            'Navigate to MPN Lab → A/B Test',
            'System presents paired audio samples',
            'Evaluator listens to both options',
            'Selects preferred sample',
            'Optionally provides written feedback',
            'Submits evaluation',
            'Continue with next pair'
        ],
        postconditions: ['Evaluation data stored', 'Contributes to model improvement'],
        alternateFlows: [
            'Batch evaluation mode',
            'Expert vs novice evaluator tracking'
        ]
    }
];

const USER_JOURNEYS = [
    {
        name: 'First-Time Composer',
        persona: 'A composer new to MPN who wants to create their first psychometric score.',
        steps: [
            { phase: 'Onboarding', action: 'Create account and browse documentation wiki', duration: '10 min' },
            { phase: 'Upload', action: 'Paste a short script excerpt', duration: '2 min' },
            { phase: 'Validate', action: 'Let AI analyze and confirm structure', duration: '1 min' },
            { phase: 'Configure', action: 'Use AI recommendations for psychometrics and style', duration: '5 min' },
            { phase: 'Preview', action: 'Listen to generated score', duration: '3 min' },
            { phase: 'Export', action: 'Download MIDI file', duration: '1 min' },
        ],
        totalTime: '~22 minutes'
    },
    {
        name: 'Professional Dramaturg',
        persona: 'A theatrical professional creating music for a full-length play production.',
        steps: [
            { phase: 'Upload', action: 'Upload full 3-act play script', duration: '5 min' },
            { phase: 'Validate', action: 'Review and correct AI-detected structure', duration: '15 min' },
            { phase: 'Research', action: 'Study character arcs and relationships', duration: '30 min' },
            { phase: 'Configure', action: 'Manually assign psychometrics to 12 characters', duration: '45 min' },
            { phase: 'Orchestrate', action: 'Select instruments per character, choose style', duration: '30 min' },
            { phase: 'Parameters', action: 'Fine-tune musical parameters', duration: '20 min' },
            { phase: 'Preview', action: 'Full playback review with director', duration: '60 min' },
            { phase: 'Iterate', action: 'Adjust and re-generate sections', duration: '90 min' },
            { phase: 'Export', action: 'Export production-quality WAV', duration: '10 min' },
        ],
        totalTime: '~5-6 hours'
    },
    {
        name: 'Researcher / Psychologist',
        persona: 'An academic studying the relationship between personality and music perception.',
        steps: [
            { phase: 'Setup', action: 'Create test scripts with controlled variables', duration: '30 min' },
            { phase: 'Generate', action: 'Create multiple versions with different psychometrics', duration: '60 min' },
            { phase: 'Export', action: 'Download all variants for study', duration: '10 min' },
            { phase: 'Evaluate', action: 'Conduct A/B tests with study participants', duration: '120 min' },
            { phase: 'Analyze', action: 'Review evaluation data and export for analysis', duration: '30 min' },
        ],
        totalTime: '~4 hours'
    }
];

const UX_PATTERNS = [
    {
        name: 'Progressive Disclosure',
        description: 'Wizard reveals complexity gradually. Basic users can accept AI defaults, advanced users can expand panels for fine-grained control.',
        examples: ['Collapsed advanced parameters', 'Optional Dark Triad settings', 'Expert-only physics controls']
    },
    {
        name: 'Immediate Feedback',
        description: 'Every action provides instant visual or audio feedback. No action feels unresponsive.',
        examples: ['Slider values update in real-time', 'Audio preview on instrument hover', 'Validation status shown immediately']
    },
    {
        name: 'Keyboard-First Navigation',
        description: 'All core actions accessible via keyboard shortcuts for power users.',
        examples: ['Spacebar: Play/Pause', 'Arrow keys: Navigate frames', 'R: Reset', 'E: Export']
    },
    {
        name: 'Error Recovery',
        description: 'Users can always go back, undo, or restart without losing work.',
        examples: ['Previous/Next buttons in wizard', 'Auto-save on each step', 'Confirmation before destructive actions']
    },
    {
        name: 'AI-Assisted Defaults',
        description: 'AI provides intelligent defaults but never forces decisions. User always has final control.',
        examples: ['Recommended style based on psychometrics', 'Suggested voice profiles', 'Auto-detected script format']
    },
    {
        name: 'Visual Data Representations',
        description: 'Complex data shown as intuitive visualizations rather than raw numbers.',
        examples: ['Radar charts for style parameters', 'DISC profile bars', 'Notation score preview']
    }
];

export default function UseCasesPage() {
    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Users className="w-10 h-10 text-blue-500" />
                Use Cases & User Experience
            </h1>
            <p className="text-gray-600 mb-8">
                Comprehensive documentation of user journeys, feature use cases,
                and UX design patterns for the MPN Conductor application.
            </p>

            {/* Table of Contents */}
            <nav className="mb-12 p-4 bg-gray-50 rounded-lg border">
                <h2 className="font-bold text-lg mb-3">Contents</h2>
                <ol className="list-decimal list-inside space-y-1 text-sm">
                    <li><a href="#use-cases" className="text-blue-600 hover:underline">Feature Use Cases</a></li>
                    <li><a href="#journeys" className="text-blue-600 hover:underline">User Journeys</a></li>
                    <li><a href="#ux-patterns" className="text-blue-600 hover:underline">UX Design Patterns</a></li>
                    <li><a href="#accessibility" className="text-blue-600 hover:underline">Accessibility</a></li>
                </ol>
            </nav>

            {/* Use Cases Section */}
            <section id="use-cases" className="mb-12">
                <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                    <Theater className="w-6 h-6 text-purple-500" />
                    1. Feature Use Cases
                </h2>

                <div className="space-y-6">
                    {USE_CASES.map((uc) => (
                        <div key={uc.id} className={`border rounded-lg overflow-hidden border-${uc.color}-200`}>
                            <div className={`bg-${uc.color}-100 p-4 flex items-center gap-3`}>
                                <uc.icon className={`w-6 h-6 text-${uc.color}-600`} />
                                <div>
                                    <span className="font-mono text-xs text-gray-600">{uc.id}</span>
                                    <h3 className={`font-bold text-${uc.color}-800`}>{uc.name}</h3>
                                </div>
                                <span className={`ml-auto px-3 py-1 bg-${uc.color}-200 text-${uc.color}-800 rounded-full text-xs`}>
                                    {uc.actor}
                                </span>
                            </div>
                            <div className="p-4 bg-white">
                                <p className="text-gray-600 mb-4">{uc.description}</p>

                                <div className="grid md:grid-cols-2 gap-4 mb-4">
                                    <div>
                                        <h4 className="font-semibold text-sm text-gray-700 mb-2">Preconditions:</h4>
                                        <ul className="text-sm text-gray-600 space-y-1">
                                            {uc.preconditions.map((p, i) => (
                                                <li key={i} className="flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 bg-gray-400 rounded-full"></span>
                                                    {p}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-sm text-gray-700 mb-2">Postconditions:</h4>
                                        <ul className="text-sm text-gray-600 space-y-1">
                                            {uc.postconditions.map((p, i) => (
                                                <li key={i} className="flex items-center gap-2">
                                                    <CheckCircle className="w-4 h-4 text-green-500" />
                                                    {p}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <h4 className="font-semibold text-sm text-gray-700 mb-2">Steps:</h4>
                                    <ol className="text-sm text-gray-600 space-y-1">
                                        {uc.steps.map((step, i) => (
                                            <li key={i} className="flex items-start gap-2">
                                                <span className="w-5 h-5 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                                                    {i + 1}
                                                </span>
                                                {step}
                                            </li>
                                        ))}
                                    </ol>
                                </div>

                                <div className="text-sm text-gray-500 border-t pt-3">
                                    <span className="font-semibold">Alternate Flows:</span>{' '}
                                    {uc.alternateFlows.join(' | ')}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* User Journeys */}
            <section id="journeys" className="mb-12">
                <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                    <BookOpen className="w-6 h-6 text-green-500" />
                    2. User Journeys
                </h2>

                <div className="space-y-6">
                    {USER_JOURNEYS.map((journey, index) => (
                        <div key={index} className="border rounded-lg overflow-hidden">
                            <div className="bg-gradient-to-r from-green-500 to-emerald-500 p-4 text-white">
                                <h3 className="font-bold text-lg">{journey.name}</h3>
                                <p className="text-sm text-green-100">{journey.persona}</p>
                            </div>
                            <div className="p-4 bg-white">
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {journey.steps.map((step, i) => (
                                        <React.Fragment key={i}>
                                            <div className="p-3 bg-gray-50 rounded-lg border flex-1 min-w-[140px]">
                                                <div className="text-xs text-gray-500 uppercase tracking-wider">{step.phase}</div>
                                                <div className="text-sm font-medium">{step.action}</div>
                                                <div className="text-xs text-gray-400 mt-1">{step.duration}</div>
                                            </div>
                                            {i < journey.steps.length - 1 && (
                                                <ArrowRight className="w-4 h-4 text-gray-300 self-center hidden md:block" />
                                            )}
                                        </React.Fragment>
                                    ))}
                                </div>
                                <div className="text-sm text-gray-600 border-t pt-3">
                                    <span className="font-semibold">Total Time:</span> {journey.totalTime}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* UX Patterns */}
            <section id="ux-patterns" className="mb-12">
                <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-amber-500" />
                    3. UX Design Patterns
                </h2>

                <div className="grid md:grid-cols-2 gap-4">
                    {UX_PATTERNS.map((pattern, index) => (
                        <div key={index} className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                            <h3 className="font-bold text-amber-800 mb-2">{pattern.name}</h3>
                            <p className="text-sm text-amber-700 mb-3">{pattern.description}</p>
                            <div className="text-xs text-amber-600">
                                <span className="font-semibold">Examples:</span>
                                <ul className="mt-1 space-y-0.5">
                                    {pattern.examples.map((ex, i) => (
                                        <li key={i}>• {ex}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Accessibility */}
            <section id="accessibility" className="mb-12">
                <h2 className="text-2xl font-semibold mb-6 flex items-center gap-2">
                    <Eye className="w-6 h-6 text-teal-500" />
                    4. Accessibility
                </h2>

                <div className="grid md:grid-cols-3 gap-4">
                    <div className="p-4 bg-teal-50 rounded-lg border border-teal-200">
                        <h3 className="font-bold text-teal-800 mb-2">Keyboard Navigation</h3>
                        <ul className="text-sm text-teal-700 space-y-1">
                            <li>• Full Tab navigation support</li>
                            <li>• Arrow key controls for sliders</li>
                            <li>• Enter to confirm actions</li>
                            <li>• Escape to cancel modals</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-teal-50 rounded-lg border border-teal-200">
                        <h3 className="font-bold text-teal-800 mb-2">Screen Reader Support</h3>
                        <ul className="text-sm text-teal-700 space-y-1">
                            <li>• ARIA labels on all controls</li>
                            <li>• Semantic HTML structure</li>
                            <li>• Focus indicators visible</li>
                            <li>• Alternative text for visuals</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-teal-50 rounded-lg border border-teal-200">
                        <h3 className="font-bold text-teal-800 mb-2">Visual Accessibility</h3>
                        <ul className="text-sm text-teal-700 space-y-1">
                            <li>• High contrast mode support</li>
                            <li>• Colorblind-friendly palettes</li>
                            <li>• Resizable text up to 200%</li>
                            <li>• No animations that trigger seizures</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
                <p className="mt-2">
                    <Link href="/wiki/features/wizard" className="text-blue-600 hover:underline">
                        See also: Wizard Feature Documentation
                    </Link>
                </p>
            </div>
        </div>
    );
}
