/**
 * useScorePlayback Hook
 *
 * Manages score rendering, playback state, and audio synchronization.
 * Provides a clean interface for integrating ScoreRenderer with audio systems.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { PsychometricScoreFrame, NoteEvent } from '../score_types';
import * as Tone from 'tone';

// ============================================================================
// TYPES
// ============================================================================

interface UseScorePlaybackOptions {
    frames: PsychometricScoreFrame[];
    autoPlay?: boolean;
    loop?: boolean;
    bpm?: number;
    onFrameChange?: (frameIndex: number) => void;
    onComplete?: () => void;
}

interface UseScorePlaybackReturn {
    // State
    currentFrameIndex: number;
    isPlaying: boolean;
    progress: number;
    duration: number;

    // Controls
    play: () => Promise<void>;
    pause: () => void;
    stop: () => void;
    seekToFrame: (frameIndex: number) => void;
    seekToBar: (barIndex: number) => void;
    setPlaybackRate: (rate: number) => void;

    // Note playback
    playNote: (actorId: string, note: NoteEvent) => Promise<void>;
    stopAllNotes: () => void;

    // Config
    barsToShow: number;
    setBarsToShow: (count: number) => void;
}

// ============================================================================
// HOOK
// ============================================================================

export function useScorePlayback({
    frames,
    autoPlay = false,
    loop = false,
    bpm = 120,
    onFrameChange,
    onComplete
}: UseScorePlaybackOptions): UseScorePlaybackReturn {
    const [currentFrameIndex, setCurrentFrameIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [playbackRate, setPlaybackRateState] = useState(1.0);
    const [barsToShow, setBarsToShow] = useState(16);

    const synthsRef = useRef<Map<string, Tone.PolySynth>>(new Map());
    const playbackTimerRef = useRef<number | null>(null);

    // Calculate frame duration based on BPM and time signature
    const getFrameDuration = useCallback((frameIndex: number): number => {
        if (frameIndex >= frames.length) return 2000;

        const frame = frames[frameIndex];
        const [numerator] = frame.global.timeSignature.split('/').map(Number);
        const beatsPerBar = numerator || 4;
        const msPerBeat = (60 / (frame.global.tempo || bpm)) * 1000;

        return beatsPerBar * msPerBeat;
    }, [frames, bpm]);

    // Initialize synthesizers for each actor
    useEffect(() => {
        if (frames.length === 0) return;

        const firstFrame = frames[0];
        firstFrame.staves.forEach((stave) => {
            if (!synthsRef.current.has(stave.actorId)) {
                const synth = new Tone.PolySynth(Tone.Synth, {
                    oscillator: { type: 'sine' },
                    envelope: {
                        attack: 0.01,
                        decay: 0.1,
                        sustain: 0.5,
                        release: 0.2
                    }
                }).toDestination();

                synthsRef.current.set(stave.actorId, synth);
            }
        });

        return () => {
            synthsRef.current.forEach((synth) => synth.dispose());
            synthsRef.current.clear();
        };
    }, [frames]);

    // Playback loop
    useEffect(() => {
        if (!isPlaying) return;

        const frameDuration = getFrameDuration(currentFrameIndex) / playbackRate;

        playbackTimerRef.current = window.setTimeout(() => {
            const nextIndex = currentFrameIndex + 1;

            if (nextIndex >= frames.length) {
                if (loop) {
                    setCurrentFrameIndex(0);
                } else {
                    setIsPlaying(false);
                    onComplete?.();
                }
            } else {
                setCurrentFrameIndex(nextIndex);
            }
        }, frameDuration);

        return () => {
            if (playbackTimerRef.current !== null) {
                clearTimeout(playbackTimerRef.current);
            }
        };
    }, [isPlaying, currentFrameIndex, frames.length, loop, playbackRate, getFrameDuration, onComplete]);

    // Frame change callback
    useEffect(() => {
        onFrameChange?.(currentFrameIndex);

        // Play current frame's notes
        if (isPlaying && frames[currentFrameIndex]) {
            playFrameNotes(frames[currentFrameIndex]);
        }
    }, [currentFrameIndex, isPlaying]);

    // Auto-play
    useEffect(() => {
        if (autoPlay && frames.length > 0) {
            play();
        }
    }, [autoPlay, frames.length]);

    // Play all notes in a frame
    const playFrameNotes = useCallback(async (frame: PsychometricScoreFrame) => {
        await Tone.start();

        const now = Tone.now();

        frame.staves.forEach((stave) => {
            const synth = synthsRef.current.get(stave.actorId);
            if (!synth || !stave.notes || stave.notes.length === 0) return;

            stave.notes.forEach((note) => {
                const time = now + note.startBeat * (60 / frame.global.tempo);
                const duration = note.duration * (60 / frame.global.tempo);
                const velocity = note.velocity / 127;

                synth.triggerAttackRelease(
                    note.pitch,
                    duration,
                    time,
                    velocity
                );
            });
        });
    }, []);

    // Play a single note
    const playNote = useCallback(async (actorId: string, note: NoteEvent) => {
        await Tone.start();

        const synth = synthsRef.current.get(actorId);
        if (!synth) return;

        const duration = note.duration * (60 / bpm);
        const velocity = note.velocity / 127;

        synth.triggerAttackRelease(note.pitch, duration, undefined, velocity);
    }, [bpm]);

    // Stop all playing notes
    const stopAllNotes = useCallback(() => {
        synthsRef.current.forEach((synth) => {
            synth.releaseAll();
        });
    }, []);

    // Playback controls
    const play = useCallback(async () => {
        await Tone.start();
        setIsPlaying(true);
    }, []);

    const pause = useCallback(() => {
        setIsPlaying(false);
        stopAllNotes();
    }, [stopAllNotes]);

    const stop = useCallback(() => {
        setIsPlaying(false);
        setCurrentFrameIndex(0);
        stopAllNotes();
    }, [stopAllNotes]);

    const seekToFrame = useCallback((frameIndex: number) => {
        const clampedIndex = Math.max(0, Math.min(frameIndex, frames.length - 1));
        setCurrentFrameIndex(clampedIndex);
    }, [frames.length]);

    const seekToBar = useCallback((barIndex: number) => {
        seekToFrame(barIndex);
    }, [seekToFrame]);

    const setPlaybackRate = useCallback((rate: number) => {
        setPlaybackRateState(Math.max(0.25, Math.min(rate, 4.0)));
    }, []);

    // Calculate progress and duration
    const progress = frames.length > 0 ? (currentFrameIndex / frames.length) * 100 : 0;
    const duration = frames.reduce((total, _, idx) => total + getFrameDuration(idx), 0);

    return {
        // State
        currentFrameIndex,
        isPlaying,
        progress,
        duration,

        // Controls
        play,
        pause,
        stop,
        seekToFrame,
        seekToBar,
        setPlaybackRate,

        // Note playback
        playNote,
        stopAllNotes,

        // Config
        barsToShow,
        setBarsToShow
    };
}

// ============================================================================
// HELPER: MIDI Note to Frequency
// ============================================================================

/**
 * Convert MIDI note number to frequency in Hz
 */
export function midiToFreq(midiNote: number): number {
    return 440 * Math.pow(2, (midiNote - 69) / 12);
}

/**
 * Convert pitch string (e.g., "C4") to frequency
 */
export function pitchToFreq(pitch: string): number {
    const noteMap: Record<string, number> = {
        'C': 0, 'C#': 1, 'Db': 1,
        'D': 2, 'D#': 3, 'Eb': 3,
        'E': 4,
        'F': 5, 'F#': 6, 'Gb': 6,
        'G': 7, 'G#': 8, 'Ab': 8,
        'A': 9, 'A#': 10, 'Bb': 10,
        'B': 11
    };

    const match = pitch.match(/^([A-G]#?|[A-G]b?)(\d)$/);
    if (!match) return 440;

    const noteName = match[1];
    const octave = parseInt(match[2]);

    const semitone = noteMap[noteName] ?? 0;
    const midiNote = (octave + 1) * 12 + semitone;

    return midiToFreq(midiNote);
}
