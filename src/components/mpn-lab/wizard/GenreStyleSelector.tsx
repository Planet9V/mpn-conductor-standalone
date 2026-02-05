'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Button } from '@/components/ui/button';
import { Music, Volume2, Play, Pause } from 'lucide-react';
import { STYLE_PRESETS, MusicalStyle } from '../styles';

interface GenreStyleSelectorProps {
    selectedStyle?: string;
    onStyleSelect: (styleId: string) => void;
}

export function GenreStyleSelector({ selectedStyle, onStyleSelect }: GenreStyleSelectorProps) {
    const [hoveredStyle, setHoveredStyle] = useState<string | null>(null);
    const [playingPreview, setPlayingPreview] = useState<string | null>(null);

    const styles = Object.values(STYLE_PRESETS);

    const handlePreview = (styleId: string) => {
        if (playingPreview === styleId) {
            setPlayingPreview(null);
            // Stop audio preview
        } else {
            setPlayingPreview(styleId);
            // Play audio preview
        }
    };

    const getStyleColor = (style: MusicalStyle): string => {
        // Color coding based on density and dissonance
        const { texture, harmony } = style;
        if (harmony.dissonance_tolerance > 0.7) return 'border-red-500/50 hover:border-red-500';
        if (texture.density > 0.7) return 'border-purple-500/50 hover:border-purple-500';
        if (harmony.dissonance_tolerance < 0.3) return 'border-blue-500/50 hover:border-blue-500';
        return 'border-gray-500/50 hover:border-gray-500';
    };

    const getTempoDescription = (tempoRange: [number, number]): string => {
        const avg = (tempoRange[0] + tempoRange[1]) / 2;
        if (avg < 60) return 'Very Slow';
        if (avg < 90) return 'Slow';
        if (avg < 120) return 'Moderate';
        if (avg < 150) return 'Fast';
        return 'Very Fast';
    };

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight">Select Musical Style</h2>
                <p className="text-muted-foreground">
                    Choose the overall aesthetic and emotional palette for your composition
                </p>
            </div>

            <RadioGroup
                value={selectedStyle}
                onValueChange={onStyleSelect}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
                {styles.map((style) => (
                    <Card
                        key={style.id}
                        className={`cursor-pointer transition-all duration-200 ${
                            selectedStyle === style.id
                                ? 'ring-2 ring-primary border-primary shadow-lg'
                                : getStyleColor(style)
                        }`}
                        onMouseEnter={() => setHoveredStyle(style.id)}
                        onMouseLeave={() => setHoveredStyle(null)}
                    >
                        <CardHeader className="space-y-3">
                            <div className="flex items-start justify-between">
                                <RadioGroupItem value={style.id} className="mt-1">
                                    <Music className="h-4 w-4" />
                                </RadioGroupItem>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handlePreview(style.id);
                                    }}
                                >
                                    {playingPreview === style.id ? (
                                        <Pause className="h-4 w-4" />
                                    ) : (
                                        <Play className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                            <CardTitle className="text-lg">{style.name}</CardTitle>
                            <CardDescription className="text-sm line-clamp-2">
                                {style.description}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="grid grid-cols-2 gap-2 text-xs">
                                <div className="space-y-1">
                                    <div className="text-muted-foreground">Tempo</div>
                                    <div className="font-medium">
                                        {getTempoDescription(style.rhythm.tempo_range)}
                                    </div>
                                    <div className="text-muted-foreground text-xs">
                                        {style.rhythm.tempo_range[0]}-{style.rhythm.tempo_range[1]} BPM
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <div className="text-muted-foreground">Complexity</div>
                                    <div className="font-medium">
                                        {Math.round(style.harmony.complexity * 100)}%
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <div className="text-muted-foreground">Density</div>
                                    <div className="font-medium">
                                        {Math.round(style.texture.density * 100)}%
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <div className="text-muted-foreground">Dissonance</div>
                                    <div className="font-medium">
                                        {Math.round(style.harmony.dissonance_tolerance * 100)}%
                                    </div>
                                </div>
                            </div>

                            {hoveredStyle === style.id && (
                                <div className="text-xs text-muted-foreground border-t pt-3 mt-3">
                                    <div className="font-medium mb-1">Preferred Modes:</div>
                                    <div className="flex flex-wrap gap-1">
                                        {style.harmony.preferred_modes.map((mode) => (
                                            <span
                                                key={mode}
                                                className="px-2 py-0.5 bg-secondary rounded-full"
                                            >
                                                {mode}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </RadioGroup>
        </div>
    );
}
