'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki page: Phase Audit - Comprehensive implementation status for all phases.
 * 
 * Generated from multi-persona ICE scoring analysis.
 */
export default function PhaseAuditPage() {
    const phases = [
        { id: '1-4', name: 'v1 Environment + Data', status: 'complete', ice: 1000, completion: 100 },
        { id: '5', name: 'v1 Training Execution', status: 'complete', ice: 1000, completion: 100 },
        { id: '6', name: 'v1 Evaluation & Deploy', status: 'progress', ice: 720, completion: 85 },
        { id: '6.5', name: 'Export Endpoints', status: 'complete', ice: 900, completion: 100 },
        { id: '7', name: 'Deep Research', status: 'complete', ice: 1000, completion: 100 },
        { id: '8', name: 'v2 Infrastructure', status: 'complete', ice: 1000, completion: 100 },
        { id: '9', name: 'Theory Integration', status: 'complete', ice: 1000, completion: 100 },
        { id: '10', name: 'v2 Model Downloads', status: 'progress', ice: 720, completion: 95 },
        { id: '11', name: 'v2 Data Pipeline', status: 'complete', ice: 900, completion: 100 },
        { id: '12', name: 'v2 Training Stage 1', status: 'blocked', ice: 280, completion: 75 },
        { id: '13', name: 'v2 Training Stage 2 (DPO)', status: 'complete', ice: 900, completion: 100 },
        { id: '14', name: 'v2 Integration & Evaluation', status: 'progress', ice: 490, completion: 70 },
        { id: '15', name: 'Speech Emotion Recognition', status: 'progress', ice: 648, completion: 90 },
        { id: '16', name: 'Music Audio Analysis', status: 'complete', ice: 900, completion: 100 },
        { id: '17', name: 'OctupleMIDI Upgrade', status: 'complete', ice: 900, completion: 100 },
        { id: '18', name: 'Multi-Person GNN', status: 'complete', ice: 800, completion: 100 },
        { id: '19', name: 'v2 CUDA Training', status: 'complete', ice: 1000, completion: 100 },
        { id: '22', name: 'Test Suite Expansion', status: 'complete', ice: 900, completion: 100 },
    ];

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'complete': return 'bg-green-100 text-green-800 border-green-200';
            case 'progress': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'blocked': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'complete': return '✅';
            case 'progress': return '⏳';
            case 'blocked': return '⚠️';
            default: return '❓';
        }
    };

    const averageIce = Math.round(phases.reduce((sum, p) => sum + p.ice, 0) / phases.length);
    const completedPhases = phases.filter(p => p.status === 'complete').length;

    return (
        <div className="max-w-6xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/development/implementation-timeline" className="text-blue-600 hover:underline">
                    Implementation Timeline →
                </Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Phase Audit</h1>
            <p className="text-gray-600 mb-8">
                Comprehensive implementation status for all 22 development phases using ICE scoring
                (Impact × Confidence × Ease).
            </p>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 text-center">
                    <div className="text-3xl font-bold text-blue-800">{phases.length}</div>
                    <div className="text-sm text-blue-600">Total Phases</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg border border-green-200 text-center">
                    <div className="text-3xl font-bold text-green-800">{completedPhases}</div>
                    <div className="text-sm text-green-600">Complete (100%)</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 text-center">
                    <div className="text-3xl font-bold text-yellow-800">{phases.filter(p => p.status === 'progress').length}</div>
                    <div className="text-sm text-yellow-600">In Progress</div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200 text-center">
                    <div className="text-3xl font-bold text-purple-800">{averageIce}</div>
                    <div className="text-sm text-purple-600">Avg ICE Score</div>
                </div>
            </div>

            {/* ICE Scoring Explanation */}
            <div className="bg-gray-50 p-4 rounded-lg mb-8">
                <h3 className="font-semibold mb-2">ICE Scoring Methodology</h3>
                <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                        <strong>Impact (I):</strong> How critical to core functionality (1-10)
                    </div>
                    <div>
                        <strong>Confidence (C):</strong> Implementation completeness (1-10)
                    </div>
                    <div>
                        <strong>Ease (E):</strong> Remaining work difficulty (1-10)
                    </div>
                </div>
                <p className="text-sm text-gray-600 mt-2">
                    <strong>ICE Score = I × C × E</strong> (max 1000). Higher is better.
                </p>
            </div>

            {/* Phase Table */}
            <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200 rounded-lg">
                    <thead className="bg-gray-100">
                        <tr>
                            <th className="px-4 py-3 text-left font-semibold">Phase</th>
                            <th className="px-4 py-3 text-left font-semibold">Name</th>
                            <th className="px-4 py-3 text-center font-semibold">Status</th>
                            <th className="px-4 py-3 text-center font-semibold">Completion</th>
                            <th className="px-4 py-3 text-center font-semibold">ICE Score</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {phases.map((phase, i) => (
                            <tr key={phase.id} className={i % 2 === 0 ? '' : 'bg-gray-50'}>
                                <td className="px-4 py-3 font-medium">{phase.id}</td>
                                <td className="px-4 py-3">{phase.name}</td>
                                <td className="px-4 py-3 text-center">
                                    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(phase.status)}`}>
                                        {getStatusIcon(phase.status)} {phase.status.charAt(0).toUpperCase() + phase.status.slice(1)}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-center">
                                    <div className="flex items-center justify-center">
                                        <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                                            <div
                                                className={`h-2 rounded-full ${phase.completion === 100 ? 'bg-green-500' : 'bg-yellow-500'}`}
                                                style={{ width: `${phase.completion}%` }}
                                            />
                                        </div>
                                        <span className="text-sm">{phase.completion}%</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-center font-mono">
                                    <span className={phase.ice >= 800 ? 'text-green-600' : phase.ice >= 500 ? 'text-yellow-600' : 'text-red-600'}>
                                        {phase.ice}
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Test Results */}
            <div className="mt-8 bg-green-50 p-4 rounded-lg border border-green-200">
                <h3 className="font-semibold text-green-800 mb-2">🧪 Test Suite Status</h3>
                <p className="text-green-700">
                    <strong>84 passed, 4 skipped</strong> in 1.33s
                </p>
                <p className="text-sm text-green-600 mt-1">
                    All core functionality verified. Skipped tests require external dependencies or user action.
                </p>
            </div>

            {/* Links */}
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link href="/wiki/development/implementation-timeline"
                    className="block p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100">
                    <h4 className="font-semibold text-blue-800">📅 Implementation Timeline</h4>
                    <p className="text-sm text-blue-600">View the complete development history from Jan 1 to present.</p>
                </Link>
                <Link href="/wiki/development/tasks-history"
                    className="block p-4 bg-purple-50 rounded-lg border border-purple-200 hover:bg-purple-100">
                    <h4 className="font-semibold text-purple-800">📋 Tasks History</h4>
                    <p className="text-sm text-purple-600">Detailed task breakdown with completion status.</p>
                </Link>
            </div>

            {/* Footer */}
            <div className="border-t mt-8 pt-6 text-gray-500 text-sm">
                <p>Full audit document: <Link href="/docs/PHASE_AUDIT_COMPLETE.md" className="text-blue-600">PHASE_AUDIT_COMPLETE.md</Link></p>
                <p>Last Updated: 2026-01-22T08:26:00+11:00</p>
            </div>
        </div>
    );
}
