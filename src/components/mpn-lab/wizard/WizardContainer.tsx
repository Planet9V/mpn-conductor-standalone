'use client';

import { useState, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, Check, Music, Wand2 } from 'lucide-react';
import { GenreStyleSelector } from './GenreStyleSelector';
import { TimbreInstrumentPicker, ActorInstrument } from './TimbreInstrumentPicker';
import { MusicalParametersPanel, MusicalParameters } from './MusicalParametersPanel';
import { ScorePreview } from './ScorePreview';
import { PlaybackControls } from './PlaybackControls';
import { OrchestrationOption } from '../mpn_orchestration_options';
import { STYLE_PRESETS } from '../styles';

interface WizardStep {
    id: string;
    title: string;
    description: string;
    icon: React.ReactNode;
}

interface WizardContainerProps {
    actors: Array<{
        id: string;
        name: string;
        disc: 'D' | 'I' | 'S' | 'C' | 'mixed';
    }>;
    orchestrationMode?: OrchestrationOption;
    onComplete?: (config: WizardConfiguration) => void;
}

export interface WizardConfiguration {
    style: string;
    instrumentAssignments: ActorInstrument[];
    parameters: MusicalParameters;
}

const WIZARD_STEPS: WizardStep[] = [
    {
        id: 'style',
        title: 'Genre & Style',
        description: 'Select the musical aesthetic',
        icon: <Music className="h-5 w-5" />
    },
    {
        id: 'instruments',
        title: 'Instruments',
        description: 'Assign instruments to characters',
        icon: <Music className="h-5 w-5" />
    },
    {
        id: 'parameters',
        title: 'Parameters',
        description: 'Fine-tune musical settings',
        icon: <Wand2 className="h-5 w-5" />
    },
    {
        id: 'preview',
        title: 'Preview',
        description: 'Review and generate',
        icon: <Check className="h-5 w-5" />
    }
];

export function WizardContainer({
    actors,
    orchestrationMode = OrchestrationOption.FULL_ORCHESTRA,
    onComplete
}: WizardContainerProps) {
    const [currentStep, setCurrentStep] = useState(0);
    const [selectedStyle, setSelectedStyle] = useState<string>('orchestral');
    const [instrumentAssignments, setInstrumentAssignments] = useState<ActorInstrument[]>([]);
    const [parameters, setParameters] = useState<MusicalParameters>({
        tempo: 120,
        key: 'C',
        mode: 'major',
        timeSignature: '4/4',
        dynamicRange: { min: 'p', max: 'f' }
    });

    const currentStylePreset = STYLE_PRESETS[selectedStyle];

    const handleNext = useCallback(() => {
        if (currentStep < WIZARD_STEPS.length - 1) {
            setCurrentStep(currentStep + 1);
        }
    }, [currentStep]);

    const handlePrevious = useCallback(() => {
        if (currentStep > 0) {
            setCurrentStep(currentStep - 1);
        }
    }, [currentStep]);

    const handleComplete = useCallback(() => {
        const config: WizardConfiguration = {
            style: selectedStyle,
            instrumentAssignments,
            parameters
        };
        onComplete?.(config);
    }, [selectedStyle, instrumentAssignments, parameters, onComplete]);

    const canProceed = (): boolean => {
        switch (currentStep) {
            case 0:
                return !!selectedStyle;
            case 1:
                return instrumentAssignments.length === actors.length;
            case 2:
                return true;
            case 3:
                return true;
            default:
                return false;
        }
    };

    const renderStepContent = () => {
        const stepId = WIZARD_STEPS[currentStep].id;

        switch (stepId) {
            case 'style':
                return (
                    <GenreStyleSelector
                        selectedStyle={selectedStyle}
                        onStyleSelect={setSelectedStyle}
                    />
                );

            case 'instruments':
                return (
                    <TimbreInstrumentPicker
                        actors={actors}
                        orchestrationMode={orchestrationMode}
                        onInstrumentChange={setInstrumentAssignments}
                        initialAssignments={instrumentAssignments}
                    />
                );

            case 'parameters':
                return (
                    <MusicalParametersPanel
                        parameters={parameters}
                        onParametersChange={setParameters}
                        styleConstraints={
                            currentStylePreset
                                ? {
                                      tempoRange: currentStylePreset.rhythm.tempo_range,
                                      preferredModes: currentStylePreset.harmony.preferred_modes
                                  }
                                : undefined
                        }
                    />
                );

            case 'preview':
                return (
                    <div className="space-y-6">
                        <ScorePreview
                            measures={8}
                            actors={instrumentAssignments.map((a) => ({
                                id: a.actorId,
                                name: a.actorName,
                                instrument: a.selectedInstrument
                            }))}
                            timeSignature={parameters.timeSignature}
                        />

                        <Card className="p-6 space-y-4">
                            <h3 className="font-semibold text-lg">Configuration Summary</h3>
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <div className="text-sm text-muted-foreground">Style</div>
                                    <div className="font-medium">
                                        {STYLE_PRESETS[selectedStyle]?.name || selectedStyle}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Tempo</div>
                                    <div className="font-medium">{parameters.tempo} BPM</div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Key</div>
                                    <div className="font-medium">
                                        {parameters.key} {parameters.mode}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Time Signature</div>
                                    <div className="font-medium">{parameters.timeSignature}</div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Dynamic Range</div>
                                    <div className="font-medium">
                                        {parameters.dynamicRange.min} - {parameters.dynamicRange.max}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-sm text-muted-foreground">Actors</div>
                                    <div className="font-medium">{actors.length} characters</div>
                                </div>
                            </div>

                            <div className="border-t pt-4">
                                <div className="text-sm text-muted-foreground mb-2">
                                    Instrument Assignments
                                </div>
                                <div className="space-y-1">
                                    {instrumentAssignments.map((assignment) => (
                                        <div
                                            key={assignment.actorId}
                                            className="flex justify-between text-sm"
                                        >
                                            <span>{assignment.actorName}</span>
                                            <span className="font-medium">
                                                {assignment.selectedInstrument.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </Card>
                    </div>
                );

            default:
                return null;
        }
    };

    return (
        <div className="max-w-7xl mx-auto space-y-6">
            {/* Step Indicator */}
            <div className="flex items-center justify-between">
                {WIZARD_STEPS.map((step, index) => (
                    <div
                        key={step.id}
                        className={`flex items-center ${
                            index < WIZARD_STEPS.length - 1 ? 'flex-1' : ''
                        }`}
                    >
                        <div className="flex flex-col items-center gap-2">
                            <div
                                className={`flex items-center justify-center w-12 h-12 rounded-full border-2 transition-all ${
                                    index === currentStep
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : index < currentStep
                                        ? 'border-primary bg-primary/10 text-primary'
                                        : 'border-muted bg-background text-muted-foreground'
                                }`}
                            >
                                {index < currentStep ? (
                                    <Check className="h-5 w-5" />
                                ) : (
                                    step.icon
                                )}
                            </div>
                            <div className="text-center">
                                <div className="font-medium text-sm">{step.title}</div>
                                <div className="text-xs text-muted-foreground hidden sm:block">
                                    {step.description}
                                </div>
                            </div>
                        </div>
                        {index < WIZARD_STEPS.length - 1 && (
                            <div
                                className={`flex-1 h-0.5 mx-2 transition-all ${
                                    index < currentStep ? 'bg-primary' : 'bg-muted'
                                }`}
                            />
                        )}
                    </div>
                ))}
            </div>

            {/* Step Content */}
            <div className="min-h-[500px]">{renderStepContent()}</div>

            {/* Navigation */}
            <div className="flex items-center justify-between border-t pt-6">
                <Button
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={currentStep === 0}
                >
                    <ChevronLeft className="h-4 w-4 mr-2" />
                    Previous
                </Button>

                <div className="text-sm text-muted-foreground">
                    Step {currentStep + 1} of {WIZARD_STEPS.length}
                </div>

                {currentStep === WIZARD_STEPS.length - 1 ? (
                    <Button onClick={handleComplete} disabled={!canProceed()}>
                        <Check className="h-4 w-4 mr-2" />
                        Generate Score
                    </Button>
                ) : (
                    <Button onClick={handleNext} disabled={!canProceed()}>
                        Next
                        <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                )}
            </div>

            {/* Playback Controls - Always visible at bottom */}
            <PlaybackControls
                duration={180}
                currentTime={0}
                isPlaying={false}
                volume={75}
            />
        </div>
    );
}
