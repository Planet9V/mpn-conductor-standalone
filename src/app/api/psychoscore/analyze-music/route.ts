import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/psychoscore/analyze-music
 * 
 * Analyzes uploaded audio to extract psychometric profile from music.
 * Forwards to Python ML service for processing.
 * 
 * Request: multipart/form-data with 'audio' file (WAV/MP3/FLAC)
 * Response: JSON psychometric profile with extracted features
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
        const validExtensions = ['.wav', '.mp3', '.m4a', '.ogg', '.flac'];
        const hasValidExt = validExtensions.some(ext => audioFile.name.toLowerCase().endsWith(ext));

        if (!hasValidExt) {
            return NextResponse.json(
                { error: `Invalid file type. Supported: ${validExtensions.join(', ')}` },
                { status: 400 }
            );
        }

        // Forward to Python ML service
        const mlFormData = new FormData();
        mlFormData.append('audio', audioFile);

        const mlResponse = await fetch(`${ML_SERVICE_URL}/analyze-music`, {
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

        const analysisResult = await mlResponse.json();

        return NextResponse.json({
            success: true,
            analysis: analysisResult,
            metadata: {
                filename: audioFile.name,
                size: audioFile.size,
                analyzedAt: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('Music analysis error:', error);
        return NextResponse.json(
            { error: 'Internal server error during music analysis' },
            { status: 500 }
        );
    }
}

/**
 * GET /api/psychoscore/analyze-music
 * 
 * Health check and capability info.
 */
export async function GET() {
    return NextResponse.json({
        service: 'analyze-music',
        version: '1.0.0',
        capabilities: [
            'clap_semantic_embedding',
            'tempo_detection',
            'key_detection',
            'mode_classification',
            'dynamics_analysis',
            'timbre_analysis',
            'psychometric_regression'
        ],
        supportedFormats: ['wav', 'mp3', 'm4a', 'ogg', 'flac'],
        maxFileSizeMB: 100
    });
}
