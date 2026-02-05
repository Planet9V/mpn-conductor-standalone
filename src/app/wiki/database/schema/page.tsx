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

                {/* Wizard Configurations Table */}
                <div className="mb-6">
                    <h3 className="text-xl font-medium mb-2">wizard_configurations</h3>
                    <p className="text-gray-600 mb-2">Musical wizard setup configurations and user selections.</p>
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
                                <tr><td className="px-4 py-2 font-mono">name</td><td className="px-4 py-2">VARCHAR(255)</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Configuration name</td></tr>
                                <tr><td className="px-4 py-2 font-mono">musical_style_id</td><td className="px-4 py-2">UUID</td><td className="px-4 py-2">FOREIGN KEY</td><td className="px-4 py-2">References musical_styles.id</td></tr>
                                <tr><td className="px-4 py-2 font-mono">musical_params</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Tempo, key, instruments, orchestration</td></tr>
                                <tr><td className="px-4 py-2 font-mono">instrument_assignments</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Instrument selections and voices</td></tr>
                                <tr><td className="px-4 py-2 font-mono">step_progress</td><td className="px-4 py-2">INTEGER</td><td className="px-4 py-2">DEFAULT 0</td><td className="px-4 py-2">Wizard step completed (0-5)</td></tr>
                                <tr><td className="px-4 py-2 font-mono">is_completed</td><td className="px-4 py-2">BOOLEAN</td><td className="px-4 py-2">DEFAULT FALSE</td><td className="px-4 py-2">Wizard setup finished</td></tr>
                                <tr><td className="px-4 py-2 font-mono">created_at</td><td className="px-4 py-2">TIMESTAMP</td><td className="px-4 py-2">DEFAULT NOW()</td><td className="px-4 py-2">Creation time</td></tr>
                                <tr><td className="px-4 py-2 font-mono">updated_at</td><td className="px-4 py-2">TIMESTAMP</td><td className="px-4 py-2">DEFAULT NOW()</td><td className="px-4 py-2">Last update time</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Musical Styles Table */}
                <div className="mb-6">
                    <h3 className="text-xl font-medium mb-2">musical_styles</h3>
                    <p className="text-gray-600 mb-2">Predefined musical style presets for wizard selection.</p>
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
                                <tr><td className="px-4 py-2 font-mono">name</td><td className="px-4 py-2">VARCHAR(100)</td><td className="px-4 py-2">UNIQUE, NOT NULL</td><td className="px-4 py-2">Style name (Classical, Jazz, etc)</td></tr>
                                <tr><td className="px-4 py-2 font-mono">description</td><td className="px-4 py-2">TEXT</td><td className="px-4 py-2">NULLABLE</td><td className="px-4 py-2">Style description</td></tr>
                                <tr><td className="px-4 py-2 font-mono">default_tempo</td><td className="px-4 py-2">INTEGER</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Default BPM</td></tr>
                                <tr><td className="px-4 py-2 font-mono">default_key</td><td className="px-4 py-2">VARCHAR(10)</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Default key signature</td></tr>
                                <tr><td className="px-4 py-2 font-mono">default_instruments</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Recommended instrument list</td></tr>
                                <tr><td className="px-4 py-2 font-mono">metadata</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">DEFAULT '{}'</td><td className="px-4 py-2">Extended style attributes</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Instrument Profiles Table */}
                <div className="mb-6">
                    <h3 className="text-xl font-medium mb-2">instrument_profiles</h3>
                    <p className="text-gray-600 mb-2">Instrument definitions and voice configurations.</p>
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
                                <tr><td className="px-4 py-2 font-mono">name</td><td className="px-4 py-2">VARCHAR(100)</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Instrument name</td></tr>
                                <tr><td className="px-4 py-2 font-mono">category</td><td className="px-4 py-2">VARCHAR(50)</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Strings, Brass, Woodwind, Percussion, etc</td></tr>
                                <tr><td className="px-4 py-2 font-mono">midi_program</td><td className="px-4 py-2">INTEGER</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">MIDI program number (0-127)</td></tr>
                                <tr><td className="px-4 py-2 font-mono">voice_range</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">NOT NULL</td><td className="px-4 py-2">Min/max MIDI note numbers</td></tr>
                                <tr><td className="px-4 py-2 font-mono">is_recommended</td><td className="px-4 py-2">BOOLEAN</td><td className="px-4 py-2">DEFAULT FALSE</td><td className="px-4 py-2">Commonly recommended instrument</td></tr>
                                <tr><td className="px-4 py-2 font-mono">metadata</td><td className="px-4 py-2">JSONB</td><td className="px-4 py-2">DEFAULT '{}'</td><td className="px-4 py-2">Timbre, characteristics, tags</td></tr>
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
                    <li><strong>profiles → wizard_configurations:</strong> One-to-Many (profile can have multiple wizard setups)</li>
                    <li><strong>musical_styles → wizard_configurations:</strong> One-to-Many (style can be used in many wizards)</li>
                    <li><strong>instrument_profiles (referenced):</strong> One-to-Many (instruments used in wizard configurations)</li>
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
CREATE UNIQUE INDEX wizard_configurations_pkey ON wizard_configurations(id);
CREATE UNIQUE INDEX musical_styles_pkey ON musical_styles(id);
CREATE UNIQUE INDEX instrument_profiles_pkey ON instrument_profiles(id);

-- Foreign key indexes (performance)
CREATE INDEX profiles_user_id_idx ON profiles(user_id);
CREATE INDEX scores_profile_id_idx ON scores(profile_id);
CREATE INDEX wizard_configurations_profile_id_idx ON wizard_configurations(profile_id);
CREATE INDEX wizard_configurations_musical_style_id_idx ON wizard_configurations(musical_style_id);

-- JSONB GIN indexes (metadata queries)
CREATE INDEX profiles_metadata_gin ON profiles USING GIN(metadata);
CREATE INDEX scores_metadata_gin ON scores USING GIN(metadata);
CREATE INDEX wizard_configurations_musical_params_gin ON wizard_configurations USING GIN(musical_params);
CREATE INDEX wizard_configurations_instrument_assignments_gin ON wizard_configurations USING GIN(instrument_assignments);
CREATE INDEX musical_styles_default_instruments_gin ON musical_styles USING GIN(default_instruments);
CREATE INDEX instrument_profiles_voice_range_gin ON instrument_profiles USING GIN(voice_range);

-- Vector similarity index (pgvector)
CREATE INDEX scores_embedding_idx ON scores
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Composite indexes (common queries)
CREATE INDEX profiles_trauma_entropy_idx ON profiles(trauma, entropy);
CREATE INDEX wizard_configurations_profile_status_idx ON wizard_configurations(profile_id, is_completed, step_progress);
CREATE INDEX wizard_configurations_updated_at_idx ON wizard_configurations(updated_at DESC);`}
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
                            <tr><td className="px-4 py-2 font-mono">006</td><td className="px-4 py-2">2026-02-04</td><td className="px-4 py-2">Add wizard system tables (wizard_configurations, musical_styles, instrument_profiles)</td></tr>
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
                <p>Last Updated: 2026-02-04</p>
            </div>
        </div>
    );
}
