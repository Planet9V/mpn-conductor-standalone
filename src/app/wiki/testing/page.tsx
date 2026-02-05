'use client';

import React from 'react';
import Link from 'next/link';
import {
    TestTube2, CheckCircle, XCircle, AlertTriangle, Play,
    FileCode, Database, Music, Brain, Layers, Settings,
    Terminal, BookOpen, Zap, Server, History, Lightbulb
} from 'lucide-react';

/**
 * Wiki Page: Test Suite
 *
 * Comprehensive test documentation including test book of procedures,
 * test categories, and how to run tests.
 *
 * Updated: 2026-02-05 07:55 NZDT
 * 
 * Changelog:
 * - 2026-02-05: Added Prerequisites, Run History, Lessons Learned subpages
 * - 2026-02-05: Added ACE-Step test procedures TP-011 to TP-016
 * - 2026-02-04: Initial test suite documentation
 */

// Test file data
interface TestFile {
    file: string;
    description: string;
    size?: string;
}

interface TestCategory {
    name: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    color: string;
    tests: TestFile[];
}

const TEST_CATEGORIES: TestCategory[] = [
    {
        name: 'API Tests',
        path: 'src/__tests__/api/',
        icon: Zap,
        color: 'blue',
        tests: [
            { file: 'admin-users.test.ts', description: 'Admin user management endpoints' },
            { file: 'auth.test.ts', description: 'Authentication and authorization' },
            { file: 'plays.test.ts', description: 'CRUD operations for plays' },
            { file: 'plays-id.test.ts', description: 'Individual play operations (GET/PUT/DELETE)' },
            { file: 'psychoscore.test.ts', description: 'PSYCHOSCORE inference API' },
            { file: 'tts.test.ts', description: 'Text-to-speech integration' },
            { file: 'generate-music/route.test.ts', description: 'ACE-Step music generation API (mocked)' },
        ]
    },
    {
        name: 'Core Engine Tests',
        path: 'src/__tests__/',
        icon: Brain,
        color: 'purple',
        tests: [
            { file: 'psychometric_calculus.test.ts', description: '57D psychometric vector calculations', size: '11.9KB' },
            { file: 'leitmotif_generator.test.ts', description: 'Leitmotif generation from DISC profiles', size: '8.8KB' },
            { file: 'score_orchestrator.test.ts', description: 'Multi-stave score orchestration', size: '8.8KB' },
            { file: 'genius_composer.test.ts', description: 'AI-driven composition logic', size: '9.1KB' },
        ]
    },
    {
        name: 'Database Tests',
        path: 'src/__tests__/',
        icon: Database,
        color: 'green',
        tests: [
            { file: 'database.test.ts', description: 'Schema validation, DISC/OCEAN/Dark Triad fields', size: '8.8KB' },
        ]
    },
    {
        name: 'Wizard Component Tests',
        path: 'src/__tests__/wizard/',
        icon: Music,
        color: 'amber',
        tests: [
            { file: 'GenreStyleSelector.test.tsx', description: '15 genre style presets selection', size: '14.1KB' },
            { file: 'TimbreInstrumentPicker.test.ts', description: 'DISC → Instrument mapping', size: '14.8KB' },
            { file: 'MusicalParametersPanel.test.ts', description: 'Tempo, key, dynamics controls', size: '13.6KB' },
            { file: 'ScoreRenderer.test.ts', description: 'VexFlow score rendering', size: '17.3KB' },
            { file: 'PlaybackEngine.test.ts', description: 'Tone.js audio playback', size: '13KB' },
        ]
    },
    {
        name: 'Integration Tests',
        path: 'src/__tests__/',
        icon: Layers,
        color: 'red',
        tests: [
            { file: 'phase3_7_integration.test.ts', description: 'End-to-end Phase 3-7 pipeline', size: '30.2KB' },
            { file: 'vexflow_score.test.ts', description: 'VexFlow notation integration', size: '7.6KB' },
        ]
    },
    {
        name: 'Data Validation Tests',
        path: 'src/__tests__/',
        icon: FileCode,
        color: 'teal',
        tests: [
            { file: 'reference_data.test.ts', description: 'MPN reference data integrity', size: '6KB' },
            { file: 'literary_data.test.ts', description: 'Literary/theatrical data validation', size: '6.8KB' },
        ]
    },
    {
        name: 'ACE-Step Integration Tests',
        path: 'ml/ace_step/',
        icon: Music,
        color: 'emerald',
        tests: [
            { file: 'infer-api.py', description: 'FastAPI inference server with /health and /generate-from-psychometrics' },
            { file: 'psychoscore_prompt_generator.py', description: 'McKenney-Lacan psychometric → prompt mapping' },
            { file: 'Dockerfile.mps', description: 'Apple Silicon Docker build for MPS inference' },
            { file: 'checkpoints/', description: 'Model checkpoints (ace_step_v1_3.5b.pt, ~7.7GB)', size: '7.7GB' },
        ]
    },
];

const TEST_PROCEDURES = [
    {
        id: 'TP-001',
        name: 'Full Test Suite Execution',
        category: 'Regression',
        priority: 'Critical',
        command: 'npm test',
        description: 'Run all unit and integration tests with Vitest',
        expectedResult: 'All tests pass (100+ tests)',
        preconditions: ['Node.js installed', 'Dependencies installed (npm install)'],
    },
    {
        id: 'TP-002',
        name: 'Preflight Check',
        category: 'CI/CD',
        priority: 'Critical',
        command: 'npm run preflight',
        description: 'Full suite: build, test, typecheck, lint',
        expectedResult: 'All checks pass, build artifacts generated',
        preconditions: ['Clean working directory', 'All dependencies installed'],
    },
    {
        id: 'TP-003',
        name: 'Wizard Component Tests',
        category: 'Component',
        priority: 'High',
        command: 'npm test -- src/__tests__/wizard/',
        description: 'Test all wizard UI components',
        expectedResult: 'Genre, Timbre, Parameters, Score, Playback tests pass',
        preconditions: ['React testing library available'],
    },
    {
        id: 'TP-004',
        name: 'API Endpoint Tests',
        category: 'API',
        priority: 'High',
        command: 'npm test -- src/__tests__/api/',
        description: 'Test all REST API endpoints',
        expectedResult: 'CRUD operations verified for all routes',
        preconditions: ['Database connection available (or mocked)'],
    },
    {
        id: 'TP-005',
        name: 'Psychometric Calculus Tests',
        category: 'Core',
        priority: 'Critical',
        command: 'npm test -- psychometric_calculus',
        description: 'Verify 57D vector calculations',
        expectedResult: 'DISC, OCEAN, RSI, Dark Triad mappings correct',
        preconditions: ['Reference data loaded'],
    },
    {
        id: 'TP-006',
        name: 'Leitmotif Generation Tests',
        category: 'Core',
        priority: 'High',
        command: 'npm test -- leitmotif_generator',
        description: 'Test character leitmotif generation',
        expectedResult: 'Leitmotifs generated for all DISC profiles',
        preconditions: ['Psychometric engine initialized'],
    },
    {
        id: 'TP-007',
        name: 'Score Orchestrator Tests',
        category: 'Core',
        priority: 'High',
        command: 'npm test -- score_orchestrator',
        description: 'Test multi-stave score generation',
        expectedResult: 'Staves created, notes assigned, graph output verified',
        preconditions: ['VexFlow library available'],
    },
    {
        id: 'TP-008',
        name: 'Performance Benchmarks',
        category: 'Performance',
        priority: 'Medium',
        command: 'npm test -- src/__tests__/wizard/performance.bench.ts',
        description: 'Run performance benchmarks for playback and rendering',
        expectedResult: '<16ms render time, no memory leaks',
        preconditions: ['Stable environment, no background processes'],
    },
    {
        id: 'TP-009',
        name: 'Python ML Tests',
        category: 'ML',
        priority: 'Medium',
        command: 'cd ml/psychoscore_v2 && source venv/bin/activate && pytest tests/ -v',
        description: 'Test PSYCHOSCORE v2 Python inference',
        expectedResult: 'All pytest tests pass',
        preconditions: ['Python venv activated', 'PyTorch installed'],
    },
    {
        id: 'TP-010',
        name: 'Docker Integration Test',
        category: 'Integration',
        priority: 'High',
        command: 'docker compose up -d && sleep 5 && curl http://localhost:3002/api/health',
        description: 'Verify Docker containers start correctly',
        expectedResult: 'Health endpoint returns 200 OK',
        preconditions: ['Docker Desktop running', 'Ports 3002, 5433 available'],
    },
    // ============ ACE-STEP INTEGRATION TESTS ============
    // Added: 2026-02-05 07:10 NZDT
    // Reason: Live container testing for ACE-Step audio generation pipeline
    {
        id: 'TP-011',
        name: 'ACE-Step Container Health Check',
        category: 'ACE-Step',
        priority: 'Critical',
        command: 'docker compose up -d ace-step && sleep 30 && curl -s http://localhost:8000/health',
        description: 'Verify ACE-Step container starts and responds to health checks. Initial startup takes 20-30 seconds for model loading on MPS.',
        expectedResult: '{"status":"healthy"} - Container running, API responding on port 8000',
        preconditions: [
            'Docker Desktop running with 12GB+ RAM allocated',
            'Port 8000 available',
            'Model checkpoints present at ml/ace_step/checkpoints/',
            'shm_size: 8gb configured in docker-compose.yml'
        ],
        steps: [
            '1. Verify Docker is running: docker info',
            '2. Start ACE-Step service: docker compose up -d ace-step',
            '3. Wait 30 seconds for model loading (M4 Pro: ~25s, M2 Max: ~35s)',
            '4. Check container status: docker compose ps ace-step',
            '5. Test health endpoint: curl -s http://localhost:8000/health',
            '6. Verify response contains {"status":"healthy"}'
        ],
        verificationCriteria: [
            'Container status shows "running" (not restarting)',
            'Container memory usage shows 4-8GB (not 0B)',
            'Health endpoint returns HTTP 200',
            'JSON response contains status: healthy'
        ],
        troubleshooting: [
            'Exit 137: OOM error - Increase Docker RAM to 12GB+',
            'Connection refused: Container still loading - Wait 60s and retry',
            'Restart loop: Check docker compose logs ace-step for error details',
            'Port conflict: Ensure 8000 not used by other service'
        ]
    },
    {
        id: 'TP-012',
        name: 'ACE-Step Model Loading Verification',
        category: 'ACE-Step',
        priority: 'Critical',
        command: 'curl -s http://localhost:8000/model-info',
        description: 'Verify ACE-Step model checkpoints are loaded correctly and inference device is configured.',
        expectedResult: 'JSON with checkpoint_path, device (mps/cuda), bf16 status, and endpoints list',
        preconditions: [
            'TP-011 passes (container healthy)',
            'Checkpoints downloaded (ace_step_v1_3.5b.pt, ~7.7GB)'
        ],
        steps: [
            '1. Ensure container is running: docker compose ps ace-step',
            '2. Query model info: curl -s http://localhost:8000/model-info',
            '3. Parse JSON response and verify checkpoint_path',
            '4. Verify device field matches target (mps for Mac, cuda for NVIDIA)',
            '5. Check endpoints array contains /generate-from-psychometrics'
        ],
        verificationCriteria: [
            'checkpoint_path: /app/checkpoints/ace_step_v1_3.5b.pt',
            'device: mps (on Apple Silicon) or cuda (on NVIDIA)',
            'endpoints array includes: /health, /model-info, /generate-from-psychometrics',
            'checkpoints_loaded: true'
        ],
        troubleshooting: [
            'checkpoints_loaded: false - Run docker compose exec ace-step ls /app/checkpoints/',
            'device: cpu - Check MPS_ENABLED env var and PyTorch MPS support',
            'Empty response - Container may be OOM, check docker stats ace-step'
        ]
    },
    {
        id: 'TP-013',
        name: 'ACE-Step Psychometric Prompt Generation',
        category: 'ACE-Step',
        priority: 'High',
        command: `curl -s -X POST http://localhost:8000/generate-from-psychometrics -H "Content-Type: application/json" -d '{"trauma":0.5,"entropy":0.3,"rsi":{"real":0.4,"symbolic":0.4,"imaginary":0.2},"disc":{"D":0.6,"I":0.4,"S":0.5,"C":0.3},"dark_triad":{"mach":0.1,"narc":0.2,"psych":0.0},"character_name":"Hamlet","duration_seconds":10}'`,
        description: 'Test end-to-end psychometric-to-prompt transformation using McKenney-Lacan calculus. This generates a text prompt but does NOT yet render audio.',
        expectedResult: 'JSON with status: "prompt_generated", prompt string with genre/mood tags, and output_path',
        preconditions: [
            'TP-011 and TP-012 pass',
            'psychoscore_prompt_generator.py is deployed in container'
        ],
        steps: [
            '1. Prepare psychometric input JSON with all required fields',
            '2. Send POST request to /generate-from-psychometrics',
            '3. Parse response JSON',
            '4. Verify prompt string contains expected musical attributes',
            '5. Check output_path points to valid directory'
        ],
        verificationCriteria: [
            'HTTP 200 response',
            'status: prompt_generated',
            'prompt field contains comma-separated style tags',
            'prompt reflects psychometric input (high trauma = dark/melancholic)',
            'output_path starts with /app/outputs/'
        ],
        troubleshooting: [
            'HTTP 422: Malformed JSON - Validate with JSONLint',
            'HTTP 500: Check container logs for Python traceback',
            'Missing prompt: psychoscore_prompt_generator.py may have import errors'
        ]
    },
    {
        id: 'TP-014',
        name: 'ACE-Step Full Audio Generation',
        category: 'ACE-Step',
        priority: 'High',
        command: `curl -s --max-time 300 -X POST http://localhost:8000/generate-from-psychometrics -H "Content-Type: application/json" -d '{"trauma":0.5,"entropy":0.3,"rsi":{"real":0.4,"symbolic":0.4,"imaginary":0.2},"disc":{"D":0.6,"I":0.4,"S":0.5,"C":0.3},"dark_triad":{"mach":0.1,"narc":0.2,"psych":0.0},"character_name":"Test","duration_seconds":5,"generate_audio":true}'`,
        description: 'Full end-to-end test: psychometrics → prompt → ACE-Step inference → WAV file. This is the SLOWEST test (40-180 seconds on MPS for first generation due to model warmup).',
        expectedResult: 'JSON with status: "success", audio_path to generated .wav file, and generation_time_seconds',
        preconditions: [
            'TP-011, TP-012, TP-013 pass',
            'Model fully loaded (not first request after container start)',
            'Sufficient disk space for audio output (~5MB per minute of audio)'
        ],
        steps: [
            '1. Send POST with generate_audio: true and short duration (5 seconds)',
            '2. Wait for response (timeout: 5 minutes for cold start)',
            '3. Parse response JSON',
            '4. Verify audio_path exists in response',
            '5. Optionally: docker compose exec ace-step ls -la <audio_path>',
            '6. Optionally: docker compose cp ace-step:<audio_path> ./test_output.wav'
        ],
        verificationCriteria: [
            'HTTP 200 response',
            'status: success',
            'audio_path ends in .wav',
            'generation_time_seconds is reported',
            'File size > 0 bytes (verify with ls -la)'
        ],
        performanceBenchmarks: {
            'M4 Pro (first gen)': '90-180 seconds (model warmup)',
            'M4 Pro (warm)': '20-40 seconds for 5s audio',
            'M2 Max (warm)': '25-50 seconds for 5s audio',
            'RTX 4090': '~3 seconds for 5s audio',
            'A100 80GB': '~2 seconds for 5s audio'
        },
        troubleshooting: [
            'Timeout: Increase --max-time to 600 for first generation',
            'Exit 137: OOM during diffusion - reduce duration_seconds or increase RAM',
            'Empty audio: Check container logs for inference errors',
            'CUDA OOM: Reduce batch size or enable bf16'
        ]
    },
    {
        id: 'TP-015',
        name: 'ACE-Step Performance Benchmark',
        category: 'Performance',
        priority: 'Medium',
        command: 'for i in 1 2 3; do time curl -s -X POST http://localhost:8000/generate-from-psychometrics -H "Content-Type: application/json" -d \'{"trauma":0.5,"entropy":0.3,"rsi":{"real":0.33,"symbolic":0.34,"imaginary":0.33},"disc":{"D":0.5,"I":0.5,"S":0.5,"C":0.5},"dark_triad":{"mach":0.1,"narc":0.1,"psych":0.1},"character_name":"Benchmark","duration_seconds":10,"generate_audio":true}\' > /dev/null; done',
        description: 'Run 3 consecutive audio generations to measure warm inference performance. Excludes first-run model loading time.',
        expectedResult: 'Consistent generation times within 20% variance. RTF should match documented benchmarks for hardware.',
        preconditions: [
            'TP-014 passes (audio generation works)',
            'At least one warm-up generation completed',
            'No competing GPU workloads',
            'Container memory stable (not increasing over runs)'
        ],
        steps: [
            '1. Run one warm-up generation (discard result)',
            '2. Execute benchmark loop (3 iterations)',
            '3. Record real, user, sys times for each run',
            '4. Calculate average and variance',
            '5. Compare to documented RTF benchmarks'
        ],
        verificationCriteria: [
            'Run-to-run variance < 20%',
            'No memory growth between runs (docker stats)',
            'No timeout errors across runs',
            'RTF matches ±0.5× of documented benchmark'
        ],
        troubleshooting: [
            'Increasing latency: Memory leak - restart container',
            'High variance: Background processes competing for GPU',
            'Lower than expected RTF: Check device is mps/cuda not cpu'
        ]
    },
    {
        id: 'TP-016',
        name: 'End-to-End Wizard to Audio Pipeline',
        category: 'Integration',
        priority: 'High',
        command: 'npm run dev & sleep 10 && curl -s -X POST http://localhost:3001/api/generate-music -H "Content-Type: application/json" -d \'{"psychometrics":{"trauma":0.5,"entropy":0.3,"rsi":{"real":0.4,"symbolic":0.4,"imaginary":0.2},"disc":{"D":0.5,"I":0.5,"S":0.5,"C":0.5},"dark_triad":{"mach":0.1,"narc":0.1,"psych":0.1}},"character_name":"E2E_Test","duration_seconds":5}\'',
        description: 'Full stack integration test: Next.js API → ACE-Step container → Audio generation. Tests the complete production pipeline from frontend to audio output.',
        expectedResult: 'JSON response with success: true, prompt generated, and optionally audio_path',
        preconditions: [
            'All TP-011 to TP-014 pass',
            'Next.js dev server running on port 3001',
            'ACE-Step container running on port 8000',
            'Database running (if required for logging)',
            'ACE_STEP_URL environment variable set correctly'
        ],
        steps: [
            '1. Start all Docker containers: docker compose up -d',
            '2. Start Next.js dev server: npm run dev',
            '3. Wait for servers to initialize (10 seconds)',
            '4. Send POST to Next.js API endpoint',
            '5. Verify response proxied from ACE-Step correctly',
            '6. Check ACE-Step container logs for request receipt'
        ],
        verificationCriteria: [
            'Next.js API returns HTTP 200',
            'Response contains success: true',
            'Response includes prompt field from ACE-Step',
            'No CORS or network errors in browser console',
            'Container logs show corresponding request'
        ],
        troubleshooting: [
            'Connection refused: ACE-Step container not running',
            'Network error: Check ACE_STEP_URL in .env (use localhost:8000 for dev)',
            'CORS error: Add ACE-Step to Next.js CORS whitelist',
            '503 response: ACE-Step health check failed - restart container'
        ]
    },
];

export default function TestingPage() {
    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <TestTube2 className="w-10 h-10 text-emerald-500" />
                Test Suite Documentation
            </h1>
            <p className="text-gray-600 mb-8">
                Comprehensive test coverage for the MPN Conductor application.
                Includes 20+ test files covering API endpoints, core engine logic,
                wizard components, and integration tests.
            </p>

            {/* Subpages Navigation */}
            <section className="mb-12 grid md:grid-cols-3 gap-4">
                <Link href="/wiki/testing/prerequisites" className="p-4 bg-blue-50 rounded-lg border border-blue-200 hover:bg-blue-100 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                        <Server className="w-5 h-5 text-blue-600" />
                        <span className="font-semibold text-blue-800">Prerequisites</span>
                    </div>
                    <p className="text-sm text-blue-600">Docker services, env vars, ports required for tests</p>
                </Link>
                <Link href="/wiki/testing/run-history" className="p-4 bg-indigo-50 rounded-lg border border-indigo-200 hover:bg-indigo-100 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                        <History className="w-5 h-5 text-indigo-600" />
                        <span className="font-semibold text-indigo-800">Run History</span>
                    </div>
                    <p className="text-sm text-indigo-600">Test run logs with PostgreSQL sync, pass/fail stats</p>
                </Link>
                <Link href="/wiki/testing/lessons-learned" className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors">
                    <div className="flex items-center gap-2 mb-2">
                        <Lightbulb className="w-5 h-5 text-amber-600" />
                        <span className="font-semibold text-amber-800">Lessons Learned</span>
                    </div>
                    <p className="text-sm text-amber-600">Issue tracking, root causes, resolutions</p>
                </Link>
            </section>

            {/* Quick Commands */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Terminal className="w-6 h-6 text-gray-700" />
                    Quick Commands
                </h2>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Run All Tests</div>
                        <code className="text-sm">npm test</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Preflight (Full CI)</div>
                        <code className="text-sm">npm run preflight</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Watch Mode</div>
                        <code className="text-sm">npm test -- --watch</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Specific File</div>
                        <code className="text-sm">npm test -- filename</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Coverage Report</div>
                        <code className="text-sm">npm test -- --coverage</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Python ML Tests</div>
                        <code className="text-sm">cd ml/psychoscore_v2 && pytest</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">ACE-Step Health</div>
                        <code className="text-sm">curl http://localhost:8000/health</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">ACE-Step Container</div>
                        <code className="text-sm">docker compose up -d ace-step</code>
                    </div>
                    <div className="p-4 bg-gray-900 text-green-400 rounded-lg">
                        <div className="text-xs text-gray-500 mb-1">Container Logs</div>
                        <code className="text-sm">docker compose logs ace-step -f</code>
                    </div>
                </div>
            </section>

            {/* Test Categories */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <FileCode className="w-6 h-6 text-blue-500" />
                    Test Categories
                </h2>

                <div className="space-y-6">
                    {TEST_CATEGORIES.map((category) => (
                        <div key={category.name} className={`border rounded-lg overflow-hidden border-${category.color}-200`}>
                            <div className={`bg-${category.color}-100 p-4 flex items-center gap-3`}>
                                <category.icon className={`w-5 h-5 text-${category.color}-600`} />
                                <h3 className={`font-bold text-${category.color}-800`}>{category.name}</h3>
                                <span className="text-xs bg-white px-2 py-1 rounded">{category.tests.length} files</span>
                                <code className="text-xs text-gray-600 ml-auto">{category.path}</code>
                            </div>
                            <div className="p-4 bg-white">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b">
                                            <th className="text-left p-2">File</th>
                                            <th className="text-left p-2">Description</th>
                                            <th className="text-left p-2">Size</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {category.tests.map((test) => (
                                            <tr key={test.file} className="border-b last:border-0">
                                                <td className="p-2 font-mono text-xs">{test.file}</td>
                                                <td className="p-2 text-gray-600">{test.description}</td>
                                                <td className="p-2 text-gray-400">{test.size || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Test Book of Procedures */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <BookOpen className="w-6 h-6 text-purple-500" />
                    Test Book of Procedures
                </h2>
                <p className="text-gray-600 mb-4">
                    Standardized test procedures for quality assurance and regression testing.
                </p>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-purple-100">
                            <tr>
                                <th className="p-3 text-left border-b">ID</th>
                                <th className="p-3 text-left border-b">Procedure</th>
                                <th className="p-3 text-left border-b">Category</th>
                                <th className="p-3 text-left border-b">Priority</th>
                                <th className="p-3 text-left border-b">Command</th>
                            </tr>
                        </thead>
                        <tbody>
                            {TEST_PROCEDURES.map((proc) => (
                                <tr key={proc.id} className="border-b hover:bg-gray-50">
                                    <td className="p-3 font-mono font-bold text-purple-700">{proc.id}</td>
                                    <td className="p-3">
                                        <div className="font-semibold">{proc.name}</div>
                                        <div className="text-xs text-gray-500">{proc.description}</div>
                                    </td>
                                    <td className="p-3">
                                        <span className="px-2 py-1 bg-gray-100 rounded text-xs">{proc.category}</span>
                                    </td>
                                    <td className="p-3">
                                        <span className={`px-2 py-1 rounded text-xs ${proc.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                                            proc.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                                                'bg-yellow-100 text-yellow-800'
                                            }`}>{proc.priority}</span>
                                    </td>
                                    <td className="p-3 font-mono text-xs">{proc.command}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Procedure Details - Core Procedures */}
                <div className="mt-8 space-y-4">
                    <h3 className="font-bold text-lg">Core Test Procedures (TP-001 to TP-010)</h3>
                    {TEST_PROCEDURES.slice(0, 10).map((proc) => (
                        <div key={proc.id} className="p-4 bg-gray-50 rounded-lg border">
                            <div className="flex items-center gap-3 mb-2">
                                <span className="font-mono font-bold text-purple-700">{proc.id}</span>
                                <span className="font-semibold">{proc.name}</span>
                                <span className={`px-2 py-0.5 rounded text-xs ${proc.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                                    proc.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                                        'bg-yellow-100 text-yellow-800'
                                    }`}>{proc.priority}</span>
                                <span className="px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600">{proc.category}</span>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{proc.description}</p>
                            <div className="grid md:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <div className="font-semibold text-gray-700 mb-1">Preconditions:</div>
                                    <ul className="list-disc list-inside text-gray-600">
                                        {proc.preconditions.map((p, i) => <li key={i}>{p}</li>)}
                                    </ul>
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-700 mb-1">Expected Result:</div>
                                    <p className="text-gray-600">{proc.expectedResult}</p>
                                </div>
                            </div>
                            <div className="mt-3 p-2 bg-gray-900 text-green-400 rounded font-mono text-sm overflow-x-auto">
                                $ {proc.command}
                            </div>
                        </div>
                    ))}
                </div>

                {/* ACE-Step Integration Test Procedures */}
                <div className="mt-8 space-y-4">
                    <h3 className="font-bold text-lg text-emerald-700 flex items-center gap-2">
                        <Music className="w-5 h-5" />
                        ACE-Step Integration Test Procedures (TP-011 to TP-016)
                    </h3>
                    <p className="text-sm text-gray-500 mb-4">
                        These procedures test the live ACE-Step Docker container for audio generation.
                        Procedures must be run sequentially as later tests depend on earlier ones passing.
                    </p>
                    {TEST_PROCEDURES.slice(10).map((proc) => (
                        <div key={proc.id} className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                            <div className="flex flex-wrap items-center gap-3 mb-2">
                                <span className="font-mono font-bold text-emerald-700">{proc.id}</span>
                                <span className="font-semibold">{proc.name}</span>
                                <span className={`px-2 py-0.5 rounded text-xs ${proc.priority === 'Critical' ? 'bg-red-100 text-red-800' :
                                    proc.priority === 'High' ? 'bg-orange-100 text-orange-800' :
                                        'bg-yellow-100 text-yellow-800'
                                    }`}>{proc.priority}</span>
                                <span className="px-2 py-0.5 rounded text-xs bg-emerald-100 text-emerald-700">{proc.category}</span>
                            </div>
                            <p className="text-sm text-gray-700 mb-3">{proc.description}</p>

                            {/* Preconditions */}
                            <div className="mb-3">
                                <div className="font-semibold text-gray-700 mb-1 text-sm">Preconditions:</div>
                                <ul className="list-disc list-inside text-gray-600 text-sm">
                                    {proc.preconditions.map((p, i) => <li key={i}>{p}</li>)}
                                </ul>
                            </div>

                            {/* Steps - if available */}
                            {'steps' in proc && proc.steps && (
                                <div className="mb-3">
                                    <div className="font-semibold text-gray-700 mb-1 text-sm">Procedure Steps:</div>
                                    <ol className="list-decimal list-inside text-gray-600 text-sm space-y-1">
                                        {(proc.steps as string[]).map((step, i) => <li key={i}>{step}</li>)}
                                    </ol>
                                </div>
                            )}

                            {/* Verification Criteria - if available */}
                            {'verificationCriteria' in proc && proc.verificationCriteria && (
                                <div className="mb-3">
                                    <div className="font-semibold text-gray-700 mb-1 text-sm">Verification Criteria:</div>
                                    <ul className="list-disc list-inside text-emerald-700 text-sm">
                                        {(proc.verificationCriteria as string[]).map((criterion, i) => <li key={i}>{criterion}</li>)}
                                    </ul>
                                </div>
                            )}

                            {/* Expected Result */}
                            <div className="mb-3">
                                <div className="font-semibold text-gray-700 mb-1 text-sm">Expected Result:</div>
                                <p className="text-gray-600 text-sm">{proc.expectedResult}</p>
                            </div>

                            {/* Performance Benchmarks - if available */}
                            {'performanceBenchmarks' in proc && proc.performanceBenchmarks && (
                                <div className="mb-3 p-2 bg-amber-50 rounded border border-amber-200">
                                    <div className="font-semibold text-amber-800 mb-1 text-sm">Performance Benchmarks:</div>
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        {Object.entries(proc.performanceBenchmarks as Record<string, string>).map(([device, time]) => (
                                            <div key={device} className="flex justify-between">
                                                <span className="text-amber-700">{device}:</span>
                                                <span className="font-mono text-amber-900">{time}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Command */}
                            <div className="mb-3 p-2 bg-gray-900 text-green-400 rounded font-mono text-xs overflow-x-auto">
                                $ {proc.command}
                            </div>

                            {/* Troubleshooting - if available */}
                            {'troubleshooting' in proc && proc.troubleshooting && (
                                <details className="text-sm">
                                    <summary className="font-semibold text-red-700 cursor-pointer">Troubleshooting Guide</summary>
                                    <ul className="list-disc list-inside text-red-600 mt-2">
                                        {(proc.troubleshooting as string[]).map((tip, i) => <li key={i}>{tip}</li>)}
                                    </ul>
                                </details>
                            )}
                        </div>
                    ))}
                </div>
            </section>

            {/* Test Status Legend */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4">Test Status Legend</h2>
                <div className="flex gap-6">
                    <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        <span>Passing</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <XCircle className="w-5 h-5 text-red-500" />
                        <span>Failing</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-yellow-500" />
                        <span>Skipped</span>
                    </div>
                </div>
            </section>

            {/* Testing Best Practices */}
            <section className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Settings className="w-6 h-6 text-gray-600" />
                    Testing Best Practices
                </h2>
                <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">Framework: Vitest</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>• Use <code>describe</code>, <code>it</code>, <code>expect</code></li>
                            <li>• Co-locate test files with source</li>
                            <li>• Use <code>vi.mock()</code> for dependencies</li>
                            <li>• <code>beforeEach</code> / <code>afterEach</code> for setup</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">Mocking Strategy</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>• Mock external APIs (OpenRouter, ElevenLabs)</li>
                            <li>• Mock database connections with in-memory</li>
                            <li>• Use <code>vi.hoisted()</code> for early mocks</li>
                            <li>• Spy on internal functions with <code>vi.spyOn()</code></li>
                        </ul>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-2">Async Testing</h3>
                        <ul className="text-sm text-green-700 space-y-1">
                            <li>• Use <code>async/await</code> pattern</li>
                            <li>• <code>vi.useFakeTimers()</code> for time-based tests</li>
                            <li>• <code>await expect().rejects.toThrow()</code> for errors</li>
                            <li>• Clean up timers in <code>afterEach</code></li>
                        </ul>
                    </div>
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <h3 className="font-semibold text-amber-800 mb-2">Coverage Guidelines</h3>
                        <ul className="text-sm text-amber-700 space-y-1">
                            <li>• Target 80%+ line coverage</li>
                            <li>• 100% coverage on core engine</li>
                            <li>• Focus on edge cases and error paths</li>
                            <li>• Integration tests for API routes</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-05 07:15 NZDT</p>
                <p className="mt-2">
                    Test files location: <code>src/__tests__/</code>
                </p>
            </div>
        </div>
    );
}
