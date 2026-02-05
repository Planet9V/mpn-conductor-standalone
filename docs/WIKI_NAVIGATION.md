# Wiki Navigation & Index System Documentation

**Updated:** 2026-02-04
**Version:** 3.7.0
**Status:** Complete

## Overview

The MPN Wiki has been enhanced with a comprehensive navigation and index system consisting of three main components:

1. **Wiki Index** (`/wiki/index`) - Complete searchable sitemap of all 34+ pages
2. **Navigation Guide** (`/wiki/navigation`) - Learning paths, documentation clusters, and tips
3. **Breadcrumb Component** - Reusable component for hierarchical navigation

## Components

### 1. Wiki Index Page (`/src/app/wiki/index/page.tsx`)

**Purpose:** Provide a complete, searchable, filterable index of all wiki pages organized by 9 categories.

**Features:**
- 34+ pages organized across 9 main categories
- Full-text search by title, description, and tags
- Tag-based filtering (beginner, advanced, core, theory, music, audio, etc.)
- Category-based expansion/collapse view
- Quick statistics dashboard
- Updated dates for each page
- Related page grouping by category

**Categories:**
- 🏗️ Architecture (4 pages)
- 🎵 Core Features (6 pages)
- 🤖 AI & Machine Learning (8 pages)
- 🗄️ Database & Storage (4 pages)
- 🚀 Setup & Deployment (3 pages)
- 🔧 Troubleshooting (3 pages)
- 💻 Development (3 pages)
- 📚 Reference (1 page)
- 🧠 Theory (1 page)

**Usage:**
```
Navigate to: /wiki/index
- Search for specific topics
- Filter by tags (e.g., "core", "advanced", "audio")
- Click categories to expand/collapse
- View page metadata (updated date, tags, description)
```

### 2. Navigation Guide Page (`/src/app/wiki/navigation/page.tsx`)

**Purpose:** Help users effectively navigate the wiki and find information relevant to their role and experience level.

**Features:**

#### Learning Paths (7 Paths)
Structured learning progressions by role/experience:

1. **Getting Started (First-Time Users)** - 15 min, Beginner
   - Quick Start → Architecture Overview → Common Issues

2. **Core Features Deep Dive** - 45 min, Intermediate
   - Data Flow → Leitmotif → Psychometric Calculus → Orchestration → Export

3. **AI & Neural Systems** - 30 min, Intermediate
   - PSYCHOSCORE → Neural Audio Models → TTS → ElevenLabs API

4. **System Architecture for Developers** - 60 min, Advanced
   - Architecture Overview → Data Flow → Components → Production Audio → PSYCHOSCORE Architecture

5. **Database & Performance Optimization** - 45 min, Advanced
   - Schema → Query Optimization → JSONB → Embeddings → Performance Tuning

6. **Deployment & DevOps** - 40 min, Advanced
   - Docker → Environment Config → Production Audio Architecture

7. **Theoretical Foundations** - 90 min, Advanced
   - Implementation Mapping → Physics Frameworks → Theoretical Frameworks → Glossary

#### Documentation Clusters (8 Clusters)
Grouped related pages by topic:

1. Getting Started (3 pages)
2. Music & Features (4 pages)
3. AI & ML Systems (4 pages)
4. Technical Architecture (3 pages)
5. Database & Performance (4 pages)
6. Troubleshooting & Support (3 pages)
7. Deployment & Operations (2 pages)
8. Reference & Theory (3 pages)

**Usage:**
```
Navigate to: /wiki/navigation
- Choose a learning path based on your role/experience
- Follow pages in suggested order
- Jump to documentation clusters for related topics
- Use tips for effective wiki navigation
```

### 3. Breadcrumb Navigation Component (`/src/components/WikiBreadcrumb.tsx`)

**Purpose:** Provide reusable hierarchical navigation showing user's location within wiki.

**Component Props:**
```typescript
interface WikiBreadcrumbProps {
    items: BreadcrumbItem[];      // Navigation path items
    currentPage?: string;         // Current page name (highlighted)
}

interface BreadcrumbItem {
    label: string;               // Display text
    href: string;                // Link path
}
```

**Features:**
- Visual breadcrumb trail showing hierarchy
- Home icon linking back to wiki
- Chevron separators between items
- Hover effects with gold highlight
- Current page highlighted in gold
- Accessible navigation structure

**Usage Example:**
```tsx
import { WikiBreadcrumb } from '@/components/WikiBreadcrumb';

// Simple path
<WikiBreadcrumb
  items={[{ label: 'Features', href: '/wiki/features' }]}
  currentPage="Leitmotif"
/>

// Deep path
<WikiBreadcrumb
  items={[
    { label: 'AI', href: '/wiki/ai' },
    { label: 'PSYCHOSCORE', href: '/wiki/ai/psychoscore' }
  ]}
  currentPage="Architecture"
/>

// Flat view
<WikiBreadcrumb items={[]} currentPage="Quick Start" />
```

**Integration Pattern:**
Each wiki page should include breadcrumbs in the header below the page title:

```tsx
<header>
  {/* Header content */}
</header>
<WikiBreadcrumb
  items={[{ label: 'Category', href: '/wiki/category' }]}
  currentPage="Page Title"
/>
<main>
  {/* Page content */}
</main>
```

## Wiki Structure

### 9 Main Categories

| Icon | Category | Pages | Purpose |
|------|----------|-------|---------|
| 🏗️ | Architecture | 4 | System design, data flows, components |
| 🎵 | Core Features | 6 | Music transformation and orchestration |
| 🤖 | AI & ML | 8 | Neural models and intelligent systems |
| 🗄️ | Database | 4 | Schema, indexing, optimization |
| 🚀 | Setup & Deployment | 3 | Installation and configuration |
| 🔧 | Troubleshooting | 3 | Common issues and debugging |
| 💻 | Development | 3 | Progress tracking and history |
| 📚 | Reference | 1 | Glossary and terminology |
| 🧠 | Theory | 1 | McKenney-Lacan framework |

### Page Tagging System

Pages are tagged with multiple labels for filtering:

**Difficulty Levels:**
- `beginner` - Suitable for new users
- `intermediate` - Moderate technical knowledge assumed
- `advanced` - Requires deep technical understanding

**Content Types:**
- `core` - Essential functionality
- `reference` - Reference material
- `technical` - Technical implementation details
- `user-guide` - User-facing feature guide
- `getting-started` - Introduction/tutorial

**Topics:**
- `architecture` - System design
- `music` - Music theory/transformation
- `audio` - Audio processing
- `ai` - Artificial intelligence/ML
- `database` - Database technology
- `deployment` - Production/DevOps
- `performance` - Performance optimization
- `integration` - Third-party integration
- `troubleshooting` - Problem-solving
- `theory` - Theoretical foundations
- `glossary` - Terminology
- `history` - Development history
- `progress` - Implementation progress

## Navigation Tips

### For First-Time Users
1. Start with the **Getting Started** learning path in Navigation Guide
2. Read Quick Start Guide (5 minutes)
3. Review Architecture Overview for system understanding
4. Check Common Issues if you hit problems

### For Feature Developers
1. Follow **Core Features Deep Dive** learning path
2. Explore specific feature pages in depth
3. Cross-reference with Architecture pages for context

### For Backend/DevOps
1. Follow **System Architecture for Developers** learning path
2. Deep dive into Database & Performance Optimization path
3. Review Deployment & DevOps documentation

### For AI/ML Engineers
1. Start with **AI & Neural Systems** learning path
2. Review PSYCHOSCORE documentation (5 pages)
3. Explore neural audio models and training

### For Theorists/Researchers
1. Follow **Theoretical Foundations** learning path
2. Review Implementation Mapping (theory to code)
3. Study Framework integration documentation

## Search & Filter Strategy

### Using Wiki Index Search
- **Exact phrases:** Enclose in quotes (e.g., "psychometric calculus")
- **Multiple terms:** Search naturally (e.g., "MIDI export")
- **Tag-based:** Filter by tags first, then search within results
- **Category focus:** Collapse other categories to reduce noise

### Effective Tagging
- Use difficulty filters to match your experience level
- Use topic filters to focus on specific domains
- Combine multiple tags for precise filtering
- "All Tags" to reset and start fresh

## Integration with Existing Wiki

### How to Add Breadcrumbs to Existing Pages

1. Import the component at the top of page.tsx:
```tsx
import { WikiBreadcrumb } from '@/components/WikiBreadcrumb';
```

2. Add breadcrumb element after header, before main:
```tsx
<WikiBreadcrumb
  items={[{ label: 'Features', href: '/wiki/features' }]}
  currentPage="Leitmotif"
/>
```

3. Update index in breadcrumb items to match page hierarchy

### Updating Page Metadata

Each page in the index requires metadata in `WIKI_CATEGORIES`:
```typescript
{
    title: 'Page Title',
    path: '/wiki/category/page',
    description: 'Brief description of content',
    category: 'Category Name',
    tags: ['tag1', 'tag2', 'tag3'],
    updated: 'YYYY-MM-DD'
}
```

## Statistics

- **Total Pages:** 34+
- **Categories:** 9
- **Tags:** 20+
- **Learning Paths:** 7
- **Documentation Clusters:** 8
- **Average Page Read Time:** 10-20 minutes
- **Total Documentation:** ~80,000+ words

## Update Schedule

- **Wiki Index:** Updated as new pages are added
- **Navigation Guide:** Reviewed quarterly
- **Page Metadata:** Updated with each page change
- **Learning Paths:** Extended as new content is created

## Future Enhancements

Potential additions for future versions:

1. **Full-Text Search API** - Backend search integration
2. **Analytics Dashboard** - Track most-viewed pages
3. **Table of Contents Generation** - Auto-generate from headings
4. **Related Pages Widget** - Intelligent page recommendations
5. **Navigation Suggestions** - AI-powered "You might also want to read..."
6. **Offline Documentation** - Downloadable wiki archives
7. **Wiki Version History** - Track documentation changes over time
8. **Multi-Language Support** - Translated documentation

## Files Created/Modified

### New Files
- `/src/app/wiki/index/page.tsx` - Wiki Index page (34 pages, search/filter)
- `/src/app/wiki/navigation/page.tsx` - Navigation Guide (learning paths, clusters)
- `/src/components/WikiBreadcrumb.tsx` - Breadcrumb component
- `/docs/WIKI_NAVIGATION.md` - This documentation file

### Modified Files
- `/src/app/wiki/page.tsx` - Updated with navigation links and v3.7 highlight

## Support & Questions

For questions about wiki navigation:
1. Check the Navigation Guide learning paths
2. Search the Wiki Index for relevant topics
3. Refer to this documentation file
4. Check individual page footer links for related resources

---

**Created:** 2026-02-04
**Last Updated:** 2026-02-04
**Version:** 3.7.0
**Status:** ✅ Complete and Production-Ready
