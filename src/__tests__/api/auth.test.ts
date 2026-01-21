/**
 * API Route Tests: /api/auth/login
 * Tests authentication flow including validation, password checking, and token generation
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '@/app/api/auth/login/route';

// Mock the database module
vi.mock('@/lib/db', () => ({
    db: {
        query: vi.fn(),
    },
}));

// Mock bcryptjs
vi.mock('bcryptjs', () => ({
    default: {
        compare: vi.fn(),
    },
}));

import { db } from '@/lib/db';
import bcrypt from 'bcryptjs';

describe('/api/auth/login', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('POST - Login', () => {
        it('should return 400 when email is missing', async () => {
            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: 'test123' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('Email and password are required');
        });

        it('should return 400 when password is missing', async () => {
            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(400);
            expect(data.error).toBe('Email and password are required');
        });

        it('should return 401 when user is not found', async () => {
            vi.mocked(db.query).mockResolvedValueOnce({ rows: [], rowCount: 0 } as any);

            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'notfound@example.com', password: 'test123' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(401);
            expect(data.error).toBe('Invalid credentials');
        });

        it('should return 401 when password is invalid', async () => {
            const mockUser = {
                id: 1,
                email: 'test@example.com',
                password_hash: 'hashedpassword',
                is_approved: true,
                role: 'user',
            };

            vi.mocked(db.query).mockResolvedValueOnce({ rows: [mockUser], rowCount: 1 } as any);
            vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);

            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com', password: 'wrongpassword' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(401);
            expect(data.error).toBe('Invalid credentials');
        });

        it('should return 403 when user is not approved', async () => {
            const mockUser = {
                id: 1,
                email: 'test@example.com',
                password_hash: 'hashedpassword',
                is_approved: false,
                role: 'user',
            };

            vi.mocked(db.query).mockResolvedValueOnce({ rows: [mockUser], rowCount: 1 } as any);
            vi.mocked(bcrypt.compare).mockResolvedValueOnce(true as never);

            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com', password: 'correctpassword' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(403);
            expect(data.error).toBe('Your account is pending administrator approval.');
        });

        it('should return 200 with user data and set cookie on successful login', async () => {
            const mockUser = {
                id: 1,
                name: 'Test User',
                email: 'test@example.com',
                password_hash: 'hashedpassword',
                is_approved: true,
                role: 'admin',
            };

            vi.mocked(db.query).mockResolvedValueOnce({ rows: [mockUser], rowCount: 1 } as any);
            vi.mocked(bcrypt.compare).mockResolvedValueOnce(true as never);

            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com', password: 'correctpassword' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(200);
            expect(data.id).toBe(1);
            expect(data.name).toBe('Test User');
            expect(data.email).toBe('test@example.com');
            expect(data.role).toBe('admin');

            // Check cookie is set
            const setCookie = response.headers.get('set-cookie');
            expect(setCookie).toContain('mpn_auth_token=');
        });

        it('should return 500 on database error', async () => {
            vi.mocked(db.query).mockRejectedValueOnce(new Error('Database connection failed'));

            const request = new Request('http://localhost/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: 'test@example.com', password: 'test123' }),
            });

            const response = await POST(request);
            const data = await response.json();

            expect(response.status).toBe(500);
            expect(data.error).toBe('Internal server error');
        });
    });
});
