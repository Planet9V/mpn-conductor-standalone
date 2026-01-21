'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki page: Implementation Timeline - Complete development history.
 */
export default function ImplementationTimelinePage() {
    const timeline = [
        {
            date: '2026-01-01',
            events: [
                { type: 'milestone', title: 'MPN v3.0 Initial Release', description: 'First public release of MPN Conductor' }
            ]
        },
        {
            date: '2026-01-02',
            events: [
                { type: 'complete', title: 'Leitmotif Enhancement Complete', description: 'Modal transformations, fragmentation, orchestration levels' }
            ]
        },
        {
            date: '2026-01-04',
            events: [
                { type: 'complete', title: 'Text2midi Integration', description: 'HuggingFace API integration for MIDI generation' },
                { type: 'milestone', title: 'PSYCHOSCORE Phase 1', description: 'Tokenizer and data pipeline complete' }
            ]
        },
        {
            date: '2026-01-10',
            events: [
                { type: 'complete', title: 'Authentication System', description: 'bcrypt + httpOnly cookies, user roles' },
                { type: 'complete', title: 'Emotion→Voice Mapping', description: 'Dark Triad modulation in TTS' },
                { type: 'milestone', title: '293 Unit Tests Passing', description: 'Full test suite verification' }
            ]
        },
        {
            date: '2026-01-20',
            events: [
                { type: 'start', title: 'v1 Training Started', description: '12:02 - 17,250 step training run initiated' },
                { type: 'complete', title: 'v2 Infrastructure', description: '11 new files, 2,000+ lines of code' },
                { type: 'progress', title: 'v1 at 80%', description: '18:00 - Training progressing well' },
                { type: 'complete', title: 'Theory Integration', description: '11 equations implemented in mckenney_lacan_calculus.py' },
                { type: 'milestone', title: 'v1 Training Complete', description: '22:22 - 17,250 steps, loss 25.08' }
            ]
        },
        {
            date: '2026-01-21',
            events: [
                { type: 'complete', title: 'Wiki Revitalization', description: '4 sprints complete, verify_wiki.sh passing' },
                { type: 'complete', title: 'Speech Emotion Recognition', description: 'Wav2Vec2 + Whisper pipeline' },
                { type: 'complete', title: 'Music Audio Analysis', description: 'CLAP embeddings + psychometric regression' },
                { type: 'complete', title: 'OctupleMIDI Trained', description: '7.8M params, val_loss 2.6030' },
                { type: 'complete', title: 'Multi-Person GNN', description: 'Group dynamics and stress propagation' },
                { type: 'milestone', title: 'v2 Full Inference Verified', description: 'MusicGen + LoRA working on MPS' },
                { type: 'complete', title: '43 Tests Passing', description: 'Phase 21 test remediation complete' }
            ]
        },
        {
            date: '2026-01-22',
            events: [
                { type: 'complete', title: 'Test Suite Expansion', description: '84 tests passing (40+ new tests)' },
                { type: 'complete', title: 'Export Endpoints', description: 'MIDI, WAV, PDF with conductor scores' },
                { type: 'complete', title: '/health Endpoint', description: 'Server monitoring and status' },
                { type: 'milestone', title: 'Comprehensive Audit', description: 'ICE scoring for all 22 phases' },
                { type: 'complete', title: 'Wiki Documentation', description: 'Export, phase-audit, timeline pages' }
            ]
        }
    ];

    const getEventStyle = (type: string) => {
        switch (type) {
            case 'milestone': return 'bg-purple-100 border-purple-500 text-purple-800';
            case 'complete': return 'bg-green-50 border-green-500 text-green-800';
            case 'progress': return 'bg-yellow-50 border-yellow-500 text-yellow-800';
            case 'start': return 'bg-blue-50 border-blue-500 text-blue-800';
            default: return 'bg-gray-50 border-gray-500 text-gray-800';
        }
    };

    const getEventIcon = (type: string) => {
        switch (type) {
            case 'milestone': return '🏆';
            case 'complete': return '✅';
            case 'progress': return '⏳';
            case 'start': return '🚀';
            default: return '📌';
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/development/phase-audit" className="text-blue-600 hover:underline">Phase Audit</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/development/tasks-history" className="text-blue-600 hover:underline">Tasks History</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Implementation Timeline</h1>
            <p className="text-gray-600 mb-8">
                Complete development history of the NPM Music Conductor from initial release to current state.
            </p>

            {/* Legend */}
            <div className="flex flex-wrap gap-4 mb-8 p-4 bg-gray-50 rounded-lg">
                <span className="flex items-center gap-2 text-sm">
                    <span className="w-4 h-4 bg-purple-500 rounded-full"></span> Milestone
                </span>
                <span className="flex items-center gap-2 text-sm">
                    <span className="w-4 h-4 bg-green-500 rounded-full"></span> Complete
                </span>
                <span className="flex items-center gap-2 text-sm">
                    <span className="w-4 h-4 bg-yellow-500 rounded-full"></span> In Progress
                </span>
                <span className="flex items-center gap-2 text-sm">
                    <span className="w-4 h-4 bg-blue-500 rounded-full"></span> Started
                </span>
            </div>

            {/* Timeline */}
            <div className="relative">
                {/* Vertical line */}
                <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-300"></div>

                {timeline.map((day, dayIdx) => (
                    <div key={day.date} className="mb-8">
                        {/* Date marker */}
                        <div className="flex items-center mb-4">
                            <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold z-10">
                                {dayIdx + 1}
                            </div>
                            <div className="ml-4 text-lg font-bold text-gray-800">{day.date}</div>
                        </div>

                        {/* Events for this day */}
                        <div className="ml-12 space-y-3">
                            {day.events.map((event, eventIdx) => (
                                <div
                                    key={eventIdx}
                                    className={`p-3 rounded-lg border-l-4 ${getEventStyle(event.type)}`}
                                >
                                    <div className="flex items-start gap-2">
                                        <span className="text-lg">{getEventIcon(event.type)}</span>
                                        <div>
                                            <h4 className="font-semibold">{event.title}</h4>
                                            <p className="text-sm opacity-80">{event.description}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Summary Stats */}
            <div className="mt-12 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                <h3 className="text-xl font-bold mb-4">Development Summary</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                        <div className="text-3xl font-bold text-blue-600">22</div>
                        <div className="text-sm text-gray-600">Days Active</div>
                    </div>
                    <div className="text-center">
                        <div className="text-3xl font-bold text-green-600">22</div>
                        <div className="text-sm text-gray-600">Phases Defined</div>
                    </div>
                    <div className="text-center">
                        <div className="text-3xl font-bold text-purple-600">84</div>
                        <div className="text-sm text-gray-600">Tests Passing</div>
                    </div>
                    <div className="text-center">
                        <div className="text-3xl font-bold text-orange-600">15</div>
                        <div className="text-sm text-gray-600">Phases Complete</div>
                    </div>
                </div>
            </div>

            {/* Related Links */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/wiki/ai/psychoscore"
                    className="block p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100">
                    <h4 className="font-semibold text-blue-800">🤖 PSYCHOSCORE Model</h4>
                    <p className="text-sm text-blue-600">Learn about the core AI model architecture.</p>
                </Link>
                <Link href="/wiki/theory/implementation-mapping"
                    className="block p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100">
                    <h4 className="font-semibold text-purple-800">📐 Theory Mapping</h4>
                    <p className="text-sm text-purple-600">McKenney-Lacan theory to code implementation.</p>
                </Link>
            </div>

            {/* Footer */}
            <div className="border-t mt-8 pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-01-22T08:26:00+11:00</p>
                <p>Source: <Link href="/docs/plans/mpn_master_implementation_plan.md" className="text-blue-600">mpn_master_implementation_plan.md</Link></p>
            </div>
        </div>
    );
}
