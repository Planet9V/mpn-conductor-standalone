# Breadcrumb Integration Guide

**Quick reference for adding breadcrumb navigation to existing wiki pages.**

---

## Overview

The `WikiBreadcrumb` component provides hierarchical navigation showing the user's location within the wiki structure.

## Quick Start

### 1. Import Component
```tsx
import { WikiBreadcrumb } from '@/components/WikiBreadcrumb';
```

### 2. Add to Your Page
Add the breadcrumb below the header, before the main content:

```tsx
<WikiBreadcrumb
  items={[{ label: 'Category', href: '/wiki/category' }]}
  currentPage="Page Title"
/>
```

## Examples by Page Type

### Architecture Category Pages

**Example: `/wiki/architecture/data-flow/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'Architecture', href: '/wiki/architecture' }]}
  currentPage="Data Flow Architecture"
/>
```

**Deep nested example:**
```tsx
<WikiBreadcrumb
  items={[
    { label: 'Architecture', href: '/wiki/architecture' },
    { label: 'Components', href: '/wiki/architecture/components' }
  ]}
  currentPage="Dependency Matrix"
/>
```

### Features Category Pages

**Example: `/wiki/features/leitmotif/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'Features', href: '/wiki/features' }]}
  currentPage="Leitmotif Transformation System"
/>
```

### AI Category Pages

**Example: `/wiki/ai/psychoscore/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'AI & ML', href: '/wiki/ai' }]}
  currentPage="PSYCHOSCORE System"
/>
```

**Deep nested example:**
```tsx
<WikiBreadcrumb
  items={[
    { label: 'AI & ML', href: '/wiki/ai' },
    { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' }
  ]}
  currentPage="Training Procedures"
/>
```

### Database Category Pages

**Example: `/wiki/database/schema/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'Database', href: '/wiki/database' }]}
  currentPage="Database Schema"
/>
```

### Deployment Category Pages

**Example: `/wiki/deployment/docker/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'Deployment', href: '/wiki/deployment' }]}
  currentPage="Docker Deployment"
/>
```

### Troubleshooting Category Pages

**Example: `/wiki/troubleshooting/audio/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'Troubleshooting', href: '/wiki/troubleshooting' }]}
  currentPage="Audio Debugging"
/>
```

### Development Category Pages

**Example: `/wiki/development/tasks-history/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[{ label: 'Development', href: '/wiki/development' }]}
  currentPage="Tasks History"
/>
```

### Reference Category Pages

**Example: `/wiki/reference/glossary/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[]}
  currentPage="System Glossary"
/>
```

### Theory Category Pages

**Example: `/wiki/theory/implementation-mapping/page.tsx`**
```tsx
<WikiBreadcrumb
  items={[]}
  currentPage="Implementation Mapping"
/>
```

## Component Props

### Props Interface
```typescript
interface WikiBreadcrumbProps {
    items: BreadcrumbItem[];      // Array of breadcrumb items
    currentPage?: string;         // Current page name (highlighted)
}

interface BreadcrumbItem {
    label: string;                // Display text for breadcrumb
    href: string;                 // Link destination
}
```

## Usage Patterns

### Pattern 1: Single Level (Category)
For pages directly under a category:
```tsx
<WikiBreadcrumb
  items={[{ label: 'Category', href: '/wiki/category' }]}
  currentPage="Page Name"
/>
```

### Pattern 2: Multi-Level Nesting
For deeply nested pages (e.g., PSYCHOSCORE sub-pages):
```tsx
<WikiBreadcrumb
  items={[
    { label: 'AI & ML', href: '/wiki/ai' },
    { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' }
  ]}
  currentPage="Architecture"
/>
```

### Pattern 3: Flat (No Parent)
For reference pages without clear hierarchy:
```tsx
<WikiBreadcrumb
  items={[]}
  currentPage="System Glossary"
/>
```

## Placement in Page Structure

```tsx
export default function WikiPage() {
    return (
        <div className="min-h-screen bg-black">
            {/* Header with back button */}
            <header className="border-b border-white/10 px-6 py-4 sticky top-0 ...">
                {/* Header content */}
            </header>

            {/* Breadcrumb navigation */}
            <WikiBreadcrumb
                items={[{ label: 'Category', href: '/wiki/category' }]}
                currentPage="Page Name"
            />

            {/* Main content */}
            <main className="max-w-4xl mx-auto px-6 py-12">
                {/* Your page content here */}
            </main>

            {/* Footer */}
            <footer>
                {/* Footer content */}
            </footer>
        </div>
    );
}
```

## Styling Notes

The component uses:
- **Colors:** Gold (#FFD700) for current page and on hover
- **Icons:** Home icon + Chevron separators
- **Spacing:** Standard padding with rounded corners
- **Hover Effects:** Smooth transitions with gold highlighting

## Link URL Structure

### Category Links
- Architecture: `/wiki/architecture`
- Features: `/wiki/features`
- AI & ML: `/wiki/ai`
- Database: `/wiki/database`
- Deployment: `/wiki/deployment`
- Troubleshooting: `/wiki/troubleshooting`
- Development: `/wiki/development`
- Reference: `/wiki/reference`
- Theory: `/wiki/theory`

### Sub-category Links
- PSYCHOSCORE: `/wiki/ai/psychoscore`
- PSYCHOSCORE Sub: `/wiki/ai/psychoscore/[page]`

## Testing Checklist

When adding breadcrumbs to a page:
- [ ] Import statement added correctly
- [ ] Component placed after header
- [ ] Links point to correct paths
- [ ] Current page name matches page title
- [ ] Multiple breadcrumb items properly structured
- [ ] Test on mobile (responsive)
- [ ] Hover effects work correctly
- [ ] Links are clickable and navigate correctly

## Common Issues & Solutions

### Issue: Link Not Working
**Solution:** Verify the `href` path matches the actual page route

### Issue: Breadcrumb Not Visible
**Solution:** Ensure component is imported and component props are correct

### Issue: Styling Looks Off
**Solution:** Check that Tailwind CSS is properly loaded (it should be globally)

### Issue: Multiple Breadcrumbs Showing
**Solution:** Only add one breadcrumb component per page

## Categories Reference

| Category | Icon | Path | Common Pages |
|----------|------|------|--------------|
| Architecture | 🏗️ | `/wiki/architecture` | overview, data-flow, components, production-audio |
| Features | 🎵 | `/wiki/features` | leitmotif, physics, frameworks, psychometric, orchestration, export |
| AI & ML | 🤖 | `/wiki/ai` | psychoscore, audio-models, voice, elevenlabs-api |
| Database | 🗄️ | `/wiki/database` | schema, optimization, jsonb-optimization, pgvector |
| Deployment | 🚀 | `/wiki/deployment` | quickstart, docker, env-config |
| Troubleshooting | 🔧 | `/wiki/troubleshooting` | common-issues, audio, performance |
| Development | 💻 | `/wiki/development` | phase-audit, implementation-timeline, tasks-history |
| Reference | 📚 | `/wiki/reference` | glossary |
| Theory | 🧠 | `/wiki/theory` | implementation-mapping |

---

## Next Steps

1. Choose which pages need breadcrumbs
2. Identify the page's category
3. Copy the appropriate example from this guide
4. Test in your development environment
5. Verify responsive design on all breakpoints

---

**Last Updated:** 2026-02-04
**Version:** 3.7.0
