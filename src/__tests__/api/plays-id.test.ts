/**
 * API Route Tests: /api/plays/[id]
 * Tests individual play operations: GET, PUT, DELETE
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET, PUT, DELETE } from '@/app/api/plays/[id]/route';
import { NextRequest } from 'next/server';

// Mock the database module
vi.mock('@/lib/db', () => ({
    db: {
        query: vi.fn(),
    },
}));

import { db } from '@/lib/db';

// Helper to create NextRequest with params
function createRequest(
    method: string,
    body?: object
): NextRequest {
    const url = 'http://localhost/api/plays/1';
    const init: RequestInit = {
        method,
        headers: { 'Content-Type': 'application/json' },
    };
    if (body) {
        init.body = JSON.stringify(body);
    }
    return new NextRequest(url, init);
}

describe('/api/plays/[id]', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('GET - Fetch single play', () => {
        it('should return a play by ID', async () => {
            const mockPlay = {
                id: 1,
                title: 'Hamlet',
                author: 'Shakespeare',
                year: '1600',
            };

            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [mockPlay],
                rowCount: 1,
            } as any);

            const request = createRequest('GET');
            const params = Promise.resolve({ id: '1' });

            const response = await GET(request, { params });
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.title).toBe('Hamlet');
            expect(data.id).toBe(1);
        });

        it('should return 404 when play not found', async () => {
            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [],
                rowCount: 0,
            } as any);

            const request = createRequest('GET');
            const params = Promise.resolve({ id: '999' });

            const response = await GET(request, { params });
            const data = await response.json();

            expect(response.status).toBe(404);
            expect(data.error).toBe('Play not found');
        });

        it('should return 400 when ID is missing', async () => {
            const request = createRequest('GET');
            const params = Promise.resolve({ id: '' });

            const response = await GET(request, { params });
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('Missing ID');
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query).mockRejectedValueOnce(new Error('DB error'));

            const request = createRequest('GET');
            const params = Promise.resolve({ id: '1' });

            const response = await GET(request, { params });
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Internal Server Error');
        });
    });

    describe('PUT - Update a play', () => {
        it('should update play fields', async () => {
            const updatedPlay = {
                id: 1,
                title: 'Hamlet (Revised)',
                author: 'Shakespeare',
                year: '1601',
            };

            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [updatedPlay],
                rowCount: 1,
            } as any);

            const request = createRequest('PUT', {
                title: 'Hamlet (Revised)',
                year: '1601',
            });
            const params = Promise.resolve({ id: '1' });

            const response = await PUT(request, { params });
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.title).toBe('Hamlet (Revised)');
            expect(data.year).toBe('1601');
        });

        it('should update processed_data as JSON', async () => {
            const processedData = { scenes: 5, characters: ['A', 'B'] };
            const updatedPlay = {
                id: 1,
                title: 'Test',
                processed_data: processedData,
            };

            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [updatedPlay],
                rowCount: 1,
            } as any);

            const request = createRequest('PUT', {
                processed_data: processedData,
            });
            const params = Promise.resolve({ id: '1' });

            const response = await PUT(request, { params });
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.processed_data).toEqual(processedData);
        });

        it('should return 400 when no fields provided', async () => {
            const request = createRequest('PUT', {});
            const params = Promise.resolve({ id: '1' });

            const response = await PUT(request, { params });
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('No fields to update');
        });

        it('should return 404 when play not found', async () => {
            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [],
                rowCount: 0,
            } as any);

            const request = createRequest('PUT', { title: 'Updated' });
            const params = Promise.resolve({ id: '999' });

            const response = await PUT(request, { params });
            const data = await response.json();

            expect(response.status).toBe(404);
            expect(data.error).toBe('Play not found');
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query).mockRejectedValueOnce(new Error('Update failed'));

            const request = createRequest('PUT', { title: 'Updated' });
            const params = Promise.resolve({ id: '1' });

            const response = await PUT(request, { params });
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Internal Server Error');
        });
    });

    describe('DELETE - Remove a play', () => {
        it('should delete a play and return it', async () => {
            const deletedPlay = {
                id: 1,
                title: 'Hamlet',
                author: 'Shakespeare',
            };

            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [deletedPlay],
                rowCount: 1,
            } as any);

            const request = createRequest('DELETE');
            const params = Promise.resolve({ id: '1' });

            const response = await DELETE(request, { params });
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.success).toBe(true);
            expect(data.deleted.title).toBe('Hamlet');
        });

        it('should return 400 when ID is missing', async () => {
            const request = createRequest('DELETE');
            const params = Promise.resolve({ id: '' });

            const response = await DELETE(request, { params });
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('Missing ID');
        });

        it('should return 404 when play not found', async () => {
            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [],
                rowCount: 0,
            } as any);

            const request = createRequest('DELETE');
            const params = Promise.resolve({ id: '999' });

            const response = await DELETE(request, { params });
            const data = await response.json();

            expect(response.status).toBe(404);
            expect(data.error).toBe('Play not found');
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query).mockRejectedValueOnce(new Error('Delete failed'));

            const request = createRequest('DELETE');
            const params = Promise.resolve({ id: '1' });

            const response = await DELETE(request, { params });
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Internal Server Error');
        });
    });
});
