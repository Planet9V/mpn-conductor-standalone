'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import {
    Play,
    Pause,
    Square,
    SkipBack,
    SkipForward,
    Volume2,
    VolumeX,
    Repeat,
    Shuffle
} from 'lucide-react';

interface PlaybackControlsProps {
    duration?: number; // Total duration in seconds
    currentTime?: number;
    isPlaying?: boolean;
    onPlayPause?: () => void;
    onStop?: () => void;
    onSeek?: (time: number) => void;
    onVolumeChange?: (volume: number) => void;
    volume?: number;
}

export function PlaybackControls({
    duration = 180,
    currentTime = 0,
    isPlaying = false,
    onPlayPause,
    onStop,
    onSeek,
    onVolumeChange,
    volume = 75
}: PlaybackControlsProps) {
    const [localIsPlaying, setLocalIsPlaying] = useState(isPlaying);
    const [localCurrentTime, setLocalCurrentTime] = useState(currentTime);
    const [localVolume, setLocalVolume] = useState(volume);
    const [isMuted, setIsMuted] = useState(false);
    const [isRepeat, setIsRepeat] = useState(false);
    const [isShuffle, setIsShuffle] = useState(false);
    const previousVolume = useRef(volume);

    // Sync with external state
    useEffect(() => {
        setLocalIsPlaying(isPlaying);
    }, [isPlaying]);

    useEffect(() => {
        setLocalCurrentTime(currentTime);
    }, [currentTime]);

    // Global keyboard listener for spacebar
    useEffect(() => {
        const handleKeyPress = (event: KeyboardEvent) => {
            // Only trigger if not typing in an input/textarea
            if (
                event.code === 'Space' &&
                !['INPUT', 'TEXTAREA'].includes((event.target as HTMLElement).tagName)
            ) {
                event.preventDefault();
                handlePlayPause();
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [localIsPlaying]);

    const handlePlayPause = useCallback(() => {
        setLocalIsPlaying((prev) => !prev);
        onPlayPause?.();
    }, [onPlayPause]);

    const handleStop = useCallback(() => {
        setLocalIsPlaying(false);
        setLocalCurrentTime(0);
        onStop?.();
    }, [onStop]);

    const handleSeek = useCallback((value: number[]) => {
        const newTime = value[0];
        setLocalCurrentTime(newTime);
        onSeek?.(newTime);
    }, [onSeek]);

    const handleVolumeChange = useCallback((value: number[]) => {
        const newVolume = value[0];
        setLocalVolume(newVolume);
        if (newVolume > 0) {
            setIsMuted(false);
        }
        onVolumeChange?.(newVolume);
    }, [onVolumeChange]);

    const handleMuteToggle = useCallback(() => {
        if (isMuted) {
            setLocalVolume(previousVolume.current);
            onVolumeChange?.(previousVolume.current);
            setIsMuted(false);
        } else {
            previousVolume.current = localVolume;
            setLocalVolume(0);
            onVolumeChange?.(0);
            setIsMuted(true);
        }
    }, [isMuted, localVolume, onVolumeChange]);

    const handleSkipBack = useCallback(() => {
        const newTime = Math.max(0, localCurrentTime - 10);
        setLocalCurrentTime(newTime);
        onSeek?.(newTime);
    }, [localCurrentTime, onSeek]);

    const handleSkipForward = useCallback(() => {
        const newTime = Math.min(duration, localCurrentTime + 10);
        setLocalCurrentTime(newTime);
        onSeek?.(newTime);
    }, [localCurrentTime, duration, onSeek]);

    const formatTime = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const progress = duration > 0 ? (localCurrentTime / duration) * 100 : 0;

    return (
        <Card className="sticky bottom-4 shadow-lg">
            <CardContent className="p-4 space-y-4">
                {/* Progress Bar */}
                <div className="space-y-2">
                    <Slider
                        value={[localCurrentTime]}
                        max={duration}
                        step={0.1}
                        onValueChange={handleSeek}
                        className="cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="tabular-nums">{formatTime(localCurrentTime)}</span>
                        <span className="tabular-nums">{formatTime(duration)}</span>
                    </div>
                </div>

                {/* Transport Controls */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        {/* Shuffle */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setIsShuffle(!isShuffle)}
                            className={isShuffle ? 'text-primary' : 'text-muted-foreground'}
                        >
                            <Shuffle className="h-4 w-4" />
                        </Button>

                        {/* Skip Back */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleSkipBack}
                        >
                            <SkipBack className="h-4 w-4" />
                        </Button>

                        {/* Play/Pause */}
                        <Button
                            variant="default"
                            size="icon"
                            onClick={handlePlayPause}
                            className="h-10 w-10"
                        >
                            {localIsPlaying ? (
                                <Pause className="h-5 w-5" />
                            ) : (
                                <Play className="h-5 w-5 ml-0.5" />
                            )}
                        </Button>

                        {/* Stop */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleStop}
                        >
                            <Square className="h-4 w-4" />
                        </Button>

                        {/* Skip Forward */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleSkipForward}
                        >
                            <SkipForward className="h-4 w-4" />
                        </Button>

                        {/* Repeat */}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setIsRepeat(!isRepeat)}
                            className={isRepeat ? 'text-primary' : 'text-muted-foreground'}
                        >
                            <Repeat className="h-4 w-4" />
                        </Button>
                    </div>

                    {/* Volume Control */}
                    <div className="flex items-center gap-2 min-w-[180px]">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={handleMuteToggle}
                        >
                            {isMuted || localVolume === 0 ? (
                                <VolumeX className="h-4 w-4" />
                            ) : (
                                <Volume2 className="h-4 w-4" />
                            )}
                        </Button>
                        <Slider
                            value={[localVolume]}
                            max={100}
                            step={1}
                            onValueChange={handleVolumeChange}
                            className="w-24"
                        />
                        <span className="text-xs text-muted-foreground w-8 tabular-nums">
                            {Math.round(localVolume)}%
                        </span>
                    </div>
                </div>

                {/* Keyboard Hint */}
                <div className="text-center">
                    <p className="text-xs text-muted-foreground">
                        Press <kbd className="px-1.5 py-0.5 bg-secondary rounded text-xs font-mono">Space</kbd> to play/pause
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
