/**
 * Persona Sources API Route
 * 
 * Manage sources (scripts, speeches, podcasts) linked to a persona.
 * GET /api/personas/[id]/sources - List sources
 * POST /api/personas/[id]/sources - Add source and analyze
 */

import { NextRequest, NextResponse } from 'next/server';
import { personaManager, aiProfiler, PersonaSource, SourceType } from '@/lib/persona';

interface RouteParams {
    params: Promise<{ id: string }>;
}

interface AddSourceRequest {
    sourceType: SourceType;
    sourceTitle: string;
    sourceReference?: string;
    dialogue: string[];
    context?: string;
    filePath?: string;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const sources = await personaManager.getSources(id);

        return NextResponse.json({
            success: true,
            data: sources,
            count: sources.length
        });
    } catch (error) {
        console.error('Sources GET error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch sources' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const body = await request.json() as AddSourceRequest;

        // Validate
        if (!body.sourceType || !body.sourceTitle || !body.dialogue?.length) {
            return NextResponse.json(
                { success: false, error: 'sourceType, sourceTitle, and dialogue are required' },
                { status: 400 }
            );
        }

        // Get persona
        const persona = await personaManager.getById(id);
        if (!persona) {
            return NextResponse.json(
                { success: false, error: 'Persona not found' },
                { status: 404 }
            );
        }

        // Analyze dialogue with AI profiler
        const analysis = await aiProfiler.analyzeDialogue({
            characterName: persona.name,
            dialogue: body.dialogue,
            context: body.context,
            existingProfile: {
                disc: persona.psychometrics.disc,
                ocean: persona.psychometrics.ocean,
                darkTriad: persona.psychometrics.darkTriad,
                cognitiveBiases: persona.psychometrics.cognitiveBiases,
                rsi: persona.psychometrics.rsi,
                confidence: persona.confidenceScore
            }
        });

        // Create source record
        const source: Omit<PersonaSource, 'id' | 'personaId' | 'analyzedAt'> = {
            sourceType: body.sourceType,
            sourceTitle: body.sourceTitle,
            sourceReference: body.sourceReference,
            filePath: body.filePath,
            dialogueSamples: body.dialogue.slice(0, 10), // Store first 10 lines
            extractedTraits: analysis.traits,
            sentimentAnalysis: analysis.sentiment,
            confidenceDelta: analysis.traits.confidence - persona.confidenceScore,
            analyzerModel: 'anthropic/claude-3.5-sonnet'
        };

        // Add source to persona (accumulates traits)
        const updated = await personaManager.addSource(id, source);

        // Update backstory/desires/fears if inferred
        if (analysis.inferredBackstory || analysis.inferredDesires || analysis.inferredFears) {
            await personaManager.update(id, {
                backstory: persona.backstory
                    ? `${persona.backstory}\n\n---\n\n${analysis.inferredBackstory || ''}`
                    : analysis.inferredBackstory,
                worldview: analysis.inferredWorldview,
                addLifeEvents: analysis.inferredLifeEvents
            });
        }

        return NextResponse.json({
            success: true,
            data: {
                persona: updated,
                analysis: {
                    traits: analysis.traits,
                    inferredBackstory: analysis.inferredBackstory,
                    inferredDesires: analysis.inferredDesires,
                    inferredFears: analysis.inferredFears,
                    notes: analysis.analysisNotes
                }
            }
        }, { status: 201 });
    } catch (error) {
        console.error('Sources POST error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to add source' },
            { status: 500 }
        );
    }
}
