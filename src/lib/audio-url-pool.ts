/**
 * Reference-counted ObjectURL pool for rendered audio data URLs.
 *
 * Keeps multi-megabyte Base64 data URIs out of <audio src="..."> DOM attributes
 * by decoding them once into Blob-backed ObjectURLs and revoking automatically
 * when no active consumer holds a reference.
 */

interface PoolEntry {
  objectUrl: string;
  refCount: number;
}

const pool = new Map<string, PoolEntry>();

export function dataUrlToBlob(dataUrl: string): Blob | null {
  const commaIdx = dataUrl.indexOf(",");
  if (commaIdx < 0) return null;
  const header = dataUrl.slice(0, commaIdx);
  const base64 = dataUrl.slice(commaIdx + 1);
  const mimeMatch = header.match(/^data:([^;]+);base64$/i);
  if (!mimeMatch) return null;

  const mimeType = mimeMatch[1] || "audio/mpeg";
  try {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType });
  } catch {
    return null;
  }
}

export function acquireManagedAudioUrl(
  source: string | null | undefined
): string | undefined {
  if (!source) return undefined;
  if (!source.startsWith("data:")) {
    return source;
  }
  if (
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return source;
  }

  const existing = pool.get(source);
  if (existing) {
    existing.refCount += 1;
    return existing.objectUrl;
  }

  const blob = dataUrlToBlob(source);
  if (!blob) return source;

  const objectUrl = URL.createObjectURL(blob);
  pool.set(source, { objectUrl, refCount: 1 });
  return objectUrl;
}

export function releaseManagedAudioUrl(
  source: string | null | undefined
): void {
  if (!source || !source.startsWith("data:")) return;
  const entry = pool.get(source);
  if (!entry) return;
  entry.refCount -= 1;
  if (entry.refCount <= 0) {
    pool.delete(source);
    if (
      typeof URL !== "undefined" &&
      typeof URL.revokeObjectURL === "function"
    ) {
      URL.revokeObjectURL(entry.objectUrl);
    }
  }
}

export function getManagedAudioPoolSize(): number {
  return pool.size;
}

export function clearManagedAudioPoolForTests(): void {
  for (const entry of pool.values()) {
    if (
      typeof URL !== "undefined" &&
      typeof URL.revokeObjectURL === "function"
    ) {
      URL.revokeObjectURL(entry.objectUrl);
    }
  }
  pool.clear();
}
