/**
 * Playback Controls Component
 * UI for controlling the PlaybackEngine with real-time state updates
 * Features: play/pause/stop, seek slider, tempo adjustment, keyboard shortcuts display
 */

'use client';

import React, { useState, useEffect } from 'react';
import { usePlaybackEngine, type UsePlaybackEngineReturn } from '@/lib/use_playback_engine';
import type { PsychometricScoreFrame } from '@/components/mpn-lab/score_types';

interface PlaybackControlsProps {
  frames: PsychometricScoreFrame[];
  enableKeyboardControls?: boolean;
  masterVolume?: number;
  autoPlay?: boolean;
  onStateChange?: (state: any) => void;
  showKeyboardHints?: boolean;
  className?: string;
}

export function PlaybackControls({
  frames,
  enableKeyboardControls = true,
  masterVolume = 0.5,
  autoPlay = false,
  onStateChange,
  showKeyboardHints = true,
  className = '',
}: PlaybackControlsProps) {
  const playback = usePlaybackEngine({
    frames,
    enableKeyboardControls,
    masterVolume,
    autoPlay,
    onStateChange,
  });

  const [displayTime, setDisplayTime] = useState('0:00');
  const [displayDuration, setDisplayDuration] = useState('0:00');
  const [showShortcuts, setShowShortcuts] = useState(false);

  // Update display time
  useEffect(() => {
    if (playback.state) {
      setDisplayTime(formatTime(playback.state.currentTime));
      setDisplayDuration(formatTime(playback.state.totalDuration));
    }
  }, [playback.state?.currentTime, playback.state?.totalDuration]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = async () => {
    await playback.togglePlayPause();
  };

  const handleStop = () => {
    playback.stop();
  };

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const beats = parseFloat(e.target.value);
    playback.seek(beats);
  };

  const handleTempoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTempo = parseInt(e.target.value, 10);
    playback.setTempo(newTempo);
  };

  const handleSeekBackward = () => {
    playback.seekByBars(-1);
  };

  const handleSeekForward = () => {
    playback.seekByBars(1);
  };

  const handleReturnToStart = () => {
    playback.returnToStart();
  };

  if (playback.error) {
    return (
      <div className={`bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 ${className}`}>
        <p className="font-semibold">Playback Error</p>
        <p className="text-sm">{playback.error.message}</p>
      </div>
    );
  }

  if (!playback.isInitialized || !playback.state) {
    return (
      <div className={`bg-gray-100 rounded-lg p-4 text-gray-600 animate-pulse ${className}`}>
        Initializing playback engine...
      </div>
    );
  }

  const totalBeats = playback.state.totalDuration * (playback.state.tempo / 60);

  return (
    <div className={`bg-gradient-to-r from-slate-900 to-slate-800 rounded-lg p-6 text-white ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold">Playback Engine</h3>
        {showKeyboardHints && (
          <button
            onClick={() => setShowShortcuts(!showShortcuts)}
            className="text-sm text-slate-300 hover:text-white transition-colors"
          >
            {showShortcuts ? '🎹 Hide Shortcuts' : '🎹 Show Shortcuts'}
          </button>
        )}
      </div>

      {/* Keyboard Shortcuts */}
      {showShortcuts && (
        <div className="bg-slate-700 bg-opacity-50 rounded p-4 mb-4 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <kbd className="bg-slate-800 px-2 py-1 rounded">Space</kbd> Play/Pause
            </div>
            <div>
              <kbd className="bg-slate-800 px-2 py-1 rounded">←</kbd> Back 1 bar
            </div>
            <div>
              <kbd className="bg-slate-800 px-2 py-1 rounded">→</kbd> Forward 1 bar
            </div>
            <div>
              <kbd className="bg-slate-800 px-2 py-1 rounded">Home</kbd> Return to start
            </div>
            <div>
              <kbd className="bg-slate-800 px-2 py-1 rounded">+</kbd> Faster
            </div>
            <div>
              <kbd className="bg-slate-800 px-2 py-1 rounded">-</kbd> Slower
            </div>
          </div>
        </div>
      )}

      {/* Main Controls */}
      <div className="flex items-center gap-4 mb-6">
        {/* Play/Pause Button */}
        <button
          onClick={handlePlayPause}
          className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-xl transition-all ${
            playback.state.isPlaying
              ? 'bg-red-500 hover:bg-red-600 active:scale-95'
              : 'bg-emerald-500 hover:bg-emerald-600 active:scale-95'
          }`}
        >
          {playback.state.isPlaying ? '⏸' : '▶'}
        </button>

        {/* Stop Button */}
        <button
          onClick={handleStop}
          className="w-12 h-12 rounded-full bg-slate-700 hover:bg-slate-600 flex items-center justify-center transition-colors"
        >
          ⏹
        </button>

        {/* Time Display */}
        <div className="text-sm font-mono ml-2">
          <span>{displayTime}</span>
          <span className="text-slate-400"> / </span>
          <span>{displayDuration}</span>
        </div>

        {/* Status */}
        <div className="ml-auto text-sm">
          {playback.state.isPlaying && (
            <div className="flex items-center gap-1">
              <span className="animate-pulse">🎵</span>
              <span>Playing</span>
            </div>
          )}
          {playback.state.isPaused && <span>⏸ Paused</span>}
          {!playback.state.isPlaying && !playback.state.isPaused && <span>⏹ Stopped</span>}
        </div>
      </div>

      {/* Seek Slider */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <label className="text-sm font-semibold text-slate-300">Position</label>
          <span className="text-xs text-slate-400">
            Bar {Math.floor(playback.state.currentPosition / 4) + 1} · Beat {(playback.state.currentPosition % 4).toFixed(1)}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max={totalBeats}
          step="0.1"
          value={playback.state.currentPosition}
          onChange={handleSeekChange}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-500"
        />
      </div>

      {/* Navigation and Tempo */}
      <div className="grid grid-cols-2 gap-6">
        {/* Navigation */}
        <div>
          <label className="text-sm font-semibold text-slate-300 block mb-3">Navigation</label>
          <div className="flex gap-2">
            <button
              onClick={handleReturnToStart}
              className="flex-1 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm transition-colors"
            >
              ⏮ Start
            </button>
            <button
              onClick={handleSeekBackward}
              className="flex-1 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm transition-colors"
            >
              ⏪ -1 Bar
            </button>
            <button
              onClick={handleSeekForward}
              className="flex-1 px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm transition-colors"
            >
              ⏩ +1 Bar
            </button>
          </div>
        </div>

        {/* Tempo */}
        <div>
          <label className="text-sm font-semibold text-slate-300 block mb-3">Tempo (BPM)</label>
          <div className="flex items-center gap-2">
            <button
              onClick={() => playback.adjustTempo(-10)}
              className="w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded flex items-center justify-center transition-colors"
            >
              −
            </button>
            <div className="flex-1">
              <input
                type="range"
                min="20"
                max="300"
                step="1"
                value={playback.state.tempo}
                onChange={handleTempoChange}
                className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
              <div className="text-center font-mono text-sm mt-1">{playback.state.tempo} BPM</div>
            </div>
            <button
              onClick={() => playback.adjustTempo(10)}
              className="w-10 h-10 bg-slate-700 hover:bg-slate-600 rounded flex items-center justify-center transition-colors"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Info Footer */}
      <div className="mt-6 pt-4 border-t border-slate-700 text-xs text-slate-400">
        <div className="grid grid-cols-2 gap-2">
          <div>
            Frame: {playback.state.frameIndex + 1} / {frames.length}
          </div>
          <div>
            Volume: {Math.round(masterVolume * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
}

export default PlaybackControls;
