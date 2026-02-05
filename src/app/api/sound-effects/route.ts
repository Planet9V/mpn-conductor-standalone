/**
 * Sound Effects Generation API Route
 * 
 * POST /api/sound-effects
 * 
 * Generates AI-powered sound effects using ElevenLabs API.
 * Supports both direct text-to-SFX and psychometric mapping.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ElevenLabsSFXClient, PsychometricParams } from '@/lib/ElevenLabsSFXClient';

export async function POST(req: NextRequest) {
    const apiKey = process.env.ELEVENLABS_API_KEY;

    if (!apiKey) {
        console.error('[SFX API] ELEVENLABS_API_KEY not configured');
        return NextResponse.json(
            { error: 'ElevenLabs API key not configured' },
            { status: 500 }
        );
    }

    try {
        const body = await req.json();
        const { text, duration_seconds, prompt_influence, psychometric, type, layerIndex } = body;

        const client = new ElevenLabsSFXClient(apiKey);
        let audioBuffer: ArrayBuffer;

        // Route to appropriate generation method
        if (type === 'crisis') {
            // Generate crisis alert sound
            audioBuffer = await client.generateCrisisAlert();
        } else if (type === 'layer' && typeof layerIndex === 'number') {
            // Generate layer-specific ambient
            audioBuffer = await client.generateLayerAmbient(layerIndex);
        } else if (psychometric) {
            // Generate psychometrically-mapped ambient audio
            const params: PsychometricParams = {
                trauma: psychometric.trauma ?? 0.5,
                entropy: psychometric.entropy ?? 0.5,
                rsi: {
                    real: psychometric.rsi?.real ?? 0.33,
                    symbolic: psychometric.rsi?.symbolic ?? 0.33,
                    imaginary: psychometric.rsi?.imaginary ?? 0.33
                }
            };
            audioBuffer = await client.generatePsychometricAmbient(params);
        } else if (text) {
            // Direct text-to-SFX generation
            audioBuffer = await client.generateSoundEffect({
                text,
                duration_seconds: duration_seconds ?? 5,
                prompt_influence: prompt_influence ?? 0.3,
            });
        } else {
            return NextResponse.json(
                { error: 'Missing required parameters: text, psychometric, or type' },
                { status: 400 }
            );
        }

        // Return audio as binary response
        return new NextResponse(audioBuffer, {
            status: 200,
            headers: {
                'Content-Type': 'audio/mpeg',
                'Content-Length': audioBuffer.byteLength.toString(),
                'Cache-Control': 'private, max-age=3600'
            }
        });
    } catch (error) {
        console.error('[SFX API] Generation failed:', error);

        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: `Sound effect generation failed: ${message}` },
            { status: 500 }
        );
    }
}

/**
 * GET endpoint for health check
 */
export async function GET() {
    const hasApiKey = !!process.env.ELEVENLABS_API_KEY;

    return NextResponse.json({
        status: 'ok',
        service: 'ElevenLabs Sound Effects',
        configured: hasApiKey,
        endpoints: {
            text: 'POST with { text: string, duration_seconds?: number }',
            psychometric: 'POST with { psychometric: { trauma, entropy, rsi } }',
            crisis: 'POST with { type: "crisis" }',
            layer: 'POST with { type: "layer", layerIndex: number }'
        }
    });
}
