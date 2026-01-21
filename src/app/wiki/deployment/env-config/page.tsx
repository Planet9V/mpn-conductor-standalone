'use client';

import Link from 'next/link';
import { ArrowLeft, Settings, Key, Database, Globe, Lock } from 'lucide-react';

/**
 * Environment Configuration Reference
 * 
 * Exhaustive list of all ENV variables required to run the stack.
 * 
 * Updated: 2026-01-21 09:40 CST
 * Version: 2.0.0
 */

function EnvRow({ variable, description, required = true, defaultValue }: { variable: string; description: string; required?: boolean; defaultValue?: string }) {
    return (
        <tr className="border-b border-white/5 hover:bg-white/5 transition">
            <td className="py-4 px-4 font-mono text-emerald-400 text-sm whitespace-nowrap">{variable}</td>
            <td className="py-4 px-4 text-white/70 text-sm">{description}</td>
            <td className="py-4 px-4 text-center">
                {required ? (
                    <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-400 text-xs font-bold">REQUIRED</span>
                ) : (
                    <span className="px-2 py-0.5 rounded bg-blue-500/20 text-blue-400 text-xs">OPTIONAL</span>
                )}
            </td>
            <td className="py-4 px-4 font-mono text-white/40 text-xs whitespace-nowrap">{defaultValue || '-'}</td>
        </tr>
    );
}

export default function EnvConfigPage() {
    return (
        <div className="min-h-screen bg-black">
            {/* Header */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 bg-black/90 backdrop-blur-lg z-50">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/wiki" className="flex items-center gap-2 text-white/60 hover:text-white transition">
                            <ArrowLeft className="w-4 h-4" />
                            <span className="text-sm">Back to Wiki</span>
                        </Link>
                        <div className="w-px h-6 bg-white/20" />
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-gray-500/20 flex items-center justify-center">
                                <Settings className="w-4 h-4 text-gray-400" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold">Environment Config</h1>
                                <p className="text-xs text-white/40">Deployment → Configuration</p>
                            </div>
                        </div>
                    </div>
                    <span className="text-xs text-white/40">Updated: 2026-01-21</span>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 py-12">
                {/* Hero */}
                <div className="mb-12">
                    <h2 className="text-3xl font-bold mb-4">
                        Configuration <span className="text-gray-400">Dictionary</span>
                    </h2>
                    <p className="text-lg text-white/60 max-w-3xl">
                        A complete reference for all environment variables used by the Application, Database, and Inference containers.
                        Configure these in your `.env` file or Docker Compose override.
                    </p>
                </div>

                {/* API Keys */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Key className="w-5 h-5 text-amber-400" />
                        External API Keys
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-white/40 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4 font-medium">Variable</th>
                                    <th className="py-3 px-4 font-medium">Description</th>
                                    <th className="py-3 px-4 font-medium text-center">Status</th>
                                    <th className="py-3 px-4 font-medium">Default</th>
                                </tr>
                            </thead>
                            <tbody>
                                <EnvRow
                                    variable="HUGGINGFACE_API_KEY"
                                    description="Required for downloading Llama-3 and AudioLDM weights securely."
                                    required={true}
                                />
                                <EnvRow
                                    variable="OPENROUTER_API_KEY"
                                    description="Used for LLM-based metadata enhancement and lyrics generation."
                                    required={true}
                                />
                                <EnvRow
                                    variable="ELEVENLABS_API_KEY"
                                    description="Required for the Emotional TTS (Voice) module."
                                    required={false}
                                />
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Service URLs */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Globe className="w-5 h-5 text-blue-400" />
                        Service Interconnectivity
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-white/40 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4 font-medium">Variable</th>
                                    <th className="py-3 px-4 font-medium">Description</th>
                                    <th className="py-3 px-4 font-medium text-center">Status</th>
                                    <th className="py-3 px-4 font-medium">Default</th>
                                </tr>
                            </thead>
                            <tbody>
                                <EnvRow
                                    variable="PSYCHOSCORE_SERVER_URL"
                                    description="URL of the Python FastAPI Inference container internal address."
                                    defaultValue="http://psychoscore-inference:8000"
                                />
                                <EnvRow
                                    variable="DATABASE_URL"
                                    description="PostgreSQL connection string for the Node.js application."
                                    defaultValue="postgres://.../mpn_conductor"
                                />
                                <EnvRow
                                    variable="NODE_ENV"
                                    description="Application runtime mode (development/production)."
                                    defaultValue="production"
                                />
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Database & System */}
                <section className="mb-16">
                    <h3 className="text-xl font-semibold mb-6 flex items-center gap-2">
                        <Database className="w-5 h-5 text-purple-400" />
                        Database & ML System
                    </h3>
                    <div className="overflow-x-auto rounded-xl border border-white/10 bg-white/5">
                        <table className="w-full text-left">
                            <thead className="bg-white/5 text-white/40 text-xs uppercase tracking-wider">
                                <tr>
                                    <th className="py-3 px-4 font-medium">Variable</th>
                                    <th className="py-3 px-4 font-medium">Description</th>
                                    <th className="py-3 px-4 font-medium text-center">Status</th>
                                    <th className="py-3 px-4 font-medium">Default</th>
                                </tr>
                            </thead>
                            <tbody>
                                <EnvRow
                                    variable="POSTGRES_USER"
                                    description="Database superuser name."
                                    defaultValue="mpn_user"
                                />
                                <EnvRow
                                    variable="POSTGRES_PASSWORD"
                                    description="Database superuser password."
                                    defaultValue="mpn_secure..."
                                />
                                <EnvRow
                                    variable="DEVICE"
                                    description="ML Inference Target (cuda, mps, or cpu)."
                                    defaultValue="mps"
                                />
                                <EnvRow
                                    variable="MODEL_PATH"
                                    description="Absolute path to the DPO Planner checkpoint within container."
                                    defaultValue="/app/checkpoints/..."
                                />
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Security Note */}
                <section className="p-6 rounded-xl border border-red-500/20 bg-red-500/5 flex gap-4 items-start">
                    <Lock className="w-6 h-6 text-red-400 flex-shrink-0 mt-1" />
                    <div>
                        <h4 className="font-bold text-red-400 mb-2">Security Warning</h4>
                        <p className="text-sm text-white/70">
                            Never commit your <code>.env</code> file to version control. The <code>GITIGNORE</code> is configured
                            to exclude it, but you should verify this manually before pushing. Use <code>.env.example</code>
                            for sharing template configurations.
                        </p>
                    </div>
                </section>
            </main>
        </div>
    );
}
