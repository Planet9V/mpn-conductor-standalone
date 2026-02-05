'use client';

/**
 * WizardDemo - Example usage of the complete wizard system
 *
 * This demonstrates how to integrate the wizard components
 * into a Next.js page with proper state management.
 */

import { useState } from 'react';
import { WizardContainer, WizardConfiguration } from './WizardContainer';
import { OrchestrationOption } from '../mpn_orchestration_options';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

// Sample actor data - would typically come from script analysis
const SAMPLE_ACTORS = [
    { id: '1', name: 'Hamlet', disc: 'D' as const },
    { id: '2', name: 'Ophelia', disc: 'S' as const },
    { id: '3', name: 'Claudius', disc: 'C' as const },
    { id: '4', name: 'Gertrude', disc: 'I' as const },
    { id: '5', name: 'Horatio', disc: 'S' as const },
];

export function WizardDemo() {
    const [wizardComplete, setWizardComplete] = useState(false);
    const [generatedConfig, setGeneratedConfig] = useState<WizardConfiguration | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleWizardComplete = async (config: WizardConfiguration) => {
        console.log('Wizard completed with configuration:', config);

        // Simulate score generation
        setIsGenerating(true);

        // In a real implementation, this would call:
        // - GeniusComposer.generate(config)
        // - Or send to backend API for processing

        await new Promise(resolve => setTimeout(resolve, 2000));

        setGeneratedConfig(config);
        setIsGenerating(false);
        setWizardComplete(true);
    };

    const handleReset = () => {
        setWizardComplete(false);
        setGeneratedConfig(null);
        setIsGenerating(false);
    };

    if (wizardComplete && generatedConfig) {
        return (
            <div className="max-w-4xl mx-auto p-6 space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">Score Generation Complete</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <h3 className="font-semibold mb-2">Style Configuration</h3>
                                <div className="space-y-1 text-sm">
                                    <div><span className="text-muted-foreground">Style:</span> {generatedConfig.style}</div>
                                    <div><span className="text-muted-foreground">Tempo:</span> {generatedConfig.parameters.tempo} BPM</div>
                                    <div><span className="text-muted-foreground">Key:</span> {generatedConfig.parameters.key} {generatedConfig.parameters.mode}</div>
                                    <div><span className="text-muted-foreground">Time:</span> {generatedConfig.parameters.timeSignature}</div>
                                </div>
                            </div>
                            <div>
                                <h3 className="font-semibold mb-2">Instrument Assignments</h3>
                                <div className="space-y-1 text-sm">
                                    {generatedConfig.instrumentAssignments.map((assignment) => (
                                        <div key={assignment.actorId}>
                                            <span className="text-muted-foreground">{assignment.actorName}:</span>{' '}
                                            {assignment.selectedInstrument}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        <div className="border-t pt-4 space-x-2">
                            <Button onClick={handleReset}>Start New Composition</Button>
                            <Button variant="outline">Download Score</Button>
                            <Button variant="outline">Export MIDI</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (isGenerating) {
        return (
            <div className="max-w-4xl mx-auto p-6">
                <Card>
                    <CardContent className="flex items-center justify-center h-[400px]">
                        <div className="text-center space-y-4">
                            <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mx-auto" />
                            <h3 className="text-xl font-semibold">Generating Musical Score...</h3>
                            <p className="text-muted-foreground">
                                Applying psychometric analysis and orchestration rules
                            </p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="p-6">
            <div className="mb-8 text-center space-y-2">
                <h1 className="text-4xl font-bold">Musical Composition Wizard</h1>
                <p className="text-lg text-muted-foreground">
                    Configure style, instruments, and parameters to generate your musical score
                </p>
            </div>

            <WizardContainer
                actors={SAMPLE_ACTORS}
                orchestrationMode={OrchestrationOption.FULL_ORCHESTRA}
                onComplete={handleWizardComplete}
            />
        </div>
    );
}

/**
 * Usage in a Next.js page:
 *
 * // app/mpn-lab/wizard/page.tsx
 * import { WizardDemo } from '@/components/mpn-lab/wizard/WizardDemo';
 *
 * export default function WizardPage() {
 *     return <WizardDemo />;
 * }
 */
