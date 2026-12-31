import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_RECENT_ITEMS,
  isValidInternalHref,
  normalizeLastWork,
  normalizeRecentItems,
  pushRecentItemPure,
  shouldShowResumeRibbon,
} from "./workspace-resume";

test("isValidInternalHref accepts internal paths and rejects external or protocol-relative URLs", () => {
  assert.equal(isValidInternalHref("/studio"), true);
  assert.equal(isValidInternalHref("/epochs?tab=compare&book=psalms"), true);
  assert.equal(isValidInternalHref("https://evil.example"), false);
  assert.equal(isValidInternalHref("//evil.example/foo"), false);
  assert.equal(isValidInternalHref("javascript:alert(1)"), false);
});

test("normalizeLastWork validates fields and trims long strings", () => {
  const ok = normalizeLastWork({
    kind: "academy",
    title: "  Psalms — Chapter 23  ",
    subtitle: "Dorian · Early Christian",
    href: "/epochs?tab=compare&book=psalms&chapter=23",
    updatedAt: 123456,
  });
  assert.ok(ok);
  assert.equal(ok.title, "Psalms — Chapter 23");
  assert.equal(ok.kind, "academy");
  assert.equal(
    normalizeLastWork({ kind: "academy", title: "X", href: "https://bad" }),
    null
  );
  assert.equal(normalizeLastWork(null), null);
});

test("pushRecentItemPure deduplicates, keeps newest first, and caps at MAX_RECENT_ITEMS", () => {
  let list = pushRecentItemPure([], {
    id: "bible:psalms:1",
    kind: "bible",
    title: "Psalms 1",
    href: "/epochs?tab=compare&book=psalms&chapter=1",
    openedAt: 1,
  });
  for (let i = 2; i <= 8; i++) {
    list = pushRecentItemPure(list, {
      id: `bible:psalms:${i}`,
      kind: "bible",
      title: `Psalms ${i}`,
      href: `/epochs?tab=compare&book=psalms&chapter=${i}`,
      openedAt: i,
    });
  }
  assert.equal(list.length, MAX_RECENT_ITEMS);
  assert.equal(list[0].id, "bible:psalms:8");
  // Re-opening an older item moves it to the front without duplicating
  list = pushRecentItemPure(list, {
    id: "bible:psalms:4",
    kind: "bible",
    title: "Psalms 4",
    href: "/epochs?tab=compare&book=psalms&chapter=4",
    openedAt: 99,
  });
  assert.equal(list.length, MAX_RECENT_ITEMS);
  assert.equal(list[0].id, "bible:psalms:4");
  assert.equal(list.filter((x) => x.id === "bible:psalms:4").length, 1);
});

test("normalizeRecentItems strips invalid and duplicate entries", () => {
  const cleaned = normalizeRecentItems([
    { id: "a", kind: "script", title: "Hamlet", href: "/studio", openedAt: 10 },
    { id: "a", kind: "script", title: "Hamlet Dup", href: "/studio", openedAt: 20 },
    { id: "b", kind: "preset", title: "Bad", href: "//evil.com", openedAt: 30 },
  ]);
  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].title, "Hamlet");
});

test("shouldShowResumeRibbon hides when already on the matching workspace route", () => {
  const entry = normalizeLastWork({
    kind: "academy",
    title: "Philippians 2",
    href: "/epochs?tab=compare&book=philippians&chapter=2",
    updatedAt: 100,
  });
  assert.equal(shouldShowResumeRibbon(entry, "/epochs"), false);
  assert.equal(shouldShowResumeRibbon(entry, "/studio"), true);
  assert.equal(shouldShowResumeRibbon(entry, "/scripts"), true);
  assert.equal(shouldShowResumeRibbon(null, "/studio"), false);
});
