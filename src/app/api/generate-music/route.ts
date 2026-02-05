/**
 * ACE-Step Music Generation API
 * 
 * Proxies requests to the ACE-Step container for psychometric-based music generation.
 * 
 * Endpoints:
 * - POST /api/generate-music - Generate music from psychometric profile
 * - GET /api/generate-music - Get ACE-Step service status
 * 
 * @author MPN Conductor Team
 * @version 1.0.0
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * ACE-Step service URL from environment.
 * Default: http://ace-step:8000 (Docker internal network)
 */
const ACE_STEP_URL = process.env.PSYCHOSCORE_SERVER_URL || 'http://localhost:8000';

/**
 * McKenney-Lacan psychometric profile input.
 */
interface PsychometricProfile {
    trauma: number;       // 0.0-1.0
    entropy: number;      // 0.0-1.0
    rsi: {
        real: number;
        symbolic: number;
        imaginary: number;
    };
    disc: {
        D: number;
        I: number;
        S: number;
        C: number;
    };
    dark_triad: {
        mach: number;
        narc: number;
        psych: number;
    };
    ocean?: {
        openness: number;
        conscientiousness: number;
        extraversion: number;
        agreeableness: number;
        neuroticism: number;
    };
}

interface GenerateMusicRequest {
    psychometrics: PsychometricProfile;
    character_name?: string;
    duration_seconds?: number;
}

interface GenerateMusicResponse {
    success: boolean;
    prompt?: string;
    output_path?: string;
    message: string;
    error?: string;
}

/**
 * GET /api/generate-music
 * 
 * Returns ACE-Step service status and available endpoints.
 */
export async function GET(): Promise<NextResponse> {
    try {
        // Check ACE-Step health
        const healthResponse = await fetch(`${ACE_STEP_URL}/health`, {
            method: 'GET',
            signal: AbortSignal.timeout(5000),
        });

        if (!healthResponse.ok) {
            return NextResponse.json({
                success: false,
                status: 'unhealthy',
                message: 'ACE-Step service is not responding',
                aceStepUrl: ACE_STEP_URL,
            }, { status: 503 });
        }

        // Get model info
        let modelInfo = null;
        try {
            const infoResponse = await fetch(`${ACE_STEP_URL}/model-info`, {
                method: 'GET',
                signal: AbortSignal.timeout(5000),
            });
            if (infoResponse.ok) {
                modelInfo = await infoResponse.json();
            }
        } catch {
            // Model info endpoint may not exist
        }

        return NextResponse.json({
            success: true,
            status: 'healthy',
            message: 'ACE-Step service is running',
            aceStepUrl: ACE_STEP_URL,
            modelInfo,
            endpoints: {
                health: `${ACE_STEP_URL}/health`,
                generate: `${ACE_STEP_URL}/generate-from-psychometrics`,
                simple: `${ACE_STEP_URL}/generate-simple`,
            }
        });

    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json({
            success: false,
            status: 'error',
            message: `Failed to connect to ACE-Step: ${message}`,
            aceStepUrl: ACE_STEP_URL,
        }, { status: 503 });
    }
}

/**
 * POST /api/generate-music
 * 
 * Generate music from McKenney-Lacan psychometric profile.
 * 
 * @param request - JSON body with psychometrics, character_name, duration_seconds
 * @returns Generated prompt and output path
 */
export async function POST(request: NextRequest): Promise<NextResponse<GenerateMusicResponse>> {
    try {
        const body: GenerateMusicRequest = await request.json();

        // Validate required fields
        if (!body.psychometrics) {
            return NextResponse.json({
                success: false,
                message: 'Missing required field: psychometrics',
            }, { status: 400 });
        }

        // Build request payload
        const payload = {
            trauma: body.psychometrics.trauma ?? 0.5,
            entropy: body.psychometrics.entropy ?? 0.5,
            rsi: body.psychometrics.rsi ?? { real: 0.33, symbolic: 0.34, imaginary: 0.33 },
            disc: body.psychometrics.disc ?? { D: 0.5, I: 0.5, S: 0.5, C: 0.5 },
            dark_triad: body.psychometrics.dark_triad ?? { mach: 0.1, narc: 0.1, psych: 0.1 },
            duration_seconds: body.duration_seconds ?? 30.0,
            character_name: body.character_name ?? null,
        };

        // Call ACE-Step API
        const response = await fetch(`${ACE_STEP_URL}/generate-from-psychometrics`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(30000), // 30s timeout for generation
        });

        if (!response.ok) {
            const errorText = await response.text();
            return NextResponse.json({
                success: false,
                message: `ACE-Step error: ${response.status}`,
                error: errorText,
            }, { status: response.status });
        }

        const result = await response.json();

        return NextResponse.json({
            success: true,
            prompt: result.prompt,
            output_path: result.output_path,
            message: result.message,
        });

    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.error('[generate-music] Error:', message);

        return NextResponse.json({
            success: false,
            message: 'Failed to generate music',
            error: message,
        }, { status: 500 });
    }
}
