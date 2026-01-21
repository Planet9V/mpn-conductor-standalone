/**
 * API Route Tests: /api/admin/users
 * Tests admin user management operations
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from '@/app/api/admin/users/route';

// Mock the database module
vi.mock('@/lib/db', () => ({
    db: {
        query: vi.fn(),
    },
}));

import { db } from '@/lib/db';

describe('/api/admin/users', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('GET - List all users', () => {
        it('should return empty array when no users exist', async () => {
            vi.mocked(db.query).mockResolvedValueOnce({
                rows: [],
                rowCount: 0,
            } as any);

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data).toEqual([]);
        });

        it('should return list of users with safe fields only', async () => {
            const mockUsers = [
                {
                    id: 1,
                    name: 'Admin User',
                    email: 'admin@example.com',
                    role: 'admin',
                    is_approved: true,
                    created_at: '2024-01-01',
                },
                {
                    id: 2,
                    name: 'Regular User',
                    email: 'user@example.com',
                    role: 'user',
                    is_approved: false,
                    created_at: '2024-01-02',
                },
            ];

            vi.mocked(db.query).mockResolvedValueOnce({
                rows: mockUsers,
                rowCount: 2,
            } as any);

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data).toHaveLength(2);
            expect(data[0].name).toBe('Admin User');
            expect(data[0].role).toBe('admin');
            // Verify password_hash is not included
            expect(data[0].password_hash).toBeUndefined();
        });

        it('should return users ordered by created_at DESC', async () => {
            const mockUsers = [
                { id: 2, name: 'Newer User', created_at: '2024-01-02' },
                { id: 1, name: 'Older User', created_at: '2024-01-01' },
            ];

            vi.mocked(db.query).mockResolvedValueOnce({
                rows: mockUsers,
                rowCount: 2,
            } as any);

            const response = await GET();
            const data = await response.json();

            expect(data[0].name).toBe('Newer User');
            expect(data[1].name).toBe('Older User');
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query).mockRejectedValueOnce(new Error('Database error'));

            const response = await GET();
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Failed to fetch users');
        });
    });
});
