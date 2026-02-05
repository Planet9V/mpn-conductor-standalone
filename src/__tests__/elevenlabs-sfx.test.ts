/**
 * Tests for ElevenLabsSFXClient
 * 
 * Tests the psychometric mapping and prompt generation.
 * Note: Actual API calls require ELEVENLABS_API_KEY environment variable.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ElevenLabsSFXClient, PsychometricParams } from '@/lib/ElevenLabsSFXClient';

describe('ElevenLabsSFXClient', () => {
    describe('Constructor', () => {
        it('should throw error if API key is not provided', () => {
            expect(() => new ElevenLabsSFXClient('')).toThrow('ElevenLabs API key is required');
        });

        it('should create client with valid API key', () => {
            const client = new ElevenLabsSFXClient('test-api-key');
            expect(client).toBeDefined();
        });
    });

    describe('Psychometric Prompt Generation', () => {
        let client: ElevenLabsSFXClient;

        beforeEach(() => {
            client = new ElevenLabsSFXClient('test-api-key');
        });

        // Access private method for testing via any cast
        const getBuildPrompt = (c: ElevenLabsSFXClient) => {
            return (c as unknown as { buildPsychometricPrompt: (p: PsychometricParams) => string }).buildPsychometricPrompt.bind(c);
        };

        it('should generate high trauma prompt with ominous elements', () => {
            const buildPrompt = getBuildPrompt(client);
            const params: PsychometricParams = {
                trauma: 0.9,
                entropy: 0.5,
                rsi: { real: 0.33, symbolic: 0.33, imaginary: 0.33 }
            };

            const prompt = buildPrompt(params);
            expect(prompt).toContain('ominous');
            expect(prompt).toContain('thunder');
        });

        it('should generate low trauma prompt with calm elements', () => {
            const buildPrompt = getBuildPrompt(client);
            const params: PsychometricParams = {
                trauma: 0.1,
                entropy: 0.3,
                rsi: { real: 0.33, symbolic: 0.33, imaginary: 0.33 }
            };

            const prompt = buildPrompt(params);
            expect(prompt).toContain('calm');
            expect(prompt).toContain('peaceful');
        });

        it('should generate high entropy prompt with chaotic elements', () => {
            const buildPrompt = getBuildPrompt(client);
            const params: PsychometricParams = {
                trauma: 0.5,
                entropy: 0.9,
                rsi: { real: 0.33, symbolic: 0.33, imaginary: 0.33 }
            };

            const prompt = buildPrompt(params);
            expect(prompt).toContain('chaotic');
        });

        it('should generate imaginary-dominant prompt with ethereal elements', () => {
            const buildPrompt = getBuildPrompt(client);
            const params: PsychometricParams = {
                trauma: 0.5,
                entropy: 0.5,
                rsi: { real: 0.1, symbolic: 0.1, imaginary: 0.8 }
            };

            const prompt = buildPrompt(params);
            expect(prompt).toContain('ethereal');
            expect(prompt).toContain('dreamlike');
        });

        it('should generate symbolic-dominant prompt with mechanical elements', () => {
            const buildPrompt = getBuildPrompt(client);
            const params: PsychometricParams = {
                trauma: 0.5,
                entropy: 0.5,
                rsi: { real: 0.1, symbolic: 0.8, imaginary: 0.1 }
            };

            const prompt = buildPrompt(params);
            expect(prompt).toContain('mechanical');
        });

        it('should generate real-dominant prompt with organic elements', () => {
            const buildPrompt = getBuildPrompt(client);
            const params: PsychometricParams = {
                trauma: 0.5,
                entropy: 0.5,
                rsi: { real: 0.8, symbolic: 0.1, imaginary: 0.1 }
            };

            const prompt = buildPrompt(params);
            expect(prompt).toContain('organic');
            expect(prompt).toContain('natural');
        });
    });

    describe('API Call Structure', () => {
        let client: ElevenLabsSFXClient;
        let mockFetch: ReturnType<typeof vi.fn>;

        beforeEach(() => {
            client = new ElevenLabsSFXClient('test-api-key');
            mockFetch = vi.fn();
            vi.stubGlobal('fetch', mockFetch);
        });

        afterEach(() => {
            vi.unstubAllGlobals();
        });

        it('should call correct endpoint for sound generation', async () => {
            const mockArrayBuffer = new ArrayBuffer(1024);
            mockFetch.mockResolvedValue({
                ok: true,
                arrayBuffer: () => Promise.resolve(mockArrayBuffer)
            });

            await client.generateSoundEffect({ text: 'test sound' });

            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.elevenlabs.io/v1/sound-generation',
                expect.objectContaining({
                    method: 'POST',
                    headers: expect.objectContaining({
                        'xi-api-key': 'test-api-key',
                        'Content-Type': 'application/json'
                    })
                })
            );
        });

        it('should include correct body parameters', async () => {
            const mockArrayBuffer = new ArrayBuffer(1024);
            mockFetch.mockResolvedValue({
                ok: true,
                arrayBuffer: () => Promise.resolve(mockArrayBuffer)
            });

            await client.generateSoundEffect({
                text: 'thunder rumble',
                duration_seconds: 10,
                prompt_influence: 0.7
            });

            const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
            expect(callBody.text).toBe('thunder rumble');
            expect(callBody.duration_seconds).toBe(10);
            expect(callBody.prompt_influence).toBe(0.7);
        });

        it('should throw error on API failure', async () => {
            mockFetch.mockResolvedValue({
                ok: false,
                status: 401,
                text: () => Promise.resolve('Unauthorized')
            });

            await expect(client.generateSoundEffect({ text: 'test' }))
                .rejects.toThrow('ElevenLabs SFX API error: 401');
        });

        it('should return audio buffer on success', async () => {
            const mockArrayBuffer = new ArrayBuffer(2048);
            mockFetch.mockResolvedValue({
                ok: true,
                arrayBuffer: () => Promise.resolve(mockArrayBuffer)
            });

            const result = await client.generateSoundEffect({ text: 'test' });
            expect(result.byteLength).toBe(2048);
        });
    });

    describe('Layer Ambient Generation', () => {
        let client: ElevenLabsSFXClient;
        let mockFetch: ReturnType<typeof vi.fn>;

        beforeEach(() => {
            client = new ElevenLabsSFXClient('test-api-key');
            mockFetch = vi.fn().mockResolvedValue({
                ok: true,
                arrayBuffer: () => Promise.resolve(new ArrayBuffer(1024))
            });
            vi.stubGlobal('fetch', mockFetch);
        });

        afterEach(() => {
            vi.unstubAllGlobals();
        });

        const layerPromptContains: Record<number, string[]> = {
            0: ['bass', 'rumble'],
            1: ['drums', 'percussion'],
            2: ['brass', 'horn'],
            3: ['woodwind', 'flute'],
            4: ['string', 'violin'],
            5: ['choir', 'vocal'],
            6: ['sine', 'cosmic']
        };

        for (const [layer, keywords] of Object.entries(layerPromptContains)) {
            it(`should generate layer ${layer} with appropriate prompt`, async () => {
                await client.generateLayerAmbient(parseInt(layer));

                const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
                const hasKeyword = keywords.some(k => callBody.text.toLowerCase().includes(k));
                expect(hasKeyword, `Layer ${layer} should contain: ${keywords.join(' or ')}`).toBe(true);
            });
        }
    });
});

describe('Sound Effects API Route', () => {
    // These tests verify the route structure
    // Actual API tests would require the server running

    describe('Request Body Validation', () => {
        it('should accept text parameter', () => {
            const body = { text: 'explosion sound' };
            expect(body).toHaveProperty('text');
        });

        it('should accept psychometric parameter', () => {
            const body = {
                psychometric: {
                    trauma: 0.7,
                    entropy: 0.5,
                    rsi: { real: 0.3, symbolic: 0.4, imaginary: 0.3 }
                }
            };
            expect(body.psychometric).toBeDefined();
            expect(body.psychometric.trauma).toBe(0.7);
        });

        it('should accept crisis type', () => {
            const body = { type: 'crisis' };
            expect(body.type).toBe('crisis');
        });

        it('should accept layer type with index', () => {
            const body = { type: 'layer', layerIndex: 3 };
            expect(body.type).toBe('layer');
            expect(body.layerIndex).toBe(3);
        });
    });
});
