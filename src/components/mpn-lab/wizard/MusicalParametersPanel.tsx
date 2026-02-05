'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Select, SelectItem } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Music, Volume, Volume2, Clock, Key, RefreshCw } from 'lucide-react';

export interface MusicalParameters {
    tempo: number;
    key: string;
    mode: 'major' | 'minor';
    timeSignature: string;
    dynamicRange: {
        min: string;
        max: string;
    };
}

interface MusicalParametersPanelProps {
    parameters: MusicalParameters;
    onParametersChange: (params: MusicalParameters) => void;
    styleConstraints?: {
        tempoRange: [number, number];
        preferredModes: string[];
    };
}

const KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const TIME_SIGNATURES = ['3/4', '4/4', '5/4', '6/8', '7/8', '9/8', '12/8'];
const DYNAMICS = ['pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];

const DYNAMIC_DESCRIPTIONS = {
    pp: 'Pianissimo - Very soft',
    p: 'Piano - Soft',
    mp: 'Mezzo-piano - Moderately soft',
    mf: 'Mezzo-forte - Moderately loud',
    f: 'Forte - Loud',
    ff: 'Fortissimo - Very loud',
    fff: 'Fortississimo - Extremely loud'
};

export function MusicalParametersPanel({
    parameters,
    onParametersChange,
    styleConstraints
}: MusicalParametersPanelProps) {
    const [localParams, setLocalParams] = useState<MusicalParameters>(parameters);
    const [isMetronomePlaying, setIsMetronomePlaying] = useState(false);

    useEffect(() => {
        setLocalParams(parameters);
    }, [parameters]);

    const handleTempoChange = (value: number[]) => {
        const newParams = { ...localParams, tempo: value[0] };
        setLocalParams(newParams);
        onParametersChange(newParams);
    };

    const handleKeyChange = (key: string) => {
        const newParams = { ...localParams, key };
        setLocalParams(newParams);
        onParametersChange(newParams);
    };

    const handleModeChange = (mode: 'major' | 'minor') => {
        const newParams = { ...localParams, mode };
        setLocalParams(newParams);
        onParametersChange(newParams);
    };

    const handleTimeSignatureChange = (timeSignature: string) => {
        const newParams = { ...localParams, timeSignature };
        setLocalParams(newParams);
        onParametersChange(newParams);
    };

    const handleDynamicRangeChange = (type: 'min' | 'max', value: string) => {
        const newParams = {
            ...localParams,
            dynamicRange: {
                ...localParams.dynamicRange,
                [type]: value
            }
        };
        setLocalParams(newParams);
        onParametersChange(newParams);
    };

    const getTempoDescription = (tempo: number): string => {
        if (tempo < 60) return 'Largo - Very slow and broad';
        if (tempo < 76) return 'Adagio - Slow and stately';
        if (tempo < 108) return 'Andante - Walking pace';
        if (tempo < 120) return 'Moderato - Moderate tempo';
        if (tempo < 156) return 'Allegro - Fast and lively';
        if (tempo < 176) return 'Vivace - Very fast and lively';
        return 'Presto - Extremely fast';
    };

    const toggleMetronome = () => {
        setIsMetronomePlaying(!isMetronomePlaying);
        // Implement metronome audio here
    };

    const resetToDefaults = () => {
        const defaults: MusicalParameters = {
            tempo: 120,
            key: 'C',
            mode: 'major',
            timeSignature: '4/4',
            dynamicRange: { min: 'p', max: 'f' }
        };
        setLocalParams(defaults);
        onParametersChange(defaults);
    };

    const minTempo = styleConstraints?.tempoRange[0] || 30;
    const maxTempo = styleConstraints?.tempoRange[1] || 200;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-2">
                    <h2 className="text-2xl font-bold tracking-tight">Musical Parameters</h2>
                    <p className="text-muted-foreground">
                        Fine-tune tempo, key, dynamics, and rhythmic structure
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={resetToDefaults}
                >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Reset
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                {/* Tempo Section */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Clock className="h-5 w-5" />
                                Tempo
                            </CardTitle>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={toggleMetronome}
                                className={isMetronomePlaying ? 'text-primary' : ''}
                            >
                                <Music className="h-4 w-4" />
                            </Button>
                        </div>
                        <CardDescription>
                            {getTempoDescription(localParams.tempo)}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>BPM</Label>
                                <span className="text-2xl font-bold tabular-nums">
                                    {localParams.tempo}
                                </span>
                            </div>
                            <Slider
                                value={[localParams.tempo]}
                                min={minTempo}
                                max={maxTempo}
                                step={1}
                                onValueChange={handleTempoChange}
                            />
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>{minTempo}</span>
                                <span>{maxTempo}</span>
                            </div>
                        </div>

                        {styleConstraints && (
                            <div className="text-xs text-muted-foreground border-t pt-2">
                                Suggested range for selected style: {styleConstraints.tempoRange[0]}-{styleConstraints.tempoRange[1]} BPM
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Key & Mode Section */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Key className="h-5 w-5" />
                            Key & Mode
                        </CardTitle>
                        <CardDescription>
                            Tonal center and harmonic character
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Key</Label>
                            <Select
                                value={localParams.key}
                                onValueChange={handleKeyChange}
                            >
                                {KEYS.map((key) => (
                                    <SelectItem key={key} value={key}>
                                        {key}
                                    </SelectItem>
                                ))}
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Mode</Label>
                            <div className="flex gap-2">
                                <Button
                                    variant={localParams.mode === 'major' ? 'default' : 'outline'}
                                    className="flex-1"
                                    onClick={() => handleModeChange('major')}
                                >
                                    Major
                                </Button>
                                <Button
                                    variant={localParams.mode === 'minor' ? 'default' : 'outline'}
                                    className="flex-1"
                                    onClick={() => handleModeChange('minor')}
                                >
                                    Minor
                                </Button>
                            </div>
                        </div>

                        <div className="text-sm text-muted-foreground border-t pt-2">
                            Current: <span className="font-medium">{localParams.key} {localParams.mode}</span>
                        </div>
                    </CardContent>
                </Card>

                {/* Time Signature Section */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Music className="h-5 w-5" />
                            Time Signature
                        </CardTitle>
                        <CardDescription>
                            Rhythmic meter and pulse structure
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Meter</Label>
                            <div className="grid grid-cols-4 gap-2">
                                {TIME_SIGNATURES.map((sig) => (
                                    <Button
                                        key={sig}
                                        variant={localParams.timeSignature === sig ? 'default' : 'outline'}
                                        onClick={() => handleTimeSignatureChange(sig)}
                                        className="font-mono"
                                    >
                                        {sig}
                                    </Button>
                                ))}
                            </div>
                        </div>

                        <div className="text-sm text-muted-foreground border-t pt-2">
                            {localParams.timeSignature === '4/4' && 'Most common - Regular, march-like'}
                            {localParams.timeSignature === '3/4' && 'Waltz - Flowing, triple meter'}
                            {localParams.timeSignature === '6/8' && 'Compound duple - Lilting feel'}
                            {['5/4', '7/8'].includes(localParams.timeSignature) && 'Asymmetric - Complex, modern'}
                        </div>
                    </CardContent>
                </Card>

                {/* Dynamic Range Section */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg flex items-center gap-2">
                            <Volume2 className="h-5 w-5" />
                            Dynamic Range
                        </CardTitle>
                        <CardDescription>
                            Loudness variation from softest to loudest
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Minimum</Label>
                                <Select
                                    value={localParams.dynamicRange.min}
                                    onValueChange={(value) => handleDynamicRangeChange('min', value)}
                                >
                                    {DYNAMICS.map((dyn) => (
                                        <SelectItem key={dyn} value={dyn}>
                                            {dyn}
                                        </SelectItem>
                                    ))}
                                </Select>
                                <p className="text-xs text-muted-foreground">
                                    {DYNAMIC_DESCRIPTIONS[localParams.dynamicRange.min as keyof typeof DYNAMIC_DESCRIPTIONS]}
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label>Maximum</Label>
                                <Select
                                    value={localParams.dynamicRange.max}
                                    onValueChange={(value) => handleDynamicRangeChange('max', value)}
                                >
                                    {DYNAMICS.map((dyn) => (
                                        <SelectItem key={dyn} value={dyn}>
                                            {dyn}
                                        </SelectItem>
                                    ))}
                                </Select>
                                <p className="text-xs text-muted-foreground">
                                    {DYNAMIC_DESCRIPTIONS[localParams.dynamicRange.max as keyof typeof DYNAMIC_DESCRIPTIONS]}
                                </p>
                            </div>
                        </div>

                        <div className="text-sm text-muted-foreground border-t pt-2">
                            Range: <span className="font-medium">{localParams.dynamicRange.min} → {localParams.dynamicRange.max}</span>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
