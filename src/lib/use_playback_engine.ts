/**
 * React hook for using the PlaybackEngine in components
 * Handles lifecycle management, state synchronization, and cleanup
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import PlaybackEngine, { PlaybackState, PlaybackEvent } from './playback_engine';
import type { PsychometricScoreFrame } from '@/components/mpn-lab/score_types';

export interface UsePlaybackEngineOptions {
  frames: PsychometricScoreFrame[];
  enableKeyboardControls?: boolean;
  masterVolume?: number;
  autoPlay?: boolean;
  onStateChange?: (state: PlaybackState) => void;
  onEvent?: (event: PlaybackEvent) => void;
}

export function usePlaybackEngine(options: UsePlaybackEngineOptions) {
  const engineRef = useRef<PlaybackEngine | null>(null);
  const [state, setState] = useState<PlaybackState | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Initialize engine
  useEffect(() => {
    try {
      engineRef.current = new PlaybackEngine({
        frames: options.frames,
        masterVolume: options.masterVolume ?? 0.5,
      });

      setState(engineRef.current.getState());
      setIsInitialized(true);

      // Subscribe to events
      unsubscribeRef.current = engineRef.current.subscribe((event) => {
        options.onEvent?.(event);

        // Update state on relevant events
        if (['play', 'pause', 'seek', 'tempo-change', 'frame-change'].includes(event.type)) {
          setState(engineRef.current!.getState());
        }

        options.onStateChange?.(engineRef.current!.getState());
      });

      // Attach keyboard controls if enabled
      if (options.enableKeyboardControls) {
        engineRef.current.attachKeyboardControls();
      }

      // Auto-play if enabled
      if (options.autoPlay) {
        engineRef.current.resumeAudioContext().then(() => {
          engineRef.current?.play();
        });
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to initialize playback engine');
      setError(error);
      console.error('PlaybackEngine initialization error:', error);
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
      }
      if (engineRef.current) {
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, [options.frames, options.masterVolume, options.enableKeyboardControls, options.autoPlay]);

  // Handle frame changes
  useEffect(() => {
    if (engineRef.current) {
      setState(engineRef.current.getState());
    }
  }, [options.frames]);

  // Playback controls
  const play = useCallback(async () => {
    try {
      await engineRef.current?.play();
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Play failed');
      setError(error);
    }
  }, []);

  const pause = useCallback(() => {
    try {
      engineRef.current?.pause();
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Pause failed');
      setError(error);
    }
  }, []);

  const resume = useCallback(async () => {
    try {
      await engineRef.current?.resume();
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Resume failed');
      setError(error);
    }
  }, []);

  const stop = useCallback(() => {
    try {
      engineRef.current?.stop();
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Stop failed');
      setError(error);
    }
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (!state) return;

    if (state.isPlaying) {
      pause();
    } else if (state.isPaused) {
      await resume();
    } else {
      await play();
    }
  }, [state, play, pause, resume]);

  const seek = useCallback((positionBeats: number) => {
    try {
      engineRef.current?.seek(positionBeats);
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Seek failed');
      setError(error);
    }
  }, []);

  const seekByBars = useCallback((barCount: number) => {
    try {
      engineRef.current?.seekByBars(barCount);
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Seek failed');
      setError(error);
    }
  }, []);

  const returnToStart = useCallback(() => {
    try {
      engineRef.current?.returnToStart();
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Return to start failed');
      setError(error);
    }
  }, []);

  const setTempo = useCallback((bpm: number) => {
    try {
      engineRef.current?.setTempo(bpm);
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Set tempo failed');
      setError(error);
    }
  }, []);

  const adjustTempo = useCallback((delta: number) => {
    try {
      engineRef.current?.adjustTempo(delta);
      setState(engineRef.current?.getState() ?? null);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Adjust tempo failed');
      setError(error);
    }
  }, []);

  const resumeAudioContext = useCallback(async () => {
    try {
      await engineRef.current?.resumeAudioContext();
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to resume audio context');
      setError(error);
    }
  }, []);

  return {
    // State
    state,
    isInitialized,
    error,

    // Controls
    play,
    pause,
    resume,
    stop,
    togglePlayPause,

    // Seeking
    seek,
    seekByBars,
    returnToStart,

    // Tempo
    setTempo,
    adjustTempo,

    // Audio context
    resumeAudioContext,

    // Engine reference (for advanced usage)
    engine: engineRef.current,
  };
}

export type UsePlaybackEngineReturn = ReturnType<typeof usePlaybackEngine>;
