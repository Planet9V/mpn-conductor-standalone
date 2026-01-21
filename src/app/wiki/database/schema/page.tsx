'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki Page: Database Schema
 * 
 * Entity Relationship Diagram, table definitions, relationships, and indexes.
 */
export default function DatabaseSchemaPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/database/jsonb-optimization" className="text-blue-600 hover:underline">
                    JSONB Optimization →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Database Schema</h1>
            <p className="text-gray-600 mb-8">
                Complete database schema including tables, relationships, and indexing strategy.
            </p>

            {/* ERD Diagram */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Entity Relationship Diagram</h2>
                <div className="bg-gray-900 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-green-400 text-sm">
                        {`┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     users       │       │    profiles     │       │     scores      │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (PK)         │──┐    │ id (PK)         │──┐    │ id (PK)         │
│ email           │  └───>│ user_id (FK)    │  └───>│ profile_id (FK) │
│ password_hash   │       │ disc_vector     │       │ midi_data       │
│ created_at      │       │ ocean_vector    │       │ audio_data      │
│ updated_at      │       │ rsi_vector      │       │ metadata (JSONB)│
└─────────────────┘       │ trauma          │       │ created_at      │
                          │ entropy         │       └─────────────────┘
                          │ dark_triad      │                │
                          │ metadata (JSONB)│                │
                          └─────────────────┘                │
                                   │                         │
                                   ▼                         ▼
                          ┌─────────────────┐       ┌─────────────────┐
                          │   leitmotifs    │       │    exports      │
                          ├─────────────────┤       ├─────────────────┤
                          │ id (PK)         │       │ id (PK)         │
                          │ profile_id (FK) │       │ score_id (FK)   │
                          │ name            │       │ format (enum)   │
                          │ theme_data      │       │ file_path       │
                          │ transformations │       │ created_at      │
                          └─────────────────┘       └─────────────────┘`}
                    </pre>
                </div>
            </section>

            {/* Table Definitions */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Table Definitions</h2>

                {/* Users Table */}
                <div className="mb-6">
                    <h3 className="text-xl font-medium mb-2">users</h3>
                    <p className="text-gray-600 mb-2">User authentication and account information.</p>
                    <div className="overflow-x-auto">
                        <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="px-4 py-2 text-left">Column</th>
                                    <th className="px-4 py-2 text-left">Type</th>
                                    <th className="px-4 py-2 text-left">Constraints</th>
                                    <th className="px-4 py-2 text-left">Description</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                <tr><td className="px-4 py-2 font-mono">id</td><td className="px-4 py-2">UUID</td><td className="px-4 py-2">PRIMARY KEY</td><td className="px-4 py-2">Unique identifier</td></tr>
                                <tr><td className="px-4 py-2 font-mono">email</td><td className="px-4 py-2">VARCHAR(255)</td><td className="px-4 py-2">UNIQUE, NOT NULL</td><td className="px-4 py-2">User email</td></tr>
                                <tr><td className="px-4 py-2 font-mono">password_hash</td><td className="px-4 py-2">VARCHAR(255)</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">bcrypt hash</td></tr>
                                <tr><td className="px-4 py-2 font-mono">role</td><td className="px-4 py-2">VARCHAR(50)</td><td className="px-4 py-2">DEFAULT 'user'</td><td className="px-4 py-2">User role</td></tr>
                                <tr><td className="px-4 py-2 font-mono">created_at</td><td className="px-4 py-2">TIMESTAMP</td><td className="px-4 py-2">DEFAULT NOW()</td><td className="px-4 py-2">Creation time</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Profiles Table */}
                <div className="mb-6">
                    <h3 className="text-xl font-medium mb-2">profiles</h3>
                    <p className="text-gray-600 mb-2">Psychometric profile data for music generation.</p>
                    <div className="overflow-x-auto">
                        <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="px-4 py-2 text-left">Column</th>
                                    <th className="px-4 py-2 text-left">Type</th>
                                    <th className="px-4 py-2 text-left">Constraints</th>
                                    <th className="px-4 py-2 text-left">Description</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                <tr><td className="px-4 py-2 font-mono">id</td><td className="px-4 py-2">UUID</td><td className="px-4 py-2">PRIMARY KEY</td><td className="px-4 py-2">Unique identifier</td></tr>
                                <tr><td className="px-4 py-2 font-mono">user_id</td><td className="px-4 py-2">UUID</td><td className="px-4 py-2">FOREIGN KEY</td><td className="px-4 py-2">References users.id</td></tr>
                                <tr><td className="px-4 py-2 font-mono">disc_vector</td><td className="px-4 py-2">REAL[4]</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">[D, I, S, C] scores</td></tr>
                                <tr><td className="px-4 py-2 font-mono">ocean_vector</td><td className="px-4 py-2">REAL[5]</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">[O, C, E, A, N] scores</td></tr>
                                <tr><td className="px-4 py-2 font-mono">rsi_vector</td><td className="px-4 py-2">REAL[3]</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">[Real, Symbolic, Imaginary]</td></tr>
                                <tr><td className="px-4 py-2 font-mono">trauma</td><td className="px-4 py-2">REAL</td><td className="px-4 py-2">CHECK (0-1)</td><td className="px-4 py-2">Trauma level τ</td></tr>
                                <tr><td className="px-4 py-2 font-mono">entropy</td><td className="px-4 py-2">REAL</td><td className="px-4 py-2">CHECK (0-1)</td><td className="px-4 py-2">Entropy H</td></tr>
                                <tr><td className="px-4 py-2 font-mono">metadata</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">DEFAULT '{ }'</td><td className="px-4 py-2">Extended attributes</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Scores Table */}
                <div className="mb-6">
                    <h3 className="text-xl font-medium mb-2">scores</h3>
                    <p className="text-gray-600 mb-2">Generated music scores with MIDI and audio data.</p>
                    <div className="overflow-x-auto">
                        <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="px-4 py-2 text-left">Column</th>
                                    <th className="px-4 py-2 text-left">Type</th>
                                    <th className="px-4 py-2 text-left">Constraints</th>
                                    <th className="px-4 py-2 text-left">Description</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                <tr><td className="px-4 py-2 font-mono">id</td><td className="px-4 py-2">UUID</td><td className="px-4 py-2">PRIMARY KEY</td><td className="px-4 py-2">Unique identifier</td></tr>
                                <tr><td className="px-4 py-2 font-mono">profile_id</td><td className="px-4 py-2">UUID</td><td className="px-4 py-2">FOREIGN KEY</td><td className="px-4 py-2">References profiles.id</td></tr>
                                <tr><td className="px-4 py-2 font-mono">title</td><td className="px-4 py-2">VARCHAR(255)</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Score title</td></tr>
                                <tr><td className="px-4 py-2 font-mono">midi_data</td><td className="px-4 py-2">BYTEA</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Raw MIDI bytes</td></tr>
                                <tr><td className="px-4 py-2 font-mono">audio_url</td><td className="px-4 py-2">TEXT</td><td className="px-4 py-2">NULLABLE</td><td className="px-4 py-2">Rendered audio URL</td></tr>
                                <tr><td className="px-4 py-2 font-mono">metadata</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">DEFAULT '{ }'</td><td className="px-4 py-2">Chain-of-thought, params</td></tr>
                                <tr><td className="px-4 py-2 font-mono">embedding</td><td className="px-4 py-2">vector(768)</td><td className="px-4 py-2">NULLABLE</td><td className="px-4 py-2">CLAP embedding (pgvector)</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {/* Relationships */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Relationships</h2>
                <ul className="list-disc list-inside space-y-2">
                    <li><strong>users → profiles:</strong> One-to-Many (user can have multiple profiles)</li>
                    <li><strong>profiles → scores:</strong> One-to-Many (profile can generate many scores)</li>
                    <li><strong>profiles → leitmotifs:</strong> One-to-Many (profile can have character themes)</li>
                    <li><strong>scores → exports:</strong> One-to-Many (score can be exported multiple times)</li>
                </ul>
            </section>

            {/* Indexes */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Indexes</h2>
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`-- Primary indexes (automatic)
CREATE UNIQUE INDEX users_pkey ON users(id);
CREATE UNIQUE INDEX profiles_pkey ON profiles(id);
CREATE UNIQUE INDEX scores_pkey ON scores(id);

-- Foreign key indexes (performance)
CREATE INDEX profiles_user_id_idx ON profiles(user_id);
CREATE INDEX scores_profile_id_idx ON scores(profile_id);

-- JSONB GIN indexes (metadata queries)
CREATE INDEX profiles_metadata_gin ON profiles USING GIN(metadata);
CREATE INDEX scores_metadata_gin ON scores USING GIN(metadata);

-- Vector similarity index (pgvector)
CREATE INDEX scores_embedding_idx ON scores 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Composite indexes (common queries)
CREATE INDEX profiles_trauma_entropy_idx ON profiles(trauma, entropy);`}
                    </pre>
                </div>
            </section>

            {/* Migration History */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Migration History</h2>
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Version</th>
                                <th className="px-4 py-2 text-left">Date</th>
                                <th className="px-4 py-2 text-left">Description</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr><td className="px-4 py-2 font-mono">001</td><td className="px-4 py-2">2026-01-01</td><td className="px-4 py-2">Initial schema (users, profiles, scores)</td></tr>
                            <tr><td className="px-4 py-2 font-mono">002</td><td className="px-4 py-2">2026-01-05</td><td className="px-4 py-2">Add JSONB metadata columns</td></tr>
                            <tr><td className="px-4 py-2 font-mono">003</td><td className="px-4 py-2">2026-01-10</td><td className="px-4 py-2">Add pgvector extension and embeddings</td></tr>
                            <tr><td className="px-4 py-2 font-mono">004</td><td className="px-4 py-2">2026-01-15</td><td className="px-4 py-2">Add leitmotifs and exports tables</td></tr>
                            <tr><td className="px-4 py-2 font-mono">005</td><td className="px-4 py-2">2026-01-20</td><td className="px-4 py-2">Add GIN indexes for JSONB</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Related Links */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <ul className="space-y-2">
                    <li>
                        <Link href="/wiki/database/optimization" className="text-blue-600 hover:underline">
                            Query Optimization →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/database/pgvector" className="text-blue-600 hover:underline">
                            pgvector Setup →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/database/jsonb-optimization" className="text-blue-600 hover:underline">
                            JSONB Optimization →
                        </Link>
                    </li>
                </ul>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-01-22</p>
            </div>
        </div>
    );
}
