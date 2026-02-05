'use client';

import { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Maximize2, FileText } from 'lucide-react';

interface ScorePreviewProps {
    measures?: number;
    actors: Array<{
        id: string;
        name: string;
        instrument: string;
    }>;
    timeSignature: string;
    clef?: string;
}

export function ScorePreview({
    measures = 8,
    actors,
    timeSignature = '4/4',
    clef = 'treble'
}: ScorePreviewProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [zoom, setZoom] = useState(1.0);
    const [vexFlowLoaded, setVexFlowLoaded] = useState(false);

    useEffect(() => {
        // Dynamically load VexFlow if not already loaded
        if (typeof window !== 'undefined' && !window.Vex) {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/vexflow@4.2.2/build/cjs/vexflow.js';
            script.async = true;
            script.onload = () => setVexFlowLoaded(true);
            document.body.appendChild(script);

            return () => {
                document.body.removeChild(script);
            };
        } else {
            setVexFlowLoaded(true);
        }
    }, []);

    useEffect(() => {
        if (!vexFlowLoaded || !containerRef.current || actors.length === 0) return;

        // Clear previous rendering
        containerRef.current.innerHTML = '';

        try {
            const VF = window.Vex.Flow;
            const div = containerRef.current;

            // Calculate dimensions
            const width = Math.max(800, div.clientWidth);
            const staffHeight = 120;
            const height = staffHeight * Math.min(actors.length, 4) + 100;

            // Create renderer
            const renderer = new VF.Renderer(div, VF.Renderer.Backends.SVG);
            renderer.resize(width * zoom, height * zoom);
            const context = renderer.getContext();
            context.scale(zoom, zoom);

            // Determine how many staves to show (max 4, scrollable if more)
            const visibleActors = actors.slice(0, 4);

            // Create a system with multiple staves
            visibleActors.forEach((actor, index) => {
                const yPosition = 40 + index * staffHeight;

                // Create staff
                const staff = new VF.Stave(10, yPosition, width - 20);

                // Add clef, time signature, and key signature on first measure
                staff.addClef(getClefForInstrument(actor.instrument));
                staff.addTimeSignature(timeSignature);
                staff.addKeySignature('C'); // Default to C major

                staff.setContext(context).draw();

                // Add instrument name
                context.save();
                context.setFont('Arial', 12, '');
                context.fillText(
                    `${actor.name} (${actor.instrument})`,
                    15,
                    yPosition - 5
                );
                context.restore();

                // Create sample notes for preview
                const notes = generateSampleNotes(actor.instrument, timeSignature);

                // Create a voice
                const voice = new VF.Voice({
                    num_beats: getBeatsFromTimeSignature(timeSignature),
                    beat_value: getBeatValueFromTimeSignature(timeSignature)
                });
                voice.addTickables(notes);

                // Format and draw
                new VF.Formatter()
                    .joinVoices([voice])
                    .format([voice], width - 100);

                voice.draw(context, staff);
            });

            // Add scrollable indicator if more than 4 actors
            if (actors.length > 4) {
                context.save();
                context.setFont('Arial', 10, 'italic');
                context.fillText(
                    `+ ${actors.length - 4} more staves (scroll to view all)`,
                    15,
                    height - 10
                );
                context.restore();
            }
        } catch (error) {
            console.error('VexFlow rendering error:', error);
        }
    }, [vexFlowLoaded, actors, timeSignature, zoom, measures]);

    const getClefForInstrument = (instrument: string): string => {
        const bassInstruments = ['tuba', 'contrabass', 'cello', 'bassoon', 'trombone'];
        const altoInstruments = ['viola'];

        if (bassInstruments.some(i => instrument.toLowerCase().includes(i))) {
            return 'bass';
        }
        if (altoInstruments.some(i => instrument.toLowerCase().includes(i))) {
            return 'alto';
        }
        return 'treble';
    };

    const getBeatsFromTimeSignature = (timeSig: string): number => {
        return parseInt(timeSig.split('/')[0]);
    };

    const getBeatValueFromTimeSignature = (timeSig: string): number => {
        return parseInt(timeSig.split('/')[1]);
    };

    const generateSampleNotes = (instrument: string, timeSig: string): any[] => {
        if (!window.Vex) return [];

        const VF = window.Vex.Flow;
        const beats = getBeatsFromTimeSignature(timeSig);
        const notes = [];

        // Generate simple ascending pattern
        const pitches = ['c/4', 'd/4', 'e/4', 'f/4', 'g/4', 'a/4', 'b/4', 'c/5'];

        for (let i = 0; i < beats; i++) {
            notes.push(
                new VF.StaveNote({
                    keys: [pitches[i % pitches.length]],
                    duration: 'q' // quarter note
                })
            );
        }

        return notes;
    };

    const handleZoomIn = () => {
        setZoom(Math.min(zoom + 0.1, 2.0));
    };

    const handleZoomOut = () => {
        setZoom(Math.max(zoom - 0.1, 0.5));
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold tracking-tight">Score Preview</h2>
                    <p className="text-muted-foreground">
                        First {measures} measures - {actors.length} voice{actors.length !== 1 ? 's' : ''}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={handleZoomOut}
                        disabled={zoom <= 0.5}
                    >
                        <ZoomOut className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground min-w-[60px] text-center">
                        {Math.round(zoom * 100)}%
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={handleZoomIn}
                        disabled={zoom >= 2.0}
                    >
                        <ZoomIn className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            <Card className="overflow-hidden">
                <CardContent className="p-0">
                    {!vexFlowLoaded ? (
                        <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                            <div className="text-center space-y-2">
                                <FileText className="h-12 w-12 mx-auto opacity-50" />
                                <p>Loading score renderer...</p>
                            </div>
                        </div>
                    ) : actors.length === 0 ? (
                        <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                            <div className="text-center space-y-2">
                                <FileText className="h-12 w-12 mx-auto opacity-50" />
                                <p>Assign instruments to see score preview</p>
                            </div>
                        </div>
                    ) : (
                        <div
                            ref={containerRef}
                            className="w-full overflow-auto bg-white dark:bg-gray-900 p-4"
                            style={{
                                maxHeight: '600px',
                                minHeight: '400px'
                            }}
                        />
                    )}
                </CardContent>
            </Card>

            {actors.length > 4 && (
                <p className="text-sm text-muted-foreground text-center">
                    Showing {Math.min(4, actors.length)} of {actors.length} staves. Full score will be available after generation.
                </p>
            )}
        </div>
    );
}

// Extend window type for VexFlow
declare global {
    interface Window {
        Vex: any;
    }
}
