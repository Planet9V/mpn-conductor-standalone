/**
 * Personas API Route
 * 
 * List and create personas.
 * GET /api/personas - List/search personas
 * POST /api/personas - Create new persona
 */

import { NextRequest, NextResponse } from 'next/server';
import { personaManager, CreatePersonaRequest, PersonaSearchQuery } from '@/lib/persona';

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);

        const query: PersonaSearchQuery = {};

        if (searchParams.has('name')) {
            query.name = searchParams.get('name')!;
        }
        if (searchParams.has('type')) {
            query.personaType = searchParams.get('type') as PersonaSearchQuery['personaType'];
        }
        if (searchParams.has('minConfidence')) {
            query.minConfidence = parseFloat(searchParams.get('minConfidence')!);
        }
        if (searchParams.has('worldview')) {
            query.worldview = searchParams.get('worldview') as PersonaSearchQuery['worldview'];
        }
        if (searchParams.has('template')) {
            query.isTemplate = searchParams.get('template') === 'true';
        }

        const personas = await personaManager.search(query);

        return NextResponse.json({
            success: true,
            data: personas,
            count: personas.length
        });
    } catch (error) {
        console.error('Personas GET error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch personas' },
            { status: 500 }
        );
    }
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json() as CreatePersonaRequest;

        // Validate required fields
        if (!body.name) {
            return NextResponse.json(
                { success: false, error: 'Name is required' },
                { status: 400 }
            );
        }

        if (!body.personaType) {
            body.personaType = 'character';
        }

        const persona = await personaManager.create(body);

        return NextResponse.json({
            success: true,
            data: persona
        }, { status: 201 });
    } catch (error) {
        console.error('Personas POST error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to create persona' },
            { status: 500 }
        );
    }
}
