import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BIBLE_BOOKS_META,
  TOTAL_KJV_BOOKS,
  TOTAL_KJV_CHAPTERS,
  TOTAL_KJV_NT_VERSES,
  TOTAL_KJV_OT_VERSES,
  TOTAL_KJV_VERSES,
  buildPlayFromKjvPassage,
  findBibleBookByIdOrSlug,
  formatFullBookAsText,
  formatKjvVerseRange,
  getOfflineLandmarkChapter,
  BIBLE_SCENARIO_PRESETS,
  type KjvManifest,
  type KjvStoredBook,
} from "./bible-corpus";
import {
  CHURCH_MODES,
  HISTORICAL_EPOCHS,
  PHILIPPIANS_CASE_STUDY_PASSAGE,
  buildEpochAdaptedPlayPayload,
} from "./historical-epochs";
import {
  buildConductorUrl,
  buildGroupedRepertoire,
  parseConductorLaunchParams,
} from "./repertoire-catalog";
import {
  DRAMATIC_VOICE_CAST,
  SCENARIO_PRESETS,
  formatDramaticVoiceOptionLabel,
} from "./psychometric-calculus";

test("Bible catalog has exactly 39 Old Testament and 27 New Testament books with zero fake placeholder text", () => {
  const ot = BIBLE_BOOKS_META.filter((b) => b.testament === "Old Testament");
  const nt = BIBLE_BOOKS_META.filter((b) => b.testament === "New Testament");
  assert.equal(ot.length, 39);
  assert.equal(nt.length, 27);
  assert.equal(BIBLE_SCENARIO_PRESETS.length, 66);

  for (const preset of BIBLE_SCENARIO_PRESETS) {
    assert.equal(
      preset.kjvFullText.includes("Now it came to pass in the days of antiquity"),
      false,
      `Found fake placeholder text in ${preset.title}`
    );
  }
});

test("Authentic Philippians 2:5-11 landmark excerpt is present offline and slices cleanly", () => {
  const phil = getOfflineLandmarkChapter("nt_philippians", 2);
  assert.ok(phil);
  assert.equal(phil.bookName, "Philippians");
  assert.equal(phil.chapter, 2);
  assert.equal(phil.isOfflineFallback, true);
  const sliced = formatKjvVerseRange("Philippians", 2, phil.verses, 5, 8);
  assert.equal(sliced.label, "Philippians 2:5–8 (KJV)");
  assert.equal(sliced.selectedVerses.length, 4);
  assert.match(sliced.text, /Let this mind be in you/);
});

test("Historical epochs span Ancient Greek to Modern Modal with Dorian & Phrygian church modes", () => {
  assert.equal(HISTORICAL_EPOCHS.length, 6);
  assert.equal(HISTORICAL_EPOCHS[0].id, "ancient_greek");
  assert.equal(HISTORICAL_EPOCHS[1].id, "early_christian_gregorian");
  assert.equal(HISTORICAL_EPOCHS[5].id, "modern_modal");
  assert.ok(CHURCH_MODES.some((m) => m.id === "Dorian"));
  assert.ok(CHURCH_MODES.some((m) => m.id === "Phrygian"));

  const adapted = buildEpochAdaptedPlayPayload({
    sourceTitle: PHILIPPIANS_CASE_STUDY_PASSAGE.reference,
    sourceText: PHILIPPIANS_CASE_STUDY_PASSAGE.text,
    epochId: "early_christian_gregorian",
    modeId: "Phrygian",
    voiceIdOverride: "Orus",
  });
  assert.equal(adapted.styleId, "gregorian_plainchant");
  assert.equal(adapted.keyRoot, "E");
  assert.equal(adapted.actors[0].voiceName, "Orus");
  assert.ok(adapted.scenes[0].dialogueLines.length >= 7);
});

test("URL launch param builder/parser round-trips book, chapter, verse range, epoch, and mode", () => {
  const url = buildConductorUrl("/studio", {
    book: "philippians",
    chapter: 2,
    from: 5,
    to: 11,
    epoch: "early_christian_gregorian",
    mode: "Phrygian",
  });
  const parsed = parseConductorLaunchParams(new URLSearchParams(url.split("?")[1]));
  assert.equal(parsed.book, "philippians");
  assert.equal(parsed.chapter, 2);
  assert.equal(parsed.from, 5);
  assert.equal(parsed.to, 11);
  assert.equal(parsed.epoch, "early_christian_gregorian");
  assert.equal(parsed.mode, "Phrygian");
});

test("findBibleBookByIdOrSlug handles prefixes, names, and slugs", () => {
  assert.equal(findBibleBookByIdOrSlug("ot_psalms")?.name, "Psalms");
  assert.equal(findBibleBookByIdOrSlug("1 samuel")?.name, "1 Samuel");
  assert.equal(findBibleBookByIdOrSlug("nt_philippians")?.chapterCount, 4);
  assert.equal(findBibleBookByIdOrSlug("nonexistent"), null);
});

test("Unified repertoire separates classic plays from OT and NT", () => {
  const grouped = buildGroupedRepertoire(SCENARIO_PRESETS, []);
  assert.equal(grouped.classicPlays.length, 4);
  assert.equal(grouped.oldTestament.length, 39);
  assert.equal(grouped.newTestament.length, 27);
});

test("Every dramatic voice exposes explicit gender and register in formatted label", () => {
  assert.ok(DRAMATIC_VOICE_CAST.some((v) => v.gender === "male"));
  assert.ok(DRAMATIC_VOICE_CAST.some((v) => v.gender === "female"));
  for (const voice of DRAMATIC_VOICE_CAST) {
    const label = formatDramaticVoiceOptionLabel(voice);
    assert.match(label, /Male|Female/);
    assert.match(label, /Soprano|Mezzo-Soprano|Alto|Tenor|Baritone|Bass/);
  }
});

test("Complete public-domain KJV Bible (66 books, 1,189 chapters, 31,102 verses) is stored locally with zero empty verses", () => {
  const kjvDir = path.join(process.cwd(), "public", "data", "kjv");
  const manifestPath = path.join(kjvDir, "manifest.json");
  assert.ok(fs.existsSync(manifestPath), "Missing public/data/kjv/manifest.json");

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as KjvManifest;
  assert.equal(manifest.bookCount, TOTAL_KJV_BOOKS);
  assert.equal(manifest.chapterCount, TOTAL_KJV_CHAPTERS);
  assert.equal(manifest.verseCount, TOTAL_KJV_VERSES);
  assert.equal(manifest.oldTestamentVerses, TOTAL_KJV_OT_VERSES);
  assert.equal(manifest.newTestamentVerses, TOTAL_KJV_NT_VERSES);

  let verifiedChapters = 0;
  let verifiedVerses = 0;

  for (const meta of BIBLE_BOOKS_META) {
    const bookPath = path.join(kjvDir, `${meta.slug}.json`);
    assert.ok(fs.existsSync(bookPath), `Missing stored KJV file for ${meta.name}: ${bookPath}`);
    const book = JSON.parse(fs.readFileSync(bookPath, "utf8")) as KjvStoredBook;
    assert.equal(book.slug, meta.slug);
    assert.equal(book.chapterCount, meta.chapterCount);
    assert.equal(book.chapters.length, meta.chapterCount);
    assert.equal(book.verseCount, meta.verseCount);

    let bookVerseTotal = 0;
    for (const ch of book.chapters) {
      verifiedChapters++;
      assert.ok(ch.length > 0, `Empty chapter found in ${meta.name}`);
      for (const verseText of ch) {
        assert.ok(typeof verseText === "string" && verseText.trim().length > 0);
        assert.equal(
          verseText.includes("Now it came to pass in the days of antiquity"),
          false
        );
        bookVerseTotal++;
        verifiedVerses++;
      }
    }
    assert.equal(bookVerseTotal, meta.verseCount, `Verse count mismatch in ${meta.name}`);
  }

  assert.equal(verifiedChapters, TOTAL_KJV_CHAPTERS);
  assert.equal(verifiedVerses, TOTAL_KJV_VERSES);
});

test("Full Psalm 119 (176 verses) and Philippians full-book text export do not truncate", () => {
  const kjvDir = path.join(process.cwd(), "public", "data", "kjv");
  const psalms = JSON.parse(fs.readFileSync(path.join(kjvDir, "psalms.json"), "utf8")) as KjvStoredBook;
  const psalmsMeta = findBibleBookByIdOrSlug("psalms");
  assert.ok(psalmsMeta);
  const psalm119 = psalms.chapters[118];
  assert.equal(psalm119.length, 176);

  const play = buildPlayFromKjvPassage({
    book: psalmsMeta,
    chapter: 119,
    verses: psalm119.map((text, idx) => ({ verse: idx + 1, text })),
  });
  assert.equal(play.scenes[0].dialogueLines.length, 176);

  const phil = JSON.parse(
    fs.readFileSync(path.join(kjvDir, "philippians.json"), "utf8")
  ) as KjvStoredBook;
  const fullText = formatFullBookAsText(phil);
  assert.match(fullText, /PHILIPPIANS — CHAPTER 1/);
  assert.match(fullText, /PHILIPPIANS — CHAPTER 4/);
  assert.match(fullText, /Let this mind be in you, which was also in Christ Jesus/);
  assert.match(fullText, /I can do all things through Christ which strengtheneth me/);
});
