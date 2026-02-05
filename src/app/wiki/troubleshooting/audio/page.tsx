'use client';

import Link from 'next/link';
import { ArrowLeft, VolumeX, Speaker, Music, AlertCircle, CheckCircle } from 'lucide-react';

function AudioIssueCard({ title, symptom, solution, command }: { title: string; symptom: string; solution: string; command?: string }) {
    return (
        <div className="p-6 rounded-xl border border-white/10 bg-white/5 mb-4">
            <h4 className="font-semibold text-white mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-purple-400" />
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
                        <code className="text-purple-300 font-mono text-xs whitespace-pre-wrap">{command}</code>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function AudioTroubleshootingPage() {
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
                            <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                <Speaker className="w-4 h-4 text-purple-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Audio Debugging</h1>
                                <p className="text-xs text-white/40">Troubleshooting → Playback & Performance</p>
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
                        Audio Pipeline <span className="text-purple-400">Issues</span>
                    </h2>
                    <p className="text-lg text-white/60">
                        Solutions for playback, sample loading, and audio engine problems in the wizard.
                    </p>
                </div>

                {/* Infrastructure Issues */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Audio Infrastructure</h3>
                    <AudioIssueCard
                        title="No Sound Generated"
                        symptom="Wizard shows as playing but no audio output from speakers."
                        solution="Ensure `PSYCHOSCORE_SERVER_URL` is reachable from the Node container. Test connectivity: (1) From the app container, run `curl $PSYCHOSCORE_SERVER_URL/health`, (2) Check network isolation - containers may need `--network host` or explicit bridge networking, (3) Verify environment variables are passed correctly with `echo $PSYCHOSCORE_SERVER_URL` in the running container."
                        command="docker exec mpn-app curl http://psychoscore-server:5000/health"
                    />
                </section>

                {/* Playback Engine Troubleshooting */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Playback Engine Troubleshooting</h3>

                    <AudioIssueCard
                        title="Browser Autoplay Policy Blocks Audio"
                        symptom="First click of play button in wizard produces no sound. Playing again works fine."
                        solution="Modern browsers require user interaction to play audio. The AudioContext starts in 'suspended' state. Solution: Call `audioContext.resume()` synchronously within the user gesture handler. The wizard's playback button must call this BEFORE scheduling any audio. Not in Promise handlers or async functions - must be in the click event itself."
                        command="onClick={() => {\n  audioContext.resume(); // Must be synchronous\n  startPlayback(); // Then start audio\n}}"
                    />

                    <AudioIssueCard
                        title="Sample Loading Failures"
                        symptom="Audio starts but stops abruptly or plays partial notes. Console shows 'Failed to decode sample'."
                        solution="Sample decoding errors indicate corrupted or unsupported audio format. Check: (1) Sample format - ensure it's WAV or MP3, not OGG on some browsers, (2) Sample size - verify it's <100MB and fully downloaded before playback, (3) CORS headers - if samples load cross-origin, ensure correct Access-Control-Allow-Origin headers, (4) AudioContext sample rate - ensure samples are 44.1kHz or 48kHz, not other rates. Use Blob URLs for in-memory samples to avoid I/O delays."
                    />

                    <AudioIssueCard
                        title="Timing Drift During Playback"
                        symptom="Notes start on time but gradually drift out of sync with the visual score. Ends noticeably off-beat."
                        solution="Web Audio API uses millisecond timing which can drift. Solutions: (1) Use `audioContext.currentTime` as the source of truth, not `performance.now()`, (2) Schedule notes in batches (500ms windows) rather than per-note to reduce scheduling jitter, (3) Implement drift correction - periodically recalculate playback offset against visual position, (4) Use `AudioParam.setTargetAtTime()` for smooth timing correction rather than abrupt adjustments. Avoid relying on JavaScript timers for audio synchronization."
                        command="const scheduleWindow = 0.5; // 500ms\nconst currentAudioTime = audioContext.currentTime;\nconst upcomingNotes = notes.filter(n => \n  n.time >= currentAudioTime && \n  n.time < currentAudioTime + scheduleWindow\n);"
                    />

                    <AudioIssueCard
                        title="CPU Usage Spikes During Playback"
                        symptom="System becomes sluggish when playing audio in the wizard. May cause frame drops or audio glitches."
                        solution="High CPU during playback indicates inefficient scheduling or sampling. Optimize: (1) Use OfflineAudioContext to pre-render audio instead of real-time scheduling, (2) Batch note scheduling - schedule 100-200 notes at once instead of per-frame, (3) Use OscillatorNode for simple tones instead of loading samples, (4) Mute visualization during playback to reduce DOM updates, (5) Use Web Workers for audio processing to offload from main thread. Profile with Chrome DevTools Audits to find the bottleneck."
                    />

                    <AudioIssueCard
                        title="Audio Clicks and Pops"
                        symptom="Audio playback has audible clicks, pops, or distortion at note boundaries."
                        solution="Clicks happen when audio discontinuities occur at sample boundaries. Prevention: (1) Apply short gain ramps at note start/end (10-20ms envelope), (2) Use ADSR envelopes (Attack, Decay, Sustain, Release) instead of hard start/stop, (3) Ensure gain changes use `rampToValueAtTime()` not `setValueAtTime()`, (4) Verify sample length is exact - padding samples to multiples of 512 samples, (5) Use audio graph with dedicated gain nodes for each note. Test with Chrome Web Audio API inspector."
                        command="gainNode.gain.setValueAtTime(0, audioContext.currentTime);\ngainNode.gain.linearRampToValueAtTime(1, audioContext.currentTime + 0.01);\n// Play sound\ngainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.99);"
                    />
                </section>

                {/* Wizard-Specific Audio Issues */}
                <section className="mb-12">
                    <h3 className="text-xl font-semibold mb-6">Wizard-Specific Issues</h3>

                    <AudioIssueCard
                        title="Audio Stops When Wizard Tab Closes"
                        symptom="Audio plays normally, but stops immediately when switching to another browser tab and doesn't resume."
                        solution="Browser background tab throttling suspends audio contexts. The wizard should: (1) Listen to visibility API with `document.visibilitychange`, (2) Call `audioContext.suspend()` when tab loses focus, (3) Call `audioContext.resume()` when tab regains focus, (4) Store playback position and resume from there, not restart. Alternatively, use SharedArrayBuffer and Web Workers to keep audio alive in background, though this requires special headers."
                        command="document.addEventListener('visibilitychange', () => {\n  if (document.hidden) {\n    audioContext.suspend();\n  } else {\n    audioContext.resume();\n  }\n});"
                    />

                    <AudioIssueCard
                        title="Link to Wizard/Playback Controls"
                        symptom="Documentation only - refer to specific playback control implementation."
                        solution="For detailed playback control troubleshooting, see: /wiki/development/architecture/wizard-system - Playback Controls section. Covers pause/resume state machine, tempo synchronization, and real-time parameter updates during playback."
                    />

                    <AudioIssueCard
                        title="Audio Generator Timeout"
                        symptom="Waiting for audio generation takes >60s or times out completely."
                        solution="Check PSYCHOSCORE server logs for inference errors. Verify GPU availability and memory. If using CPU, generation can take 2-3 minutes. Increase API timeout in the wizard to 180s. Monitor PSYCHOSCORE_SERVER_URL for health. Add retry logic with exponential backoff."
                    />
                </section>

                {/* Debugging Tips */}
                <section>
                    <h3 className="text-xl font-semibold mb-6">Debugging Tools & Tips</h3>
                    <div className="p-6 rounded-xl border border-purple-400/20 bg-purple-400/5">
                        <ul className="space-y-3 text-sm text-white/70">
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Chrome Web Audio DevTools</strong> - Right-click audio element, inspect Web Audio graph. Visualize all nodes and connections in real time.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Performance Profiler</strong> - Record playback, look for main thread blocking. Audio scheduling should use &lt;2% CPU.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Console Logging</strong> - Log `audioContext.currentTime` during playback to verify timing accuracy. Log sample decode callbacks.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Network Tab</strong> - Check sample download times. If &gt;1s, increase timeout or use smaller samples.</span>
                            </li>
                            <li className="flex items-start gap-3">
                                <CheckCircle className="w-4 h-4 text-purple-400 mt-0.5 flex-shrink-0" />
                                <span><strong>Audio Spectrum Analyzer</strong> - Monitor frequency spectrum during playback to detect distortion or clipping.</span>
                            </li>
                        </ul>
                    </div>
                </section>
            </main>
        </div>
    );
}
