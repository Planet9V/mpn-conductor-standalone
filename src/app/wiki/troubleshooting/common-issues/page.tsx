'use client';

import Link from 'next/link';
import { ArrowLeft, Wrench, AlertCircle, Terminal, HelpCircle, CheckCircle } from 'lucide-react';

/**
 * Common Issues & Troubleshooting
 * 
 * Aggregated solutions for known production issues.
 * 
 * Updated: 2026-01-21 10:15 CST
 * Version: 2.0.0
 */

function IssueCard({ title, symptom, solution, command }: { title: string; symptom: string; solution: string; command?: string }) {
    return (
        <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
            <h4 className="font-semibold text-white mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                {title}
            </h4>
            <div className="mb-4">
                <p className="text-xs text-white/40 uppercase font-bold mb-1">Symptom</p>
                <p className="text-sm text-white/70">{symptom}</p>
            </div>
            <div>
                <p className="text-xs text-white/40 uppercase font-bold mb-1">Solution</p>
                <p className="text-sm text-white/70 mb-2">{solution}</p>
                {command && (
                    <div className="bg-black/50 p-3 rounded-lg border border-white/10">
                        <code className="text-emerald-300 font-mono text-xs whitespace-pre-wrap">{command}</code>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function CommonIssuesPage() {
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
                            <div className="w-8 h-8 rounded-lg bg-red-500/20 flex items-center justify-center">
                                <Wrench className="w-4 h-4 text-red-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Common Issues</h1>
                                <p className="text-xs text-white/40">Troubleshooting → FAQ</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">Updated: 2026-01-21</span>
                </div>
            </header>

            <main className="max-w-4xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        Troubleshooting <span className="text-red-400">Database</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        Solutions for the most frequent deployment and runtime errors encountered in the Cyborg Conductor stack.
                    </p>
                </div>

                {/* Categories */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Database & Docker</h3>
                    <IssueCard
                        title="Connection Refused (5432)"
                        symptom="Node.js app crashes with ECONNREFUSED on startup."
                        solution="The PostgreSQL container isn't ready when the app tries to connect. The pre-packaged `wait-for-it` script handles this, but manual restarts may be needed."
                        command="docker compose restart mpn-app"
                    />
                    <IssueCard
                        title="PgVector Extension Missing"
                        symptom="Error: type 'vector' does not exist during migration."
                        solution="You are likely using the wrong Postgres image. Ensure you are using `pgvector/pgvector:pg16` and not the standard `postgres:16` image."
                        command="docker compose pull mpn-postgres"
                    />
                </section>

                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Python & ML</h3>
                    <IssueCard
                        title="MPS Backend Mismatch"
                        symptom="RuntimeError: Placeholder storage has not been allocated on MPS device."
                        solution="PyTorch on Mac has strict memory handling. This usually means a tensor was created on CPU and moved incorrectly. Ensure `PYTORCH_ENABLE_MPS_FALLBACK=1` is set."
                        command="export PYTORCH_ENABLE_MPS_FALLBACK=1"
                    />
                    <IssueCard
                        title="AudioLDM OOM (Exit 137)"
                        symptom="Inference container dies silently during generation."
                        solution="Docker Desktop for Mac defaults to 2GB RAM. AudioLDM requires 8GB+. Increase limit in Docker Dashboard -> Settings -> Resources."
                        command="# Increase RAM to 12GB in Docker Desktop"
                    />
                </section>

                {/* Wizard System Issues */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Wizard System Issues</h3>

                    <IssueCard
                        title="Space Bar Not Working in Wizard"
                        symptom="Space bar doesn't start/pause playback in the wizard interface. Other keys work fine."
                        solution="The issue is focus stealing by the playback controls or score canvas. The wizard wrapper must explicitly manage focus state. Check that the keyboard event handler has `event.preventDefault()` and the playback trigger has `tabIndex={-1}` to prevent focus theft. Verify KeyboardHandler component in playback-controls is capturing events at the document level before components handle them."
                        command="// In keyboard handler:\nif (event.code === 'Space') {\n  event.preventDefault();\n  triggerPlayback();\n}"
                    />

                    <IssueCard
                        title="Score Not Rendering (VexFlow Blank)"
                        symptom="Score canvas appears but shows only empty staff. No notes visible despite valid MIDI data."
                        solution="VexFlow initialization requires proper context sizing and factory creation. Ensure: (1) Canvas has explicit width/height set, (2) Factory is created with `Renderer.Backends.CANVAS`, (3) `factory.Stave()` is called after `renderer.draw()`, (4) Notes are added to stave with `.addNote()` before `Formatter.FormatAndDraw()`. Check browser console for VexFlow errors. Common cause: width=0 or height=0 on canvas element during initial render."
                        command="const renderer = new Vex.Flow.Renderer(canvas, Vex.Flow.Backends.CANVAS);\nconst ctx = renderer.getContext();\nconst stave = new Vex.Flow.Stave(10, 10, 300);\nstave.addClef('treble').setContext(ctx).draw();"
                    />

                    <IssueCard
                        title="Audio Context Not Resuming"
                        symptom="Audio not playing. Browser console shows 'AudioContext is suspended' warning."
                        solution="Modern browsers require user interaction before audio can play. The AudioContext must be resumed after the first user gesture (click, keypress, etc). In the wizard, call `audioContext.resume()` in the playback button click handler before starting audio. This must happen synchronously with user interaction, not in async callbacks."
                        command="const playButton = useCallback(() => {\n  audioContext.current?.resume().then(() => startPlayback());\n}, []);"
                    />

                    <IssueCard
                        title="Instrument Assignment Fails with Validation Error"
                        symptom="Selecting an instrument shows a validation error or silently fails to update."
                        solution="Instrument assignment validation checks for valid MIDI program numbers (0-127). Verify: (1) Selected instrument has a valid `midiProgram` field, (2) Instrument name matches a known instrument in the instrument library, (3) State update is not blocked by a parent component's `memo` or `useMemo` dependency. Check Redux or state management for instrument state updates. Common cause: instrument data structure missing required fields after filtering."
                    />

                    <IssueCard
                        title="Style Selection Resets When Changing Scenario"
                        symptom="After selecting a musical style, changing to a different scenario resets the style choice back to default."
                        solution="Style state is likely scoped to the scenario. This requires either: (1) Store style selection at the wizard level, not scenario level, (2) Persist style in Redux/context before scenario change, (3) Add style as a URL parameter so it survives navigation. The wizard's state management should be centralized at the top level, not distributed across individual controls."
                    />

                    <IssueCard
                        title="Wizard Controls Freeze During Audio Playback"
                        symptom="Play/pause button becomes unresponsive or UI freezes while audio is playing."
                        solution="Audio playback is blocking the main thread. Move audio scheduling to a Web Worker or use `requestAnimationFrame` for timing updates instead of synchronous loops. Check that the playback scheduler is not running long-running operations on the main thread. Ensure audio events fire at audio thread priority, not DOM update priority. Profile with Chrome DevTools to identify main thread blocking."
                    />
                </section>

                {/* Prevention Tips */}
                <section>
                    <h3 className="text-xl font-semibold mb-6">Prevention Checklist</h3>
                    <div className="p-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5">
                        <ul className="space-y-2 text-sm text-white/70">
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span>Always test keyboard input before and after component unmount</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span>Use React DevTools Profiler to detect unexpected re-renders</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span>Profile audio playback with Web Audio API DevTools to verify timing</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span>Validate all MIDI data before rendering or playback</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span>Test state persistence across route changes in navigation tests</span>
                            </li>
                        </ul>
                    </div>
                </section>
            </main>
        </div>
    );
}
