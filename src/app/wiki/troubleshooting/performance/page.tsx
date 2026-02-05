'use client';

import Link from 'next/link';
import { ArrowLeft, Zap, Gauge, AlertCircle, CheckCircle } from 'lucide-react';

function PerfIssueCard({ title, symptom, solution, command }: { title: string; symptom: string; solution: string; command?: string }) {
    return (
        <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
            <h4 className="font-semibold text-white mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-emerald-400" />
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

export default function PerformanceTroubleshootingPage() {
    return (
        <div className="min-h-screen bg-black">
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
                                <Zap className="w-4 h-4 text-emerald-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Performance Tuning</h1>
                                <p className="text-xs text-white/40">Optimization → Profiling & Debugging</p>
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
                        Performance <span className="text-emerald-400">Optimization</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        Troubleshooting slow rendering, audio scheduling, and state management performance in the wizard.
                    </p>
                </div>

                {/* General Performance Issues */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">General Performance</h3>

                    <PerfIssueCard
                        title="Slow Generation (>30s on MPS)"
                        symptom="Audio generation takes much longer than expected. On Mac MPS, typical is 15s but yours is 30-60s."
                        solution="Check for thermal throttling: (1) Monitor CPU/GPU temperature with `powermetrics` on Mac, (2) Ensure no background processes consuming resources, (3) Close other applications, especially those using GPU, (4) Verify MPS backend is being used with `torch.backends.mps.is_available()`, (5) If sustained >30s, check for Python memory leaks in PSYCHOSCORE model. Generation should use consistent 50-70% GPU utilization, not spiky or dropping to 0%."
                        command="powermetrics -n 1 | grep -i gpu"
                    />

                    <PerfIssueCard
                        title="Browser Tab Becomes Sluggish During Playback"
                        symptom="Page feels slow and unresponsive while audio is playing. FPS drops visible in score animation."
                        solution="Audio playback is blocking the main thread. Identify the bottleneck: (1) Open Chrome DevTools Audits, record while playing, (2) Look for long tasks (>50ms), (3) If rendering is slow, enable VexFlow lazy loading - only render visible measures, (4) If audio scheduling is slow, offload to Web Worker, (5) Mute visualization during playback. Check React DevTools Profiler - component re-renders should be <100ms combined, not per-frame."
                    />
                </section>

                {/* Score Rendering Optimization */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Score Rendering Optimization</h3>

                    <PerfIssueCard
                        title="VexFlow Rendering Slow for Large Scores"
                        symptom="Score canvas takes 2-5 seconds to render initially. Adding more notes makes it progressively slower."
                        solution="VexFlow renders the entire score even if only a portion is visible. Implement lazy loading: (1) Render only the current view + 2 measures ahead/behind, (2) Use `canvas.getContext().clearRect()` to clear unused portions, (3) Cache rendered measures as images and reuse them, (4) Batch note rendering - render 10-20 notes per animation frame instead of all at once. Limit score to max 500 notes per render session. Use SVG backend instead of Canvas for better performance on large scores."
                        command="// Lazy load only visible measures\nconst visibleMeasures = score.measures.slice(\n  Math.max(0, currentMeasure - 2),\n  Math.min(score.measures.length, currentMeasure + 3)\n);"
                    />

                    <PerfIssueCard
                        title="Canvas Memory Leak During Playback"
                        symptom="Memory usage grows continuously during long playback sessions. Eventually crashes with OOM."
                        solution="Canvas contexts accumulate unreleased resources. Prevention: (1) Reuse canvas elements instead of creating new ones, (2) Explicitly release canvas context with `.clearRect()` and `.restore()` after each draw cycle, (3) Limit FPS updates to 30-60 fps instead of on every state change, (4) Use `OffscreenCanvas` for background rendering to avoid main-thread blocking, (5) Periodically call `canvas.width = canvas.width` to reset the canvas buffer. Monitor memory with DevTools Memory tab - take heap snapshots before and after playback."
                    />

                    <PerfIssueCard
                        title="React Re-renders During Score Update"
                        symptom="Score updates every time audio plays a note, causing visible frame stutters."
                        solution="Decouple score rendering from audio playback. Implement: (1) Use `React.memo()` on score component to prevent unnecessary re-renders, (2) Move audio playback to separate state management (e.g., Redux slice), (3) Update score position with `requestAnimationFrame` instead of React state, (4) Use Virtualization - render only visible notes with react-window or similar, (5) Throttle updates to 60fps max. The audio playback position should NOT trigger React renders - use CSS transforms or Canvas updates instead."
                    />
                </section>

                {/* Audio Scheduling Optimization */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Audio Scheduling Optimization</h3>

                    <PerfIssueCard
                        title="CPU Usage Spikes During Note Scheduling"
                        symptom="CPU jumps to 80-100% when scheduling audio. Causes audio glitches and UI freeze."
                        solution="Inefficient scheduling strategy. Optimize: (1) Schedule notes in batches (100-200 at a time) instead of per-frame, (2) Use Web Worker for audio scheduling to offload from main thread, (3) Pre-calculate all MIDI timing before playback starts, don't calculate during playback, (4) Use `AudioParam.setTargetAtTime()` for smooth parameter changes instead of sample-by-sample updates, (5) Reduce note count - combine fast runs into single notes with tremolo. Profile with chrome://tracing to see scheduling timeline."
                    />

                    <PerfIssueCard
                        title="Link to Wizard/Playback-Controls"
                        symptom="For implementation details on audio scheduling, refer to architecture documentation."
                        solution="See: /wiki/development/architecture/wizard-system - Audio Scheduling section for detailed implementation patterns and optimization techniques."
                    />

                    <PerfIssueCard
                        title="Memory Leak from Audio Nodes"
                        symptom="Browser memory grows during playback and never decreases. Eventually crashes."
                        solution="Audio nodes are not being properly garbage collected. Prevention: (1) Always disconnect audio nodes with `.disconnect()` when done playing, (2) Use weak references or keep node count bounded, (3) Clear sample buffer references after playback ends, (4) For long playback, periodically restart AudioContext - stop and create new one every 10 minutes. Use Web Audio API Inspector to visualize node graph and verify cleanup."
                        command="// Cleanup after playback\noscillators.forEach(osc => osc.stop());\naudioNodes.forEach(node => node.disconnect());\naudioNodes.clear();"
                    />
                </section>

                {/* State Management Optimization */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">State Management Performance</h3>

                    <PerfIssueCard
                        title="Redux Store Updates Causing Rerenders"
                        symptom="Every audio note update triggers full component tree re-render. UI feels sluggish."
                        solution="Audio playback state should not be in Redux. Implement: (1) Keep audio state in local state or custom hook, (2) Use Redux for UI state only (wizard configuration, scenario selection), (3) Separate concerns - playback state in one context, controls in another, (4) Use Redux selector memoization (`reselect`) to prevent unnecessary derived state recalculation, (5) Implement `memo()` on components that receive playback state as props. Audio state can update 60 times per second - Redis selectors should skip that volume."
                    />

                    <PerfIssueCard
                        title="Context API Causing Excessive Rerenders"
                        symptom="Wrapping audio playback state in Context causes all child components to re-render on every state change."
                        solution="Split context by update frequency: (1) Create separate contexts for high-frequency updates (playback position) and low-frequency (configuration), (2) Use `useMemo` to stabilize context value references, (3) Implement context selectors to allow components to subscribe to specific slices, (4) Consider Redux for predictable update patterns, or MobX for reactive updates. Keep audio playback position in a separate ref-based store that doesn't trigger React renders."
                    />
                </section>

                {/* Profiling & Measurement */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Profiling & Measurement</h3>

                    <div className="p-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5">
                        <h4 className="font-semibold mb-4 text-emerald-400">Performance Baseline Targets</h4>
                        <ul className="space-y-2 text-sm text-white/70">
                            <li><strong>Initial Render:</strong> &lt;500ms for empty wizard</li>
                            <li><strong>Score Rendering:</strong> &lt;1000ms for 500 notes</li>
                            <li><strong>Playback Start:</strong> &lt;100ms from click to first audio</li>
                            <li><strong>Audio Scheduling:</strong> &lt;5ms to schedule 100 notes</li>
                            <li><strong>CPU During Playback:</strong> &lt;30% average, &lt;60% peak</li>
                            <li><strong>Memory Growth:</strong> &lt;50MB during 5min playback</li>
                            <li><strong>Frame Rate:</strong> Stable 60 FPS during score animation</li>
                            <li><strong>Time to Interactive:</strong> &lt;2s full load</li>
                        </ul>
                    </div>
                </section>

                {/* Debugging Tools */}
                <section>
                    <h3 className="text-xl font-semibold mb-6">Debugging Tools & Profiling</h3>
                    <div className="p-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5">
                        <ul className="space-y-3 text-sm text-white/70">
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Chrome DevTools Performance</strong> - Record CPU/memory during playback. Look for long tasks &gt;50ms. Aim for 16ms/frame (60fps) max.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span><strong>React DevTools Profiler</strong> - Check component render times. Re-renders during playback should be &lt;16ms combined.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Heap Snapshots</strong> - Take before/after playback to detect memory leaks. Compare retained object counts.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Chrome Audits</strong> - Run Lighthouse for overall performance score. Target 90+.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Web Audio Inspector</strong> - Visualize audio graph and node connections. Verify cleanup after playback.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Chrome tracing (chrome://tracing)</strong> - Low-level timing analysis. Export from DevTools Timeline and analyze with perfetto.dev</span>
                            </li>
                        </ul>
                    </div>
                </section>
            </main>
        </div>
    );
}
