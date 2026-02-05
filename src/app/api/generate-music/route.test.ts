/**
 * Tests for ACE-Step Music Generation API
 * 
 * @module api/generate-music
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Mock fetch for ACE-Step API calls
const mockFetch = vi.fn();
global.fetch = mockFetch;

// Import after mocking
import { GET, POST } from './route';
import { NextRequest } from 'next/server';

describe('GET /api/generate-music', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should return healthy status when ACE-Step is running', async () => {
        mockFetch
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({ status: 'healthy' }),
            })
            .mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    checkpoint_path: '/app/checkpoints',
                    checkpoints_loaded: false,
                    bf16: 'false',
                    device: 'mps',
                    endpoints: ['/health', '/generate-from-psychometrics'],
                }),
            });

        const response = await GET();
        const data = await response.json();

        expect(data.success).toBe(true);
        expect(data.status).toBe('healthy');
        expect(data.modelInfo).toBeDefined();
    });

    it('should return 503 when ACE-Step is unavailable', async () => {
        mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

        const response = await GET();
        const data = await response.json();

        expect(response.status).toBe(503);
        expect(data.success).toBe(false);
        expect(data.status).toBe('error');
    });
});

describe('POST /api/generate-music', () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('should generate prompt from psychometric profile', async () => {
        const expectedPrompt = 'orchestral film score, melancholic, dark, theme for Hamlet';

        mockFetch.mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                status: 'prompt_generated',
                prompt: expectedPrompt,
                output_path: '/app/outputs/psycho_test.wav',
                message: 'Psychometric prompt generated.',
            }),
        });

        const request = new NextRequest('http://localhost/api/generate-music', {
            method: 'POST',
            body: JSON.stringify({
                psychometrics: {
                    trauma: 0.8,
                    entropy: 0.3,
                    rsi: { real: 0.2, symbolic: 0.5, imaginary: 0.3 },
                    disc: { D: 0.4, I: 0.6, S: 0.5, C: 0.3 },
                    dark_triad: { mach: 0.2, narc: 0.7, psych: 0.1 },
                },
                character_name: 'Hamlet',
                duration_seconds: 60,
            }),
        });

        const response = await POST(request);
        const data = await response.json();

        expect(data.success).toBe(true);
        expect(data.prompt).toBe(expectedPrompt);
        expect(data.output_path).toContain('/app/outputs/');
    });

    it('should return 400 when psychometrics is missing', async () => {
        const request = new NextRequest('http://localhost/api/generate-music', {
            method: 'POST',
            body: JSON.stringify({
                character_name: 'Hamlet',
            }),
        });

        const response = await POST(request);
        const data = await response.json();

        expect(response.status).toBe(400);
        expect(data.success).toBe(false);
        expect(data.message).toContain('Missing required field');
    });

    it('should handle ACE-Step errors gracefully', async () => {
        mockFetch.mockResolvedValueOnce({
            ok: false,
            status: 500,
            text: async () => 'Internal Server Error',
        });

        const request = new NextRequest('http://localhost/api/generate-music', {
            method: 'POST',
            body: JSON.stringify({
                psychometrics: {
                    trauma: 0.5,
                    entropy: 0.5,
                    rsi: { real: 0.33, symbolic: 0.34, imaginary: 0.33 },
                    disc: { D: 0.5, I: 0.5, S: 0.5, C: 0.5 },
                    dark_triad: { mach: 0.1, narc: 0.1, psych: 0.1 },
                },
            }),
        });

        const response = await POST(request);
        const data = await response.json();

        expect(response.status).toBe(500);
        expect(data.success).toBe(false);
    });
});
