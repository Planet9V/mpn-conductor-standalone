'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectItem } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { User, Music, RefreshCw, Volume2, Info } from 'lucide-react';
import {
    ORCHESTRATION_OPTIONS,
    OrchestrationOption,
    getInstrumentsForDisc
} from '../mpn_orchestration_options';

export interface ActorInstrument {
    actorId: string;
    actorName: string;
    discProfile: 'D' | 'I' | 'S' | 'C' | 'mixed';
    selectedInstrument: string;
    recommendedInstruments: string[];
}

interface TimbreInstrumentPickerProps {
    actors: Array<{
        id: string;
        name: string;
        disc: 'D' | 'I' | 'S' | 'C' | 'mixed';
    }>;
    orchestrationMode: OrchestrationOption;
    onInstrumentChange: (assignments: ActorInstrument[]) => void;
    initialAssignments?: ActorInstrument[];
}

const DISC_DESCRIPTIONS = {
    D: 'Dominant - Bold, direct, results-oriented',
    I: 'Influencer - Expressive, enthusiastic, persuasive',
    S: 'Steady - Patient, reliable, supportive',
    C: 'Conscientious - Analytical, precise, systematic',
    mixed: 'Mixed - Balanced personality traits'
};

const INSTRUMENT_RANGES = {
    trumpet: 'E3-C6 (Bright, penetrating)',
    horn: 'F2-F5 (Warm, noble)',
    trombone: 'E2-F5 (Rich, powerful)',
    tuba: 'E1-F4 (Deep, foundational)',
    flute: 'C4-C7 (Bright, agile)',
    oboe: 'Bb3-A6 (Reedy, expressive)',
    clarinet: 'D3-C7 (Warm, versatile)',
    bassoon: 'Bb1-Eb5 (Dark, resonant)',
    piccolo: 'D5-C8 (Piercing, brilliant)',
    violin1: 'G3-E7 (Brilliant, expressive)',
    violin2: 'G3-E7 (Lyrical, supportive)',
    viola: 'C3-E6 (Warm, mellow)',
    cello: 'C2-C6 (Rich, singing)',
    contrabass: 'E1-C5 (Deep, foundational)',
    piano: 'A0-C8 (Full range, percussive)',
    harp: 'C1-G7 (Ethereal, delicate)',
    celesta: 'C4-C8 (Bell-like, magical)',
    organ: 'C1-C7 (Majestic, sustained)',
    timpani: 'E2-C4 (Thunderous, pitched)',
    snare: 'Unpitched (Sharp, rhythmic)',
    cymbals: 'Unpitched (Shimmering, climactic)',
    glockenspiel: 'G5-C8 (Bright, metallic)',
    xylophone: 'C4-C7 (Dry, percussive)',
};

export function TimbreInstrumentPicker({
    actors,
    orchestrationMode,
    onInstrumentChange,
    initialAssignments
}: TimbreInstrumentPickerProps) {
    const [assignments, setAssignments] = useState<ActorInstrument[]>([]);
    const [expandedActor, setExpandedActor] = useState<string | null>(null);

    useEffect(() => {
        if (initialAssignments && initialAssignments.length > 0) {
            setAssignments(initialAssignments);
        } else {
            // Auto-generate recommendations
            const newAssignments = actors.map((actor) => {
                const recommended = getInstrumentsForDisc(
                    orchestrationMode,
                    actor.disc === 'mixed' ? 'D' : actor.disc
                );
                return {
                    actorId: actor.id,
                    actorName: actor.name,
                    discProfile: actor.disc,
                    selectedInstrument: recommended[0] || 'piano',
                    recommendedInstruments: recommended
                };
            });
            setAssignments(newAssignments);
            onInstrumentChange(newAssignments);
        }
    }, [actors, orchestrationMode]);

    const handleInstrumentChange = (actorId: string, instrument: string) => {
        const updated = assignments.map((a) =>
            a.actorId === actorId ? { ...a, selectedInstrument: instrument } : a
        );
        setAssignments(updated);
        onInstrumentChange(updated);
    };

    const getAllAvailableInstruments = () => {
        const config = ORCHESTRATION_OPTIONS[orchestrationMode];
        const palette = config.instrumentPalette;
        return [
            ...palette.brass,
            ...palette.woodwind,
            ...palette.strings,
            ...palette.keyboard,
            ...palette.percussion,
            ...palette.other
        ];
    };

    const getDiscColor = (disc: string): string => {
        switch (disc) {
            case 'D': return 'bg-red-500/10 border-red-500/50';
            case 'I': return 'bg-yellow-500/10 border-yellow-500/50';
            case 'S': return 'bg-green-500/10 border-green-500/50';
            case 'C': return 'bg-blue-500/10 border-blue-500/50';
            default: return 'bg-gray-500/10 border-gray-500/50';
        }
    };

    return (
        <div className="space-y-6">
            <div className="space-y-2">
                <h2 className="text-2xl font-bold tracking-tight">Assign Instruments to Characters</h2>
                <p className="text-muted-foreground">
                    Match each character to an instrument based on their DISC personality profile
                </p>
            </div>

            <div className="grid gap-4">
                {assignments.map((assignment) => (
                    <Card
                        key={assignment.actorId}
                        className={`transition-all ${getDiscColor(assignment.discProfile)}`}
                    >
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <User className="h-5 w-5" />
                                    <div>
                                        <CardTitle className="text-lg">{assignment.actorName}</CardTitle>
                                        <CardDescription className="text-sm">
                                            DISC: {assignment.discProfile} - {DISC_DESCRIPTIONS[assignment.discProfile]}
                                        </CardDescription>
                                    </div>
                                </div>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setExpandedActor(
                                        expandedActor === assignment.actorId ? null : assignment.actorId
                                    )}
                                >
                                    <Info className="h-4 w-4" />
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor={`instrument-${assignment.actorId}`}>
                                    Selected Instrument
                                </Label>
                                <Select
                                    id={`instrument-${assignment.actorId}`}
                                    value={assignment.selectedInstrument}
                                    onValueChange={(value) => handleInstrumentChange(assignment.actorId, value)}
                                >
                                    {getAllAvailableInstruments().map((instrument) => (
                                        <SelectItem key={instrument} value={instrument}>
                                            {instrument.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                        </SelectItem>
                                    ))}
                                </Select>
                                {INSTRUMENT_RANGES[assignment.selectedInstrument as keyof typeof INSTRUMENT_RANGES] && (
                                    <p className="text-xs text-muted-foreground">
                                        Range: {INSTRUMENT_RANGES[assignment.selectedInstrument as keyof typeof INSTRUMENT_RANGES]}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label className="text-sm text-muted-foreground">
                                    Recommended Based on DISC Profile
                                </Label>
                                <div className="flex flex-wrap gap-2">
                                    {assignment.recommendedInstruments.slice(0, 3).map((instrument) => (
                                        <Button
                                            key={instrument}
                                            variant={assignment.selectedInstrument === instrument ? 'default' : 'outline'}
                                            size="sm"
                                            onClick={() => handleInstrumentChange(assignment.actorId, instrument)}
                                        >
                                            <Music className="h-3 w-3 mr-1" />
                                            {instrument.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                        </Button>
                                    ))}
                                </div>
                            </div>

                            {expandedActor === assignment.actorId && (
                                <div className="border-t pt-4 mt-4 space-y-2">
                                    <h4 className="font-medium text-sm">Timbral Characteristics</h4>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div>
                                            <span className="text-muted-foreground">Register: </span>
                                            <span className="font-medium">
                                                {assignment.selectedInstrument.includes('bass') ||
                                                 assignment.selectedInstrument === 'tuba' ||
                                                 assignment.selectedInstrument === 'cello' ? 'Low' :
                                                 assignment.selectedInstrument.includes('violin') ||
                                                 assignment.selectedInstrument === 'flute' ||
                                                 assignment.selectedInstrument === 'trumpet' ? 'High' : 'Mid'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Articulation: </span>
                                            <span className="font-medium">
                                                {assignment.selectedInstrument.includes('brass') ? 'Bold' :
                                                 assignment.selectedInstrument.includes('string') ? 'Smooth' :
                                                 'Varied'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
