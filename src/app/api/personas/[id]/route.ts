/**
 * Single Persona API Route
 * 
 * GET /api/personas/[id] - Get persona by ID
 * PATCH /api/personas/[id] - Update persona
 * DELETE /api/personas/[id] - Delete persona
 */

import { NextRequest, NextResponse } from 'next/server';
import { personaManager, UpdatePersonaRequest } from '@/lib/persona';

interface RouteParams {
    params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const persona = await personaManager.getById(id);

        if (!persona) {
            return NextResponse.json(
                { success: false, error: 'Persona not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: persona
        });
    } catch (error) {
        console.error('Persona GET error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to fetch persona' },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const body = await request.json() as UpdatePersonaRequest;

        const persona = await personaManager.update(id, body);

        if (!persona) {
            return NextResponse.json(
                { success: false, error: 'Persona not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: persona
        });
    } catch (error) {
        console.error('Persona PATCH error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to update persona' },
            { status: 500 }
        );
    }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const deleted = await personaManager.delete(id);

        if (!deleted) {
            return NextResponse.json(
                { success: false, error: 'Persona not found' },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: 'Persona deleted'
        });
    } catch (error) {
        console.error('Persona DELETE error:', error);
        return NextResponse.json(
            { success: false, error: 'Failed to delete persona' },
            { status: 500 }
        );
    }
}
