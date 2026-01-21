'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki Page: pgvector Setup
 * 
 * Vector similarity search for CLAP embeddings and psychometric vectors.
 */
export default function PgvectorPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/database/schema" className="text-blue-600 hover:underline">Schema</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/database/optimization" className="text-blue-600 hover:underline">Optimization</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">pgvector Setup</h1>
            <p className="text-gray-600 mb-8">
                Vector similarity search for CLAP audio embeddings and psychometric profile matching.
            </p>

            {/* Installation */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Installation</h2>

                <div className="space-y-4">
                    <div>
                        <h3 className="font-medium mb-2">PostgreSQL Extension</h3>
                        <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                            <pre className="text-sm">
                                {`-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Verify installation
SELECT * FROM pg_extension WHERE extname = 'vector';`}
                            </pre>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-medium mb-2">Docker (Recommended)</h3>
                        <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                            <pre className="text-sm">
                                {`# docker-compose.yml
services:
  postgres:
    image: pgvector/pgvector:pg16
    environment:
      POSTGRES_DB: mpn_production
      POSTGRES_USER: mpn
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"`}
                            </pre>
                        </div>
                    </div>
                </div>
            </section>

            {/* Schema Setup */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Schema Setup</h2>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`-- Add embedding column to scores table
ALTER TABLE scores 
ADD COLUMN embedding vector(768);

-- Add psychometric vector column to profiles
ALTER TABLE profiles 
ADD COLUMN psy_embedding vector(57);

-- Create IVFFlat index for approximate nearest neighbor
CREATE INDEX scores_embedding_idx ON scores 
  USING ivfflat (embedding vector_cosine_ops) 
  WITH (lists = 100);

-- Create index for psychometric similarity
CREATE INDEX profiles_psy_idx ON profiles 
  USING ivfflat (psy_embedding vector_cosine_ops) 
  WITH (lists = 50);`}
                    </pre>
                </div>

                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-2">📐 Vector Dimensions</h4>
                    <ul className="list-disc list-inside text-blue-700 space-y-1">
                        <li><strong>768D:</strong> CLAP audio embeddings (music similarity)</li>
                        <li><strong>57D:</strong> Psychometric profile vectors (profile matching)</li>
                        <li><strong>1536D:</strong> OpenAI embeddings (if using text)</li>
                    </ul>
                </div>
            </section>

            {/* Embedding Storage */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Embedding Storage</h2>

                <div className="space-y-4">
                    <div>
                        <h3 className="font-medium mb-2">Insert with Python</h3>
                        <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                            <pre className="text-sm">
                                {`import numpy as np
from pgvector.psycopg2 import register_vector

# Register vector type
register_vector(conn)

# Generate CLAP embedding (768D)
embedding = clap_model.get_audio_embedding(audio_tensor)
embedding_list = embedding.tolist()

# Insert into database
cursor.execute("""
  UPDATE scores 
  SET embedding = %s 
  WHERE id = %s
""", (embedding_list, score_id))`}
                            </pre>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-medium mb-2">Insert with TypeScript</h3>
                        <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                            <pre className="text-sm">
                                {`import { Pool } from 'pg';
import pgvector from 'pgvector';

// Register pgvector
await pgvector.registerType(pool);

// Store embedding
const embedding = await getCLAPEmbedding(audioBuffer);
await pool.query(
  'UPDATE scores SET embedding = $1 WHERE id = $2',
  [pgvector.toSql(embedding), scoreId]
);`}
                            </pre>
                        </div>
                    </div>
                </div>
            </section>

            {/* Similarity Queries */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Similarity Queries</h2>

                <div className="overflow-x-auto mb-4">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Operator</th>
                                <th className="px-4 py-2 text-left">Distance Type</th>
                                <th className="px-4 py-2 text-left">Use Case</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr>
                                <td className="px-4 py-2 font-mono">&lt;-&gt;</td>
                                <td className="px-4 py-2">L2 (Euclidean)</td>
                                <td className="px-4 py-2">General similarity</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-mono">&lt;=&gt;</td>
                                <td className="px-4 py-2">Cosine</td>
                                <td className="px-4 py-2">Normalized embeddings (recommended)</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-mono">&lt;#&gt;</td>
                                <td className="px-4 py-2">Inner Product</td>
                                <td className="px-4 py-2">Dot product similarity</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`-- Find 10 most similar scores to a given embedding
SELECT id, title, 
       1 - (embedding <=> $1) AS similarity
FROM scores 
WHERE embedding IS NOT NULL
ORDER BY embedding <=> $1 
LIMIT 10;

-- Find profiles with similar psychometric vectors
SELECT id, user_id,
       1 - (psy_embedding <=> $1) AS similarity
FROM profiles
WHERE psy_embedding IS NOT NULL
ORDER BY psy_embedding <=> $1
LIMIT 5;`}
                    </pre>
                </div>
            </section>

            {/* Use Cases */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">MPN Use Cases</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">🎵 CLAP Audio Similarity</h3>
                        <p className="text-sm text-purple-700">
                            Find generated scores that sound similar to a reference track. Used for
                            "more like this" recommendations.
                        </p>
                    </div>

                    <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">🧠 Psychometric Matching</h3>
                        <p className="text-sm text-green-700">
                            Match users with similar psychological profiles for group composition
                            optimization.
                        </p>
                    </div>

                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">📊 Preference Learning</h3>
                        <p className="text-sm text-blue-700">
                            Store user preference embeddings to improve generation quality over time
                            (DPO alignment).
                        </p>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                        <h3 className="font-semibold text-orange-800 mb-2">🔍 Semantic Search</h3>
                        <p className="text-sm text-orange-700">
                            Search scores by text description using text→embedding conversion and
                            cross-modal similarity.
                        </p>
                    </div>
                </div>
            </section>

            {/* Performance Tuning */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Performance Tuning</h2>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`-- Increase probes for better recall (slower)
SET ivfflat.probes = 10;

-- Check index usage
EXPLAIN (ANALYZE)
SELECT * FROM scores 
ORDER BY embedding <=> '[0.1, 0.2, ...]'::vector 
LIMIT 10;

-- Reindex periodically after bulk inserts
REINDEX INDEX scores_embedding_idx;`}
                    </pre>
                </div>

                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="font-semibold text-yellow-800 mb-2">⚠️ Index Tuning</h4>
                    <ul className="list-disc list-inside text-yellow-700 space-y-1">
                        <li><strong>lists:</strong> Higher = faster queries, slower inserts (default: 100)</li>
                        <li><strong>probes:</strong> Higher = better recall, slower queries (default: 1)</li>
                        <li>Rule of thumb: lists = sqrt(rows), probes = sqrt(lists)</li>
                    </ul>
                </div>
            </section>

            {/* Related Links */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Related Documentation</h2>
                <ul className="space-y-2">
                    <li>
                        <Link href="/wiki/database/schema" className="text-blue-600 hover:underline">
                            Database Schema →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/ai/psychoscore/dimensions" className="text-blue-600 hover:underline">
                            57D Psychometric Vector →
                        </Link>
                    </li>
                    <li>
                        <Link href="/wiki/ai/audio-models" className="text-blue-600 hover:underline">
                            CLAP Embeddings →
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
