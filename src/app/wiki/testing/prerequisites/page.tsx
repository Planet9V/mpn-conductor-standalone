'use client';

import React from 'react';
import Link from 'next/link';
import {
    CheckCircle, XCircle, AlertTriangle, Server, Database,
    Container, Settings, Terminal, Wifi, Clock
} from 'lucide-react';

/**
 * Wiki Page: Test Prerequisites
 * 
 * Documents all service prerequisites for running tests,
 * including Docker containers, environment variables, and ports.
 * 
 * @updated 2026-02-05 07:50 NZDT
 */

interface ServicePrerequisite {
    name: string;
    description: string;
    type: 'docker' | 'env' | 'port' | 'file';
    checkCommand: string;
    required: boolean;
    defaultValue?: string;
}

const SERVICE_PREREQUISITES: ServicePrerequisite[] = [
    {
        name: 'ACE-Step Container',
        description: 'Audio generation model running on port 8000',
        type: 'docker',
        checkCommand: 'docker compose ps ace-step',
        required: true
    },
    {
        name: 'PostgreSQL Database',
        description: 'mpn-postgres container on port 5432',
        type: 'docker',
        checkCommand: 'docker compose ps mpn-postgres',
        required: true
    },
    {
        name: 'ACE-Step Health',
        description: 'ACE-Step API responding to health checks',
        type: 'port',
        checkCommand: 'curl -s http://localhost:8000/health',
        required: true
    },
    {
        name: 'PostgreSQL Connection',
        description: 'Database accepting connections',
        type: 'port',
        checkCommand: 'pg_isready -h localhost -p 5432',
        required: true
    }
];

const ENV_PREREQUISITES: ServicePrerequisite[] = [
    {
        name: 'POSTGRES_USER',
        description: 'PostgreSQL username',
        type: 'env',
        checkCommand: 'echo $POSTGRES_USER',
        required: true,
        defaultValue: 'mpn_user'
    },
    {
        name: 'POSTGRES_PASSWORD',
        description: 'PostgreSQL password',
        type: 'env',
        checkCommand: 'echo $POSTGRES_PASSWORD',
        required: true,
        defaultValue: 'mpn_secure_2026!'
    },
    {
        name: 'POSTGRES_DB',
        description: 'PostgreSQL database name',
        type: 'env',
        checkCommand: 'echo $POSTGRES_DB',
        required: true,
        defaultValue: 'mpn_conductor'
    },
    {
        name: 'ACE_STEP_URL',
        description: 'ACE-Step API base URL',
        type: 'env',
        checkCommand: 'echo $ACE_STEP_URL',
        required: false,
        defaultValue: 'http://localhost:8000'
    },
    {
        name: 'OPENAI_API_KEY',
        description: 'OpenAI API key for LLM features',
        type: 'env',
        checkCommand: 'echo ${OPENAI_API_KEY:0:10}...',
        required: false
    },
    {
        name: 'OPENROUTER_API_KEY',
        description: 'OpenRouter API key for model routing',
        type: 'env',
        checkCommand: 'echo ${OPENROUTER_API_KEY:0:10}...',
        required: false
    }
];

export default function PrerequisitesPage() {
    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8 flex gap-2 text-sm">
                <Link href="/wiki" className="text-blue-600 hover:underline">Wiki</Link>
                <span>→</span>
                <Link href="/wiki/testing" className="text-blue-600 hover:underline">Testing</Link>
                <span>→</span>
                <span className="text-gray-600">Prerequisites</span>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Server className="w-10 h-10 text-blue-500" />
                Test Prerequisites
            </h1>
            <p className="text-gray-600 mb-8">
                All services, environment variables, and ports required for running integration tests.
                Tests will skip gracefully when prerequisites are not available.
            </p>

            {/* Quick Check Script */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Terminal className="w-6 h-6 text-gray-700" />
                    Quick Prerequisite Check
                </h2>
                <div className="p-4 bg-gray-900 text-green-400 rounded-lg font-mono text-sm">
                    <div className="text-gray-500 mb-2"># Check all Docker services and prerequisites</div>
                    <div>npm run test -- src/__tests__/integration --run 2&gt;&amp;1 | head -20</div>
                    <div className="mt-3 text-gray-500"># Start all required services</div>
                    <div>docker compose up -d mpn-postgres ace-step</div>
                    <div className="mt-3 text-gray-500"># Verify services are healthy</div>
                    <div>docker compose ps</div>
                    <div>curl -s http://localhost:8000/health</div>
                </div>
            </section>

            {/* Service Prerequisites */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Container className="w-6 h-6 text-blue-500" />
                    Service Prerequisites
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-blue-100">
                            <tr>
                                <th className="p-3 text-left border-b">Service</th>
                                <th className="p-3 text-left border-b">Description</th>
                                <th className="p-3 text-left border-b">Type</th>
                                <th className="p-3 text-left border-b">Required</th>
                                <th className="p-3 text-left border-b">Check Command</th>
                            </tr>
                        </thead>
                        <tbody>
                            {SERVICE_PREREQUISITES.map((prereq) => (
                                <tr key={prereq.name} className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-semibold">{prereq.name}</td>
                                    <td className="p-3 text-gray-600">{prereq.description}</td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 rounded text-xs ${prereq.type === 'docker' ? 'bg-blue-100 text-blue-800' :
                                                prereq.type === 'port' ? 'bg-green-100 text-green-800' :
                                                    'bg-gray-100 text-gray-800'
                                            }`}>
                                            {prereq.type}
                                        </span>
                                    </td>
                                    <td className="p-3">
                                        {prereq.required ? (
                                            <CheckCircle className="w-5 h-5 text-red-500" />
                                        ) : (
                                            <span className="text-gray-400">Optional</span>
                                        )}
                                    </td>
                                    <td className="p-3 font-mono text-xs">{prereq.checkCommand}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Environment Variables */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Settings className="w-6 h-6 text-purple-500" />
                    Environment Variables
                </h2>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-purple-100">
                            <tr>
                                <th className="p-3 text-left border-b">Variable</th>
                                <th className="p-3 text-left border-b">Description</th>
                                <th className="p-3 text-left border-b">Required</th>
                                <th className="p-3 text-left border-b">Default</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ENV_PREREQUISITES.map((prereq) => (
                                <tr key={prereq.name} className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-mono font-semibold">{prereq.name}</td>
                                    <td className="p-3 text-gray-600">{prereq.description}</td>
                                    <td className="p-3">
                                        {prereq.required ? (
                                            <span className="text-red-600 font-semibold">Required</span>
                                        ) : (
                                            <span className="text-gray-400">Optional</span>
                                        )}
                                    </td>
                                    <td className="p-3 font-mono text-xs">
                                        {prereq.defaultValue || '-'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Startup Sequence */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Clock className="w-6 h-6 text-amber-500" />
                    Recommended Startup Sequence
                </h2>
                <div className="space-y-4">
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <div className="font-bold text-amber-800 mb-2">1. Start PostgreSQL (5 seconds)</div>
                        <code className="text-sm bg-gray-800 text-green-400 p-2 rounded block">
                            docker compose up -d mpn-postgres && sleep 5
                        </code>
                    </div>
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <div className="font-bold text-amber-800 mb-2">2. Start ACE-Step (30-60 seconds for model loading)</div>
                        <code className="text-sm bg-gray-800 text-green-400 p-2 rounded block">
                            docker compose up -d ace-step && sleep 30
                        </code>
                    </div>
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <div className="font-bold text-amber-800 mb-2">3. Verify All Services</div>
                        <code className="text-sm bg-gray-800 text-green-400 p-2 rounded block">
                            docker compose ps && curl -s http://localhost:8000/health
                        </code>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <div className="font-bold text-green-800 mb-2">4. Run Integration Tests</div>
                        <code className="text-sm bg-gray-800 text-green-400 p-2 rounded block">
                            npm run test -- src/__tests__/integration --run
                        </code>
                    </div>
                </div>
            </section>

            {/* Troubleshooting */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-6 h-6 text-red-500" />
                    Common Issues
                </h2>
                <div className="space-y-4">
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <div className="font-bold text-red-800">ACE-Step connection refused</div>
                        <p className="text-sm text-red-600 mt-1">
                            Container may still be loading model. Wait 60 seconds and retry. Check with: <code>docker compose logs ace-step --tail 20</code>
                        </p>
                    </div>
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <div className="font-bold text-red-800">PostgreSQL authentication failed</div>
                        <p className="text-sm text-red-600 mt-1">
                            Check that POSTGRES_USER, POSTGRES_PASSWORD, and POSTGRES_DB match docker-compose.yml settings.
                        </p>
                    </div>
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <div className="font-bold text-red-800">Exit code 137 (OOM)</div>
                        <p className="text-sm text-red-600 mt-1">
                            ACE-Step needs 12GB+ RAM. Increase Docker Desktop memory allocation in Preferences → Resources.
                        </p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-05 07:50 NZDT</p>
                <p className="mt-2">
                    <Link href="/wiki/testing" className="text-blue-600 hover:underline">
                        ← Back to Test Suite
                    </Link>
                </p>
            </div>
        </div>
    );
}
