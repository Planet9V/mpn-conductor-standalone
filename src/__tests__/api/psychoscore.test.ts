/**
 * API Route Tests: /api/psychoscore/generate
 * Tests PSYCHOSCORE inference proxy including rate limiting and validation
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST, GET } from '@/app/api/psychoscore/generate/route';
import { NextRequest } from 'next/server';

// Mock global fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('/api/psychoscore/generate', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    describe('POST - Generate psychoscore', () => {
        it('should forward valid request to inference server', async () => {
            const mockResponse = {
                midi: 'base64encodedmidi',
                score: { notes: [] },
                metadata: { tempo: 120 },
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: async () => mockResponse,
            });

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({
                    trauma: 0.5,
                    entropy: 0.3,
                    disc: { D: 0.7, I: 0.5, S: 0.3, C: 0.6 },
                }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data).toEqual(mockResponse);
            expect(mockFetch).toHaveBeenCalledWith(
                expect.stringContaining('/generate'),
                expect.objectContaining({
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                })
            );
        });

        it('should return 400 when trauma is out of range', async () => {
            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ trauma: 1.5 }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('trauma must be between 0 and 1');
        });

        it('should return 400 when entropy is out of range', async () => {
            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ entropy: -0.5 }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('entropy must be between 0 and 1');
        });

        it('should apply default values for optional fields', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true }),
            });

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({}),
            });

            await POST(request);

            expect(mockFetch).toHaveBeenCalledWith(
                expect.any(String),
                expect.objectContaining({
                    body: expect.stringContaining('"trauma":0.3'),
                })
            );
        });

        it('should return 503 when inference server is unavailable', async () => {
            mockFetch.mockRejectedValueOnce(new TypeError('fetch failed'));

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ trauma: 0.5 }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(503);
            expect(data.error).toContain('PSYCHOSCORE server unavailable');
        });

        it('should forward inference server errors', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: false,
                status: 422,
                text: async () => 'Validation error',
            });

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ trauma: 0.5 }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(422);
            expect(data.error).toContain('Inference server error');
        });

        it('should handle DISC personality parameters', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true }),
            });

            const discParams = { D: 0.8, I: 0.6, S: 0.4, C: 0.7 };

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ disc: discParams }),
            });

            await POST(request);

            const fetchCall = mockFetch.mock.calls[0];
            const body = JSON.parse(fetchCall[1].body);
            expect(body.disc).toEqual(discParams);
        });

        it('should handle OCEAN personality parameters', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true }),
            });

            const oceanParams = { O: 0.7, C: 0.8, E: 0.5, A: 0.6, N: 0.3 };

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ ocean: oceanParams }),
            });

            await POST(request);

            const fetchCall = mockFetch.mock.calls[0];
            const body = JSON.parse(fetchCall[1].body);
            expect(body.ocean).toEqual(oceanParams);
        });

        it('should handle dark_triad parameters', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true }),
            });

            const darkTriad = {
                machiavellianism: 0.4,
                narcissism: 0.6,
                psychopathy: 0.2,
            };

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ dark_triad: darkTriad }),
            });

            await POST(request);

            const fetchCall = mockFetch.mock.calls[0];
            const body = JSON.parse(fetchCall[1].body);
            expect(body.dark_triad).toEqual(darkTriad);
        });

        it('should handle physics parameters', async () => {
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({ success: true }),
            });

            const physics = {
                hamiltonian_energy: 0.5,
                ising_spin: '+',
                granovetter_threshold: 0.3,
                lyapunov_exponent: 0.1,
            };

            const request = new NextRequest('http://localhost/api/psychoscore/generate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-forwarded-for': '127.0.0.1',
                },
                body: JSON.stringify({ physics }),
            });

            await POST(request);

            const fetchCall = mockFetch.mock.calls[0];
            const body = JSON.parse(fetchCall[1].body);
            expect(body.physics).toEqual(physics);
        });
    });

    describe('GET - Health check', () => {
        it('should return healthy when inference server responds', async () => {
            mockFetch.mockResolvedValueOnce({ ok: true });

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.status).toBe('healthy');
            expect(data.timestamp).toBeDefined();
        });

        it('should return unhealthy when inference server returns error', async () => {
            mockFetch.mockResolvedValueOnce({ ok: false });

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.status).toBe('unhealthy');
        });

        it('should return unavailable when cannot connect', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Connection refused'));

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.status).toBe('unavailable');
            expect(data.error).toBe('Cannot connect to inference server');
        });
    });
});
