# MPN Conservatory — User Guide, Examples & Reference

Welcome to the current operational manual for the **MPN Conservatory** web application (Next.js 16 + React 19 + Firebase).

---

## Navigation Map

| Surface | Path | Purpose |
| --- | --- | --- |
| **Studio** | `/studio` | Full DAW conductor workspace (`Compose`, `Produce`, `Analyze`, `Review & Export`, `All Panels`), collapsible drawers, Focus Score, Measure Range Jumper, Resume Last Work ribbon, and keyboard shortcuts. |
| **Wizard** | `/mpn-conductor` | Guided 4-step orchestration builder with Historical Epoch & Church Mode quick-presets, `Music Only` default render mode, and `4–256` measure lengths. |
| **Scripts** | `/scripts` | Unified searchable/sortable Library containing canonical plays, custom imports, the **complete public-domain KJV Bible** (66 books, 1,189 chapters, 31,102 verses), Recently Opened strip, and direct Academy handoff. |
| **Academy** | `/epochs` | Church Music Evolution & Modal Academy: **1. Chronological Timeline**, **2. Mode Lab: Dorian vs Phrygian**, and **3. Compare a Book**. |
| **Vault** | `/vault` | Persistent file archive up to **2 GiB per file** (Cloud Storage) or **126.6 MiB** chunked cloud profile fallback, one-click KJV copy buttons, sorting, and empty-state reset. |
| **Wiki & User Guide** | `/wiki` | Open reference archive with Theory Papers, RSCH Manuscripts, Policy Audit, 56-Term Codex, SWOT, Roadmap, Ecclesiastical History, and **Tab VIII: User Guide & Examples**. |
| **Dictionary** | `/mpn-reference` | Searchable 56-term Musical Psychometric Dictionary. |
| **Pricing** | `/pricing` | Membership tiers and AI credit allowances. |

- **Desktop primary nav**: `Studio · Wizard · Scripts · Academy · Vault`
- **Mobile 4-tab bar**: `Studio · Scripts · Academy · Vault`
- **Paused feature**: `Voice Lab` (`/voice-lab`) is intentionally paused from primary navigation while core composition, score reading, scripture, and Academy workflows are prioritized. Underlying route files remain intact.
- **Legacy redirects**: `/observatory` & `/studio-mockups` → `/studio`, `/plans` → `/pricing`, `/wizard` → `/mpn-conductor`.

---

## 5-Minute Quick Start

1. **Pick or Import a Text (`/scripts`)**
   - Load a canonical play, upload or paste your own script (up to **2,000,000 characters** / **200 scenes** / **32 actors** / **2,000 lines**), or browse any of the **66 KJV Bible books**.
   - Use **Recently Opened** (up to 6 items) to return to recent plays or books in one click.
   - Jump across chapters with **Prev / Next**, left/right arrow keys, or the chapter strip (the active chapter automatically scrolls to center).

2. **Compare Eras & Church Modes (`/epochs`)**
   - **Tab 1 — Chronological Timeline**: Study six historical eras from Ancient Greek tetrachords through Modern Modal writing.
   - **Tab 2 — Mode Lab: Dorian vs Phrygian**: Audition both church modes side-by-side with live audio previews and liturgical context.
   - **Tab 3 — Compare a Book**: Read full Bible chapters side-by-side with sticky era headers, **Expand full chapter**, **Dorian vs Phrygian** jump, **Copy Link**, **Copy Text**, and **Conduct This Epoch**.

3. **Build a Score in the Wizard (`/mpn-conductor`)**
   - Complete the 4 steps: Script → Cast & DISC Allocation → Style (with Historical Epoch & Church Mode quick-presets) → Generate.
   - **Music Only** is selected by default so you can jump straight into orchestral scores.
   - Choose scene lengths up to **256 bars** (`96`, `128`, `192`, and `256` presets included).

4. **Conduct & Focus in Studio (`/studio`)**
   - Switch workspace modes (`Compose`, `Produce`, `Analyze`, `Review & Export`, `All Panels`).
   - Collapse the left or right inspector drawers or click **Focus Score** for full reading room width.
   - During playback, the **Measure Range Jumper** automatically scrolls the active measure window into center view.
   - Use the **Resume Last Work** ribbon to jump straight back to your previous scene and measure.

5. **Store & Archive in Vault (`/vault`)**
   - Upload large manuscripts, stems, or exports up to **2 GiB per file** (or **126.6 MiB** via the chunked cloud profile fallback).
   - Copy **Old Testament (39 books)**, **New Testament (27 books)**, or the **Full KJV Bible (66 books)** directly into the Vault with zero truncation.
   - Sort files by **Newest**, **Largest**, or **Name**. If a filter returns zero matches, click **Clear search & filter**.

---

## Worked Examples

### Example 1: Philippians 2:5–11 — Dorian vs Phrygian
1. Open `/epochs` → **2. Mode Lab: Dorian vs Phrygian**.
2. Listen to the Dorian preview (raised 6th: steadfast resolve) and Phrygian preview (lowered 2nd half-step drop: penitential humility on *"death of the cross"*).
3. Switch to **3. Compare a Book**, select **Philippians**, **Chapter 2**, and click **Copy Link** to share the exact view or **Copy Text** for rehearsal/study notes.

### Example 2: Psalm 119 — Full 176-Verse Study & Auto-Centering Navigation
1. Open `/scripts`, filter to **Bible**, select **Psalms**, and jump to **Chapter 119** using the chapter strip, `Prev`/`Next`, or arrow keys. Notice the active chapter button smoothly centers in view.
2. Click the Academy handoff action to open Psalm 119 in `/epochs` with `?book=` and `?chapter=` preserved.
3. Click **Expand full chapter** to inspect all 176 verses under sticky era column headers.

### Example 3: Hamlet Act III — Long-Form 128–256 Bar Score
1. Open `/mpn-conductor`, select **Hamlet** from canonical presets, and review cast DISC instrument assignments.
2. In Step 3 (**Style**), pick a **Baroque** or **Classical** Historical Epoch quick-preset, keep **Music Only**, and select **128** or **256** bars.
3. Open in `/studio` and press `Space` to play, `←`/`[` or `→`/`]` to step measures, and `?` anytime to view shortcuts.

---

## Studio Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play or pause synchronized score playback (disabled while typing in inputs). |
| `←` or `[` | Step backward one measure. |
| `→` or `]` | Step forward one measure. |
| `Esc` | Exit Focus Score or close the active dialog. |
| `?` | Toggle the Keyboard Shortcuts reference modal (also accessible via the **Keys (?)** button). |

---

## Platform Limits & Capacities

| Resource | Limit |
| --- | --- |
| Score / Compose / Refine / Transcribe / Tempo-Map | Up to **256 bars** |
| Play Import (`process-play`) | **2,000,000 chars** · **200 scenes** · **32 actors** · **2,000 lines** |
| Lyria Prompt Envelope | **16,000 chars** · **12 beats** |
| API Execution Timeout | `maxDuration = 300s` |
| Embedded KJV Bible | **66 books** · **1,189 chapters** · **31,102 verses** (complete, untruncated) |
| Vault Storage | **2 GiB / file** (Cloud Storage) · **126.6 MiB / file** chunked fallback (`264` chunks) |

---

## Local Checks & Automated Tests

```bash
# Type-check
npx tsc --noEmit

# Pure-logic unit tests (21 tests across 4 suites)
npx --yes tsx --test \
  src/lib/historical-epochs.test.ts \
  src/lib/limits-and-library.test.ts \
  src/lib/workspace-shortcuts.test.ts \
  src/lib/workspace-resume.test.ts

# Production build
npm run build
```
