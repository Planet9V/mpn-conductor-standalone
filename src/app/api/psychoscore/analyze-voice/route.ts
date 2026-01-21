import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/psychoscore/analyze-voice
 * 
 * Analyzes uploaded audio to extract psychometric profile from speech.
 * Forwards to Python ML service for processing.
 * 
 * Request: multipart/form-data with 'audio' file (WAV/MP3)
 * Response: JSON psychometric profile
 */

const ML_SERVICE_URL = process.env.PSYCHOSCORE_INFERENCE_URL || 'http://localhost:8000';

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const audioFile = formData.get('audio') as File | null;

        if (!audioFile) {
            return NextResponse.json(
                { error: 'Missing required field: audio' },
                { status: 400 }
            );
        }

        // Validate file type
        const validTypes = ['audio/wav', 'audio/wave', 'audio/x-wav', 'audio/mpeg', 'audio/mp3'];
        if (!validTypes.some(type => audioFile.type.includes(type) || audioFile.name.endsWith('.wav') || audioFile.name.endsWith('.mp3'))) {
            return NextResponse.json(
                { error: 'Invalid file type. Supported: WAV, MP3' },
                { status: 400 }
            );
        }

        // Forward to Python ML service
        const mlFormData = new FormData();
        mlFormData.append('audio', audioFile);

        const mlResponse = await fetch(`${ML_SERVICE_URL}/analyze-voice`, {
            method: 'POST',
            body: mlFormData,
        });

        if (!mlResponse.ok) {
            const error = await mlResponse.text();
            return NextResponse.json(
                { error: `ML service error: ${error}` },
                { status: mlResponse.status }
            );
        }

        const psychometricProfile = await mlResponse.json();

        return NextResponse.json({
            success: true,
            profile: psychometricProfile,
            metadata: {
                filename: audioFile.name,
                size: audioFile.size,
                type: audioFile.type,
                analyzedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('Voice analysis error:', error);
        return NextResponse.json(
            { error: 'Internal server error during voice analysis' },
            { status: 500 }
        );
    }
}

/**
 * GET /api/psychoscore/analyze-voice
 * 
 * Health check and capability info.
 */
export async function GET() {
    return NextResponse.json({
        service: 'analyze-voice',
        version: '1.0.0',
        capabilities: [
            'paralinguistic_analysis',
            'speech_transcription',
            'personality_detection',
            'psychometric_fusion'
        ],
        supportedLanguages: ['en', 'de', 'nl', 'fr', 'es', 'it'],
        supportedFormats: ['wav', 'mp3'],
        maxFileSizeMB: 50
    });
}
