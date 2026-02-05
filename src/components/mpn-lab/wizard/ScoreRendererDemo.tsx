'use client';

/**
 * ScoreRenderer Demo Component
 *
 * Demonstrates the ScoreRenderer with sample data and interactive controls.
 * Use this as a reference for integration.
 */

import React, { useState, useEffect } from 'react';
import ScoreRenderer from './ScoreRenderer';
import type { PsychometricScoreFrame, ActorStaveData, NoteEvent } from '../score_types';

// ============================================================================
// SAMPLE DATA GENERATION
// ============================================================================

/**
 * Generate sample score frames for demonstration
 */
function generateSampleFrames(numFrames: number = 16): PsychometricScoreFrame[] {
    const actors = ['Hamlet', 'Ophelia', 'Claudius', 'Gertrude'];
    const instruments = ['Violin', 'Cello', 'Viola', 'Bass'];

    const frames: PsychometricScoreFrame[] = [];

    for (let i = 0; i < numFrames; i++) {
        const staves: ActorStaveData[] = actors.map((actorName, idx) => {
            const notes = generateSampleNotes(4, idx, i);

            return {
                actorId: `actor-${idx}`,
                actorName,
                instrument: instruments[idx],
                instrumentFamily: 'strings' as const,
                leitmotif: {
                    id: `leitmotif-${idx}`,
                    actorId: `actor-${idx}`,
                    actorName,
                    pitchClasses: [0, 2, 4, 5, 7],
                    intervals: [2, 2, 1, 2],
                    rhythm: [0.25, 0.25, 0.25, 0.25],
                    baseOctave: 4,
                    key: 'D minor',
                    mode: 'minor' as const,
                    instrument: instruments[idx],
                    tempo: 120,
                    currentTransformation: 'original' as const
                },
                notes,
                timbre: {
                    attack: 0.5,
                    decay: 0.3,
                    sustain: 0.6,
                    release: 0.4,
                    vibrato: 0.2,
                    detuning: 0,
                    filterCutoff: 1000
                },
                dynamic: 80,
                articulation: 'legato',
                isSpeaking: idx === (i % actors.length),
                activation: idx === (i % actors.length) ? 1.0 : 0.3,
                psychometricState: {
                    trauma: 0.3 + Math.random() * 0.3,
                    entropy: 0.2 + Math.random() * 0.4,
                    rsi: { real: 0.5, symbolic: 0.3, imaginary: 0.2 }
                }
            };
        });

        frames.push({
            frameIndex: i,
            timestamp: i * 2000,
            scriptLine: `Sample line ${i + 1}`,
            speaker: actors[i % actors.length],
            global: {
                tempo: 120,
                timeSignature: '4/4',
                key: 'D minor',
                mode: 'phrygian',
                dynamics: 'mf'
            },
            staves,
            harmony: {
                chord: 'Dm7',
                chordRoot: 'D',
                chordType: 'minor7',
                romanNumeral: 'i7',
                tension: 0.3,
                function: 'tonic'
            },
            graph: {
                nodes: [],
                edges: []
            }
        });
    }

    return frames;
}

/**
 * Generate sample notes for a measure
 */
function generateSampleNotes(
    beatsPerBar: number,
    actorIndex: number,
    frameIndex: number
): NoteEvent[] {
    const notes: NoteEvent[] = [];
    const pitches = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'];

    // Vary pattern based on actor and frame
    const seed = actorIndex * 1000 + frameIndex;
    const random = () => {
        const x = Math.sin(seed + notes.length) * 10000;
        return x - Math.floor(x);
    };

    let currentBeat = 0;
    while (currentBeat < beatsPerBar) {
        const duration = [0.25, 0.25, 0.5, 1.0][Math.floor(random() * 4)];
        if (currentBeat + duration > beatsPerBar) break;

        const pitch = pitches[Math.floor(random() * pitches.length)];
        const midiNote = 60 + Math.floor(random() * 12);

        notes.push({
            pitch,
            midiNote,
            duration,
            startBeat: currentBeat,
            velocity: 60 + Math.floor(random() * 40),
            articulation: ['legato', 'staccato', 'normal'][Math.floor(random() * 3)]
        });

        currentBeat += duration;
    }

    return notes;
}

// ============================================================================
// DEMO COMPONENT
// ============================================================================

export default function ScoreRendererDemo() {
    const [frames, setFrames] = useState<PsychometricScoreFrame[]>([]);
    const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [barsToShow, setBarsToShow] = useState(16);

    // Generate sample data on mount
    useEffect(() => {
        setFrames(generateSampleFrames(32));
    }, []);

    // Playback simulation
    useEffect(() => {
        if (!isPlaying) return;

        const interval = setInterval(() => {
            setCurrentFrameIndex(prev => {
                if (prev >= frames.length - 1) {
                    setIsPlaying(false);
                    return 0;
                }
                return prev + 1;
            });
        }, 2000); // 2 seconds per frame

        return () => clearInterval(interval);
    }, [isPlaying, frames.length]);

    const handleNoteClick = (actorId: string, note: NoteEvent) => {
        console.log('Note clicked:', { actorId, note });
        // Here you would trigger audio playback
    };

    const handleBarClick = (barIndex: number) => {
        console.log('Bar clicked:', barIndex);
        setCurrentFrameIndex(barIndex);
    };

    return (
        <div className="p-6 space-y-6 bg-gray-900 min-h-screen">
            {/* Header */}
            <div className="text-center">
                <h1 className="text-3xl font-bold text-white mb-2">
                    ScoreRenderer Demo
                </h1>
                <p className="text-gray-400">
                    Production-quality score rendering with VexFlow
                </p>
            </div>

            {/* Controls */}
            <div className="bg-gray-800 rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setIsPlaying(!isPlaying)}
                            className={`px-6 py-2 rounded font-medium ${
                                isPlaying
                                    ? 'bg-red-600 hover:bg-red-700'
                                    : 'bg-green-600 hover:bg-green-700'
                            } text-white`}
                        >
                            {isPlaying ? 'Pause' : 'Play'}
                        </button>

                        <button
                            onClick={() => setCurrentFrameIndex(0)}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-white"
                        >
                            Reset
                        </button>
                    </div>

                    <div className="flex items-center gap-4">
                        <label className="text-white text-sm">
                            Bars to show:
                        </label>
                        <input
                            type="range"
                            min="4"
                            max="32"
                            step="4"
                            value={barsToShow}
                            onChange={(e) => setBarsToShow(parseInt(e.target.value))}
                            className="w-32"
                        />
                        <span className="text-white text-sm w-8">
                            {barsToShow}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <label className="text-white text-sm">
                        Current frame:
                    </label>
                    <input
                        type="range"
                        min="0"
                        max={frames.length - 1}
                        value={currentFrameIndex}
                        onChange={(e) => setCurrentFrameIndex(parseInt(e.target.value))}
                        className="flex-1"
                    />
                    <span className="text-white text-sm w-16">
                        {currentFrameIndex + 1} / {frames.length}
                    </span>
                </div>
            </div>

            {/* Score Renderer */}
            {frames.length > 0 && (
                <ScoreRenderer
                    frames={frames.slice(0, barsToShow)}
                    currentFrameIndex={currentFrameIndex}
                    isPlaying={isPlaying}
                    barsToShow={barsToShow}
                    onNoteClick={handleNoteClick}
                    onBarClick={handleBarClick}
                    showControls={true}
                />
            )}

            {/* Information Panel */}
            <div className="bg-gray-800 rounded-lg p-4">
                <h3 className="text-white font-bold mb-2">Features Demonstrated</h3>
                <ul className="text-gray-300 text-sm space-y-1 list-disc list-inside">
                    <li>Multi-stave rendering (4 actors in this demo)</li>
                    <li>Professional engraving with proper spacing</li>
                    <li>Automatic clef selection per instrument</li>
                    <li>Key signature and time signature display</li>
                    <li>Playback cursor highlighting</li>
                    <li>Zoom controls (50% - 200%)</li>
                    <li>Export to SVG/PNG</li>
                    <li>Responsive layout</li>
                    <li>Note beaming for eighth notes and shorter</li>
                    <li>Accidental handling</li>
                </ul>
            </div>

            {/* Current Frame Info */}
            {frames[currentFrameIndex] && (
                <div className="bg-gray-800 rounded-lg p-4">
                    <h3 className="text-white font-bold mb-2">Current Frame Info</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-gray-400">Speaker</p>
                            <p className="text-white font-medium">
                                {frames[currentFrameIndex].speaker}
                            </p>
                        </div>
                        <div>
                            <p className="text-gray-400">Harmony</p>
                            <p className="text-white font-medium">
                                {frames[currentFrameIndex].harmony.chord}
                            </p>
                        </div>
                        <div>
                            <p className="text-gray-400">Key</p>
                            <p className="text-white font-medium">
                                {frames[currentFrameIndex].global.key}
                            </p>
                        </div>
                        <div>
                            <p className="text-gray-400">Tempo</p>
                            <p className="text-white font-medium">
                                {frames[currentFrameIndex].global.tempo} BPM
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
