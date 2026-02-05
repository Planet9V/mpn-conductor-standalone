'use client';

import React from 'react';
import Link from 'next/link';
import {
    Wand2, FileText, Users, Music, Eye, Play,
    Database, ArrowRight, CheckCircle, Sparkles,
    BookOpen, Layers, ListTree, Settings
} from 'lucide-react';

/**
 * Wiki Page: Wizard Process — Technical Deep Dive
 *
 * Complete technical documentation of script input standardization,
 * data structures, character arc context, and full processing pipeline.
 * Includes Mermaid diagrams for all major workflows.
 *
 * Updated: 2026-02-04
 */

// Mermaid diagrams as string constants for embedding
const SCRIPT_FORMAT_DIAGRAM = `
flowchart TB
    subgraph INPUT["📥 RAW INPUT"]
        RAW[Raw Script Text<br/>Any Format]
        UPLOAD["/api/plays POST"]
    end

    subgraph VALIDATE["🤖 AI VALIDATION<br/>AIScriptValidator.tsx"]
        FORMAT[Format Detection<br/>shakespeare / modern_play / screenplay]
        EXTRACT[Structure Extraction<br/>Acts → Scenes → Lines]
        CHARS[Character Detection<br/>+ Aliases + Line Counts]
        META[Metadata Scrubbing<br/>Title, Author, Year → frontMatter]
    end

    subgraph EDIT["✏️ HUMAN REVIEW"]
        PREVIEW[Preview Mode<br/>Read-only structure]
        MARKDOWN[Edit Mode<br/>Standard Markdown Editor]
        CHARLIST[Character Editor<br/>Add / Rename / Delete]
    end

    subgraph PROCESS["⚡ PROCESSING"]
        STYLE[Style Selection<br/>15 presets + Radar Chart]
        TIMBRE[Instrument Assignment<br/>DISC → Instrument]
        PARAMS[Musical Parameters<br/>Tempo, Key, Dynamics]
        PREVIEW2[Score Preview<br/>VexFlow + Tone.js]
    end

    subgraph STORAGE["💾 DATABASE"]
        PLAYS[(plays table)]
        ACTORS[(actor_profiles)]
    end

    RAW --> UPLOAD --> FORMAT
    FORMAT --> EXTRACT --> CHARS --> META
    META --> PREVIEW --> MARKDOWN --> CHARLIST
    CHARLIST --> STYLE --> TIMBRE --> PARAMS --> PREVIEW2
    PREVIEW2 --> PLAYS
    CHARS --> ACTORS
`;

const SSF_FORMAT_DIAGRAM = `
graph TD
    subgraph SSF["📄 STANDARD SCRIPT FORMAT (SSF)"]
        H1["# Title"]
        AUTHOR["**Author:** Name"]
        YEAR["**Year:** 2024"]
        HR1[---]
        CHARS_SEC["## Characters"]
        CHAR_LIST["- **CHARACTER** (aliases)"]
        HR2[---]
        INTRO["## Introduction"]
        FRONT["Historical context..."]
        HR3[---]
        ACT["## ACT 1 - Title"]
        SCENE["### Scene 1 - Location"]
        DIR["*[Stage direction]*"]
        DIAL["**CHARACTER:** Dialogue"]
    end

    H1 --> AUTHOR --> YEAR --> HR1
    HR1 --> CHARS_SEC --> CHAR_LIST --> HR2
    HR2 --> INTRO --> FRONT --> HR3
    HR3 --> ACT --> SCENE
    SCENE --> DIR --> DIAL
`;

const DATA_STRUCTURES_DIAGRAM = `
classDiagram
    class DetectedStructure {
        +string format
        +number confidence
        +Act[] acts
        +Character[] characters
        +Metadata metadata
    }

    class Act {
        +number actNumber
        +string title
        +Scene[] scenes
    }

    class Scene {
        +number sceneNumber
        +string location
        +ScriptLine[] lines
    }

    class ScriptLine {
        +number lineNumber
        +LineType type
        +string character
        +string text
        +number confidence
    }

    class Character {
        +string name
        +string[] aliases
        +number estimatedLines
    }

    class Metadata {
        +string title
        +string author
        +string year
        +string frontMatter
        +number estimatedLineCount
    }

    DetectedStructure "1" --> "*" Act
    DetectedStructure "1" --> "*" Character
    DetectedStructure "1" --> "1" Metadata
    Act "1" --> "*" Scene
    Scene "1" --> "*" ScriptLine
`;

const WIZARD_FLOW_DIAGRAM = `
stateDiagram-v2
    [*] --> Step0_Validate
    
    Step0_Validate: AI Script Validation
    Step0_Validate --> Step1_Style: Structure Confirmed ✓
    
    Step1_Style: Genre & Style Selection
    Step1_Style --> Step0_Validate: ← Revalidate
    Step1_Style --> Step2_Instruments: selectedStyle ✓
    
    Step2_Instruments: Instrument Assignment
    Step2_Instruments --> Step1_Style: ← Previous
    Step2_Instruments --> Step3_Parameters: all actors assigned ✓
    
    Step3_Parameters: Musical Parameters
    Step3_Parameters --> Step2_Instruments: ← Previous
    Step3_Parameters --> Step4_Preview: always passes ✓
    
    Step4_Preview: Preview & Generate
    Step4_Preview --> Step3_Parameters: ← Previous
    Step4_Preview --> [*]: Generate Score →
    
    note right of Step0_Validate
        AIScriptValidator.tsx
        792 lines
    end note
    
    note right of Step1_Style
        GenreStyleSelector.tsx
        15 presets
    end note
    
    note right of Step2_Instruments
        TimbreInstrumentPicker.tsx
        DISC → Instrument
    end note
    
    note right of Step3_Parameters
        MusicalParametersPanel.tsx
        339 lines
    end note
    
    note right of Step4_Preview
        ScorePreview.tsx
        PlaybackControls.tsx
    end note
`;

const PSYCHOSCORE_CONTEXT_DIAGRAM = `
flowchart LR
    subgraph SCRIPT["📜 FULL PLAY CONTEXT"]
        LINES[Line Count per Character]
        ARC[Character Arc Position<br/>Beginning → Middle → End]
        INTERACT[Interaction Matrix<br/>Who speaks to whom]
    end

    subgraph PSYCH["🧠 PSYCHOMETRIC VECTORS"]
        DISC[DISC Profile<br/>D I S C]
        OCEAN[Big Five<br/>O C E A N]
        DARK[Dark Triad<br/>Mach Narc Psych]
        RSI[Relational Self<br/>36 tokens]
    end

    subgraph MUSIC["🎵 MUSICAL OUTPUT"]
        LEIT[Leitmotif Assignment]
        TIMBRE2[Instrument Selection]
        DYN[Dynamic Evolution]
        HARM[Harmonic Complexity]
    end

    LINES --> DISC
    ARC --> OCEAN
    INTERACT --> DARK
    
    DISC --> LEIT
    OCEAN --> TIMBRE2
    DARK --> DYN
    RSI --> HARM
`;

export default function WizardProcessPage() {
    return (
        <div className="max-w-6xl mx-auto p-6">
            {/* Breadcrumb */}
            <div className="mb-8">
                <Link href="/wiki" className="text-blue-600 hover:underline">← Back to Wiki</Link>
                <span className="mx-2 text-gray-400">|</span>
                <Link href="/wiki/features/wizard" className="text-blue-600 hover:underline">Wizard Overview</Link>
            </div>

            <h1 className="text-4xl font-bold mb-4 flex items-center gap-3">
                <Layers className="w-10 h-10 text-indigo-500" />
                Wizard Process — Technical Deep Dive
            </h1>
            <p className="text-gray-600 mb-8">
                Complete technical documentation of the script input format, data structures,
                character arc context for PSYCHOSCORE styles, and the full wizard processing pipeline.
                Includes architectural diagrams and Mermaid visualizations.
            </p>

            {/* Table of Contents */}
            <nav className="mb-12 p-4 bg-gray-50 rounded-lg border">
                <h2 className="font-bold text-lg mb-3">Contents</h2>
                <ol className="list-decimal list-inside space-y-1 text-sm">
                    <li><a href="#ssf" className="text-blue-600 hover:underline">Standard Script Format (SSF)</a></li>
                    <li><a href="#data-structures" className="text-blue-600 hover:underline">Complete Data Structures</a></li>
                    <li><a href="#line-types" className="text-blue-600 hover:underline">Line Types — Music Mapping</a></li>
                    <li><a href="#stage-directions" className="text-blue-600 hover:underline">Director Notes → Stage Directions</a></li>
                    <li><a href="#character-arc" className="text-blue-600 hover:underline">Character Arc Context (PSYCHOSCORE)</a></li>
                    <li><a href="#wizard-flow" className="text-blue-600 hover:underline">Wizard State Flow Diagram</a></li>
                    <li><a href="#processing-pipeline" className="text-blue-600 hover:underline">Full Processing Pipeline</a></li>
                    <li><a href="#key-files" className="text-blue-600 hover:underline">Key Files Reference</a></li>
                </ol>
            </nav>

            {/* Section 1: Standard Script Format */}
            <section id="ssf" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <FileText className="w-6 h-6 text-emerald-500" />
                    1. Standard Script Format (SSF)
                </h2>
                <p className="text-gray-600 mb-4">
                    The <strong>Standard Script Format (SSF)</strong> is the normalized Markdown format
                    used internally by the MPN Conductor. Any input (Shakespeare, modern play, screenplay)
                    is converted to SSF during AI validation.
                </p>

                <div className="bg-gray-900 text-gray-100 p-6 rounded-lg overflow-x-auto mb-6">
                    <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">SSF Template</div>
                    <pre className="text-sm">{`# Play Title

**Author:** Author Name
**Year:** 2024

---

## Characters

- **HAMLET** (also: Ham., Prince Hamlet)
- **CLAUDIUS** (also: King)
- **GERTRUDE**

---

## Introduction

Historical context, mood setting, character backgrounds...
This section contains director notes and off-scene instructions.

---

## ACT 1 - The Beginning

### Scene 1 - Castle Battlements

*[Ghost enters from stage left, cold mist fills the stage]*

**HAMLET:** Angels and ministers of grace defend us!

**HORATIO:** My lord, I came to see your father's funeral.

*[HAMLET turns away, hand on sword, trembling]*

### Scene 2 - Throne Room

*[Trumpets sound. CLAUDIUS and GERTRUDE enter in coronation robes]*

**CLAUDIUS:** Though yet of Hamlet our dear brother's death...`}</pre>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                        <h3 className="font-semibold text-emerald-800 mb-2">Metadata Headers</h3>
                        <ul className="text-sm text-emerald-700 space-y-1">
                            <li>• <code className="bg-white px-1 rounded"># Title</code> — H1 header</li>
                            <li>• <code className="bg-white px-1 rounded">**Author:** Name</code></li>
                            <li>• <code className="bg-white px-1 rounded">**Year:** YYYY</code></li>
                        </ul>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-2">Structure Markers</h3>
                        <ul className="text-sm text-blue-700 space-y-1">
                            <li>• <code className="bg-white px-1 rounded">## ACT N - Title</code></li>
                            <li>• <code className="bg-white px-1 rounded">### Scene N - Location</code></li>
                            <li>• <code className="bg-white px-1 rounded">---</code> — Section separator</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-2">Dialogue Format</h3>
                        <ul className="text-sm text-purple-700 space-y-1">
                            <li>• <code className="bg-white px-1 rounded">**CHARACTER:** text</code></li>
                            <li>• Character name in UPPERCASE bold</li>
                            <li>• Colon separator with space</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                        <h3 className="font-semibold text-amber-800 mb-2">Stage Directions</h3>
                        <ul className="text-sm text-amber-700 space-y-1">
                            <li>• <code className="bg-white px-1 rounded">*[direction text]*</code></li>
                            <li>• Single asterisks with square brackets</li>
                            <li>• On own line, not inline</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Section 2: Data Structures */}
            <section id="data-structures" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Database className="w-6 h-6 text-blue-500" />
                    2. Complete Data Structures
                </h2>

                {/* DetectedStructure */}
                <div className="mb-6">
                    <h3 className="font-bold text-lg mb-3">DetectedStructure (AI Analysis Output)</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-gray-300">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="p-3 text-left border-b">Field</th>
                                    <th className="p-3 text-left border-b">Type</th>
                                    <th className="p-3 text-left border-b">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className="p-3 border-b font-mono">format</td><td className="p-3 border-b"><code>'shakespeare' | 'modern_play' | 'screenplay' | 'unknown'</code></td><td className="p-3 border-b">Detected script format</td></tr>
                                <tr><td className="p-3 border-b font-mono">confidence</td><td className="p-3 border-b"><code>number</code></td><td className="p-3 border-b">AI confidence score (0-1)</td></tr>
                                <tr><td className="p-3 border-b font-mono">acts[]</td><td className="p-3 border-b"><code>Act[]</code></td><td className="p-3 border-b">Array of act objects</td></tr>
                                <tr><td className="p-3 border-b font-mono">characters[]</td><td className="p-3 border-b"><code>Character[]</code></td><td className="p-3 border-b">All speaking characters</td></tr>
                                <tr><td className="p-3 font-mono">metadata</td><td className="p-3"><code>Metadata</code></td><td className="p-3">Title, Author, Year, frontMatter</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Act Structure */}
                <div className="mb-6">
                    <h3 className="font-bold text-lg mb-3">Act Structure</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-gray-300">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="p-3 text-left border-b">Field</th>
                                    <th className="p-3 text-left border-b">Type</th>
                                    <th className="p-3 text-left border-b">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className="p-3 border-b font-mono">actNumber</td><td className="p-3 border-b"><code>number</code></td><td className="p-3 border-b">1-indexed act number</td></tr>
                                <tr><td className="p-3 border-b font-mono">title</td><td className="p-3 border-b"><code>string?</code></td><td className="p-3 border-b">Optional act title</td></tr>
                                <tr><td className="p-3 font-mono">scenes[]</td><td className="p-3"><code>Scene[]</code></td><td className="p-3">Scenes within this act</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Scene Structure */}
                <div className="mb-6">
                    <h3 className="font-bold text-lg mb-3">Scene Structure</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-gray-300">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="p-3 text-left border-b">Field</th>
                                    <th className="p-3 text-left border-b">Type</th>
                                    <th className="p-3 text-left border-b">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className="p-3 border-b font-mono">sceneNumber</td><td className="p-3 border-b"><code>number</code></td><td className="p-3 border-b">1-indexed within act</td></tr>
                                <tr><td className="p-3 border-b font-mono">location</td><td className="p-3 border-b"><code>string?</code></td><td className="p-3 border-b">"Castle Battlements", "Throne Room"</td></tr>
                                <tr><td className="p-3 font-mono">lines[]</td><td className="p-3"><code>ScriptLine[]</code></td><td className="p-3">All lines in scene</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* ScriptLine */}
                <div className="mb-6">
                    <h3 className="font-bold text-lg mb-3">ScriptLine (Per Line)</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-gray-300">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="p-3 text-left border-b">Field</th>
                                    <th className="p-3 text-left border-b">Type</th>
                                    <th className="p-3 text-left border-b">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className="p-3 border-b font-mono">lineNumber</td><td className="p-3 border-b"><code>number</code></td><td className="p-3 border-b">Original line index</td></tr>
                                <tr><td className="p-3 border-b font-mono">type</td><td className="p-3 border-b"><code>'dialogue' | 'stage_direction' | 'character_name' | 'scene_header'</code></td><td className="p-3 border-b">Line classification</td></tr>
                                <tr><td className="p-3 border-b font-mono">character</td><td className="p-3 border-b"><code>string?</code></td><td className="p-3 border-b">Speaker name (for dialogue)</td></tr>
                                <tr><td className="p-3 border-b font-mono">text</td><td className="p-3 border-b"><code>string</code></td><td className="p-3 border-b">Line content</td></tr>
                                <tr><td className="p-3 font-mono">confidence</td><td className="p-3"><code>number</code></td><td className="p-3">AI confidence (0-1)</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Character */}
                <div className="mb-6">
                    <h3 className="font-bold text-lg mb-3">Character</h3>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-gray-300">
                            <thead className="bg-gray-100">
                                <tr>
                                    <th className="p-3 text-left border-b">Field</th>
                                    <th className="p-3 text-left border-b">Type</th>
                                    <th className="p-3 text-left border-b">Description</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr><td className="p-3 border-b font-mono">name</td><td className="p-3 border-b"><code>string</code></td><td className="p-3 border-b">Primary name ("HAMLET")</td></tr>
                                <tr><td className="p-3 border-b font-mono">aliases</td><td className="p-3 border-b"><code>string[]</code></td><td className="p-3 border-b">Alternative names ("Ham.", "Prince")</td></tr>
                                <tr><td className="p-3 font-mono">estimatedLines</td><td className="p-3"><code>number</code></td><td className="p-3">Total line count</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            {/* Section 3: Line Types */}
            <section id="line-types" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <ListTree className="w-6 h-6 text-purple-500" />
                    3. Line Types — Music Mapping
                </h2>
                <p className="text-gray-600 mb-4">
                    Each line type maps to specific musical behaviors in the orchestration engine:
                </p>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-purple-100">
                            <tr>
                                <th className="p-3 text-left border-b">Type</th>
                                <th className="p-3 text-left border-b">SSF Format</th>
                                <th className="p-3 text-left border-b">Musical Mapping</th>
                                <th className="p-3 text-left border-b">Example</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="bg-blue-50">
                                <td className="p-3 border-b font-bold text-blue-800">dialogue</td>
                                <td className="p-3 border-b font-mono">**CHARACTER:** text</td>
                                <td className="p-3 border-b">
                                    <ul className="space-y-1">
                                        <li>• Triggers character's leitmotif</li>
                                        <li>• Voice → Instrument activation</li>
                                        <li>• Psychometric modulation</li>
                                    </ul>
                                </td>
                                <td className="p-3 border-b">**HAMLET:** To be, or not to be.</td>
                            </tr>
                            <tr className="bg-amber-50">
                                <td className="p-3 border-b font-bold text-amber-800">stage_direction</td>
                                <td className="p-3 border-b font-mono">*[direction]*</td>
                                <td className="p-3 border-b">
                                    <ul className="space-y-1">
                                        <li>• Scene mood transition</li>
                                        <li>• Texture/orchestration changes</li>
                                        <li>• Dynamic level shifts</li>
                                    </ul>
                                </td>
                                <td className="p-3 border-b">*[Ghost enters menacingly]*</td>
                            </tr>
                            <tr className="bg-green-50">
                                <td className="p-3 border-b font-bold text-green-800">scene_header</td>
                                <td className="p-3 border-b font-mono">### Scene N - Location</td>
                                <td className="p-3 border-b">
                                    <ul className="space-y-1">
                                        <li>• Location-based mode selection</li>
                                        <li>• Tempo reset point</li>
                                        <li>• Key modulation trigger</li>
                                    </ul>
                                </td>
                                <td className="p-3 border-b">### Scene 3 - The Graveyard</td>
                            </tr>
                            <tr className="bg-gray-50">
                                <td className="p-3 font-bold text-gray-800">character_name</td>
                                <td className="p-3 font-mono">(Implicit in dialogue)</td>
                                <td className="p-3">
                                    <ul className="space-y-1">
                                        <li>• Entry/exit cues</li>
                                        <li>• Leitmotif introduction</li>
                                        <li>• Voice profile lookup</li>
                                    </ul>
                                </td>
                                <td className="p-3">(Extracted from **HAMLET:**)</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Section 4: Stage Directions */}
            <section id="stage-directions" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Settings className="w-6 h-6 text-amber-500" />
                    4. Director Notes → Stage Directions
                </h2>
                <p className="text-gray-600 mb-4">
                    Stage directions (director notes) are parsed and converted to musical parameters:
                </p>

                <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                        <h3 className="font-semibold text-red-800 mb-3">Mood Keywords → Texture</h3>
                        <ul className="text-sm text-red-700 space-y-2">
                            <li><code className="bg-white px-1 rounded">*[enters menacingly]*</code> → Dark brass, low register</li>
                            <li><code className="bg-white px-1 rounded">*[tenderly]*</code> → Solo strings, p dynamics</li>
                            <li><code className="bg-white px-1 rounded">*[rage builds]*</code> → Full orchestra crescendo</li>
                            <li><code className="bg-white px-1 rounded">*[silence]*</code> → Fermata, gradual fade</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h3 className="font-semibold text-blue-800 mb-3">Action Keywords → Tempo</h3>
                        <ul className="text-sm text-blue-700 space-y-2">
                            <li><code className="bg-white px-1 rounded">*[fight breaks out]*</code> → Allegro, accents</li>
                            <li><code className="bg-white px-1 rounded">*[slowly approaches]*</code> → Adagio, legato</li>
                            <li><code className="bg-white px-1 rounded">*[runs offstage]*</code> → Accelerando</li>
                            <li><code className="bg-white px-1 rounded">*[freezes]*</code> → Sudden fermata</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                        <h3 className="font-semibold text-green-800 mb-3">Character Entry → Leitmotif</h3>
                        <ul className="text-sm text-green-700 space-y-2">
                            <li><code className="bg-white px-1 rounded">*[GHOST appears]*</code> → Ghost motif, tremolo strings</li>
                            <li><code className="bg-white px-1 rounded">*[KING enters]*</code> → Royal fanfare</li>
                            <li><code className="bg-white px-1 rounded">*[exits weeping]*</code> → Leitmotif in minor mode</li>
                        </ul>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                        <h3 className="font-semibold text-purple-800 mb-3">Volume Keywords → Dynamics</h3>
                        <ul className="text-sm text-purple-700 space-y-2">
                            <li><code className="bg-white px-1 rounded">*[whispers]*</code> → pp, solo instrument</li>
                            <li><code className="bg-white px-1 rounded">*[shouts]*</code> → ff, full tutti</li>
                            <li><code className="bg-white px-1 rounded">*[aside]*</code> → mp, chamber reduction</li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Section 5: Character Arc Context */}
            <section id="character-arc" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Sparkles className="w-6 h-6 text-yellow-500" />
                    5. Character Arc Context (PSYCHOSCORE Styles)
                </h2>
                <p className="text-gray-600 mb-4">
                    The system parses the <strong>entire play</strong> to understand character arcs,
                    relationships, and emotional trajectories. This full-context approach is essential
                    for styles like <code>wagnerian</code> (leitmotif transformation) and <code>chamber_death</code>
                    (intimate trauma sensitivity).
                </p>

                <div className="bg-gradient-to-r from-yellow-50 to-amber-50 p-6 rounded-lg border border-yellow-300 mb-6">
                    <h3 className="font-bold text-amber-800 mb-4">Context Extraction Pipeline</h3>
                    <div className="grid md:grid-cols-3 gap-4 text-sm">
                        <div>
                            <h4 className="font-semibold text-amber-700 mb-2">1. Line Count Analysis</h4>
                            <ul className="text-amber-800 space-y-1">
                                <li>• <code>estimatedLines</code> per character</li>
                                <li>• Prominence ranking</li>
                                <li>• Major vs minor character detection</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold text-amber-700 mb-2">2. Arc Position Tracking</h4>
                            <ul className="text-amber-800 space-y-1">
                                <li>• Act/Scene position in play</li>
                                <li>• Beginning → Middle → End trajectory</li>
                                <li>• Climax point detection</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold text-amber-700 mb-2">3. Interaction Matrix</h4>
                            <ul className="text-amber-800 space-y-1">
                                <li>• Who speaks to whom</li>
                                <li>• Scene co-presence</li>
                                <li>• Conflict/alliance mapping</li>
                            </ul>
                        </div>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-amber-100">
                            <tr>
                                <th className="p-3 text-left border-b">PSYCHOSCORE Style</th>
                                <th className="p-3 text-left border-b">Arc Context Usage</th>
                                <th className="p-3 text-left border-b">Musical Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr><td className="p-3 border-b font-bold">wagnerian</td><td className="p-3 border-b">Leitmotif transformation across acts</td><td className="p-3 border-b">Motif develops from simple to complex as character evolves</td></tr>
                            <tr><td className="p-3 border-b font-bold">chamber_death</td><td className="p-3 border-b">Intimate trauma sensitivity</td><td className="p-3 border-b">Dynamic shifts tied to emotional intensity peaks</td></tr>
                            <tr><td className="p-3 border-b font-bold">jazz_noir</td><td className="p-3 border-b">Character-driven harmonic tension</td><td className="p-3 border-b">Dissonance increases as character conflict escalates</td></tr>
                            <tr><td className="p-3 border-b font-bold">avant_garde</td><td className="p-3 border-b">Psychological fragmentation</td><td className="p-3 border-b">Atonal passages during character breakdown</td></tr>
                            <tr><td className="p-3 font-bold">baroque</td><td className="p-3">Structured counterpoint</td><td className="p-3">Voice entries mirror character dialogue patterns</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Section 6: Wizard Flow */}
            <section id="wizard-flow" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <ArrowRight className="w-6 h-6 text-indigo-500" />
                    6. Wizard State Flow Diagram
                </h2>

                <div className="bg-gray-900 text-gray-100 p-6 rounded-lg overflow-x-auto mb-6">
                    <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">State Machine (Mermaid)</div>
                    <pre className="text-xs text-cyan-300">{`stateDiagram-v2
    [*] --> Step0_Validate
    
    Step0_Validate: AI Script Validation
    Step0_Validate --> Step1_Style: Structure Confirmed ✓
    
    Step1_Style: Genre & Style Selection
    Step1_Style --> Step0_Validate: ← Revalidate
    Step1_Style --> Step2_Instruments: selectedStyle ✓
    
    Step2_Instruments: Instrument Assignment
    Step2_Instruments --> Step1_Style: ← Previous
    Step2_Instruments --> Step3_Parameters: all actors assigned ✓
    
    Step3_Parameters: Musical Parameters
    Step3_Parameters --> Step2_Instruments: ← Previous
    Step3_Parameters --> Step4_Preview: always passes ✓
    
    Step4_Preview: Preview & Generate
    Step4_Preview --> Step3_Parameters: ← Previous
    Step4_Preview --> [*]: Generate Score →`}</pre>
                </div>

                <div className="grid md:grid-cols-5 gap-2">
                    {[
                        { step: 0, name: 'Validate', color: 'emerald', gate: 'Structure OK' },
                        { step: 1, name: 'Style', color: 'amber', gate: 'selectedStyle' },
                        { step: 2, name: 'Instruments', color: 'blue', gate: 'all assigned' },
                        { step: 3, name: 'Parameters', color: 'purple', gate: 'always passes' },
                        { step: 4, name: 'Preview', color: 'pink', gate: 'Generate →' },
                    ].map((s) => (
                        <div key={s.step} className={`p-3 bg-${s.color}-100 rounded-lg border-2 border-${s.color}-500 text-center`}>
                            <div className={`text-lg font-bold text-${s.color}-800`}>{s.step}</div>
                            <div className="text-xs font-semibold">{s.name}</div>
                            <div className="text-xs text-gray-600 mt-1">Gate: {s.gate}</div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Section 7: Processing Pipeline */}
            <section id="processing-pipeline" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <Play className="w-6 h-6 text-green-500" />
                    7. Full Processing Pipeline
                </h2>

                <div className="bg-gray-900 text-gray-100 p-6 rounded-lg overflow-x-auto">
                    <div className="text-xs text-gray-500 mb-2 uppercase tracking-wider">End-to-End Flow (Mermaid)</div>
                    <pre className="text-xs text-green-300">{`flowchart TB
    subgraph INPUT["📥 INPUT"]
        RAW[Raw Script Text] --> UPLOAD["/api/plays POST"]
    end

    subgraph VALIDATE["🤖 AI VALIDATION"]
        UPLOAD --> FORMAT[Format Detection]
        FORMAT --> EXTRACT[Structure Extraction]
        EXTRACT --> CHARS[Character Detection]
        CHARS --> META[Metadata Scrubbing]
    end

    subgraph EDIT["✏️ HUMAN REVIEW"]
        META --> PREVIEW[Preview Mode]
        PREVIEW --> MARKDOWN[Markdown Editor]
        MARKDOWN --> CHARLIST[Character Editor]
    end

    subgraph WIZARD["🧙 WIZARD STEPS"]
        CHARLIST --> STYLE[1. Style Selection]
        STYLE --> TIMBRE[2. Instrument Assignment]
        TIMBRE --> PARAMS[3. Musical Parameters]
        PARAMS --> PREVIEW2[4. Score Preview]
    end

    subgraph OUTPUT["📤 OUTPUT"]
        PREVIEW2 --> PLAYS[(plays table)]
        PREVIEW2 --> SCORE[VexFlow Score]
        PREVIEW2 --> AUDIO[Tone.js Playback]
        PREVIEW2 --> EXPORT[MIDI/WAV Export]
    end`}</pre>
                </div>
            </section>

            {/* Section 8: Key Files */}
            <section id="key-files" className="mb-12">
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                    <BookOpen className="w-6 h-6 text-teal-500" />
                    8. Key Files Reference
                </h2>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm border border-gray-300">
                        <thead className="bg-teal-100">
                            <tr>
                                <th className="p-3 text-left border-b">File</th>
                                <th className="p-3 text-left border-b">Lines</th>
                                <th className="p-3 text-left border-b">Purpose</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/AIScriptValidator.tsx</td><td className="p-3 border-b">792</td><td className="p-3 border-b">AI script parsing + editing UI</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/ScriptProcessor.tsx</td><td className="p-3 border-b">365</td><td className="p-3 border-b">Style selection + processing</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/app/api/analyze-script/route.ts</td><td className="p-3 border-b">449</td><td className="p-3 border-b">Gemini-3-Flash AI analysis API</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/app/api/plays/route.ts</td><td className="p-3 border-b">70</td><td className="p-3 border-b">CRUD for plays table</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/wizard/WizardContainer.tsx</td><td className="p-3 border-b">318</td><td className="p-3 border-b">4-step wizard orchestration</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/wizard/GenreStyleSelector.tsx</td><td className="p-3 border-b">153</td><td className="p-3 border-b">15 musical style presets</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/wizard/TimbreInstrumentPicker.tsx</td><td className="p-3 border-b">243</td><td className="p-3 border-b">DISC → Instrument assignment</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/wizard/MusicalParametersPanel.tsx</td><td className="p-3 border-b">339</td><td className="p-3 border-b">Tempo, key, dynamics controls</td></tr>
                            <tr><td className="p-3 border-b font-mono text-xs">src/components/mpn-lab/wizard/ScorePreview.tsx</td><td className="p-3 border-b">255</td><td className="p-3 border-b">VexFlow notation rendering</td></tr>
                            <tr><td className="p-3 font-mono text-xs">src/components/mpn-lab/wizard/PlaybackControls.tsx</td><td className="p-3">253</td><td className="p-3">Tone.js audio playback</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Footer */}
            <div className="border-t pt-6 text-gray-500 text-sm">
                <p>Last Updated: 2026-02-04</p>
                <p className="mt-2">
                    <Link href="/wiki/features/wizard" className="text-blue-600 hover:underline">← Back to Wizard Overview</Link>
                </p>
            </div>
        </div>
    );
}
