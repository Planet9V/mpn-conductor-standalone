'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki page documenting the export capabilities of PSYCHOSCORE.
 * 
 * Covers MIDI, WAV, and PDF export formats including conductor scores.
 */
export default function ExportCapabilitiesPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">
                    ← Back to Wiki
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Export Capabilities</h1>
            <p className="text-gray-600 mb-8">
                Export your generated music in multiple formats optimized for different use cases.
            </p>

            {/* Overview */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Overview</h2>
                <p className="mb-4">
                    PSYCHOSCORE supports exporting generated music in three primary formats:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h3 className="font-bold text-blue-800 mb-2">🎹 MIDI</h3>
                        <p className="text-sm text-blue-700">
                            Standard MIDI format for DAWs, notation software, and further editing.
                        </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h3 className="font-bold text-green-800 mb-2">🔊 WAV Audio</h3>
                        <p className="text-sm text-green-700">
                            High-quality 44.1kHz audio synthesis for immediate playback.
                        </p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <h3 className="font-bold text-purple-800 mb-2">📄 PDF Score</h3>
                        <p className="text-sm text-purple-700">
                            Professional music scores in multiple page formats.
                        </p>
                    </div>
                </div>
            </section>

            {/* API Endpoints */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">API Endpoints</h2>
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto mb.6">
                    <pre className="text-sm">
                        {`# MIDI Export
POST /export/midi
Content-Type: application/json

{
  "midi_base64": "<base64-encoded-midi>",
  "title": "My Composition"
}

# WAV Export  
POST /export/wav
Content-Type: application/json

{
  "midi_base64": "<base64-encoded-midi>",
  "title": "My Composition"
}

# PDF Score Export
POST /export/pdf
Content-Type: application/json

{
  "midi_base64": "<base64-encoded-midi>",
  "title": "Symphony No. 1",
  "composer": "PSYCHOSCORE AI",
  "pdf_format": "conductor",
  "include_citations": true,
  "psychometric_params": {
    "trauma": 0.7,
    "entropy": 0.5,
    "rsi": {"real": 0.4, "symbolic": 0.3, "imaginary": 0.3}
  }
}

# List Available PDF Formats
GET /export/formats`}
                    </pre>
                </div>
            </section>

            {/* PDF Formats */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">PDF Score Formats</h2>
                <p className="mb-4">
                    Four pre-configured PDF formats optimized for different performance scenarios:
                </p>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-3 text-left font-semibold">Format</th>
                                <th className="px-4 py-3 text-left font-semibold">Dimensions</th>
                                <th className="px-4 py-3 text-left font-semibold">Margins</th>
                                <th className="px-4 py-3 text-left font-semibold">Staff Size</th>
                                <th className="px-4 py-3 text-left font-semibold">Use Case</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            <tr>
                                <td className="px-4 py-3 font-medium">Standard</td>
                                <td className="px-4 py-3">8.5×11″ Portrait</td>
                                <td className="px-4 py-3">0.5″ (narrow)</td>
                                <td className="px-4 py-3">20pt</td>
                                <td className="px-4 py-3 text-gray-600">Performer parts, rehearsal</td>
                            </tr>
                            <tr className="bg-gray-50">
                                <td className="px-4 py-3 font-medium">Conductor</td>
                                <td className="px-4 py-3">11×17″ Landscape</td>
                                <td className="px-4 py-3">0.75–1.0″</td>
                                <td className="px-4 py-3">28pt (large)</td>
                                <td className="px-4 py-3 text-gray-600">Podium use, conducting</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-3 font-medium">A4</td>
                                <td className="px-4 py-3">210×297mm Portrait</td>
                                <td className="px-4 py-3">0.5″</td>
                                <td className="px-4 py-3">20pt</td>
                                <td className="px-4 py-3 text-gray-600">International standard</td>
                            </tr>
                            <tr className="bg-gray-50">
                                <td className="px-4 py-3 font-medium">Tabloid</td>
                                <td className="px-4 py-3">11×17″ Portrait</td>
                                <td className="px-4 py-3">0.75″</td>
                                <td className="px-4 py-3">24pt</td>
                                <td className="px-4 py-3 text-gray-600">Extended scores, posters</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* PDF Score Features */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">PDF Score Features</h2>
                <ul className="list-disc list-inside space-y-2 mb-6">
                    <li><strong>Title Page:</strong> Score title, composer, generation date</li>
                    <li><strong>Psychometric Parameters:</strong> Trauma level, entropy, RSI balance displayed</li>
                    <li><strong>Chain-of-Thought:</strong> Mode, key, tempo derived from psychometrics</li>
                    <li><strong>McKenney-Lacan Citations:</strong> Theoretical framework references</li>
                    <li><strong>Copyright Notice:</strong> Optional copyright text</li>
                    <li><strong>Staff Notation:</strong> Basic staff rendering (LilyPond integration for full notation)</li>
                </ul>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h4 className="font-semibold text-yellow-800 mb-2">⚠️ Note on Full Notation</h4>
                    <p className="text-yellow-700 text-sm">
                        Full music notation rendering requires LilyPond integration. The current PDF export
                        provides score metadata, parameters, and placeholder notation. For production-quality
                        engraved scores, consider using the MIDI export with a dedicated notation application.
                    </p>
                </div>
            </section>

            {/* Conductor Score Guidelines */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Conductor Score Guidelines</h2>
                <p className="mb-4">
                    The <strong>Conductor</strong> format is specifically designed for podium use:
                </p>
                <ul className="list-disc list-inside space-y-2 mb-6">
                    <li><strong>Landscape Orientation:</strong> 17×11″ for wide music stands</li>
                    <li><strong>28pt Staff Size:</strong> Easily readable from standing distance</li>
                    <li><strong>2 Systems Per Page:</strong> Fewer page turns during performance</li>
                    <li><strong>Larger Margins:</strong> Room for annotations and cues</li>
                    <li><strong>Clear Hierarchy:</strong> Orchestra sections clearly delineated</li>
                </ul>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-800 mb-2">💡 Pro Tip</h4>
                    <p className="text-blue-700 text-sm">
                        For live performance, print conductor scores on 11×17″ paper and use a three-ring
                        binder with tabbed dividers for quick movement navigation.
                    </p>
                </div>
            </section>

            {/* Workflow Integration */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Workflow Integration</h2>
                <div className="bg-gray-100 p-4 rounded-lg">
                    <h4 className="font-semibold mb-3">Typical Export Workflow:</h4>
                    <ol className="list-decimal list-inside space-y-2">
                        <li>Generate music via <code className="bg-gray-200 px-1 rounded">/generate</code> endpoint</li>
                        <li>Preview using the <code className="bg-gray-200 px-1 rounded">midi_base64</code> response</li>
                        <li>Export to MIDI for DAW editing: <code className="bg-gray-200 px-1 rounded">/export/midi</code></li>
                        <li>Generate rehearsal parts (Standard PDF): <code className="bg-gray-200 px-1 rounded">/export/pdf?pdf_format=standard</code></li>
                        <li>Generate conductor score (Conductor PDF): <code className="bg-gray-200 px-1 rounded">/export/pdf?pdf_format=conductor</code></li>
                        <li>Export audio for preview: <code className="bg-gray-200 px-1 rounded">/export/wav</code></li>
                    </ol>
                </div>
            </section>

            {/* Export from Wizard */}
            <section className="mb-12 bg-purple-50 border border-purple-200 rounded-lg p-6">
                <h2 className="text-2xl font-semibold mb-4 text-purple-900">Export from Wizard</h2>
                <p className="text-gray-700 mb-4">
                    The Music Conductor Wizard integrates export capabilities throughout the user's composition journey.
                    Generated scores can be exported directly from the playback controls without leaving the wizard interface.
                </p>

                <div className="bg-white p-4 rounded-lg border border-purple-100 mb-4">
                    <h3 className="font-semibold mb-3 text-purple-800">Wizard Export Workflow</h3>
                    <div className="space-y-2 text-sm">
                        <p><strong>Step 1:</strong> User completes wizard configuration (genre, instruments, parameters)</p>
                        <p><strong>Step 2:</strong> Wizard generates MIDI score and synthesizes preview</p>
                        <p><strong>Step 3:</strong> Playback controls display with export options</p>
                        <p><strong>Step 4:</strong> User selects export format (MIDI, WAV, or PDF)</p>
                        <p><strong>Step 5:</strong> File downloads automatically with wizard-generated filename</p>
                    </div>
                </div>

                <div className="bg-white p-4 rounded-lg border border-purple-100 mb-4">
                    <h3 className="font-semibold mb-3 text-purple-800">Export Format Integration</h3>
                    <ul className="list-disc list-inside space-y-2 text-sm">
                        <li><strong>MIDI Export:</strong> Full MIDI file for DAW editing and further synthesis</li>
                        <li><strong>WAV Export:</strong> High-quality 44.1kHz audio from wizard-selected instruments</li>
                        <li><strong>PDF Export:</strong> Professional score with conductor format (11×17″ landscape) including psychometric parameters and wizard configuration</li>
                    </ul>
                </div>

                <div className="bg-white p-4 rounded-lg border border-purple-100 mb-4">
                    <h3 className="font-semibold mb-3 text-purple-800">PDF Score Metadata from Wizard</h3>
                    <p className="text-sm text-gray-700 mb-2">
                        PDF exports from the wizard automatically include:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-sm">
                        <li>Wizard genre preset selected</li>
                        <li>Orchestration mode used</li>
                        <li>Psychometric parameters (trauma, entropy, RSI balance)</li>
                        <li>Instrument families assigned</li>
                        <li>Generation timestamp and version</li>
                    </ul>
                </div>

                <p className="text-gray-700 text-sm mb-4">
                    The wizard's playback controls seamlessly integrate export functionality, allowing users to preview
                    their composition and then immediately export it in their preferred format without additional configuration steps.
                </p>

                <div className="mt-4 p-3 bg-purple-100 rounded-lg">
                    <p className="text-sm text-purple-900">
                        <strong>Wizard Link:</strong> Navigate to
                        <Link href="/wizard/playback-controls" className="text-purple-700 hover:underline ml-1">
                            /wizard/playback-controls
                        </Link>
                        to see the export interface.
                    </p>
                </div>
            </section>

            {/* Related Pages */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <ul className="space-y-2">
                    <li>
                        <Link href="/wizard/playback-controls" className="text-blue-600 hover:underline">
                            Wizard Playback Controls →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/ai/psychoscore/api" className="text-blue-600 hover:underline">
                            PSYCHOSCORE API Reference →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/architecture/data-flow" className="text-blue-600 hover:underline">
                            System Data Flow →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/theory/implementation-mapping" className="text-blue-600 hover:underline">
                            McKenney-Lacan Theory Implementation →
                        </Link>
                    </li>
                </ul>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-01-22</p>
                <p>Export Endpoint Version: 1.0.0</p>
            </div>
        </div>
    );
}
