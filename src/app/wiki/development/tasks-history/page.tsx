'use client';

import React from 'react';
import Link from 'next/link';

/**
 * Wiki page: Tasks History - Detailed task breakdown with completion status.
 */
export default function TasksHistoryPage() {
    const taskGroups = [
        {
            phase: 'Phase 1-4',
            title: 'v1 Environment + Data',
            status: 'complete',
            tasks: [
                { id: '1.1', task: 'Create train/config_mac.yaml', status: 'complete', date: '2026-01-20' },
                { id: '1.2', task: 'Create train/train_psychoscore_mac.py', status: 'complete', date: '2026-01-20' },
                { id: '1.3', task: 'Update Dockerfile.mac for training', status: 'complete', date: '2026-01-20' },
                { id: '1.4', task: 'Update docker-compose.yml with Mac profile', status: 'complete', date: '2026-01-20' },
                { id: '1.5', task: 'Add stratified sampling to data generator', status: 'complete', date: '2026-01-20' },
                { id: '2.1', task: 'Generate 46,000 stratified pairs', status: 'complete', date: '2026-01-20' },
                { id: '2.2', task: 'Tokenize all data (36.8k/4.6k/4.6k)', status: 'complete', date: '2026-01-20' },
                { id: '3.1', task: 'Multi-track orchestral MIDI generation', status: 'complete', date: '2026-01-20' },
                { id: '3.2', task: 'GM instrument program selection', status: 'complete', date: '2026-01-20' },
                { id: '4.1', task: 'Docker container rebuilt', status: 'complete', date: '2026-01-20' },
            ]
        },
        {
            phase: 'Phase 5',
            title: 'v1 Training Execution',
            status: 'complete',
            tasks: [
                { id: '5.1', task: 'Start training run', status: 'complete', date: '2026-01-20' },
                { id: '5.2', task: 'Monitor loss curve', status: 'complete', date: '2026-01-20' },
                { id: '5.3', task: 'Complete 17,250 steps', status: 'complete', date: '2026-01-20' },
                { id: '5.4', task: 'Save final checkpoint', status: 'complete', date: '2026-01-20' },
            ]
        },
        {
            phase: 'Phase 6',
            title: 'v1 Evaluation & Deploy',
            status: 'progress',
            tasks: [
                { id: '6.1', task: 'Run evaluation script', status: 'complete', date: '2026-01-21' },
                { id: '6.2', task: 'Create scripts/evaluate_v1.py', status: 'complete', date: '2026-01-21' },
                { id: '6.3', task: 'Generate test samples (8 profiles)', status: 'complete', date: '2026-01-22' },
                { id: '6.4', task: 'Human evaluation (Listen to samples)', status: 'pending', date: null },
                { id: '6.5', task: 'Deploy to inference/server_v2.py', status: 'complete', date: '2026-01-22' },
                { id: '6.6', task: 'Add /health endpoint', status: 'complete', date: '2026-01-22' },
            ]
        },
        {
            phase: 'Phase 6.5',
            title: 'Export Endpoints',
            status: 'complete',
            tasks: [
                { id: '6.5.1', task: 'Create audio_analysis/export_endpoint.py', status: 'complete', date: '2026-01-22' },
                { id: '6.5.2', task: 'MIDI export endpoint', status: 'complete', date: '2026-01-22' },
                { id: '6.5.3', task: 'WAV audio export endpoint', status: 'complete', date: '2026-01-22' },
                { id: '6.5.4', task: 'PDF score export (Standard/Conductor)', status: 'complete', date: '2026-01-22' },
                { id: '6.5.5', task: 'Unit tests (9/9 PASSED)', status: 'complete', date: '2026-01-22' },
            ]
        },
        {
            phase: 'Phase 7',
            title: 'Deep Research',
            status: 'complete',
            tasks: [
                { id: '7.1', task: 'Dataset Strategy (MetaScore/XMIDI)', status: 'complete', date: '2026-01-20' },
                { id: '7.2', task: 'Representation Protocol (OctupleMIDI)', status: 'complete', date: '2026-01-20' },
                { id: '7.3', task: 'Continuous Architecture Spec', status: 'complete', date: '2026-01-20' },
                { id: '7.4', task: 'RLHF Critic Design', status: 'complete', date: '2026-01-20' },
                { id: '7.5', task: 'Hierarchical Planning', status: 'complete', date: '2026-01-20' },
                { id: '7.6', task: 'Multilingual Speech Protocol', status: 'complete', date: '2026-01-20' },
                { id: '7.7', task: 'Critical Gap Analysis', status: 'complete', date: '2026-01-20' },
                { id: '7.8-7.16', task: '9 additional research documents', status: 'complete', date: '2026-01-20' },
            ]
        },
        {
            phase: 'Phase 8-13',
            title: 'v2 Infrastructure & Training',
            status: 'complete',
            tasks: [
                { id: '8.1-8.11', task: 'v2 Infrastructure (11 files)', status: 'complete', date: '2026-01-20' },
                { id: '9.1-9.10', task: 'Theory Integration (11 equations)', status: 'complete', date: '2026-01-20' },
                { id: '10.1-10.3', task: 'v2 Model Downloads', status: 'complete', date: '2026-01-20' },
                { id: '11.1-11.7', task: 'v2 Data Pipeline', status: 'complete', date: '2026-01-20' },
                { id: '12.1-12.4', task: 'Hierarchical LoRA Training', status: 'complete', date: '2026-01-21' },
                { id: '13.1-13.3', task: 'CLAP-DPO Alignment', status: 'complete', date: '2026-01-21' },
            ]
        },
        {
            phase: 'Phase 14-16',
            title: 'v2 Integration & Analysis',
            status: 'progress',
            tasks: [
                { id: '14.1-14.4', task: 'v2 Integration (Cyborg Conductor)', status: 'progress', date: '2026-01-21' },
                { id: '14.5-14.9', task: 'Wiki Revitalization (4 sprints)', status: 'complete', date: '2026-01-21' },
                { id: '15.1-15.8', task: 'Speech Emotion Recognition', status: 'complete', date: '2026-01-21' },
                { id: '15.9', task: 'Multilingual EN/DE/NL testing', status: 'pending', date: null },
                { id: '16.1-16.7', task: 'Music Audio Analysis', status: 'complete', date: '2026-01-21' },
            ]
        },
        {
            phase: 'Phase 17-19',
            title: 'Advanced Models',
            status: 'complete',
            tasks: [
                { id: '17.1-17.7', task: 'OctupleMIDI Upgrade', status: 'complete', date: '2026-01-21' },
                { id: '18.1-18.5', task: 'Multi-Person GNN', status: 'complete', date: '2026-01-21' },
                { id: '19.1-19.5', task: 'v2 CUDA Training', status: 'complete', date: '2026-01-21' },
            ]
        },
        {
            phase: 'Phase 22',
            title: 'Test Suite Expansion',
            status: 'complete',
            tasks: [
                { id: '22.1', task: 'Create docs/TEST_SUITE.md', status: 'complete', date: '2026-01-22' },
                { id: '22.2', task: 'WikiCallout.test.tsx (12 tests)', status: 'complete', date: '2026-01-22' },
                { id: '22.3', task: 'test_mckenney_lacan.py (19 tests)', status: 'complete', date: '2026-01-22' },
                { id: '22.4', task: 'test_api_integration.py (13 tests)', status: 'complete', date: '2026-01-22' },
                { id: '22.5', task: 'export_workflow.spec.ts (15 E2E)', status: 'complete', date: '2026-01-22' },
                { id: '22.6', task: 'wiki.spec.ts (20 E2E)', status: 'complete', date: '2026-01-22' },
            ]
        },
        {
            phase: 'Phase 14',
            title: 'v2 Evaluation & Deployment',
            status: 'progress',
            tasks: [
                { id: '14.1', task: 'Calculate FAD Score (calculate_fad.py)', status: 'complete', date: '2026-01-22' },
                { id: '14.2', task: 'Psychometric Consistency Score', status: 'pending', date: null },
                { id: '14.3', task: 'Human A/B Testing UI (ab-test/page.tsx)', status: 'complete', date: '2026-01-22' },
                { id: '14.4', task: 'Production deployment', status: 'pending', date: null },
            ]
        },
        {
            phase: 'Phase 23',
            title: 'Polish & Quality Assurance',
            status: 'complete',
            tasks: [
                { id: '23.1', task: 'UI Component Restoration (Card/Button/Slider)', status: 'complete', date: '2026-01-22' },
                { id: '23.2', task: 'A/B Test Page Integration (Shadcn)', status: 'complete', date: '2026-01-22' },
                { id: '23.3', task: 'Build Stability (npm run build verified)', status: 'complete', date: '2026-01-22' },
                { id: '23.4', task: 'GitHub Push (Large File Mediation)', status: 'progress', date: '2026-01-22' },
            ]
        },
    ];

    const getStatusStyle = (status: string) => {
        switch (status) {
            case 'complete': return 'text-green-600';
            case 'progress': return 'text-yellow-600';
            case 'pending': return 'text-gray-400';
            default: return 'text-gray-600';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'complete': return '✅';
            case 'progress': return '⏳';
            case 'pending': return '⬜';
            default: return '❓';
        }
    };

    const totalTasks = taskGroups.reduce((sum, g) => sum + g.tasks.length, 0);
    const completedTasks = taskGroups.reduce((sum, g) =>
        sum + g.tasks.filter(t => t.status === 'complete').length, 0);

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/development/phase-audit" className="text-blue-600 hover:underline">Phase Audit</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/development/implementation-timeline" className="text-blue-600 hover:underline">Timeline</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4">Tasks History</h1>
            <p className="text-gray-600 mb-8">
                Detailed breakdown of all tasks with completion status and dates.
            </p>

            {/* Summary */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-green-50 p-4 rounded-lg border border-green-200 text-center">
                    <div className="text-3xl font-bold text-green-600">{completedTasks}</div>
                    <div className="text-sm text-green-600">Completed</div>
                </div>
                <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200 text-center">
                    <div className="text-3xl font-bold text-yellow-600">
                        {totalTasks - completedTasks - taskGroups.reduce((sum, g) =>
                            sum + g.tasks.filter(t => t.status === 'pending').length, 0)}
                    </div>
                    <div className="text-sm text-yellow-600">In Progress</div>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 text-center">
                    <div className="text-3xl font-bold text-gray-600">
                        {taskGroups.reduce((sum, g) => sum + g.tasks.filter(t => t.status === 'pending').length, 0)}
                    </div>
                    <div className="text-sm text-gray-600">Pending</div>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-8">
                <div className="flex justify-between text-sm mb-1">
                    <span>Overall Progress</span>
                    <span>{Math.round((completedTasks / totalTasks) * 100)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                        className="bg-green-500 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${(completedTasks / totalTasks) * 100}%` }}
                    />
                </div>
            </div>

            {/* Task Groups */}
            <div className="space-y-6">
                {taskGroups.map((group) => (
                    <div key={group.phase} className="border rounded-lg overflow-hidden">
                        <div className={`p-4 ${group.status === 'complete' ? 'bg-green-50' :
                            group.status === 'progress' ? 'bg-yellow-50' : 'bg-gray-50'
                            }`}>
                            <div className="flex justify-between items-center">
                                <div>
                                    <span className="font-mono text-sm text-gray-500">{group.phase}</span>
                                    <h3 className="text-lg font-semibold">{group.title}</h3>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-sm font-medium ${group.status === 'complete' ? 'bg-green-200 text-green-800' :
                                    group.status === 'progress' ? 'bg-yellow-200 text-yellow-800' :
                                        'bg-gray-200 text-gray-800'
                                    }`}>
                                    {group.tasks.filter(t => t.status === 'complete').length}/{group.tasks.length}
                                </span>
                            </div>
                        </div>
                        <div className="divide-y">
                            {group.tasks.map((task) => (
                                <div key={task.id} className="p-3 flex items-center justify-between hover:bg-gray-50">
                                    <div className="flex items-center gap-3">
                                        <span className={getStatusStyle(task.status)}>{getStatusIcon(task.status)}</span>
                                        <span className="font-mono text-xs text-gray-400">{task.id}</span>
                                        <span className={task.status === 'complete' ? '' : 'text-gray-500'}>{task.task}</span>
                                    </div>
                                    {task.date && (
                                        <span className="text-xs text-gray-400">{task.date}</span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Pending Actions */}
            <div className="mt-8 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <h3 className="font-semibold text-yellow-800 mb-2">⏳ Pending User Actions</h3>
                <ul className="list-disc list-inside text-yellow-700 space-y-1">
                    <li>Phase 14.2: Psychometric Consistency Score validation</li>
                    <li>Phase 14.4: Final Production Deployment</li>
                    <li>Phase 15.9: Multilingual testing for EN/DE/NL</li>
                    <li>User verification of generated A/B Test UI</li>
                </ul>
            </div>

            {/* Footer */}
            <div className="border-t mt-8 pt-6 text-gray-500 text-sm">
                <p>Total Tasks: {totalTasks} | Completed: {completedTasks} ({Math.round((completedTasks / totalTasks) * 100)}%)</p>
                <p>Last Updated: 2026-01-22T09:48:00+11:00</p>
            </div>
        </div>
    );
}
