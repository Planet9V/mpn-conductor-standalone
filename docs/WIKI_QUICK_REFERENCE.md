# Wiki Navigation System - Quick Reference Card

**Print this for quick reference while implementing!**

---

## In 30 Seconds

What was created:
1. **Breadcrumb component** - Shows: Wiki > Category > Page
2. **RelatedPages component** - Shows: Related/Prerequisites/Advanced/References
3. **Sitemap page** - Shows: All 34 pages organized by category
4. **Documentation** - Complete guide for implementation

---

## Component Usage

### Breadcrumb (Auto-Magic)

```tsx
import Breadcrumb from '@/components/Breadcrumb';

export default function WikiPage() {
    return (
        <div>
            <Breadcrumb />
            {/* page content */}
        </div>
    );
}
```

**That's it!** Breadcrumb auto-detects your page and shows the correct path.

---

### RelatedPages (Per-Page Config)

```tsx
import RelatedPages from '@/components/RelatedPages';

export default function WikiPage() {
    const related = [
        {
            title: 'Page Title',
            href: '/wiki/category/page',
            description: 'What this page is about',
            type: 'related' // or 'prerequisite', 'advanced', 'reference'
        },
    ];

    return (
        <div>
            {/* page content */}
            <RelatedPages pages={related} />
        </div>
    );
}
```

---

## Page Relationship Types

```
type: 'prerequisite'  → Read this first for background
type: 'related'       → Complements this page
type: 'advanced'      → Deep dive / specialized
type: 'reference'     → Glossary or reference material
```

---

## Glossary Links

```tsx
<Link href="/wiki/reference/glossary#term-name">Technical Term</Link>
```

**Anchor format**: lowercase with hyphens
- Example: `#psychoscore`, `#database-schema`, `#query-optimization`

---

## All 34 Pages Checklist

### Architecture (4)
- [ ] `/wiki/architecture/overview`
- [ ] `/wiki/architecture/data-flow`
- [ ] `/wiki/architecture/components`
- [ ] `/wiki/architecture/production-audio`

### Features (6)
- [ ] `/wiki/features/leitmotif`
- [ ] `/wiki/features/physics`
- [ ] `/wiki/features/frameworks`
- [ ] `/wiki/features/psychometric`
- [ ] `/wiki/features/orchestration`
- [ ] `/wiki/features/export`

### AI (8)
- [ ] `/wiki/ai/psychoscore`
- [ ] `/wiki/ai/psychoscore/api`
- [ ] `/wiki/ai/psychoscore/architecture`
- [ ] `/wiki/ai/psychoscore/dimensions`
- [ ] `/wiki/ai/psychoscore/training`
- [ ] `/wiki/ai/audio-models`
- [ ] `/wiki/ai/voice`
- [ ] `/wiki/ai/elevenlabs-api`

### Database (4)
- [ ] `/wiki/database/schema`
- [ ] `/wiki/database/optimization`
- [ ] `/wiki/database/jsonb-optimization`
- [ ] `/wiki/database/pgvector`

### Deployment (3)
- [ ] `/wiki/deployment/quickstart`
- [ ] `/wiki/deployment/docker`
- [ ] `/wiki/deployment/env-config`

### Troubleshooting (3)
- [ ] `/wiki/troubleshooting/common-issues`
- [ ] `/wiki/troubleshooting/audio`
- [ ] `/wiki/troubleshooting/performance`

### Development (3)
- [ ] `/wiki/development/phase-audit`
- [ ] `/wiki/development/implementation-timeline`
- [ ] `/wiki/development/tasks-history`

### Reference (1)
- [ ] `/wiki/reference/glossary`

### Theory (1)
- [ ] `/wiki/theory/implementation-mapping`

---

## Standard Related Pages by Category

### Architecture Overview
```tsx
const related = [
    { title: 'Data Flow Architecture', href: '/wiki/architecture/data-flow', description: 'Complete pipeline', type: 'related' },
    { title: 'Component Dependency Matrix', href: '/wiki/architecture/components', description: 'Module structure', type: 'related' },
    { title: 'Production Audio Architecture', href: '/wiki/architecture/production-audio', description: 'ML pipeline', type: 'advanced' },
    { title: 'System Glossary', href: '/wiki/reference/glossary', description: 'Terminology', type: 'reference' },
];
```

### PSYCHOSCORE
```tsx
const related = [
    { title: 'PSYCHOSCORE API', href: '/wiki/ai/psychoscore/api', description: 'Integration', type: 'related' },
    { title: 'PSYCHOSCORE Architecture', href: '/wiki/ai/psychoscore/architecture', description: 'Design', type: 'related' },
    { title: 'PSYCHOSCORE Dimensions', href: '/wiki/ai/psychoscore/dimensions', description: '57D model', type: 'related' },
    { title: 'PSYCHOSCORE Training', href: '/wiki/ai/psychoscore/training', description: 'Training', type: 'related' },
];
```

### Troubleshooting
```tsx
const related = [
    { title: 'Common Issues', href: '/wiki/troubleshooting/common-issues', description: 'FAQ', type: 'related' },
    { title: 'Audio Debugging', href: '/wiki/troubleshooting/audio', description: 'Audio issues', type: 'related' },
    { title: 'Performance Tuning', href: '/wiki/troubleshooting/performance', description: 'Optimization', type: 'related' },
];
```

---

## Files You're Working With

| File | Purpose |
|------|---------|
| `src/components/Breadcrumb.tsx` | Navigation (auto-magic) |
| `src/components/RelatedPages.tsx` | Related pages section |
| `src/app/wiki/sitemap/page.tsx` | All pages map |
| `docs/WIKI_CROSS_REFERENCE_MAP.md` | Full reference (complete!) |
| `docs/WIKI_IMPLEMENTATION_GUIDE.md` | Step-by-step guide |

---

## Common Mistakes to Avoid

❌ **DON'T**: Forget to import the component
```tsx
// WRONG - will break
<Breadcrumb />

// RIGHT
import Breadcrumb from '@/components/Breadcrumb';
```

❌ **DON'T**: Use wrong href format
```tsx
// WRONG
href: 'wiki/category/page'

// RIGHT
href: '/wiki/category/page'
```

❌ **DON'T**: Add glossary links incorrectly
```tsx
// WRONG
<Link href="/wiki/reference/glossary">term</Link>

// RIGHT
<Link href="/wiki/reference/glossary#term-name">term</Link>
```

---

## Quick Copy-Paste Template

Use this for every wiki page:

```tsx
'use client';

import React from 'react';
import Link from 'next/link';
import Breadcrumb from '@/components/Breadcrumb';
import RelatedPages from '@/components/RelatedPages';
import type { RelatedPage } from '@/components/RelatedPages';

export default function WikiPageName() {
    const relatedPages: RelatedPage[] = [
        {
            title: 'Related Page 1',
            href: '/wiki/category/page1',
            description: 'Description here',
            type: 'related'
        },
        {
            title: 'Related Page 2',
            href: '/wiki/category/page2',
            description: 'Description here',
            type: 'advanced'
        },
        {
            title: 'Glossary',
            href: '/wiki/reference/glossary',
            description: 'Terminology definitions',
            type: 'reference'
        },
    ];

    return (
        <div className="max-w-4xl mx-auto p-6">
            <Breadcrumb />

            <h1 className="text-4xl font-bold mb-4">Page Title</h1>
            <p className="text-gray-600 mb-8">Introduction...</p>

            {/* Your content here */}

            <RelatedPages pages={relatedPages} />
        </div>
    );
}
```

Just fill in:
1. Component/page names
2. `relatedPages` array specific to this page
3. Main content

---

## Time Estimates

| Task | Time |
|------|------|
| Add Breadcrumb to 1 page | 1 min |
| Add RelatedPages to 1 page | 5 min |
| Add glossary links (optional) | 5 min |
| **Per page total** | **~10 min** |
| **All 34 pages** | **~5-6 hours** |

---

## Testing Quick Checklist

- [ ] Breadcrumb displays correctly
- [ ] Breadcrumb links work
- [ ] Related pages display
- [ ] Related page links work
- [ ] Glossary links work (if added)
- [ ] Mobile layout is correct
- [ ] No broken links
- [ ] No console errors

---

## Relationship Quick Reference

### Architecture Pages Connect To:
- ↔ Each other (overview ↔ data-flow ↔ components)
- → AI pages (PSYCHOSCORE, Audio Models)
- → Database pages (Schema, pgvector)
- → Deployment pages

### Feature Pages Connect To:
- → Theory pages (Implementation Mapping)
- ↔ Each other (Leitmotif ↔ Physics ↔ Psychometric)
- → AI pages (PSYCHOSCORE for Psychometric)
- → Glossary

### AI Pages Connect To:
- → Architecture pages
- → Database pages (for pgvector, embeddings)
- → Troubleshooting (Performance, Audio)
- → Glossary

### Database Pages Connect To:
- → Architecture pages (Data Flow, Overview)
- → Troubleshooting (Performance)
- → AI pages (pgvector for embeddings)

### Deployment Pages Connect To:
- → Architecture (Production Audio for advanced)
- → Troubleshooting (Performance)
- → Each other (QS ↔ Docker ↔ Config)

### Troubleshooting Pages Connect To:
- → Architecture pages
- → Database pages (Query Optimization)
- → Deployment pages
- → AI pages (Audio issues)
- ↔ Each other

---

## Documentation Files Location

```
docs/
├── WIKI_CROSS_REFERENCE_MAP.md     ← Full relationship map
├── WIKI_IMPLEMENTATION_GUIDE.md    ← Step-by-step guide
├── WIKI_NAVIGATION_SUMMARY.md      ← Overview & benefits
└── WIKI_QUICK_REFERENCE.md         ← This file!
```

**Use these while implementing**:
1. **Quick overview?** → This file (WIKI_QUICK_REFERENCE.md)
2. **How to implement?** → WIKI_IMPLEMENTATION_GUIDE.md
3. **What relates to page X?** → WIKI_CROSS_REFERENCE_MAP.md
4. **Big picture?** → WIKI_NAVIGATION_SUMMARY.md

---

## Command Line Shortcuts

Count pages:
```bash
find src/app/wiki -name "page.tsx" -type f | wc -l
```

Check all breadcrumb paths are mapped:
```bash
grep -r "Breadcrumb" src/app/wiki --include="*.tsx" | wc -l
```

---

## Need Help?

1. **Component not working?** Check `src/components/Breadcrumb.tsx` or `src/components/RelatedPages.tsx`
2. **What relates to X page?** Open `docs/WIKI_CROSS_REFERENCE_MAP.md` and search for page name
3. **How do I implement Y?** Open `docs/WIKI_IMPLEMENTATION_GUIDE.md` and search for page name
4. **What's the big picture?** Read `docs/WIKI_NAVIGATION_SUMMARY.md`

---

## Key Stats

- **Total pages**: 34
- **Total relationships**: 150+
- **Average relationships per page**: 4-6
- **Categories**: 9
- **Components created**: 2 (Breadcrumb, RelatedPages)
- **Pages created**: 1 (Sitemap)
- **Documentation files**: 4

---

**Remember**:
- Breadcrumb is automatic (just add the import!)
- RelatedPages requires per-page configuration
- Glossary links are optional but recommended
- Everything uses Next.js Link component

**Good luck! You've got this! 🎉**

