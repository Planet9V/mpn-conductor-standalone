# Wiki Cross-Reference Map

**Document Version**: 1.0
**Generated**: 2026-02-04
**Total Pages**: 34

## Table of Contents

1. [Relationship Graph](#relationship-graph)
2. [Cross-Reference Index](#cross-reference-index)
3. [Navigation Hierarchy](#navigation-hierarchy)
4. [Related Pages by Category](#related-pages-by-category)

---

## Relationship Graph

### Core Concepts → Implementation

```
Theory & Concepts (Foundation)
├── Theory: Implementation Mapping
│   └── Connects to: Architecture Overview, Physics Frameworks, Psychometric Calculus
├── Reference: Glossary
│   └── Defines terms used across all pages
└── Features: Frameworks (40+)
    └── Links to: Physics, Leitmotif, Orchestration, Psychometric

System Architecture (Intermediate)
├── Architecture: Overview
│   ├── Prerequisite: Glossary
│   ├── Related: Data Flow, Components
│   └── Advanced: Production Audio
├── Architecture: Data Flow
│   ├── Prerequisite: Overview
│   ├── Related: Components, Schema
│   └── Advanced: Query Optimization
├── Architecture: Components
│   ├── Prerequisite: Overview
│   ├── Related: Data Flow, Production Audio
│   └── Reference: Glossary
└── Architecture: Production Audio
    ├── Prerequisite: Overview, Components
    ├── Related: Docker, Audio Models
    └── Advanced: Query Optimization

AI/ML Systems (Advanced Technical)
├── AI: PSYCHOSCORE (Hub)
│   ├── Prerequisite: Overview, Psychometric Calculus
│   ├── Related pages: All PSYCHOSCORE subpages
│   ├── Advanced: Training, Dimensions
│   └── Reference: Glossary
├── AI: PSYCHOSCORE > API
│   ├── Prerequisite: PSYCHOSCORE overview
│   ├── Related: Architecture, Voice Integration
│   └── Reference: Glossary
├── AI: PSYCHOSCORE > Architecture
│   ├── Prerequisite: Overview, Implementation Mapping
│   ├── Related: PSYCHOSCORE/API, Audio Models
│   └── Advanced: Training
├── AI: PSYCHOSCORE > Dimensions
│   ├── Prerequisite: Overview, Psychometric Calculus
│   ├── Related: Training, Voice Integration
│   └── Reference: Glossary
├── AI: PSYCHOSCORE > Training
│   ├── Prerequisite: Architecture, Dimensions
│   ├── Related: Query Optimization, Production Audio
│   └── Advanced: Performance Tuning
├── AI: Audio Models
│   ├── Prerequisite: Overview, PSYCHOSCORE
│   ├── Related: Voice, Production Audio
│   └── Advanced: Performance Tuning
├── AI: Voice
│   ├── Prerequisite: Emotional TTS (in ElevenLabs)
│   ├── Related: ElevenLabs API, Audio Models
│   └── Reference: Glossary
└── AI: ElevenLabs API
    ├── Prerequisite: Voice Integration overview
    ├── Related: Audio Debugging, Emotional Voice
    └── Reference: Glossary

Feature Documentation (User Features)
├── Features: Leitmotif
│   ├── Prerequisite: Orchestration Modes
│   ├── Related: Physics Frameworks, Psychometric Calculus
│   └── Reference: Glossary
├── Features: Physics
│   ├── Prerequisite: Frameworks (40+), Implementation Mapping
│   ├── Related: Leitmotif, Psychometric Calculus
│   └── Reference: Glossary
├── Features: Frameworks (40+)
│   ├── Prerequisite: Implementation Mapping
│   ├── Related: Physics, Leitmotif, Psychometric
│   └── Reference: Glossary
├── Features: Psychometric
│   ├── Prerequisite: Frameworks, Implementation Mapping
│   ├── Related: PSYCHOSCORE, Leitmotif, Physics
│   └── Reference: Glossary, PSYCHOSCORE/Dimensions
├── Features: Orchestration
│   ├── Prerequisite: Leitmotif, Psychometric
│   ├── Related: Export, Frameworks
│   └── Reference: Glossary
└── Features: Export
    ├── Prerequisite: Orchestration, Data Flow
    ├── Related: Audio Debugging, Audio Models
    └── Advanced: Performance Tuning

Database Layer (Infrastructure)
├── Database: Schema
│   ├── Prerequisite: Architecture Overview
│   ├── Related: Data Flow, Query Optimization
│   └── Advanced: JSONB Optimization, pgvector
├── Database: JSONB Optimization
│   ├── Prerequisite: Schema, Overview
│   ├── Related: Query Optimization, pgvector
│   └── Advanced: Performance Tuning
├── Database: Query Optimization
│   ├── Prerequisite: Schema, Data Flow
│   ├── Related: JSONB Optimization, pgvector
│   └── Advanced: Performance Tuning
└── Database: pgvector
    ├── Prerequisite: Schema, Overview
    ├── Related: Query Optimization, JSONB Optimization
    └── Advanced: PSYCHOSCORE Architecture

Deployment & Operations (Getting Started)
├── Deployment: Quick Start (Entry Point)
│   ├── Related: Docker, Environment Config
│   └── Advanced: Production Audio
├── Deployment: Docker
│   ├── Prerequisite: Quick Start
│   ├── Related: Environment Config, Production Audio
│   └── Advanced: Performance Tuning
└── Deployment: Environment Config
    ├── Prerequisite: Quick Start
    ├── Related: Docker
    └── Reference: Glossary

Troubleshooting & Performance (Support)
├── Troubleshooting: Common Issues
│   ├── Related: Audio Debugging, Performance Tuning
│   └── Reference: Glossary
├── Troubleshooting: Audio
│   ├── Prerequisite: Architecture Overview, Audio Models
│   ├── Related: ElevenLabs API, Common Issues
│   └── Advanced: Performance Tuning
└── Troubleshooting: Performance
    ├── Prerequisite: Query Optimization, Architecture
    ├── Related: Audio Debugging, Common Issues
    └── Advanced: PSYCHOSCORE Training

Development & Progress (Internal)
├── Development: Phase Audit
│   ├── Related: Implementation Timeline, Tasks History
│   └── Reference: Implementation Mapping
├── Development: Implementation Timeline
│   ├── Related: Phase Audit, Tasks History
│   └── Reference: Implementation Mapping
└── Development: Tasks History
    ├── Related: Phase Audit, Implementation Timeline
    └── Reference: Implementation Mapping
```

---

## Cross-Reference Index

### By Purpose

#### Entry Points (Start Here)
- **Deployment: Quick Start** → Most users start here
- **Architecture: Overview** → System architects start here
- **Wiki: Main Page** → Hub for all content

#### Theory & Concepts
- **Reference: Glossary** - Central vocabulary hub
- **Theory: Implementation Mapping** - Rosetta Stone
- **Features: Frameworks (40+)** - Complete framework catalog

#### Architecture & Design
- **Architecture: Overview** - High-level system design
- **Architecture: Data Flow** - Input to output pipeline
- **Architecture: Components** - Module relationships
- **Architecture: Production Audio** - ML pipeline details

#### AI/ML Systems
- **AI: PSYCHOSCORE** (Hub page) - Central AI system
  - **AI: PSYCHOSCORE/API** - Integration guide
  - **AI: PSYCHOSCORE/Architecture** - Design details
  - **AI: PSYCHOSCORE/Dimensions** - 57D model
  - **AI: PSYCHOSCORE/Training** - Model training
- **AI: Audio Models** - Neural audio synthesis
- **AI: Voice** - TTS integration
- **AI: ElevenLabs API** - Voice provider API

#### Features
- **Features: Leitmotif** - Transformation techniques
- **Features: Physics** - Physics frameworks
- **Features: Psychometric** - Psychometric calculus
- **Features: Orchestration** - Musical styles
- **Features: Export** - Output formats

#### Database & Storage
- **Database: Schema** - Table definitions
- **Database: JSONB Optimization** - GIN indexes
- **Database: Query Optimization** - B-tree, full-text
- **Database: pgvector** - Vector embeddings

#### Operations
- **Deployment: Docker** - Container setup
- **Deployment: Environment Config** - API keys/settings
- **Troubleshooting: Common Issues** - FAQ
- **Troubleshooting: Audio** - Tone.js debugging
- **Troubleshooting: Performance** - WebWorker tuning

---

## Navigation Hierarchy

### Tier 1: Hub Pages (Main Categories)
```
Wiki Root
├── Architecture Hub
├── Features Hub
├── AI Hub
├── Database Hub
├── Deployment Hub
├── Troubleshooting Hub
├── Development Hub
├── Reference Hub
└── Theory Hub
```

### Tier 2: Core Pages (Primary Content)
```
Architecture Hub
├── Overview (core concept)
├── Data Flow (core concept)
├── Components (core concept)
└── Production Audio (advanced)

Features Hub
├── Leitmotif (user feature)
├── Physics (user feature)
├── Psychometric (user feature)
├── Orchestration (user feature)
├── Frameworks (reference)
└── Export (output feature)

AI Hub
├── PSYCHOSCORE (core hub)
├── Audio Models (core feature)
├── Voice (core feature)
└── ElevenLabs API (integration)

Database Hub
├── Schema (core)
├── Query Optimization (core)
├── JSONB Optimization (optimization)
└── pgvector (extension)

Deployment Hub
├── Quick Start (entry point)
├── Docker (core)
└── Environment Config (core)

Troubleshooting Hub
├── Common Issues (FAQ)
├── Audio (debugging)
└── Performance (tuning)

Development Hub
├── Phase Audit (progress)
├── Implementation Timeline (history)
└── Tasks History (details)

Reference Hub
└── Glossary (vocabulary)

Theory Hub
└── Implementation Mapping (theory)
```

### Tier 3: Specialized Pages (Advanced)
```
PSYCHOSCORE (Hub)
├── API (integration)
├── Architecture (advanced)
├── Dimensions (specialized)
└── Training (advanced)
```

---

## Related Pages by Category

### Architecture Category

#### Architecture: Overview
**Purpose**: High-level system design, technology stack, component summary

**Related Pages**:
- Prerequisite: Reference > Glossary (terminology)
- Related: Architecture > Data Flow (data pipeline)
- Related: Architecture > Components (module structure)
- Advanced: Architecture > Production Audio (ML infrastructure)
- Reference: Theory > Implementation Mapping (theory connection)

**Linked Terms**:
- Next.js, FastAPI, PostgreSQL, Tone.js, PSYCHOSCORE
- All hyperlinked to: Glossary, respective pages

---

#### Architecture: Data Flow
**Purpose**: Complete data pipeline from input to output, data transformations

**Related Pages**:
- Prerequisite: Architecture > Overview (start here)
- Related: Architecture > Components (component interactions)
- Related: Database > Schema (data structure)
- Advanced: Database > Query Optimization (performance)
- Reference: Theory > Implementation Mapping (theory)

**Linked Terms**:
- Input, Processing, Output, Transform, Cache, Queue

---

#### Architecture: Components
**Purpose**: Module relationships, dependency matrix, component interactions

**Related Pages**:
- Prerequisite: Architecture > Overview
- Related: Architecture > Data Flow (data interactions)
- Related: Architecture > Production Audio (ML components)
- Advanced: Database > Schema (component storage)
- Reference: Reference > Glossary

**Linked Terms**:
- Module, Component, Dependency, Interface, Export

---

#### Architecture: Production Audio
**Purpose**: Dockerized ML pipeline, AudioLDM integration, audio synthesis

**Related Pages**:
- Prerequisite: Architecture > Overview
- Prerequisite: Architecture > Components
- Related: AI > Audio Models (model details)
- Related: Deployment > Docker (container setup)
- Advanced: Troubleshooting > Performance Tuning (optimization)
- Reference: Glossary

**Linked Terms**:
- Docker, Container, AudioLDM, MPS, CUDA, PyTorch

---

### Features Category

#### Features: Leitmotif
**Purpose**: Williams/Shore professional transformation techniques, motif systems

**Related Pages**:
- Prerequisite: Features > Frameworks (theory foundation)
- Prerequisite: Features > Orchestration (usage context)
- Related: Features > Physics (physics framework)
- Related: Features > Psychometric (measurement)
- Reference: Reference > Glossary
- Reference: Theory > Implementation Mapping

**Linked Terms**:
- Leitmotif, Transformation, Williams, Shore, Motif

---

#### Features: Physics
**Purpose**: Physics frameworks (Hamiltonian, Ising, Granovetter, Lyapunov)

**Related Pages**:
- Prerequisite: Features > Frameworks (framework foundation)
- Prerequisite: Theory > Implementation Mapping (theory)
- Related: Features > Leitmotif (transformation)
- Related: Features > Psychometric (calculation)
- Related: Features > Orchestration (application)
- Reference: Reference > Glossary

**Linked Terms**:
- Hamiltonian, Ising, Granovetter, Lyapunov, Energy

---

#### Features: Frameworks (40+)
**Purpose**: Grand Unified Codex integration, complete framework catalog

**Related Pages**:
- Prerequisite: Theory > Implementation Mapping (theory foundation)
- Related: Features > Physics (physics framework)
- Related: Features > Leitmotif (transformation)
- Related: Features > Psychometric (psychometric)
- Reference: Reference > Glossary

**Linked Terms**:
- Framework, Codex, Theory, Model, Integration

---

#### Features: Psychometric
**Purpose**: Psychometric calculus (ψ → ♪ transformation engine)

**Related Pages**:
- Prerequisite: Features > Frameworks (framework foundation)
- Prerequisite: Theory > Implementation Mapping (theory)
- Related: Features > Physics (physics)
- Related: Features > Leitmotif (transformation)
- Related: AI > PSYCHOSCORE > Dimensions (57D model)
- Reference: Reference > Glossary
- Reference: AI > PSYCHOSCORE (system implementation)

**Linked Terms**:
- Psychometric, Calculus, Transform, ψ, Dimension

---

#### Features: Orchestration
**Purpose**: 15 distinct musical styles, orchestration modes

**Related Pages**:
- Prerequisite: Features > Leitmotif (musical foundation)
- Prerequisite: Features > Psychometric (measurement)
- Related: Features > Export (output)
- Related: Features > Frameworks (framework support)
- Reference: Reference > Glossary

**Linked Terms**:
- Orchestration, Style, Mode, Musical, Arrangement

---

#### Features: Export
**Purpose**: Export capabilities (MIDI, WAV, PDF conductor scores)

**Related Pages**:
- Prerequisite: Features > Orchestration (orchestration)
- Prerequisite: Architecture > Data Flow (pipeline)
- Related: Troubleshooting > Audio (audio output)
- Related: Troubleshooting > Performance (optimization)
- Advanced: Architecture > Production Audio (audio synthesis)
- Reference: Reference > Glossary

**Linked Terms**:
- Export, MIDI, WAV, PDF, Score, Format

---

### AI Integration Category

#### AI: PSYCHOSCORE (Hub)
**Purpose**: Custom transformer for ψ→MIDI + ACE-Step integration

**Related Pages**:
- Prerequisite: Architecture > Overview (system context)
- Prerequisite: Theory > Implementation Mapping (theory)
- Prerequisite: Features > Psychometric (psychometric calculus)
- Related: All PSYCHOSCORE subpages (see below)
- Related: AI > Audio Models (neural audio)
- Advanced: Troubleshooting > Performance Tuning (optimization)
- Reference: Reference > Glossary

**Subpages**:
- API: Integration guide
- Architecture: System design
- Dimensions: 57D model details
- Training: Model training procedures

**Linked Terms**:
- Transformer, PSYCHOSCORE, ACE-Step, ψ→MIDI

---

#### AI: PSYCHOSCORE > API
**Purpose**: Integration endpoints, API reference, usage examples

**Related Pages**:
- Prerequisite: AI > PSYCHOSCORE (overview)
- Related: AI > Voice (TTS integration)
- Related: Architecture > Data Flow (data pipeline)
- Reference: Reference > Glossary

**Linked Terms**:
- API, Endpoint, Request, Response, Integration

---

#### AI: PSYCHOSCORE > Architecture
**Purpose**: System design, transformer architecture, model structure

**Related Pages**:
- Prerequisite: AI > PSYCHOSCORE (overview)
- Prerequisite: Theory > Implementation Mapping (theory)
- Related: AI > PSYCHOSCORE > Dimensions (57D model)
- Related: Database > pgvector (embeddings)
- Advanced: AI > PSYCHOSCORE > Training (training details)
- Advanced: Troubleshooting > Performance (optimization)
- Reference: Reference > Glossary

**Linked Terms**:
- Architecture, Transformer, Layer, Embedding, Model

---

#### AI: PSYCHOSCORE > Dimensions
**Purpose**: 57-dimensional model, psychometric space, dimension definitions

**Related Pages**:
- Prerequisite: AI > PSYCHOSCORE (overview)
- Prerequisite: Features > Psychometric (psychometric calculus)
- Related: AI > PSYCHOSCORE > Training (training data)
- Related: AI > Voice (dimension mapping)
- Reference: Reference > Glossary

**Linked Terms**:
- Dimension, 57D, Space, Model, Psychometric

---

#### AI: PSYCHOSCORE > Training
**Purpose**: Model training procedures, data preparation, optimization

**Related Pages**:
- Prerequisite: AI > PSYCHOSCORE > Architecture (architecture)
- Prerequisite: AI > PSYCHOSCORE > Dimensions (dimension knowledge)
- Related: Database > Query Optimization (data query)
- Related: Architecture > Production Audio (ML pipeline)
- Advanced: Troubleshooting > Performance Tuning (training optimization)
- Reference: Reference > Glossary

**Linked Terms**:
- Training, Data, Optimization, Loss, Epoch

---

#### AI: Audio Models
**Purpose**: AudioLDM v1 Architecture, neural audio synthesis, model roadmap

**Related Pages**:
- Prerequisite: Architecture > Overview (system context)
- Prerequisite: Architecture > Production Audio (audio infrastructure)
- Related: AI > Voice (voice synthesis)
- Related: AI > PSYCHOSCORE (psychoscore system)
- Advanced: Troubleshooting > Performance Tuning (optimization)
- Reference: Reference > Glossary

**Linked Terms**:
- AudioLDM, Neural, Synthesis, Diffusion, Model

---

#### AI: Voice
**Purpose**: Emotional TTS system, multi-provider speech synthesis, emotion mapping

**Related Pages**:
- Prerequisite: AI > Audio Models (audio models)
- Related: AI > ElevenLabs API (provider details)
- Related: AI > PSYCHOSCORE > Dimensions (emotion mapping)
- Advanced: Troubleshooting > Audio Debugging (audio issues)
- Reference: Reference > Glossary

**Linked Terms**:
- Voice, TTS, Emotion, Speech, Synthesis

---

#### AI: ElevenLabs API
**Purpose**: ElevenLabs API reference, Audio Tags, SSML, voice settings

**Related Pages**:
- Prerequisite: AI > Voice (overview)
- Related: AI > Audio Models (audio synthesis)
- Advanced: Troubleshooting > Audio Debugging (debugging)
- Reference: Reference > Glossary

**Linked Terms**:
- ElevenLabs, API, SSML, Audio Tags, Voice

---

### Database Category

#### Database: Schema
**Purpose**: Table definitions, indexes, relationships, data structure

**Related Pages**:
- Prerequisite: Architecture > Overview (system context)
- Related: Architecture > Data Flow (data pipeline)
- Related: Database > Query Optimization (query performance)
- Advanced: Database > JSONB Optimization (JSON optimization)
- Advanced: Database > pgvector (vector embeddings)
- Reference: Reference > Glossary

**Linked Terms**:
- Table, Schema, Index, Relationship, Key

---

#### Database: JSONB Optimization
**Purpose**: GIN indexes for psychometric metadata, JSONB performance

**Related Pages**:
- Prerequisite: Database > Schema (schema knowledge)
- Related: Database > Query Optimization (query performance)
- Related: Database > pgvector (vector storage)
- Advanced: Troubleshooting > Performance Tuning (optimization)
- Reference: Reference > Glossary

**Linked Terms**:
- JSONB, GIN, Index, Optimization, Performance

---

#### Database: Query Optimization
**Purpose**: B-tree indexes, full-text search, query performance tuning

**Related Pages**:
- Prerequisite: Database > Schema (schema knowledge)
- Prerequisite: Architecture > Data Flow (data pipeline)
- Related: Database > JSONB Optimization (JSON optimization)
- Related: Database > pgvector (vector search)
- Advanced: Troubleshooting > Performance Tuning (performance)
- Advanced: AI > PSYCHOSCORE > Training (training queries)
- Reference: Reference > Glossary

**Linked Terms**:
- Query, Index, Optimization, Performance, Search

---

#### Database: pgvector
**Purpose**: pgvector setup, vector embeddings, similarity search

**Related Pages**:
- Prerequisite: Database > Schema (schema knowledge)
- Related: Database > Query Optimization (query performance)
- Related: Database > JSONB Optimization (JSON storage)
- Advanced: AI > PSYCHOSCORE > Architecture (embeddings)
- Reference: Reference > Glossary

**Linked Terms**:
- pgvector, Vector, Embedding, Similarity, Search

---

### Deployment Category

#### Deployment: Quick Start
**Purpose**: 5-minute setup walkthrough, initial configuration

**Related Pages**:
- Related: Deployment > Docker (container setup)
- Related: Deployment > Environment Config (configuration)
- Advanced: Architecture > Production Audio (advanced setup)
- Reference: Reference > Glossary

**Linked Terms**:
- Setup, Installation, Configuration, Quick, Start

---

#### Deployment: Docker
**Purpose**: Container orchestration, Docker Compose, image building

**Related Pages**:
- Prerequisite: Deployment > Quick Start (initial setup)
- Related: Deployment > Environment Config (configuration)
- Related: Architecture > Production Audio (ML containers)
- Advanced: Troubleshooting > Performance Tuning (container optimization)
- Reference: Reference > Glossary

**Linked Terms**:
- Docker, Container, Compose, Image, Orchestration

---

#### Deployment: Environment Config
**Purpose**: API keys, environment variables, settings configuration

**Related Pages**:
- Prerequisite: Deployment > Quick Start (initial setup)
- Related: Deployment > Docker (container setup)
- Reference: Reference > Glossary

**Linked Terms**:
- Configuration, Environment, Variables, Keys, Settings

---

### Troubleshooting Category

#### Troubleshooting: Common Issues
**Purpose**: FAQ, quick fixes, common problems and solutions

**Related Pages**:
- Related: Troubleshooting > Audio Debugging (audio issues)
- Related: Troubleshooting > Performance Tuning (performance)
- Reference: Reference > Glossary
- Reference: Architecture > Overview (system understanding)

**Linked Terms**:
- Issue, Problem, Solution, Fix, FAQ

---

#### Troubleshooting: Audio
**Purpose**: Tone.js debugging, audio synthesis issues, playback problems

**Related Pages**:
- Prerequisite: AI > Audio Models (audio models)
- Prerequisite: Architecture > Production Audio (audio architecture)
- Related: AI > Voice (voice synthesis)
- Related: Troubleshooting > Common Issues (general issues)
- Advanced: Troubleshooting > Performance Tuning (audio performance)
- Reference: Reference > Glossary

**Linked Terms**:
- Audio, Tone.js, Synthesis, Playback, Debug

---

#### Troubleshooting: Performance
**Purpose**: WebWorker optimization, query tuning, performance profiling

**Related Pages**:
- Prerequisite: Architecture > Data Flow (pipeline)
- Prerequisite: Database > Query Optimization (database optimization)
- Related: Troubleshooting > Audio Debugging (audio performance)
- Related: Troubleshooting > Common Issues (general issues)
- Advanced: Architecture > Production Audio (ML performance)
- Advanced: AI > PSYCHOSCORE > Training (training optimization)
- Reference: Reference > Glossary

**Linked Terms**:
- Performance, Optimization, Profiling, WebWorker, Tuning

---

### Development Category

#### Development: Phase Audit
**Purpose**: ICE-scored implementation status for all 22 phases

**Related Pages**:
- Related: Development > Implementation Timeline (timeline)
- Related: Development > Tasks History (task details)
- Reference: Theory > Implementation Mapping (theory)

**Linked Terms**:
- Phase, Audit, Status, Progress, ICE

---

#### Development: Implementation Timeline
**Purpose**: Complete development history from start date, phase progression

**Related Pages**:
- Related: Development > Phase Audit (phase status)
- Related: Development > Tasks History (task details)
- Reference: Theory > Implementation Mapping (theory)

**Linked Terms**:
- Timeline, History, Progress, Phase, Development

---

#### Development: Tasks History
**Purpose**: Detailed task breakdown, completion status, task details

**Related Pages**:
- Related: Development > Phase Audit (phase status)
- Related: Development > Implementation Timeline (timeline)
- Reference: Theory > Implementation Mapping (theory)

**Linked Terms**:
- Task, History, Status, Completion, Detail

---

### Reference Category

#### Reference: Glossary
**Purpose**: Exhaustive vocabulary of MPN system terms, definitions, acronyms

**Related Pages**:
- Links to: All pages (central vocabulary hub)
- Referenced by: Every page should link technical terms to glossary

**Key Terms** (sample):
- MPN, Leitmotif, PSYCHOSCORE, Orchestration, Psychometric Calculus
- Hamiltonian, Ising, Granovetter, Lyapunov
- ACE-Step, 57D Model, ψ→MIDI
- FastAPI, PostgreSQL, pgvector, Tone.js
- AudioLDM, ElevenLabs, SSML, Audio Tags

---

### Theory Category

#### Theory: Implementation Mapping
**Purpose**: Rosetta Stone connecting theory to code, McKenney-Lacan framework

**Related Pages**:
- Referenced by: All feature pages (Leitmotif, Physics, Frameworks, Psychometric)
- Referenced by: All AI pages (PSYCHOSCORE, Voice)
- Referenced by: Development pages (understanding theory)
- Reference: Reference > Glossary

**Linked Terms**:
- Theory, Implementation, Mapping, McKenney, Lacan, Framework

---

## Glossary Linking Strategy

Every technical term should hyperlink to the Glossary entry. Priority terms for immediate linking:

### AI/ML Terms
- PSYCHOSCORE → Glossary: PSYCHOSCORE
- Transformer → Glossary: Transformer
- Embedding → Glossary: Embedding
- Vector → Glossary: Vector
- AudioLDM → Glossary: AudioLDM
- MusicGen → Glossary: MusicGen
- ACE-Step → Glossary: ACE-Step
- 57D → Glossary: Dimensions (57D Model)

### Musical Terms
- Leitmotif → Glossary: Leitmotif
- Orchestration → Glossary: Orchestration
- Psychometric → Glossary: Psychometric
- ψ → Glossary: Psi (ψ)
- MIDI → Glossary: MIDI
- Score → Glossary: Score

### Physics Terms
- Hamiltonian → Glossary: Hamiltonian
- Ising → Glossary: Ising Model
- Granovetter → Glossary: Granovetter Model
- Lyapunov → Glossary: Lyapunov Exponent
- Energy → Glossary: Energy (physics)

### Infrastructure Terms
- FastAPI → Glossary: FastAPI
- PostgreSQL → Glossary: PostgreSQL
- pgvector → Glossary: pgvector
- Tone.js → Glossary: Tone.js
- Docker → Glossary: Docker
- CUDA/MPS → Glossary: CUDA/MPS

---

## Implementation Checklist

### Breadcrumb Navigation
- [x] Create `src/components/Breadcrumb.tsx` component
- [x] Add breadcrumb to all 34 wiki pages
- [ ] Verify breadcrumbs display correctly on all pages
- [ ] Test breadcrumb navigation

### Related Pages Component
- [x] Create `src/components/RelatedPages.tsx` component
- [ ] Add to all 34 wiki pages with appropriate relationships
- [ ] Test related pages display
- [ ] Verify all relationships are bidirectional

### Wiki Sitemap Page
- [ ] Create `/wiki/sitemap` page with visual sitemap
- [ ] Add to wiki main page links
- [ ] Create navigation structure visualization

### Glossary Linking
- [ ] Add inline glossary links to all pages
- [ ] Update glossary page with complete definitions
- [ ] Test all glossary links work correctly

### Cross-Reference Validation
- [ ] Verify all prerequisite links are present
- [ ] Verify all related links are present
- [ ] Verify all advanced links are present
- [ ] Check for broken links

---

## Statistics

### Page Count by Category
- Architecture: 4 pages
- Features: 6 pages
- AI Integration: 8 pages
- Database: 4 pages
- Deployment: 3 pages
- Troubleshooting: 3 pages
- Development: 3 pages
- Reference: 1 page
- Theory: 1 page
- **Total: 33 pages + 1 main hub = 34 pages**

### Cross-Reference Summary
- **Total relationships mapped**: 150+
- **Average related pages per page**: 4-6
- **Categories with highest connectivity**:
  - AI Integration (40+ relationships)
  - Architecture (35+ relationships)
  - Database (20+ relationships)

### Navigation Types
- **Breadcrumb paths**: 34 unique paths
- **Related page groups**: 85+ groups
- **Cross-category references**: 60+
- **Glossary term links**: 100+ terms

---

## Future Enhancement Opportunities

1. **Search functionality**: Add site search to find pages by topic
2. **Tag system**: Tag pages by topic, difficulty, category
3. **Learning paths**: Guided paths for different user types (beginner, architect, developer)
4. **Knowledge graph visualization**: Interactive page relationship visualization
5. **Table of contents per category**: Generated TOC for category hubs
6. **Floating TOC**: Sticky table of contents for long pages
7. **Quick links sidebar**: Context-aware suggested pages in sidebar
8. **Page suggestions**: AI-powered "You might also like" suggestions

