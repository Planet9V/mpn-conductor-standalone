/**
 * API Route Tests: /api/plays
 * Tests CRUD operations for plays management
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET, POST } from '@/app/api/plays/route';

// Mock the database module
vi.mock('@/lib/db', () => ({
    db: {
        query: vi.fn(),
    },
}));

import { db } from '@/lib/db';

describe('/api/plays', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('GET - List all plays', () => {
        it('should return empty array when no plays exist', async () => {
            vi.mocked(db.query)
                .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any) // ensureTable
                .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any); // SELECT

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data).toEqual([]);
        });

        it('should return list of plays ordered by created_at DESC', async () => {
            const mockPlays = [
                { id: 2, title: 'Play B', created_at: '2024-01-02' },
                { id: 1, title: 'Play A', created_at: '2024-01-01' },
            ];

            vi.mocked(db.query)
                .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any) // ensureTable
                .mockResolvedValueOnce({ rows: mockPlays, rowCount: 2 } as any);

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data).toHaveLength(2);
            expect(data[0].title).toBe('Play B');
            expect(data[1].title).toBe('Play A');
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query).mockRejectedValueOnce(new Error('Connection failed'));

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Failed to fetch plays');
        });
    });

    describe('POST - Create a new play', () => {
        it('should create a play with minimal data', async () => {
            const newPlay = {
                id: 1,
                title: 'Hamlet',
                author: 'Shakespeare',
                year: '1600',
                theme: 'Tragedy',
                description: '',
                source_text: '',
                is_processed: false,
                processed_data: null,
            };

            vi.mocked(db.query)
                .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any) // ensureTable
                .mockResolvedValueOnce({ rows: [newPlay], rowCount: 1 } as any);

            const request = new Request('http://localhost/api/plays', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: 'Hamlet',
                    author: 'Shakespeare',
                    year: '1600',
                    theme: 'Tragedy',
                }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.title).toBe('Hamlet');
            expect(data.author).toBe('Shakespeare');
        });

        it('should create a play with full data including processed_data', async () => {
            const processedData = {
                scenes: [{ id: 1, name: 'Act 1' }],
                characters: ['Hamlet', 'Ophelia'],
            };

            const newPlay = {
                id: 1,
                title: 'Hamlet',
                author: 'Shakespeare',
                year: '1600',
                theme: 'Tragedy',
                description: 'A classic tragedy',
                source_text: 'To be or not to be...',
                is_processed: true,
                processed_data: processedData,
            };

            vi.mocked(db.query)
                .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any)
                .mockResolvedValueOnce({ rows: [newPlay], rowCount: 1 } as any);

            const request = new Request('http://localhost/api/plays', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: 'Hamlet',
                    author: 'Shakespeare',
                    year: '1600',
                    theme: 'Tragedy',
                    description: 'A classic tragedy',
                    source_text: 'To be or not to be...',
                    is_processed: true,
                    processed_data: processedData,
                }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.is_processed).toBe(true);
            expect(data.processed_data).toEqual(processedData);
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query)
                .mockResolvedValueOnce({ rows: [], rowCount: 0 } as any)
                .mockRejectedValueOnce(new Error('Insert failed'));

            const request = new Request('http://localhost/api/plays', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: 'Test Play' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Failed to create play');
        });
    });
});
