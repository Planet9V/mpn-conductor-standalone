import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import {
  BIBLE_BOOKS_META,
  findBibleBookByIdOrSlug,
  formatFullBookAsText,
  getOfflineLandmarkChapter,
  type KjvChapterResult,
  type KjvManifest,
  type KjvStoredBook,
  type KjvVerse,
} from "@/lib/bible-corpus";

export const maxDuration = 30;

const KJV_DATA_DIR = path.join(process.cwd(), "public", "data", "kjv");

// In-memory cache for parsed local books & manifest (immutable public-domain KJV corpus)
let cachedManifest: KjvManifest | null = null;
const cachedBooks = new Map<string, KjvStoredBook>();

async function loadManifestFromDisk(): Promise<KjvManifest | null> {
  if (cachedManifest) return cachedManifest;
  try {
    const raw = await readFile(path.join(KJV_DATA_DIR, "manifest.json"), "utf8");
    const parsed = JSON.parse(raw) as KjvManifest;
    cachedManifest = parsed;
    return parsed;
  } catch {
    return null;
  }
}

async function loadBookFromDisk(slug: string): Promise<KjvStoredBook | null> {
  const safeSlug = slug.replace(/[^a-z0-9_]/g, "");
  if (!safeSlug) return null;
  const hit = cachedBooks.get(safeSlug);
  if (hit) return hit;
  try {
    const raw = await readFile(path.join(KJV_DATA_DIR, `${safeSlug}.json`), "utf8");
    const parsed = JSON.parse(raw) as KjvStoredBook;
    if (!Array.isArray(parsed.chapters) || parsed.chapters.length === 0) return null;
    cachedBooks.set(safeSlug, parsed);
    return parsed;
  } catch {
    return null;
  }
}

async function buildBundleText(scope: "all" | "ot" | "nt"): Promise<{
  fileName: string;
  text: string;
}> {
  const books = BIBLE_BOOKS_META.filter((b) => {
    if (scope === "ot") return b.testament === "Old Testament";
    if (scope === "nt") return b.testament === "New Testament";
    return true;
  });

  const sections: string[] = [];
  const label =
    scope === "ot"
      ? "Old Testament (39 Books · 23,145 Verses)"
      : scope === "nt"
      ? "New Testament (27 Books · 7,957 Verses)"
      : "Complete Holy Bible — Old & New Testaments (66 Books · 1,189 Chapters · 31,102 Verses)";

  sections.push(
    `THE KING JAMES VERSION (KJV)\n${label}\nPublic Domain Standard Text\n${"=".repeat(72)}\n`
  );

  for (const meta of books) {
    const stored = await loadBookFromDisk(meta.slug);
    if (!stored) {
      throw new Error(`Missing local KJV book file for ${meta.name}.`);
    }
    sections.push(`\n\n${formatFullBookAsText(stored)}`);
  }

  const fileName =
    scope === "ot"
      ? "kjv_old_testament_39_books.txt"
      : scope === "nt"
      ? "kjv_new_testament_27_books.txt"
      : "king_james_version_complete_kjv.txt";

  return { fileName, text: sections.join("\n") };
}

function formatApiBookQuery(bookName: string): string {
  return encodeURIComponent(bookName.trim().toLowerCase());
}

async function fetchFromBibleApi(
  bookName: string,
  chapter: number,
  slug: string
): Promise<KjvChapterResult | null> {
  const url = `https://bible-api.com/${formatApiBookQuery(bookName)}+${chapter}?translation=kjv`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    verses?: Array<{ verse?: number; text?: string }>;
  };
  if (!Array.isArray(data.verses) || data.verses.length === 0) return null;
  const verses: KjvVerse[] = data.verses
    .filter((v) => typeof v.verse === "number" && typeof v.text === "string")
    .map((v) => ({
      verse: v.verse as number,
      text: (v.text as string).replace(/\s+/g, " ").trim(),
    }));
  if (verses.length === 0) return null;
  return {
    bookSlug: slug,
    bookName,
    chapter,
    verses,
    fullText: verses.map((v) => `${v.verse} ${v.text}`).join("\n"),
    source: "bible-api.com",
    isOfflineFallback: false,
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  // 1. Return complete 66-book manifest
  if (searchParams.get("manifest") === "1") {
    const manifest = await loadManifestFromDisk();
    if (!manifest) {
      return NextResponse.json(
        { error: "Built-in KJV manifest could not be read from disk." },
        { status: 500 }
      );
    }
    return NextResponse.json(manifest, {
      headers: { "Cache-Control": "public, max-age=86400, immutable" },
    });
  }

  // 2. Download complete Bible, Old Testament, or New Testament as UTF-8 .txt
  const downloadScope = searchParams.get("download");
  if (downloadScope === "all" || downloadScope === "ot" || downloadScope === "nt") {
    try {
      const { fileName, text } = await buildBundleText(downloadScope);
      return new NextResponse(text, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="${fileName}"`,
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Failed to assemble KJV text bundle." },
        { status: 500 }
      );
    }
  }

  // 3. Look up individual book
  const bookParam = searchParams.get("book") || "";
  const book = findBibleBookByIdOrSlug(bookParam);
  if (!book) {
    return NextResponse.json(
      { error: "Unknown Bible book requested." },
      { status: 400 }
    );
  }

  const storedBook = await loadBookFromDisk(book.slug);

  // 3a. Full book download or JSON
  if (searchParams.get("full") === "1" || searchParams.get("format") === "txt") {
    if (!storedBook) {
      return NextResponse.json(
        { error: `Local KJV file for ${book.name} is unavailable.` },
        { status: 500 }
      );
    }
    if (searchParams.get("format") === "txt") {
      const text = formatFullBookAsText(storedBook);
      return new NextResponse(text, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Content-Disposition": `attachment; filename="kjv_book_${book.slug}_full.txt"`,
          "Cache-Control": "public, max-age=86400",
        },
      });
    }
    return NextResponse.json(storedBook, {
      headers: { "Cache-Control": "public, max-age=86400, immutable" },
    });
  }

  // 3b. Single complete chapter served directly from local built-in KJV corpus
  const chapterRaw = Number(searchParams.get("chapter") || String(book.defaultChapter));
  const chapter = Number.isFinite(chapterRaw)
    ? Math.max(1, Math.min(book.chapterCount, Math.floor(chapterRaw)))
    : book.defaultChapter;

  if (storedBook) {
    const rawVerses = storedBook.chapters[chapter - 1];
    if (Array.isArray(rawVerses) && rawVerses.length > 0) {
      const verses: KjvVerse[] = rawVerses.map((text, idx) => ({
        verse: idx + 1,
        text,
      }));
      const result: KjvChapterResult = {
        bookSlug: storedBook.slug,
        bookName: storedBook.name,
        chapter,
        verses,
        fullText: verses.map((v) => `${v.verse} ${v.text}`).join("\n"),
        source: "local_kjv",
        isOfflineFallback: false,
        bookChapterCount: storedBook.chapterCount,
        bookVerseCount: storedBook.verseCount,
      };
      return NextResponse.json(result, {
        headers: { "Cache-Control": "public, max-age=86400, immutable" },
      });
    }
  }

  // Emergency fallback only if local disk file is unexpectedly missing
  try {
    const fromPrimary = await fetchFromBibleApi(book.name, chapter, book.slug);
    if (fromPrimary) {
      return NextResponse.json(fromPrimary, {
        headers: { "Cache-Control": "public, max-age=86400" },
      });
    }
  } catch {
    // Fall through
  }

  const offline = getOfflineLandmarkChapter(book.slug, chapter);
  if (offline) {
    return NextResponse.json(offline);
  }

  return NextResponse.json(
    {
      error: `Could not load ${book.name} chapter ${chapter} from the built-in KJV scripture library.`,
    },
    { status: 500 }
  );
}
