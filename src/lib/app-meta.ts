/**
 * Central application metadata: release version and support contact.
 * Kept synchronized with package.json.
 */

export const APP_NAME = "MPN Conservatory";
export const APP_BRAND = "Eigenia";
export const APP_VERSION = "3.7.0";

export const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "jim@eigenia.nl";

export function buildSupportMailtoHref(contextNote?: string): string {
  const subject = `${APP_NAME} Support (v${APP_VERSION})`;
  const bodyLines = [
    `Hello ${APP_BRAND} Support,`,
    "",
    contextNote ? `Context: ${contextNote}` : "How can we help:",
    "",
    `Application: ${APP_NAME} v${APP_VERSION}`,
  ];
  return `mailto:${encodeURIComponent(SUPPORT_EMAIL)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
}
