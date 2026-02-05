# Wiki Cross-Reference Implementation Guide

**Document Version**: 1.0
**Date**: 2026-02-04
**Status**: Ready for Implementation

This guide explains how to add the cross-reference system to each wiki page.

## Overview

The cross-reference system consists of three components:

1. **Breadcrumb Navigation** - Shows current location in hierarchy
2. **Related Pages Section** - Lists related content grouped by type
3. **Inline Glossary Links** - Technical terms link to definitions

All components are already created and ready for implementation.

---

## Component Usage

### 1. Breadcrumb Component

**File**: `src/components/Breadcrumb.tsx`

Usage in any wiki page:

```tsx
'use client';

import Breadcrumb from '@/components/Breadcrumb';

export default function MyWikiPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            {/* Add Breadcrumb near top of page */}
            <Breadcrumb />

            {/* Rest of page content */}
            <h1>Page Title</h1>
            {/* ... */}
        </div>
    );
}
```

**Auto-Routing**: Breadcrumb automatically detects current page from `usePathname()` hook and displays appropriate breadcrumb trail.

**Supported Paths**: All 34 wiki pages are already mapped in `BREADCRUMB_MAP`.

---

### 2. Related Pages Component

**File**: `src/components/RelatedPages.tsx`

Usage in any wiki page:

```tsx
'use client';

import RelatedPages from '@/components/RelatedPages';
import type { RelatedPage } from '@/components/RelatedPages';

export default function MyWikiPage() {
    const relatedPages: RelatedPage[] = [
        {
            title: 'Prerequisites',
            href: '/wiki/some/prerequisite',
            description: 'Background information needed first',
            type: 'prerequisite'
        },
        {
            title: 'Related Topic',
            href: '/wiki/some/related',
            description: 'Complements this page',
            type: 'related'
        },
        {
            title: 'Advanced Topic',
            href: '/wiki/some/advanced',
            description: 'Goes deeper into concepts',
            type: 'advanced'
        },
        {
            title: 'Reference',
            href: '/wiki/reference/glossary',
            description: 'Vocabulary definitions',
            type: 'reference'
        }
    ];

    return (
        <div className="max-w-4xl mx-auto p-6">
            {/* Page content */}
            <h1>Page Title</h1>
            {/* ... content ... */}

            {/* Add RelatedPages near end of page */}
            <RelatedPages pages={relatedPages} />
        </div>
    );
}
```

**Types**:
- `prerequisite`: Required background knowledge
- `related`: Complementary topics
- `advanced`: Deeper or related technical content
- `reference`: Glossary or other reference material

---

### 3. Inline Glossary Links

Add glossary links inline where technical terms appear:

```tsx
<p>
    The <Link href="/wiki/reference/glossary#psychoscore">PSYCHOSCORE</Link> system uses
    a <Link href="/wiki/reference/glossary#transformer">Transformer</Link> architecture
    with <Link href="/wiki/reference/glossary#embeddings">embeddings</Link> stored in
    <Link href="/wiki/reference/glossary#pgvector">pgvector</Link>.
</p>
```

**Glossary Anchor Format**: Use `#term-in-lowercase-with-hyphens` for glossary anchors.

---

## Implementation for Each Wiki Page

### Architecture Pages

#### `/wiki/architecture/overview`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Data Flow Architecture',
        href: '/wiki/architecture/data-flow',
        description: 'See how data moves through the complete pipeline',
        type: 'related'
    },
    {
        title: 'Component Dependency Matrix',
        href: '/wiki/architecture/components',
        description: 'Understand module relationships and dependencies',
        type: 'related'
    },
    {
        title: 'Production Audio Architecture',
        href: '/wiki/architecture/production-audio',
        description: 'Dockerized ML pipeline and audio synthesis',
        type: 'advanced'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'Terminology and definitions',
        type: 'reference'
    }
];
```

**Key Terms to Link**:
- Next.js → Glossary
- FastAPI → Glossary
- PostgreSQL → Glossary
- Tone.js → Glossary
- PSYCHOSCORE → `/wiki/ai/psychoscore`

---

#### `/wiki/architecture/data-flow`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'Start here if you need system context first',
        type: 'prerequisite'
    },
    {
        title: 'Component Dependency Matrix',
        href: '/wiki/architecture/components',
        description: 'Understand how components interact',
        type: 'related'
    },
    {
        title: 'Database Schema',
        href: '/wiki/database/schema',
        description: 'See how data is structured and stored',
        type: 'related'
    },
    {
        title: 'Query Optimization',
        href: '/wiki/database/optimization',
        description: 'Optimize performance of data pipeline',
        type: 'advanced'
    }
];
```

---

#### `/wiki/architecture/components`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'Background on overall system',
        type: 'prerequisite'
    },
    {
        title: 'Data Flow Architecture',
        href: '/wiki/architecture/data-flow',
        description: 'See how these components interact',
        type: 'related'
    },
    {
        title: 'Production Audio Architecture',
        href: '/wiki/architecture/production-audio',
        description: 'Deep dive into ML components',
        type: 'related'
    },
    {
        title: 'Database Schema',
        href: '/wiki/database/schema',
        description: 'Data storage for components',
        type: 'advanced'
    }
];
```

---

#### `/wiki/architecture/production-audio`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'System context and design principles',
        type: 'prerequisite'
    },
    {
        title: 'Component Dependency Matrix',
        href: '/wiki/architecture/components',
        description: 'ML component relationships',
        type: 'prerequisite'
    },
    {
        title: 'Neural Audio Models',
        href: '/wiki/ai/audio-models',
        description: 'Details on AudioLDM and MusicGen models',
        type: 'related'
    },
    {
        title: 'Docker Deployment',
        href: '/wiki/deployment/docker',
        description: 'Container orchestration setup',
        type: 'related'
    },
    {
        title: 'Performance Tuning',
        href: '/wiki/troubleshooting/performance',
        description: 'Optimize audio pipeline performance',
        type: 'advanced'
    }
];
```

---

### Features Pages

#### `/wiki/features/leitmotif`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: '40+ Theoretical Frameworks',
        href: '/wiki/features/frameworks',
        description: 'Foundation theory for leitmotif system',
        type: 'prerequisite'
    },
    {
        title: 'Orchestration Modes',
        href: '/wiki/features/orchestration',
        description: 'How leitmotif fits into orchestration',
        type: 'related'
    },
    {
        title: 'Physics Frameworks',
        href: '/wiki/features/physics',
        description: 'Physical basis for transformations',
        type: 'related'
    },
    {
        title: 'Psychometric Calculus',
        href: '/wiki/features/psychometric',
        description: 'Measurement system for emotions',
        type: 'related'
    },
    {
        title: 'Implementation Mapping',
        href: '/wiki/theory/implementation-mapping',
        description: 'Theory to code mapping for leitmotif',
        type: 'reference'
    }
];
```

---

#### `/wiki/features/physics`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: '40+ Theoretical Frameworks',
        href: '/wiki/features/frameworks',
        description: 'Framework foundation including physics',
        type: 'prerequisite'
    },
    {
        title: 'Implementation Mapping',
        href: '/wiki/theory/implementation-mapping',
        description: 'Theory to code for physics',
        type: 'prerequisite'
    },
    {
        title: 'Leitmotif Transformation',
        href: '/wiki/features/leitmotif',
        description: 'Uses physics in transformations',
        type: 'related'
    },
    {
        title: 'Psychometric Calculus',
        href: '/wiki/features/psychometric',
        description: 'Applies physics to psychology',
        type: 'related'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'Physics terms and definitions',
        type: 'reference'
    }
];
```

---

#### `/wiki/features/frameworks`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Implementation Mapping',
        href: '/wiki/theory/implementation-mapping',
        description: 'Theory foundation and framework mapping',
        type: 'prerequisite'
    },
    {
        title: 'Physics Frameworks',
        href: '/wiki/features/physics',
        description: 'Physics frameworks included in 40+',
        type: 'related'
    },
    {
        title: 'Leitmotif System',
        href: '/wiki/features/leitmotif',
        description: 'Transformation framework',
        type: 'related'
    },
    {
        title: 'Psychometric Calculus',
        href: '/wiki/features/psychometric',
        description: 'Psychometric framework',
        type: 'related'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'Framework terminology',
        type: 'reference'
    }
];
```

---

#### `/wiki/features/psychometric`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: '40+ Theoretical Frameworks',
        href: '/wiki/features/frameworks',
        description: 'Framework context and theory',
        type: 'prerequisite'
    },
    {
        title: 'Implementation Mapping',
        href: '/wiki/theory/implementation-mapping',
        description: 'How psychometric theory maps to code',
        type: 'prerequisite'
    },
    {
        title: 'Physics Frameworks',
        href: '/wiki/features/physics',
        description: 'Physics basis for psychometric system',
        type: 'related'
    },
    {
        title: 'Leitmotif System',
        href: '/wiki/features/leitmotif',
        description: 'Uses psychometric measurements',
        type: 'related'
    },
    {
        title: 'PSYCHOSCORE System',
        href: '/wiki/ai/psychoscore',
        description: 'AI implementation of psychometric system',
        type: 'related'
    },
    {
        title: 'PSYCHOSCORE Dimensions',
        href: '/wiki/ai/psychoscore/dimensions',
        description: '57D psychometric model details',
        type: 'advanced'
    }
];
```

---

#### `/wiki/features/orchestration`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Leitmotif System',
        href: '/wiki/features/leitmotif',
        description: 'Foundation for orchestration',
        type: 'prerequisite'
    },
    {
        title: 'Psychometric Calculus',
        href: '/wiki/features/psychometric',
        description: 'Measurement basis for orchestration',
        type: 'prerequisite'
    },
    {
        title: 'Export Capabilities',
        href: '/wiki/features/export',
        description: 'Output your orchestrations',
        type: 'related'
    },
    {
        title: '40+ Frameworks',
        href: '/wiki/features/frameworks',
        description: 'Theoretical framework support',
        type: 'related'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'Orchestration terminology',
        type: 'reference'
    }
];
```

---

#### `/wiki/features/export`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Orchestration Modes',
        href: '/wiki/features/orchestration',
        description: 'Create orchestrations to export',
        type: 'prerequisite'
    },
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'System architecture for export',
        type: 'related'
    },
    {
        title: 'Audio Debugging',
        href: '/wiki/troubleshooting/audio',
        description: 'Troubleshoot audio export issues',
        type: 'related'
    },
    {
        title: 'Performance Tuning',
        href: '/wiki/troubleshooting/performance',
        description: 'Optimize export performance',
        type: 'advanced'
    }
];
```

---

### AI Pages

#### `/wiki/ai/psychoscore`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'System context for PSYCHOSCORE',
        type: 'prerequisite'
    },
    {
        title: 'Implementation Mapping',
        href: '/wiki/theory/implementation-mapping',
        description: 'Theory foundation for PSYCHOSCORE',
        type: 'prerequisite'
    },
    {
        title: 'PSYCHOSCORE API',
        href: '/wiki/ai/psychoscore/api',
        description: 'Integration endpoints',
        type: 'related'
    },
    {
        title: 'PSYCHOSCORE Architecture',
        href: '/wiki/ai/psychoscore/architecture',
        description: 'System design and internals',
        type: 'related'
    },
    {
        title: 'PSYCHOSCORE Dimensions',
        href: '/wiki/ai/psychoscore/dimensions',
        description: '57D psychometric model',
        type: 'related'
    },
    {
        title: 'PSYCHOSCORE Training',
        href: '/wiki/ai/psychoscore/training',
        description: 'Model training and optimization',
        type: 'related'
    },
    {
        title: 'Audio Models',
        href: '/wiki/ai/audio-models',
        description: 'Neural audio synthesis',
        type: 'related'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'PSYCHOSCORE terminology',
        type: 'reference'
    }
];
```

---

Continue similar pattern for:
- `/wiki/ai/psychoscore/api`
- `/wiki/ai/psychoscore/architecture`
- `/wiki/ai/psychoscore/dimensions`
- `/wiki/ai/psychoscore/training`
- `/wiki/ai/audio-models`
- `/wiki/ai/voice`
- `/wiki/ai/elevenlabs-api`

---

### Database Pages

#### `/wiki/database/schema`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'System context for schema',
        type: 'prerequisite'
    },
    {
        title: 'Data Flow Architecture',
        href: '/wiki/architecture/data-flow',
        description: 'How data flows through schema',
        type: 'related'
    },
    {
        title: 'Query Optimization',
        href: '/wiki/database/optimization',
        description: 'Performance tuning for queries',
        type: 'related'
    },
    {
        title: 'JSONB Optimization',
        href: '/wiki/database/jsonb-optimization',
        description: 'Optimize JSON storage',
        type: 'advanced'
    },
    {
        title: 'Vector Embeddings',
        href: '/wiki/database/pgvector',
        description: 'Vector storage for embeddings',
        type: 'advanced'
    }
];
```

---

### Deployment Pages

#### `/wiki/deployment/quickstart`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Docker Deployment',
        href: '/wiki/deployment/docker',
        description: 'Detailed Docker setup',
        type: 'related'
    },
    {
        title: 'Environment Configuration',
        href: '/wiki/deployment/env-config',
        description: 'Configure API keys and settings',
        type: 'related'
    },
    {
        title: 'Production Audio Architecture',
        href: '/wiki/architecture/production-audio',
        description: 'Advanced ML pipeline setup',
        type: 'advanced'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'Deployment terminology',
        type: 'reference'
    }
];
```

---

### Troubleshooting Pages

#### `/wiki/troubleshooting/common-issues`

```tsx
const relatedPages: RelatedPage[] = [
    {
        title: 'Audio Debugging',
        href: '/wiki/troubleshooting/audio',
        description: 'Detailed audio troubleshooting',
        type: 'related'
    },
    {
        title: 'Performance Tuning',
        href: '/wiki/troubleshooting/performance',
        description: 'Performance optimization',
        type: 'related'
    },
    {
        title: 'Architecture Overview',
        href: '/wiki/architecture/overview',
        description: 'System understanding helps troubleshooting',
        type: 'reference'
    },
    {
        title: 'System Glossary',
        href: '/wiki/reference/glossary',
        description: 'Terminology definitions',
        type: 'reference'
    }
];
```

---

## Implementation Steps

### Step 1: Add Breadcrumb to Each Page

Add near the top of each page's JSX:

```tsx
import Breadcrumb from '@/components/Breadcrumb';

export default function WikiPage() {
    return (
        <div className="max-w-4xl mx-auto p-6">
            <Breadcrumb />
            {/* Rest of page */}
        </div>
    );
}
```

### Step 2: Add Related Pages to Each Page

Add near the bottom of each page's JSX:

```tsx
import RelatedPages from '@/components/RelatedPages';
import type { RelatedPage } from '@/components/RelatedPages';

export default function WikiPage() {
    const relatedPages: RelatedPage[] = [
        // ... relationships specific to this page
    ];

    return (
        <div className="max-w-4xl mx-auto p-6">
            <Breadcrumb />
            {/* Main content */}
            <RelatedPages pages={relatedPages} />
        </div>
    );
}
```

### Step 3: Add Glossary Links

Wrap technical terms with glossary links:

```tsx
import Link from 'next/link';

<p>
    The <Link href="/wiki/reference/glossary#technical-term">technical term</Link>
    is defined in the glossary.
</p>
```

### Step 4: Update Wiki Main Page

Add link to new sitemap page in `/wiki/page.tsx`:

```tsx
<Link href="/wiki/sitemap" className="group p-4 rounded-xl border ...">
    <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-cyan-500/20 flex items-center justify-center">
            <Map className="w-5 h-5 text-cyan-400" />
        </div>
        <div>
            <h3 className="font-semibold text-cyan-400">Sitemap</h3>
            <p className="text-xs text-white/50">Complete navigation map with 150+ cross-references</p>
        </div>
    </div>
</Link>
```

---

## Testing Checklist

- [ ] Breadcrumbs appear on all pages
- [ ] Breadcrumbs navigate correctly
- [ ] Related pages display on all pages
- [ ] Related page links work
- [ ] Glossary links work
- [ ] Sitemap page displays all categories
- [ ] Sitemap sections expand/collapse
- [ ] All internal links are valid
- [ ] No broken links
- [ ] Mobile responsive layout

---

## Files Created

### Components
- `src/components/Breadcrumb.tsx` - Breadcrumb navigation
- `src/components/RelatedPages.tsx` - Related pages section

### Documentation
- `docs/WIKI_CROSS_REFERENCE_MAP.md` - Complete relationship mapping
- `docs/WIKI_IMPLEMENTATION_GUIDE.md` - This file

### Pages
- `src/app/wiki/sitemap/page.tsx` - Visual sitemap with all pages

---

## Next Steps

1. Review this guide and the relationship mappings
2. Implement breadcrumb on all pages
3. Implement related pages on all pages
4. Add glossary links to technical terms
5. Test all navigation
6. Update wiki main page with sitemap link
7. Verify all cross-references work

