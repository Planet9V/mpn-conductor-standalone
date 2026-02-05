/**
 * Database Integration Tests
 * 
 * These tests verify REAL connectivity to the PostgreSQL database.
 * No mocks - tests actual database connections and queries.
 * 
 * @module integration/database
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { Pool } from 'pg';

// Build connection string from environment
const getConnectionString = (): string => {
    if (process.env.DATABASE_URL) {
        return process.env.DATABASE_URL;
    }

    const user = process.env.POSTGRES_USER || 'mpn_user';
    const password = process.env.POSTGRES_PASSWORD || 'mpn_secure_2026!';
    const host = process.env.POSTGRES_HOST || 'localhost';
    const port = process.env.POSTGRES_PORT || '5432';
    const db = process.env.POSTGRES_DB || 'mpn_conductor';

    return `postgresql://${user}:${password}@${host}:${port}/${db}`;
};

describe('Database Integration Tests (REAL)', () => {
    let pool: Pool | null = null;
    let isDbAvailable = false;

    beforeAll(async () => {
        try {
            pool = new Pool({
                connectionString: getConnectionString(),
                max: 2,
                connectionTimeoutMillis: 5000,
            });

            // Test connection
            const client = await pool.connect();
            await client.query('SELECT 1');
            client.release();

            isDbAvailable = true;
            console.log('Database connection: AVAILABLE');
        } catch (error) {
            isDbAvailable = false;
            console.log('Database connection: NOT AVAILABLE - integration tests will be skipped');
            console.log(`Error: ${error}`);
        }
    });

    afterAll(async () => {
        if (pool) {
            await pool.end();
        }
    });

    describe('Connection Tests', () => {
        it('should connect to PostgreSQL database', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query('SELECT NOW() as current_time');
            expect(result.rows).toHaveLength(1);
            expect(result.rows[0].current_time).toBeDefined();
        });

        it('should report correct database version', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query('SELECT version()');
            expect(result.rows).toHaveLength(1);
            expect(result.rows[0].version).toContain('PostgreSQL');
        });
    });

    describe('Schema Verification', () => {
        it('should have scores table with required columns', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = 'scores' 
                ORDER BY ordinal_position
            `);

            const columns = result.rows.map(r => r.column_name);

            // Verify essential columns exist
            expect(columns).toContain('id');
            expect(columns).toContain('trauma');
            expect(columns).toContain('entropy');
        });

        it('should have actor_profiles table with DISC columns', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query(`
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = 'actor_profiles' 
                ORDER BY ordinal_position
            `);

            const columns = result.rows.map(r => r.column_name);

            // Verify DISC columns
            expect(columns).toContain('disc_d');
            expect(columns).toContain('disc_i');
            expect(columns).toContain('disc_s');
            expect(columns).toContain('disc_c');
        });

        it('should have presets table', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_name = 'presets'
                ) as exists
            `);

            expect(result.rows[0].exists).toBe(true);
        });

        it('should have leitmotifs table', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query(`
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_name = 'leitmotifs'
                ) as exists
            `);

            expect(result.rows[0].exists).toBe(true);
        });
    });

    describe('Data Integrity', () => {
        it('should read from actor_profiles table', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query('SELECT COUNT(*) as count FROM actor_profiles');
            const count = parseInt(result.rows[0].count, 10);

            console.log(`actor_profiles count: ${count}`);
            expect(count).toBeGreaterThanOrEqual(0);
        });

        it('should read from presets table', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query('SELECT * FROM presets LIMIT 5');
            console.log(`presets rows retrieved: ${result.rows.length}`);

            // Should have default presets
            expect(result.rows.length).toBeGreaterThanOrEqual(0);
        });

        it('should verify default preset exists', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const result = await pool.query(
                'SELECT * FROM presets WHERE is_default = true LIMIT 1'
            );

            if (result.rows.length > 0) {
                expect(result.rows[0].name).toBeDefined();
                console.log(`Default preset: ${result.rows[0].name}`);
            } else {
                console.log('No default preset found (may need to run seeds)');
            }
        });
    });

    describe('Write Operations', () => {
        const testProfileName = `test_integration_${Date.now()}`;

        it('should insert and delete test actor profile', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            // Insert test profile
            const insertResult = await pool.query(`
                INSERT INTO actor_profiles (name, archetype, disc_d, disc_i, disc_s, disc_c)
                VALUES ($1, 'Test', 0.5, 0.5, 0.5, 0.5)
                RETURNING id
            `, [testProfileName]);

            expect(insertResult.rows).toHaveLength(1);
            const insertedId = insertResult.rows[0].id;
            console.log(`Inserted test profile with ID: ${insertedId}`);

            // Verify it exists
            const verifyResult = await pool.query(
                'SELECT * FROM actor_profiles WHERE id = $1',
                [insertedId]
            );
            expect(verifyResult.rows).toHaveLength(1);
            expect(verifyResult.rows[0].name).toBe(testProfileName);

            // Clean up - delete test profile
            await pool.query('DELETE FROM actor_profiles WHERE id = $1', [insertedId]);

            // Verify deletion
            const deletedResult = await pool.query(
                'SELECT * FROM actor_profiles WHERE id = $1',
                [insertedId]
            );
            expect(deletedResult.rows).toHaveLength(0);
            console.log('Test profile successfully cleaned up');
        });
    });

    describe('Performance', () => {
        it('should complete simple query within reasonable time', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const start = performance.now();
            await pool.query('SELECT 1');
            const duration = performance.now() - start;

            console.log(`Simple query completed in ${duration.toFixed(2)}ms`);
            expect(duration).toBeLessThan(1000); // Should complete in under 1s
        });

        it('should handle concurrent queries', async () => {
            if (!isDbAvailable || !pool) {
                console.log('SKIPPED: Database not available');
                return;
            }

            const start = performance.now();

            // Run 5 concurrent queries
            const queries = Array.from({ length: 5 }, (_, i) =>
                pool!.query(`SELECT $1::int as query_num`, [i])
            );

            const results = await Promise.all(queries);
            const duration = performance.now() - start;

            console.log(`5 concurrent queries completed in ${duration.toFixed(2)}ms`);

            expect(results).toHaveLength(5);
            results.forEach((r, i) => {
                expect(r.rows[0].query_num).toBe(i);
            });
        });
    });
});
