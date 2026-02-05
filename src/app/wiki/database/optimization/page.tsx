'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki Page: Database Optimization
 * 
 * Query patterns, index strategies, EXPLAIN examples, and performance tuning.
 */
export default function DatabaseOptimizationPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/database/schema" className="text-blue-600 hover:underline">Schema</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/database/pgvector" className="text-blue-600 hover:underline">pgvector →</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Query Optimization</h1>
            <p className="text-gray-600 mb-8">
                Performance tuning strategies for PostgreSQL, including index selection,
                query planning, and connection management.
            </p>

            {/* Query Patterns */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Common Query Patterns</h2>

                <div className="space-y-6">
                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">1. Profile Lookup by Psychometrics</h3>
                        <p className="text-gray-600 mb-2">Find profiles matching trauma/entropy range:</p>
                        <div className="bg-gray-900 text-green-400 p-3 rounded overflow-x-auto">
                            <pre className="text-sm">
                                {`SELECT * FROM profiles
WHERE trauma BETWEEN 0.4 AND 0.6
  AND entropy BETWEEN 0.3 AND 0.5
ORDER BY created_at DESC
LIMIT 50;`}
                            </pre>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                            ✅ Uses composite index: <code>profiles_trauma_entropy_idx</code>
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">2. JSONB Metadata Query</h3>
                        <p className="text-gray-600 mb-2">Find scores with specific chain-of-thought mode:</p>
                        <div className="bg-gray-900 text-green-400 p-3 rounded overflow-x-auto">
                            <pre className="text-sm">
                                {`SELECT * FROM scores
WHERE metadata @> '{"chain_of_thought": {"step_2_mode": "aeolian"}}'
ORDER BY created_at DESC
LIMIT 20;`}
                            </pre>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                            ✅ Uses GIN index: <code>scores_metadata_gin</code>
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">3. Vector Similarity Search</h3>
                        <p className="text-gray-600 mb-2">Find scores similar to a given embedding:</p>
                        <div className="bg-gray-900 text-green-400 p-3 rounded overflow-x-auto">
                            <pre className="text-sm">
                                {`SELECT id, title,
       embedding <=> $1 AS distance
FROM scores
WHERE embedding IS NOT NULL
ORDER BY embedding <=> $1
LIMIT 10;`}
                            </pre>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                            ✅ Uses IVFFlat index: <code>scores_embedding_idx</code>
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">4. Wizard Configuration Lookup</h3>
                        <p className="text-gray-600 mb-2">Fetch incomplete wizard setups for a profile:</p>
                        <div className="bg-gray-900 text-green-400 p-3 rounded overflow-x-auto">
                            <pre className="text-sm">
                                {`SELECT id, name, step_progress, musical_params
FROM wizard_configurations
WHERE profile_id = $1
  AND is_completed = FALSE
ORDER BY updated_at DESC;`}
                            </pre>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                            ✅ Uses composite index: <code>wizard_configurations_profile_status_idx</code>
                        </p>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                        <h3 className="font-semibold mb-2">5. Musical Style with Instruments</h3>
                        <p className="text-gray-600 mb-2">Fetch style presets with recommended instruments:</p>
                        <div className="bg-gray-900 text-green-400 p-3 rounded overflow-x-auto">
                            <pre className="text-sm">
                                {`SELECT id, name, default_tempo, default_key, default_instruments
FROM musical_styles
WHERE default_instruments @> '["violin", "cello"]'
ORDER BY name;`}
                            </pre>
                        </div>
                        <p className="text-sm text-gray-500 mt-2">
                            ✅ Uses GIN index: <code>musical_styles_default_instruments_gin</code>
                        </p>
                    </div>
                </div>
            </section>

            {/* Index Strategy */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Index Strategy</h2>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Index Type</th>
                                <th className="px-4 py-2 text-left">Use Case</th>
                                <th className="px-4 py-2 text-left">Example</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr>
                                <td className="px-4 py-2 font-medium">B-tree</td>
                                <td className="px-4 py-2">Equality, range queries</td>
                                <td className="px-4 py-2 font-mono text-sm">trauma BETWEEN 0.3 AND 0.7</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">GIN</td>
                                <td className="px-4 py-2">JSONB containment, arrays</td>
                                <td className="px-4 py-2 font-mono text-sm">metadata @&gt; &apos;&#123;&quot;&#123;&#125;&quot;...&#125;&apos;</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">IVFFlat</td>
                                <td className="px-4 py-2">Vector similarity (pgvector)</td>
                                <td className="px-4 py-2 font-mono text-sm">embedding &lt;=&gt; $vector</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">BRIN</td>
                                <td className="px-4 py-2">Time-series data</td>
                                <td className="px-4 py-2 font-mono text-sm">created_at ranges</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Wizard Caching Strategy */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Wizard System Caching Strategy</h2>

                <p className="text-gray-600 mb-4">
                    The musical wizard system uses an LRU (Least Recently Used) cache to improve performance for frequently accessed data.
                </p>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Cache Type</th>
                                <th className="px-4 py-2 text-left">Data</th>
                                <th className="px-4 py-2 text-left">TTL</th>
                                <th className="px-4 py-2 text-left">Use Case</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr>
                                <td className="px-4 py-2 font-medium">Musical Styles</td>
                                <td className="px-4 py-2">Style presets with defaults</td>
                                <td className="px-4 py-2">24 hours</td>
                                <td className="px-4 py-2">Dropdown/selection lists (rarely change)</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">Instrument Profiles</td>
                                <td className="px-4 py-2">MIDI programs and ranges</td>
                                <td className="px-4 py-2">24 hours</td>
                                <td className="px-4 py-2">Instrument selection recommendations</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">User Configurations</td>
                                <td className="px-4 py-2">Wizard step progress</td>
                                <td className="px-4 py-2">1 hour</td>
                                <td className="px-4 py-2">Current wizard state for resumed sessions</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">Style Recommendations</td>
                                <td className="px-4 py-2">Recommended styles per profile</td>
                                <td className="px-4 py-2">6 hours</td>
                                <td className="px-4 py-2">Personalized style suggestions based on psychometrics</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2 font-medium">Instrument Assignments</td>
                                <td className="px-4 py-2">Current instrument selections</td>
                                <td className="px-4 py-2">30 minutes</td>
                                <td className="px-4 py-2">Active wizard session instrument state</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div className="mt-4 bg-blue-50 border border-blue-200 p-4 rounded-lg">
                    <h4 className="font-semibold text-blue-800 mb-2">💡 Cache Invalidation</h4>
                    <ul className="list-disc list-inside text-blue-700 space-y-1 text-sm">
                        <li>Musical Styles: Invalidate on admin update</li>
                        <li>Instrument Profiles: Invalidate on MIDI config change</li>
                        <li>User Configurations: Invalidate on form submission</li>
                        <li>Recommendations: Invalidate on profile psychometric update</li>
                    </ul>
                </div>
            </section>

            {/* EXPLAIN ANALYZE */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">EXPLAIN ANALYZE Examples</h2>

                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`EXPLAIN (ANALYZE, BUFFERS, FORMAT TEXT)
SELECT * FROM profiles 
WHERE trauma BETWEEN 0.4 AND 0.6
  AND entropy BETWEEN 0.3 AND 0.5;

-- Output:
-- Index Scan using profiles_trauma_entropy_idx on profiles
--   Index Cond: ((trauma >= 0.4) AND (trauma <= 0.6) 
--                AND (entropy >= 0.3) AND (entropy <= 0.5))
--   Buffers: shared hit=12
--   Planning Time: 0.128 ms
--   Execution Time: 0.042 ms`}
                    </pre>
                </div>

                <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <h4 className="font-semibold text-yellow-800 mb-2">⚠️ Performance Tips</h4>
                    <ul className="list-disc list-inside text-yellow-700 space-y-1">
                        <li>Watch for <code>Seq Scan</code> on large tables - add indexes</li>
                        <li>Check <code>Buffers: shared hit</code> ratio - cache effectiveness</li>
                        <li>Look for <code>Sort</code> operations - add ORDER BY indexes</li>
                    </ul>
                </div>
            </section>

            {/* Connection Pooling */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Connection Pooling</h2>

                <p className="text-gray-600 mb-4">
                    Use PgBouncer or application-level pooling to manage database connections:
                </p>

                <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto">
                    <pre className="text-sm">
                        {`# pgbouncer.ini
[databases]
mpn = host=localhost port=5432 dbname=mpn_production

[pgbouncer]
listen_port = 6432
listen_addr = 127.0.0.1
auth_type = md5
auth_file = /etc/pgbouncer/userlist.txt
pool_mode = transaction
max_client_conn = 100
default_pool_size = 20`}
                    </pre>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-blue-800">Session Mode</h4>
                        <p className="text-sm text-blue-600">One connection per client session</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-green-800">Transaction Mode</h4>
                        <p className="text-sm text-green-600">Connection returned after transaction (recommended)</p>
                    </div>
                    <div className="bg-purple-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-purple-800">Statement Mode</h4>
                        <p className="text-sm text-purple-600">Connection returned after each statement</p>
                    </div>
                </div>
            </section>

            {/* Performance Benchmarks */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Performance Benchmarks</h2>

                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-4 py-2 text-left">Query Type</th>
                                <th className="px-4 py-2 text-center">Without Index</th>
                                <th className="px-4 py-2 text-center">With Index</th>
                                <th className="px-4 py-2 text-center">Improvement</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            <tr>
                                <td className="px-4 py-2">Profile lookup (1M rows)</td>
                                <td className="px-4 py-2 text-center text-red-600">450ms</td>
                                <td className="px-4 py-2 text-center text-green-600">0.5ms</td>
                                <td className="px-4 py-2 text-center font-bold">900x</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2">JSONB containment (500K rows)</td>
                                <td className="px-4 py-2 text-center text-red-600">320ms</td>
                                <td className="px-4 py-2 text-center text-green-600">3.2ms</td>
                                <td className="px-4 py-2 text-center font-bold">100x</td>
                            </tr>
                            <tr>
                                <td className="px-4 py-2">Vector similarity (100K rows)</td>
                                <td className="px-4 py-2 text-center text-red-600">1200ms</td>
                                <td className="px-4 py-2 text-center text-green-600">15ms</td>
                                <td className="px-4 py-2 text-center font-bold">80x</td>
                            </tr>
                        </tbody>
                    </table>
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
