'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { History, CheckCircle, XCircle, AlertTriangle, Clock, Database, RefreshCw, Calendar, BarChart3 } from 'lucide-react';

/**
 * Wiki Page: Test Run History
 * 
 * Displays test run logs stored locally in test-reports/runs/
 * with PostgreSQL sync status. Shows pass/fail stats over time.
 * 
 * @updated 2026-02-05 07:55 NZDT
 */

interface TestRun {
    id: string;
    timestamp: string;
    duration: number;
    passed: number;
    failed: number;
    skipped: number;
    total: number;
    syncedToDb: boolean;
}

// Sample data - in production this would be loaded from API/files
const SAMPLE_RUNS: TestRun[] = [
    { id: 'run_2026-02-05T07-47_abc123', timestamp: '2026-02-05T07:47:23+13:00', duration: 491, passed: 16, failed: 0, skipped: 0, total: 16, syncedToDb: false },
    { id: 'run_2026-02-05T07-30_def456', timestamp: '2026-02-05T07:30:15+13:00', duration: 7416, passed: 2, failed: 3, skipped: 0, total: 5, syncedToDb: false },
    { id: 'run_2026-02-04T22-15_ghi789', timestamp: '2026-02-04T22:15:00+13:00', duration: 3200, passed: 100, failed: 2, skipped: 5, total: 107, syncedToDb: true },
];

function getPassRate(run: TestRun): number {
    return run.total > 0 ? Math.round((run.passed / run.total) * 100) : 0;
}

function formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function formatTimestamp(ts: string): string {
    const d = new Date(ts);
    return d.toLocaleString('en-NZ', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function RunHistoryPage() {
    const [runs] = useState<TestRun[]>(SAMPLE_RUNS);

    const totalRuns = runs.length;
    const totalPassed = runs.reduce((s, r) => s + r.passed, 0);
    const totalFailed = runs.reduce((s, r) => s + r.failed, 0);
    const avgPassRate = Math.round(runs.reduce((s, r) => s + getPassRate(r), 0) / (runs.length || 1));
    const unsyncedCount = runs.filter(r => !r.syncedToDb).length;

    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8 flex gap-2 text-sm">
                <Link href="/wiki" className="text-blue-600 hover:underline">Wiki</Link>
                <span>→</span>
                <Link href="/wiki/testing" className="text-blue-600 hover:underline">Testing</Link>
                <span>→</span>
                <span className="text-gray-600">Run History</span>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <History className="w-10 h-10 text-indigo-500" />
                Test Run History
            </h1>
            <p className="text-gray-600 mb-8">
                Local-first test run logs with PostgreSQL sync. Logs stored in <code>test-reports/runs/</code>.
            </p>

            {/* Stats Cards */}
            <section className="mb-8 grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="p-4 bg-gray-100 rounded-lg text-center">
                    <div className="text-3xl font-bold text-gray-800">{totalRuns}</div>
                    <div className="text-sm text-gray-600">Total Runs</div>
                </div>
                <div className="p-4 bg-green-100 rounded-lg text-center">
                    <div className="text-3xl font-bold text-green-700">{totalPassed}</div>
                    <div className="text-sm text-green-600">Tests Passed</div>
                </div>
                <div className="p-4 bg-red-100 rounded-lg text-center">
                    <div className="text-3xl font-bold text-red-700">{totalFailed}</div>
                    <div className="text-sm text-red-600">Tests Failed</div>
                </div>
                <div className="p-4 bg-blue-100 rounded-lg text-center">
                    <div className="text-3xl font-bold text-blue-700">{avgPassRate}%</div>
                    <div className="text-sm text-blue-600">Avg Pass Rate</div>
                </div>
                <div className="p-4 bg-amber-100 rounded-lg text-center">
                    <div className="text-3xl font-bold text-amber-700">{unsyncedCount}</div>
                    <div className="text-sm text-amber-600">Pending Sync</div>
                </div>
            </section>

            {/* Sync Command */}
            <section className="mb-8 p-4 bg-gray-900 text-green-400 rounded-lg font-mono text-sm">
                <div className="text-gray-500 mb-1"># Sync local logs to PostgreSQL database</div>
                <div>npx ts-node -e "import {'{'}syncToDatabase{'}'} from './src/lib/test-utils/test-run-logger'; syncToDatabase().then(console.log)"</div>
            </section>

            {/* Run History Table */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Calendar className="w-6 h-6 text-indigo-500" />
                    Recent Runs
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-indigo-100">
                            <tr>
                                <th className="p-3 text-left border-b">Run ID</th>
                                <th className="p-3 text-left border-b">Timestamp</th>
                                <th className="p-3 text-left border-b">Duration</th>
                                <th className="p-3 text-center border-b">Passed</th>
                                <th className="p-3 text-center border-b">Failed</th>
                                <th className="p-3 text-center border-b">Skipped</th>
                                <th className="p-3 text-center border-b">Pass Rate</th>
                                <th className="p-3 text-center border-b">DB Sync</th>
                            </tr>
                        </thead>
                        <tbody>
                            {runs.map((run) => (
                                <tr key={run.id} className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-mono text-xs">{run.id.slice(0, 25)}...</td>
                                    <td className="p-3">{formatTimestamp(run.timestamp)}</td>
                                    <td className="p-3 font-mono">{formatDuration(run.duration)}</td>
                                    <td className="p-3 text-center">
                                        <span className="text-green-600 font-bold">{run.passed}</span>
                                    </td>
                                    <td className="p-3 text-center">
                                        <span className={run.failed > 0 ? 'text-red-600 font-bold' : 'text-gray-400'}>{run.failed}</span>
                                    </td>
                                    <td className="p-3 text-center">
                                        <span className="text-yellow-600">{run.skipped}</span>
                                    </td>
                                    <td className="p-3 text-center">
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${getPassRate(run) === 100 ? 'bg-green-100 text-green-800' :
                                                getPassRate(run) >= 80 ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-red-100 text-red-800'
                                            }`}>
                                            {getPassRate(run)}%
                                        </span>
                                    </td>
                                    <td className="p-3 text-center">
                                        {run.syncedToDb ? (
                                            <Database className="w-4 h-4 text-green-500 inline" />
                                        ) : (
                                            <RefreshCw className="w-4 h-4 text-amber-500 inline" />
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Storage Info */}
            <section className="mb-12 p-4 bg-gray-50 rounded-lg border">
                <h3 className="font-bold mb-2 flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" /> Storage Details
                </h3>
                <ul className="text-sm text-gray-600 space-y-1">
                    <li>• <strong>Local storage:</strong> <code>test-reports/runs/*.json</code></li>
                    <li>• <strong>Database table:</strong> <code>test_runs</code> (PostgreSQL)</li>
                    <li>• <strong>Sync behavior:</strong> Local-first, sync when DB available</li>
                    <li>• <strong>Retention:</strong> Unlimited local, 90 days in DB</li>
                </ul>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-05 07:55 NZDT</p>
                <Link href="/wiki/testing" className="text-blue-600 hover:underline">← Back to Test Suite</Link>
            </div>
        </div>
    );
}
