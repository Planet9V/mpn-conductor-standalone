'use client';

/**
 * ScoreRenderer Integration Example
 *
 * Complete example showing how to integrate ScoreRenderer into
 * the MPN Wizard with real data loading, playback, and export.
 *
 * This demonstrates:
 * - Loading score data from API/database
 * - Real-time playback synchronization
 * - Audio synthesis with Tone.js
 * - Export functionality
 * - Responsive controls
 */

import React, { useState, useEffect } from 'react';
import ScoreRenderer from './ScoreRenderer';
import { useScorePlayback } from './useScorePlayback';
import type { PsychometricScoreFrame } from '../score_types';

// ============================================================================
// INTEGRATION COMPONENT
// ============================================================================

interface ScoreRendererIntegrationProps {
  // Data source
  scoreId?: string;
  playId?: string;
  variantId?: string;

  // Initial state
  autoLoad?: boolean;
  autoPlay?: boolean;

  // Callbacks
  onScoreLoad?: (frames: PsychometricScoreFrame[]) => void;
  onPlaybackComplete?: () => void;
  onError?: (error: Error) => void;
}

export default function ScoreRendererIntegration({
  scoreId,
  playId,
  variantId,
  autoLoad = true,
  autoPlay = false,
  onScoreLoad,
  onPlaybackComplete,
  onError
}: ScoreRendererIntegrationProps) {
  const [frames, setFrames] = useState<PsychometricScoreFrame[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load score data
  useEffect(() => {
    if (!autoLoad) return;
    if (!scoreId && !playId && !variantId) return;

    loadScoreData();
  }, [scoreId, playId, variantId, autoLoad]);

  const loadScoreData = async () => {
    setLoading(true);
    setError(null);

    try {
      let data: PsychometricScoreFrame[];

      // Option 1: Load from API
      if (variantId) {
        const response = await fetch(`/api/scores/variants/${variantId}`);
        if (!response.ok) throw new Error('Failed to load score variant');
        const variant = await response.json();
        data = variant.generated_score?.frames || [];
      }
      // Option 2: Load from database
      else if (scoreId) {
        const response = await fetch(`/api/scores/${scoreId}`);
        if (!response.ok) throw new Error('Failed to load score');
        const score = await response.json();
        data = score.frames || [];
      }
      // Option 3: Generate from play
      else if (playId) {
        const response = await fetch(`/api/scores/generate`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playId })
        });
        if (!response.ok) throw new Error('Failed to generate score');
        const score = await response.json();
        data = score.frames || [];
      }
      else {
        throw new Error('No valid data source provided');
      }

      setFrames(data);
      onScoreLoad?.(data);
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Unknown error');
      setError(error.message);
      onError?.(error);
      console.error('Score loading error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Playback hook
  const {
    currentFrameIndex,
    isPlaying,
    progress,
    play,
    pause,
    stop,
    seekToBar,
    playNote,
    setPlaybackRate,
    barsToShow,
    setBarsToShow
  } = useScorePlayback({
    frames,
    autoPlay,
    loop: false,
    onFrameChange: (index) => {
      // Could update external state, trigger animations, etc.
      console.log('Frame changed to:', index);
    },
    onComplete: () => {
      onPlaybackComplete?.();
    }
  });

  // Playback rate control
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);

  const handleSpeedChange = (speed: number) => {
    setSpeedMultiplier(speed);
    setPlaybackRate(speed);
  };

  // Loading state
  if (loading) {
    return (
      <div className="bg-gray-950 rounded-xl border border-white/10 p-12 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4" />
        <p className="text-white">Loading score...</p>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="bg-gray-950 rounded-xl border border-red-500/50 p-8 text-center">
        <div className="text-red-500 text-4xl mb-4">⚠</div>
        <h3 className="text-white font-bold mb-2">Error Loading Score</h3>
        <p className="text-gray-400 mb-4">{error}</p>
        <button
          onClick={loadScoreData}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  // Empty state
  if (frames.length === 0) {
    return (
      <div className="bg-gray-950 rounded-xl border border-white/10 p-12 text-center">
        <div className="text-gray-500 text-4xl mb-4">🎼</div>
        <h3 className="text-white font-bold mb-2">No Score Data</h3>
        <p className="text-gray-400 mb-4">
          Load a score to begin, or select a play to generate one.
        </p>
        <button
          onClick={loadScoreData}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded text-white font-medium"
        >
          Load Score
        </button>
      </div>
    );
  }

  // Main render
  return (
    <div className="space-y-4">
      {/* Playback Controls Panel */}
      <div className="bg-gray-900 rounded-xl border border-white/10 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-white font-bold">Playback Controls</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400">
              Bar {currentFrameIndex + 1} / {frames.length}
            </span>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-3 mb-4">
          <button
            onClick={stop}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded text-white text-sm"
            disabled={!isPlaying && currentFrameIndex === 0}
          >
            ⏹ Stop
          </button>

          <button
            onClick={isPlaying ? pause : play}
            className={`px-6 py-2 rounded text-white font-medium ${
              isPlaying
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-green-600 hover:bg-green-700'
            }`}
          >
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>

          <button
            onClick={() => seekToBar(Math.max(0, currentFrameIndex - 1))}
            className="px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded text-white text-sm"
            disabled={currentFrameIndex === 0}
          >
            ⏮ Prev
          </button>

          <button
            onClick={() => seekToBar(Math.min(frames.length - 1, currentFrameIndex + 1))}
            className="px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded text-white text-sm"
            disabled={currentFrameIndex >= frames.length - 1}
          >
            ⏭ Next
          </button>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Settings */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Playback Speed
            </label>
            <select
              value={speedMultiplier}
              onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
            >
              <option value="0.5">0.5x (Half Speed)</option>
              <option value="0.75">0.75x</option>
              <option value="1">1x (Normal)</option>
              <option value="1.25">1.25x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2x (Double Speed)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Bars to Display
            </label>
            <select
              value={barsToShow}
              onChange={(e) => setBarsToShow(parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-white text-sm"
            >
              <option value="4">4 bars</option>
              <option value="8">8 bars</option>
              <option value="12">12 bars</option>
              <option value="16">16 bars (Recommended)</option>
              <option value="20">20 bars</option>
              <option value="24">24 bars</option>
              <option value="32">32 bars</option>
            </select>
          </div>
        </div>
      </div>

      {/* Score Renderer */}
      <ScoreRenderer
        frames={frames.slice(0, barsToShow)}
        currentFrameIndex={currentFrameIndex}
        isPlaying={isPlaying}
        barsToShow={barsToShow}
        onNoteClick={playNote}
        onBarClick={seekToBar}
        showControls={true}
      />

      {/* Score Info Panel */}
      <div className="bg-gray-900 rounded-xl border border-white/10 p-4">
        <h3 className="text-white font-bold mb-3">Current Frame Information</h3>

        {frames[currentFrameIndex] && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-gray-400 mb-1">Speaker</p>
              <p className="text-white font-medium">
                {frames[currentFrameIndex].speaker || 'None'}
              </p>
            </div>

            <div>
              <p className="text-gray-400 mb-1">Harmony</p>
              <p className="text-white font-medium">
                {frames[currentFrameIndex].harmony.chord}
              </p>
            </div>

            <div>
              <p className="text-gray-400 mb-1">Key</p>
              <p className="text-white font-medium">
                {frames[currentFrameIndex].global.key}
              </p>
            </div>

            <div>
              <p className="text-gray-400 mb-1">Tempo</p>
              <p className="text-white font-medium">
                {frames[currentFrameIndex].global.tempo} BPM
              </p>
            </div>

            {frames[currentFrameIndex].scriptLine && (
              <div className="col-span-2 md:col-span-4">
                <p className="text-gray-400 mb-1">Script Line</p>
                <p className="text-white italic">
                  "{frames[currentFrameIndex].scriptLine}"
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Statistics */}
      <div className="bg-gray-900 rounded-xl border border-white/10 p-4">
        <h3 className="text-white font-bold mb-3">Score Statistics</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-gray-400 mb-1">Total Bars</p>
            <p className="text-white font-mono">{frames.length}</p>
          </div>

          <div>
            <p className="text-gray-400 mb-1">Actors</p>
            <p className="text-white font-mono">
              {frames[0]?.staves?.length || 0}
            </p>
          </div>

          <div>
            <p className="text-gray-400 mb-1">Time Signature</p>
            <p className="text-white font-mono">
              {frames[0]?.global.timeSignature || 'N/A'}
            </p>
          </div>

          <div>
            <p className="text-gray-400 mb-1">Avg Tempo</p>
            <p className="text-white font-mono">
              {Math.round(
                frames.reduce((sum, f) => sum + f.global.tempo, 0) / frames.length
              )} BPM
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
