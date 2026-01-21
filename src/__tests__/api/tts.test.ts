/**
 * API Route Tests: /api/tts
 * Tests Text-to-Speech synthesis with emotional mapping
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST, GET } from '@/app/api/tts/route';

// Mock voice client
vi.mock('@/lib/voice_client', () => ({
    voiceClient: {
        synthesize: vi.fn(),
    },
}));

// Mock emotional TTS renderer
vi.mock('@/lib/emotional_tts_renderer', () => ({
    mapPsychometricsToEmotion: vi.fn(),
}));

import { voiceClient } from '@/lib/voice_client';
import { mapPsychometricsToEmotion } from '@/lib/emotional_tts_renderer';

describe('/api/tts', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('POST - Synthesize speech', () => {
        it('should return 400 when text is missing', async () => {
            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({}),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('Text is required');
        });

        it('should return 400 when text is not a string', async () => {
            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: 123 }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('Text is required');
        });

        it('should synthesize audio with default style', async () => {
            const mockAudio = new Uint8Array([1, 2, 3, 4]).buffer;
            vi.mocked(voiceClient.synthesize).mockResolvedValueOnce(mockAudio as any);

            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: 'Hello world' }),
            });

            const response = await POST(request);

            expect(response.status).toBe(200);
            expect(response.headers.get('Content-Type')).toBe('audio/mpeg');
            expect(response.headers.get('X-Emotion-Style')).toBe('default');
        });

        it('should use provided style', async () => {
            const mockAudio = new Uint8Array([1, 2, 3, 4]).buffer;
            vi.mocked(voiceClient.synthesize).mockResolvedValueOnce(mockAudio as any);

            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: 'Hello world', style: 'excited' }),
            });

            const response = await POST(request);

            expect(response.status).toBe(200);
            expect(response.headers.get('X-Emotion-Style')).toBe('excited');
        });

        it('should map psychometrics to emotion style', async () => {
            const mockAudio = new Uint8Array([1, 2, 3, 4]).buffer;
            vi.mocked(voiceClient.synthesize).mockResolvedValueOnce(mockAudio as any);
            vi.mocked(mapPsychometricsToEmotion).mockReturnValueOnce({
                style: 'fearful',
                intensity: 0.8,
            } as any);

            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: 'Hello world',
                    psychometrics: {
                        trauma: 0.8,
                        entropy: 0.6,
                        rsi: { real: 0.3, symbolic: 0.5, imaginary: 0.2 },
                    },
                }),
            });

            const response = await POST(request);

            expect(response.status).toBe(200);
            expect(response.headers.get('X-Emotion-Style')).toBe('fearful');
            expect(mapPsychometricsToEmotion).toHaveBeenCalled();
        });

        it('should use custom voiceId', async () => {
            const mockAudio = new Uint8Array([1, 2, 3, 4]).buffer;
            vi.mocked(voiceClient.synthesize).mockResolvedValueOnce(mockAudio as any);

            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: 'Hello world', voiceId: 'custom-voice-id' }),
            });

            await POST(request);

            expect(voiceClient.synthesize).toHaveBeenCalledWith(
                'Hello world',
                'custom-voice-id',
                expect.any(Object)
            );
        });

        it('should return 500 when synthesis fails', async () => {
            vi.mocked(voiceClient.synthesize).mockResolvedValueOnce(null as any);

            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: 'Hello world' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toContain('TTS synthesis failed');
        });

        it('should return 500 on internal error', async () => {
            vi.mocked(voiceClient.synthesize).mockRejectedValueOnce(new Error('API error'));

            const request = new Request('http://localhost/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: 'Hello world' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Internal server error');
        });
    });

    describe('GET - List available styles', () => {
        it('should return available emotion styles', async () => {
            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.provider).toBe('elevenlabs');
            expect(data.model).toBe('eleven_multilingual_v2');
            expect(data.styles).toBeInstanceOf(Array);
            expect(data.styles.length).toBeGreaterThan(0);
        });

        it('should include usage documentation', async () => {
            const response = await GET();
            const data = await response.json();

            expect(data.usage).toBeDefined();
            expect(data.usage.method).toBe('POST');
            expect(data.usage.body.text).toBeDefined();
        });

        it('should include all expected emotion styles', async () => {
            const response = await GET();
            const data = await response.json();

            const styleNames = data.styles.map((s: any) => s.name);
            expect(styleNames).toContain('default');
            expect(styleNames).toContain('fearful');
            expect(styleNames).toContain('excited');
            expect(styleNames).toContain('sad');
            expect(styleNames).toContain('angry');
        });
    });
});
