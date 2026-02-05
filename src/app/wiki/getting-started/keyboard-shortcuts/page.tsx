'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/branding/PageHeader';
import { OXOTLogo } from '@/components/branding/OXOTLogo';
import { Keyboard, Copy, Download, ArrowLeft, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function KeyboardShortcutsPage() {
    const [copied, setCopied] = useState<string | null>(null);

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        setCopied(text);
        setTimeout(() => setCopied(null), 2000);
    };

    const shortcutCategories = [
        {
            title: 'Playback Controls',
            description: 'Control audio playback during score display',
            shortcuts: [
                { key: 'Space', action: 'Play / Pause', notes: 'Toggle between playing and paused states' },
                { key: 'Ctrl + P', action: 'Play from Start', notes: 'Start playback from the beginning' },
                { key: 'Ctrl + Shift + P', action: 'Pause All', notes: 'Immediately pause all audio' },
                { key: 'Ctrl + M', action: 'Mute / Unmute', notes: 'Toggle master volume on/off' }
            ]
        },
        {
            title: 'Navigation & Seeking',
            description: 'Move through the score and jump to specific positions',
            shortcuts: [
                { key: 'Left Arrow (←)', action: 'Seek Back 1 Bar', notes: 'Move backward by one measure' },
                { key: 'Right Arrow (→)', action: 'Seek Forward 1 Bar', notes: 'Move forward by one measure' },
                { key: 'Shift + ←', action: 'Seek Back 1 Beat', notes: 'Fine-grained backward navigation (sub-measure)' },
                { key: 'Shift + →', action: 'Seek Forward 1 Beat', notes: 'Fine-grained forward navigation (sub-measure)' },
                { key: 'Home', action: 'Return to Start', notes: 'Jump to measure 1, beat 1' },
                { key: 'End', action: 'Jump to End', notes: 'Jump to the final measure' },
                { key: 'Page Up', action: 'Jump Back 4 Bars', notes: 'Larger backward navigation' },
                { key: 'Page Down', action: 'Jump Forward 4 Bars', notes: 'Larger forward navigation' }
            ]
        },
        {
            title: 'Tempo & Speed Control',
            description: 'Adjust playback speed and tempo',
            shortcuts: [
                { key: '+ (Plus)', action: 'Increase Tempo +5 BPM', notes: 'Speed up playback by 5 beats per minute' },
                { key: '- (Minus)', action: 'Decrease Tempo -5 BPM', notes: 'Slow down playback by 5 beats per minute' },
                { key: 'Shift + + (Plus)', action: 'Increase Tempo +1 BPM', notes: 'Fine-grained tempo increase' },
                { key: 'Shift + - (Minus)', action: 'Decrease Tempo -1 BPM', notes: 'Fine-grained tempo decrease' },
                { key: 'Ctrl + T', action: 'Reset Tempo to Default', notes: 'Return to original preset tempo' }
            ]
        },
        {
            title: 'Volume & Audio',
            description: 'Control master volume and per-instrument levels',
            shortcuts: [
                { key: 'V', action: 'Toggle Volume Panel', notes: 'Show/hide volume controls' },
                { key: 'Up Arrow', action: 'Volume +10%', notes: 'Increase master volume (when panel active)' },
                { key: 'Down Arrow', action: 'Volume -10%', notes: 'Decrease master volume (when panel active)' },
                { key: 'Alt + 1–9', action: 'Solo Instrument 1–9', notes: 'Listen to individual instruments' },
                { key: 'Alt + 0', action: 'Unsolo All', notes: 'Return to full orchestral mix' }
            ]
        },
        {
            title: 'Score Interaction',
            description: 'Interact with and modify the displayed score',
            shortcuts: [
                { key: 'Z', action: 'Zoom In (+20%)', notes: 'Increase score notation size' },
                { key: 'Shift + Z', action: 'Zoom Out (-20%)', notes: 'Decrease score notation size' },
                { key: 'Ctrl + Z', action: 'Fit to Window', notes: 'Auto-fit entire score to viewport' },
                { key: 'L', action: 'Toggle Lyrics View', notes: 'Show/hide dialogue text overlay' },
                { key: 'C', action: 'Toggle Chord Symbols', notes: 'Show/hide harmonic analysis' },
                { key: 'D', action: 'Toggle Dynamics Marks', notes: 'Show/hide volume markings (pp, mf, ff, etc.)' },
                { key: 'T', action: 'Toggle Tempo Marks', notes: 'Show/hide tempo indications' }
            ]
        },
        {
            title: 'Window & Display',
            description: 'Manage window layout and visualization modes',
            shortcuts: [
                { key: 'F', action: 'Toggle Fullscreen', notes: 'Maximize score view to full window' },
                { key: 'Tab', action: 'Cycle View Modes', notes: 'Switch between Score → Graph → Meters → Waveform' },
                { key: '1', action: 'Score View', notes: 'Display musical notation' },
                { key: '2', action: 'Graph View', notes: 'Display network of character relationships' },
                { key: '3', action: 'Meters View', notes: 'Display real-time psychometric meters' },
                { key: '4', action: 'Waveform View', notes: 'Display audio waveform visualization' },
                { key: 'Ctrl + Shift + D', action: 'Toggle Dark/Light Theme', notes: 'Change visual theme' }
            ]
        },
        {
            title: 'Export & Save',
            description: 'Export scores and save configurations',
            shortcuts: [
                { key: 'Ctrl + S', action: 'Save Configuration', notes: 'Save current wizard settings for later' },
                { key: 'Ctrl + E', action: 'Export MIDI', notes: 'Download MIDI file of current score' },
                { key: 'Ctrl + Shift + E', action: 'Export PDF', notes: 'Generate printable PDF score' },
                { key: 'Ctrl + Alt + E', action: 'Export Audio', notes: 'Render and download MP3 audio file' },
                { key: 'Ctrl + L', action: 'Share Link', notes: 'Generate shareable link to this score' }
            ]
        },
        {
            title: 'Selection & Editing (Advanced)',
            description: 'For users with edit permissions on the score',
            shortcuts: [
                { key: 'Click + Drag', action: 'Select Note Range', notes: 'Click first note, drag to last note' },
                { key: 'Ctrl + A', action: 'Select All Notes', notes: 'Select entire score for editing' },
                { key: 'Delete', action: 'Delete Selected Notes', notes: 'Remove selected notes from score' },
                { key: 'Ctrl + X', action: 'Cut Selection', notes: 'Cut selected notes to clipboard' },
                { key: 'Ctrl + C', action: 'Copy Selection', notes: 'Copy selected notes to clipboard' },
                { key: 'Ctrl + V', action: 'Paste', notes: 'Paste notes from clipboard' },
                { key: 'Ctrl + Z (again)', action: 'Undo Last Edit', notes: 'Undo last change (if in edit mode)' },
                { key: 'Ctrl + Y', action: 'Redo', notes: 'Redo last undone change' }
            ]
        },
        {
            title: 'Information & Help',
            description: 'Access documentation and information panels',
            shortcuts: [
                { key: '?', action: 'Show Keyboard Help', notes: 'Display this shortcuts reference' },
                { key: 'H', action: 'Show Score Info', notes: 'Display key, tempo, and metadata' },
                { key: 'I', action: 'Toggle Inspector Panel', notes: 'Show detailed information for selected notes' },
                { key: 'Alt + H', action: 'Open Help Documentation', notes: 'Jump to online help' },
                { key: 'F1', action: 'Conductor\'s Notes', notes: 'Display interpretive guidance' }
            ]
        }
    ];

    return (
        <main className="min-h-screen bg-gradient-to-b from-gray-950 via-black to-gray-950">
            {/* Header */}
            <section className="border-b border-white/10 px-6 py-12">
                <div className="max-w-5xl mx-auto">
                    <div className="flex items-center gap-3 mb-6">
                        <OXOTLogo className="w-8 h-8" />
                        <span className="text-xs uppercase tracking-widest text-gold">Reference</span>
                    </div>
                    <PageHeader
                        title="Keyboard Shortcuts"
                        subtitle="Complete reference for all keyboard controls"
                        variant="section"
                        accent="gold"
                    />
                    <p className="text-gray-400 mt-4 max-w-2xl">
                        Master keyboard navigation and control shortcuts to speed up your workflow. From playback control to advanced editing, these shortcuts are designed for efficiency and accessibility.
                    </p>
                </div>
            </section>

            {/* Quick Reference Card */}
            <section className="px-6 py-8 border-b border-white/10 bg-gradient-to-r from-gold/5 to-transparent">
                <div className="max-w-5xl mx-auto">
                    <div className="flex items-center gap-3 mb-4">
                        <Keyboard className="w-5 h-5 text-gold" />
                        <h2 className="text-lg font-bold text-white">Most Used Shortcuts</h2>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                            { key: 'Space', action: 'Play/Pause' },
                            { key: '← →', action: 'Navigate' },
                            { key: 'Home', action: 'Start' },
                            { key: '+/−', action: 'Tempo' }
                        ].map((item, idx) => (
                            <div key={idx} className="bg-black/50 border border-white/10 rounded-lg p-3">
                                <div className="font-mono text-gold text-sm font-bold mb-1">{item.key}</div>
                                <div className="text-xs text-gray-400">{item.action}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Shortcuts by Category */}
            <section className="px-6 py-12">
                <div className="max-w-5xl mx-auto">
                    <div className="space-y-12">
                        {shortcutCategories.map((category, catIdx) => (
                            <motion.div
                                key={catIdx}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: catIdx * 0.05 }}
                            >
                                <div className="mb-4">
                                    <h3 className="text-xl font-bold text-white mb-1">{category.title}</h3>
                                    <p className="text-sm text-gray-400">{category.description}</p>
                                </div>

                                <div className="bg-gray-900/30 border border-white/10 rounded-lg overflow-hidden">
                                    <table className="w-full">
                                        <thead className="bg-gray-900/80 border-b border-white/10">
                                            <tr>
                                                <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400 font-semibold">Key(s)</th>
                                                <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400 font-semibold">Action</th>
                                                <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-gray-400 font-semibold hidden sm:table-cell">Notes</th>
                                                <th className="px-4 py-3 text-right text-xs uppercase tracking-wider text-gray-400 font-semibold"></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {category.shortcuts.map((shortcut, shIdx) => (
                                                <tr
                                                    key={shIdx}
                                                    className="border-b border-white/5 hover:bg-white/5 transition-colors"
                                                >
                                                    <td className="px-4 py-3">
                                                        <code className="font-mono text-gold text-sm font-bold bg-black/50 px-2.5 py-1 rounded border border-gold/30">
                                                            {shortcut.key}
                                                        </code>
                                                    </td>
                                                    <td className="px-4 py-3 text-white text-sm font-semibold">
                                                        {shortcut.action}
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-400 text-xs hidden sm:table-cell">
                                                        {shortcut.notes}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <button
                                                            onClick={() => copyToClipboard(shortcut.key)}
                                                            className="text-gray-500 hover:text-gold transition-colors opacity-0 hover:opacity-100 p-1"
                                                            title="Copy to clipboard"
                                                        >
                                                            <Copy className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Tips & Best Practices */}
            <section className="px-6 py-12 border-t border-white/10 bg-gradient-to-r from-blue-500/5 to-purple-500/5">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-8">Tips for Efficient Navigation</h2>

                    <div className="grid md:grid-cols-3 gap-6">
                        {[
                            {
                                title: 'Workflow Optimization',
                                tips: [
                                    'Use arrow keys instead of clicking buttons for faster navigation',
                                    'Combine Space bar with arrow keys to rapidly audition different sections',
                                    'Use +/− keys to find the ideal tempo while playing',
                                    'Press ? at any time to display this shortcuts reference'
                                ]
                            },
                            {
                                title: 'Accessibility',
                                tips: [
                                    'All controls are fully keyboard accessible',
                                    'Tab key cycles through major UI elements',
                                    'Screen reader support for score annotations',
                                    'High-contrast modes available in settings'
                                ]
                            },
                            {
                                title: 'Advanced Users',
                                tips: [
                                    'Ctrl+Z and Ctrl+Y provide unlimited undo/redo',
                                    'Use Tab to switch between view modes rapidly',
                                    'Alt+1–9 for instrument-specific mixing',
                                    'Shift modifiers for fine-grained control'
                                ]
                            }
                        ].map((category, idx) => (
                            <div key={idx} className="bg-gray-900/50 border border-white/10 rounded-lg p-6">
                                <h3 className="font-bold text-white mb-4">{category.title}</h3>
                                <ul className="space-y-3">
                                    {category.tips.map((tip, tipIdx) => (
                                        <li key={tipIdx} className="flex gap-3 text-sm text-gray-300">
                                            <span className="text-gold mt-1 flex-shrink-0">→</span>
                                            <span>{tip}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Printable Reference */}
            <section className="px-6 py-12 border-t border-white/10">
                <div className="max-w-5xl mx-auto">
                    <div className="bg-gradient-to-r from-amber-500/10 to-transparent border border-amber-500/30 rounded-lg p-8">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div>
                                <h3 className="text-lg font-bold text-white mb-2">Print This Reference</h3>
                                <p className="text-sm text-gray-400">
                                    Download a PDF copy of all keyboard shortcuts to keep by your workspace
                                </p>
                            </div>
                            <button
                                onClick={() => window.print()}
                                className="flex items-center gap-2 bg-gold hover:bg-yellow-400 text-black font-bold px-6 py-2 rounded-lg transition-colors whitespace-nowrap"
                            >
                                <Download className="w-4 h-4" />
                                Print / Save as PDF
                            </button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Context Notes */}
            <section className="px-6 py-12 border-t border-white/10 bg-gray-900/30">
                <div className="max-w-5xl mx-auto">
                    <h2 className="text-2xl font-bold text-white mb-6">Context Matters</h2>
                    <div className="space-y-4">
                        {[
                            {
                                context: 'During Score Playback',
                                available: 'Space, Arrow keys, Home, End, +/−, Volume controls, Zoom, View modes',
                                note: 'All playback controls are active'
                            },
                            {
                                context: 'In Edit Mode',
                                available: 'All of above, plus Ctrl+X, Ctrl+C, Ctrl+V, Delete, Ctrl+Z/Y, Selection',
                                note: 'Edit shortcuts only available if you have edit permissions'
                            },
                            {
                                context: 'Fullscreen Mode',
                                available: 'All shortcuts, F to exit fullscreen',
                                note: 'Most responsive mode for performance-critical operations'
                            },
                            {
                                context: 'With Input Focus',
                                available: 'Most shortcuts, except text entry shortcuts (when typing in fields)',
                                note: 'Click score area to ensure proper focus'
                            }
                        ].map((item, idx) => (
                            <div key={idx} className="bg-gray-900/50 border border-white/10 rounded-lg p-4">
                                <div className="flex items-start justify-between mb-2">
                                    <h4 className="font-bold text-white">{item.context}</h4>
                                    <span className="text-xs text-gray-500">{item.note}</span>
                                </div>
                                <p className="text-sm text-gray-300">
                                    Available: <span className="text-gold font-mono">{item.available}</span>
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <section className="border-t border-white/10 px-6 py-8 bg-gray-900/50">
                <div className="max-w-5xl mx-auto">
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <p className="text-sm text-gray-400">
                            Keyboard shortcuts vary slightly by platform. Mac users substitute Cmd for Ctrl.
                        </p>
                        <div className="flex items-center gap-4">
                            <a href="/wiki/getting-started/wizard-quickstart" className="text-gold hover:text-yellow-300 transition-colors flex items-center gap-2 text-sm">
                                <ArrowLeft className="w-4 h-4" />
                                Back to Quickstart
                            </a>
                            <a href="/wiki/tutorials/create-first-score" className="text-gold hover:text-yellow-300 transition-colors flex items-center gap-2 text-sm">
                                Tutorial
                                <ArrowRight className="w-4 h-4" />
                            </a>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
