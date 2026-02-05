import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Ensure mpn_presets table exists (lazy init for dev environment)
const ensureTable = async () => {
    await db.query(`
        CREATE TABLE IF NOT EXISTS mpn_presets (
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            adjustments JSONB NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            version INTEGER DEFAULT 1
        );
    `);
};

export async function GET() {
    try {
        await ensureTable();
        const result = await db.query('SELECT * FROM mpn_presets ORDER BY created_at DESC');
        return NextResponse.json(result.rows);
    } catch (error: any) {
        console.error('[API-MPN-PRESETS] GET Error:', error.message || error);
        return NextResponse.json({
            error: 'Failed to fetch presets',
            details: error.message
        }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        await ensureTable();
        const body = await request.json();

        const { name, description, adjustments } = body;

        if (!name || !adjustments) {
            return NextResponse.json({
                error: 'Missing required fields: name and adjustments'
            }, { status: 400 });
        }

        const result = await db.query(
            `INSERT INTO mpn_presets (name, description, adjustments, version)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [name, description || '', JSON.stringify(adjustments), 1]
        );

        return NextResponse.json(result.rows[0], { status: 201 });
    } catch (error: any) {
        console.error('[API-MPN-PRESETS] POST Error:', error.message || error);
        return NextResponse.json({
            error: 'Failed to save preset',
            details: error.message
        }, { status: 500 });
    }
}
