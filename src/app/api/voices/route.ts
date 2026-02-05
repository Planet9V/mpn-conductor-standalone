import { NextResponse } from 'next/server';
import { voiceClient } from '@/lib/voice_client';

// Fallback voices for when ElevenLabs API is unavailable
// Note: Preview URLs are null to prevent "no supported source" errors
const FALLBACK_VOICES = [
    { id: 'rachel', name: 'Rachel', category: 'premade', labels: { gender: 'female', age: 'young', accent: 'american', description: 'warm' }, previewUrl: null },
    { id: 'antoni', name: 'Antoni', category: 'premade', labels: { gender: 'male', age: 'young', accent: 'american', description: 'deep' }, previewUrl: null },
    { id: 'bella', name: 'Bella', category: 'premade', labels: { gender: 'female', age: 'young', accent: 'american', description: 'soft' }, previewUrl: null },
    { id: 'josh', name: 'Josh', category: 'premade', labels: { gender: 'male', age: 'young', accent: 'american', description: 'dynamic' }, previewUrl: null },
    { id: 'arnold', name: 'Arnold', category: 'premade', labels: { gender: 'male', age: 'middle aged', accent: 'american', description: 'authoritative' }, previewUrl: null },
    { id: 'adam', name: 'Adam', category: 'premade', labels: { gender: 'male', age: 'middle aged', accent: 'american', description: 'narrator' }, previewUrl: null },
    { id: 'sam', name: 'Sam', category: 'premade', labels: { gender: 'male', age: 'young', accent: 'american', description: 'young' }, previewUrl: null },
    { id: 'dolores', name: 'Dolores', category: 'premade', labels: { gender: 'female', age: 'young', accent: 'american', description: 'strong' }, previewUrl: null },
];

export async function GET() {
    try {
        const voices = await voiceClient.getVoices();

        // If no voices returned (no API key), use fallback
        if (!voices || voices.length === 0) {
            console.log('[Voices API] No ElevenLabs API key or voices returned, using fallback voices');
            return NextResponse.json({ voices: FALLBACK_VOICES });
        }

        // Return voices with essential metadata for the frontend
        return NextResponse.json({
            voices: voices.map(v => ({
                id: v.voice_id,
                name: v.name,
                category: v.category,
                labels: v.labels,
                previewUrl: v.preview_url,
                description: v.description
            }))
        });
    } catch (error) {
        console.error('[Voices API] Error:', error);
        // Return fallback voices on error instead of error response
        return NextResponse.json({ voices: FALLBACK_VOICES });
    }
}

