import crypto from "node:crypto";
import firebaseConfig from "../../../firebase-applet-config.json";
import { isAdminEmail } from "../saas-plans";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

export interface VerifiedFirebaseIdentity {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

interface CertCacheEntry {
  certs: Record<string, string>;
  expiresAtMs: number;
}

let certCache: CertCacheEntry | null = null;

function base64UrlDecodeToBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + padding, "base64");
}

function parseMaxAgeMs(cacheControlHeader: string | null): number {
  if (!cacheControlHeader) return 3600_000;
  const match = cacheControlHeader.match(/max-age=(\d+)/i);
  if (!match) return 3600_000;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds < 60) return 300_000;
  return seconds * 1000;
}

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache && certCache.expiresAtMs > now) {
    return certCache.certs;
  }

  const res = await fetch(GOOGLE_CERTS_URL, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Unable to fetch Firebase public signing certificates (HTTP ${res.status}).`);
  }
  const certs = (await res.json()) as Record<string, string>;
  const maxAgeMs = parseMaxAgeMs(res.headers.get("cache-control"));
  certCache = {
    certs,
    expiresAtMs: now + maxAgeMs,
  };
  return certs;
}

/**
 * Cryptographically verifies a Firebase Auth ID Token (RS256) against Google's
 * public X.509 signing certificates without requiring `firebase-admin` IAM roles.
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseIdentity> {
  if (!idToken || typeof idToken !== "string") {
    throw new Error("Missing Firebase ID token.");
  }

  const parts = idToken.trim().split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed Firebase ID token.");
  }

  const [headerB64, payloadB64, signatureB64] = parts;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  try {
    header = JSON.parse(base64UrlDecodeToBuffer(headerB64).toString("utf8"));
    payload = JSON.parse(base64UrlDecodeToBuffer(payloadB64).toString("utf8"));
  } catch {
    throw new Error("Unable to decode Firebase ID token.");
  }

  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported Firebase token signing algorithm.");
  }

  const projectId = firebaseConfig.projectId;
  const expectedIssuer = `https://securetoken.google.com/${projectId}`;

  if (payload.aud !== projectId) {
    throw new Error("Firebase token audience mismatch.");
  }
  if (payload.iss !== expectedIssuer) {
    throw new Error("Firebase token issuer mismatch.");
  }
  if (!payload.sub || typeof payload.sub !== "string" || payload.sub.length > 128) {
    throw new Error("Firebase token missing valid subject.");
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= nowSec - 30) {
    throw new Error("Firebase session token has expired. Please refresh or sign in again.");
  }
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) {
    throw new Error("Firebase token issued-at timestamp is invalid.");
  }

  let certs = await getGooglePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await getGooglePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error("Unknown Firebase signing key ID.");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const signatureBuf = base64UrlDecodeToBuffer(signatureB64);
  const valid = verifier.verify(pem, signatureBuf);
  if (!valid) {
    throw new Error("Invalid Firebase token signature.");
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const emailVerified = Boolean(payload.email_verified);

  return {
    uid: payload.sub,
    email,
    emailVerified,
    isAdmin: emailVerified && isAdminEmail(email),
  };
}
