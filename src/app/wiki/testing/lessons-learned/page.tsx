'use client';

import React from 'react';
import Link from 'next/link';
import { Lightbulb, AlertTriangle, CheckCircle, Clock, Tag, FileText } from 'lucide-react';

/**
 * Wiki Page: Lessons Learned
 * 
 * Documents common issues, resolutions, and best practices
 * discovered during test development and debugging.
 * 
 * @updated 2026-02-05 07:55 NZDT
 */

interface LessonLearned {
    id: string;
    title: string;
    category: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    discoveredAt: string;
    symptoms: string;
    rootCause: string;
    resolution: string;
    prevention: string;
    status: 'resolved' | 'workaround' | 'open';
}

const LESSONS: LessonLearned[] = [
    {
        id: 'ISS-2026-02-001',
        title: 'ACE-Step Container OOM During Model Loading',
        category: 'Docker',
        severity: 'critical',
        discoveredAt: '2026-02-04',
        symptoms: 'Container exits with code 137, restarts repeatedly, health checks fail',
        rootCause: 'Default shm_size (64MB) insufficient for PyTorch model tensors on MPS. Model loading requires 4-8GB shared memory.',
        resolution: 'Added shm_size: 8gb to docker-compose.yml for ace-step service',
        prevention: 'Always configure shm_size >= 8GB for ML model containers',
        status: 'resolved'
    },
    {
        id: 'ISS-2026-02-002',
        title: 'Integration Tests Fail on Missing /config Endpoint',
        category: 'API',
        severity: 'medium',
        discoveredAt: '2026-02-05',
        symptoms: 'Test expects /config endpoint but ACE-Step only exposes /health',
        rootCause: 'Test was written assuming endpoint exists, but it was not implemented',
        resolution: 'Removed /config test, rely on /health for liveness checks',
        prevention: 'Verify endpoint availability before writing tests against it',
        status: 'resolved'
    },
    {
        id: 'ISS-2026-02-003',
        title: 'First Audio Generation Times Out',
        category: 'Performance',
        severity: 'high',
        discoveredAt: '2026-02-05',
        symptoms: 'curl --max-time 120 fails on first request after container start',
        rootCause: 'Model warmup on MPS takes 60-180s for first inference. Subsequent calls are 20-40s.',
        resolution: 'Increased test timeout to 300s, added warm-up note to documentation',
        prevention: 'Run a warmup request after container start before running tests',
        status: 'workaround'
    },
    {
        id: 'ISS-2026-01-001',
        title: 'Lucide Icons title Prop Not Supported',
        category: 'React',
        severity: 'low',
        discoveredAt: '2026-01-28',
        symptoms: 'Build warning: title prop not recognized on Lucide icon components',
        rootCause: 'Lucide-react v0.46x removed title prop support from icon components',
        resolution: 'Wrap icons in span with aria-label instead of using title prop',
        prevention: 'Use aria-label for accessibility instead of title on icons',
        status: 'resolved'
    }
];

const severityColors = {
    low: 'bg-blue-100 text-blue-800',
    medium: 'bg-yellow-100 text-yellow-800',
    high: 'bg-orange-100 text-orange-800',
    critical: 'bg-red-100 text-red-800'
};

const statusColors = {
    resolved: 'bg-green-100 text-green-800',
    workaround: 'bg-amber-100 text-amber-800',
    open: 'bg-red-100 text-red-800'
};

export default function LessonsLearnedPage() {
    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8 flex gap-2 text-sm">
                <Link href="/wiki" className="text-blue-600 hover:underline">Wiki</Link>
                <span>→</span>
                <Link href="/wiki/testing" className="text-blue-600 hover:underline">Testing</Link>
                <span>→</span>
                <span className="text-gray-600">Lessons Learned</span>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Lightbulb className="w-10 h-10 text-amber-500" />
                Lessons Learned
            </h1>
            <p className="text-gray-600 mb-8">
                Track common issues, root causes, resolutions, and prevention strategies.
                Local storage: <code>test-reports/issues/</code> with PostgreSQL sync.
            </p>

            {/* Stats */}
            <section className="mb-8 grid grid-cols-3 gap-4">
                <div className="p-4 bg-green-100 rounded-lg text-center">
                    <div className="text-2xl font-bold text-green-700">
                        {LESSONS.filter(l => l.status === 'resolved').length}
                    </div>
                    <div className="text-sm text-green-600">Resolved</div>
                </div>
                <div className="p-4 bg-amber-100 rounded-lg text-center">
                    <div className="text-2xl font-bold text-amber-700">
                        {LESSONS.filter(l => l.status === 'workaround').length}
                    </div>
                    <div className="text-sm text-amber-600">Workaround</div>
                </div>
                <div className="p-4 bg-red-100 rounded-lg text-center">
                    <div className="text-2xl font-bold text-red-700">
                        {LESSONS.filter(l => l.status === 'open').length}
                    </div>
                    <div className="text-sm text-red-600">Open</div>
                </div>
            </section>

            {/* Issues List */}
            <section className="mb-12 space-y-6">
                {LESSONS.map((lesson) => (
                    <div key={lesson.id} className="border rounded-lg overflow-hidden">
                        <div className="p-4 bg-gray-50 flex flex-wrap items-center gap-3">
                            <span className="font-mono font-bold text-gray-700">{lesson.id}</span>
                            <span className="font-semibold text-lg">{lesson.title}</span>
                            <span className={`px-2 py-0.5 rounded text-xs ${severityColors[lesson.severity]}`}>
                                {lesson.severity}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-xs ${statusColors[lesson.status]}`}>
                                {lesson.status}
                            </span>
                            <span className="ml-auto text-sm text-gray-500 flex items-center gap-1">
                                <Clock className="w-4 h-4" /> {lesson.discoveredAt}
                            </span>
                        </div>
                        <div className="p-4 grid md:grid-cols-2 gap-4 text-sm">
                            <div>
                                <div className="font-semibold text-red-700 mb-1 flex items-center gap-1">
                                    <AlertTriangle className="w-4 h-4" /> Symptoms
                                </div>
                                <p className="text-gray-600">{lesson.symptoms}</p>
                            </div>
                            <div>
                                <div className="font-semibold text-orange-700 mb-1 flex items-center gap-1">
                                    <FileText className="w-4 h-4" /> Root Cause
                                </div>
                                <p className="text-gray-600">{lesson.rootCause}</p>
                            </div>
                            <div>
                                <div className="font-semibold text-green-700 mb-1 flex items-center gap-1">
                                    <CheckCircle className="w-4 h-4" /> Resolution
                                </div>
                                <p className="text-gray-600">{lesson.resolution}</p>
                            </div>
                            <div>
                                <div className="font-semibold text-blue-700 mb-1 flex items-center gap-1">
                                    <Lightbulb className="w-4 h-4" /> Prevention
                                </div>
                                <p className="text-gray-600">{lesson.prevention}</p>
                            </div>
                        </div>
                        <div className="px-4 pb-3">
                            <span className="text-xs bg-gray-200 px-2 py-1 rounded">{lesson.category}</span>
                        </div>
                    </div>
                ))}
            </section>

            {/* Create New Issue */}
            <section className="mb-12 p-4 bg-gray-900 text-green-400 rounded-lg font-mono text-sm">
                <div className="text-gray-500 mb-1"># Create a new issue from CLI</div>
                <div>npx ts-node -e "import {'{'}createTestIssue, saveTestIssue{'}'} from './src/lib/test-utils/test-run-logger'; saveTestIssue(createTestIssue('Title', 'Description', 'TP-001', 'high'))"</div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-05 07:55 NZDT</p>
                <Link href="/wiki/testing" className="text-blue-600 hover:underline">← Back to Test Suite</Link>
            </div>
        </div>
    );
}
