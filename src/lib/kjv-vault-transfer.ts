import {
  formatKjvVerseRange,
  type BibleBookMeta,
  type KjvVerse,
} from "./bible-corpus";
import {
  uploadLargeProfileFile,
  type ProfileVaultFile,
  type VaultUploadProgress,
} from "./large-file-storage";

function toTextFile(content: string, fileName: string): File {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  return new File([blob], fileName, { type: "text/plain;charset=utf-8" });
}

export async function copyKjvPassageToVault(args: {
  ownerId: string;
  book: BibleBookMeta;
  chapter: number;
  verses: KjvVerse[];
  verseStart: number;
  verseEnd: number;
  onProgress?: (progress: VaultUploadProgress) => void;
}): Promise<ProfileVaultFile> {
  const formatted = formatKjvVerseRange(
    args.book.name,
    args.chapter,
    args.verses,
    args.verseStart,
    args.verseEnd
  );
  const firstV = formatted.selectedVerses[0]?.verse ?? args.verseStart;
  const lastV = formatted.selectedVerses[formatted.selectedVerses.length - 1]?.verse ?? args.verseEnd;
  const rangeTag = firstV === lastV ? `v${firstV}` : `v${firstV}-${lastV}`;
  const fileName = `kjv_${args.book.slug}_ch${args.chapter}_${rangeTag}.txt`;
  const header = `${formatted.label}\n${args.book.testament} · ${args.book.category} · Suggested Mode: ${args.book.recommendedMode}\n${"=".repeat(60)}\n\n`;
  const file = toTextFile(`${header}${formatted.text}\n`, fileName);

  return uploadLargeProfileFile({
    ownerId: args.ownerId,
    file,
    fileName,
    mimeType: "text/plain",
    category: "play_script",
    playKey: args.book.id,
    sceneId: `ch_${args.chapter}_${rangeTag}`,
    description: `${formatted.label} — copied from built-in King James Version library (${formatted.selectedVerses.length} verses).`,
    deterministicKey: `kjv_${args.book.slug}_ch${args.chapter}_${rangeTag}`,
    onProgress: args.onProgress,
  });
}

export async function copyKjvFullBookToVault(args: {
  ownerId: string;
  book: BibleBookMeta;
  onProgress?: (progress: VaultUploadProgress) => void;
}): Promise<ProfileVaultFile> {
  const res = await fetch(
    `/api/scripture/kjv?book=${encodeURIComponent(args.book.slug)}&format=txt`
  );
  if (!res.ok) {
    throw new Error(`Could not load full text of ${args.book.name} from the built-in KJV library.`);
  }
  const text = await res.text();
  const fileName = `kjv_book_${args.book.slug}_full.txt`;
  const file = toTextFile(text, fileName);

  return uploadLargeProfileFile({
    ownerId: args.ownerId,
    file,
    fileName,
    mimeType: "text/plain",
    category: "play_script",
    playKey: args.book.id,
    sceneId: "full_book",
    description: `Complete Book of ${args.book.name} (KJV) — all ${args.book.chapterCount} chapters, ${args.book.verseCount.toLocaleString()} verses.`,
    deterministicKey: `kjv_book_${args.book.slug}_full`,
    onProgress: args.onProgress,
  });
}

export async function copyKjvBundleToVault(args: {
  ownerId: string;
  scope: "all" | "ot" | "nt";
  onProgress?: (progress: VaultUploadProgress) => void;
}): Promise<ProfileVaultFile> {
  const res = await fetch(`/api/scripture/kjv?download=${args.scope}&format=txt`);
  if (!res.ok) {
    throw new Error("Could not assemble the complete King James Version text bundle.");
  }
  const text = await res.text();

  const meta =
    args.scope === "ot"
      ? {
          fileName: "kjv_old_testament_39_books.txt",
          key: "kjv_old_testament_39_books",
          desc: "Complete Old Testament (KJV) — all 39 books, 929 chapters, 23,145 verses.",
        }
      : args.scope === "nt"
      ? {
          fileName: "kjv_new_testament_27_books.txt",
          key: "kjv_new_testament_27_books",
          desc: "Complete New Testament (KJV) — all 27 books, 260 chapters, 7,957 verses.",
        }
      : {
          fileName: "king_james_version_complete_kjv.txt",
          key: "king_james_version_complete_kjv",
          desc: "Complete Holy Bible (KJV) — all 66 books, 1,189 chapters, 31,102 verses.",
        };

  const file = toTextFile(text, meta.fileName);

  return uploadLargeProfileFile({
    ownerId: args.ownerId,
    file,
    fileName: meta.fileName,
    mimeType: "text/plain",
    category: "play_script",
    playKey: `kjv_${args.scope}`,
    sceneId: "complete_bundle",
    description: meta.desc,
    deterministicKey: meta.key,
    onProgress: args.onProgress,
  });
}
