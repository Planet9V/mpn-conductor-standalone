import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  makeDefaultWorkspaceSessionId,
  sanitizePsychometricsForFirestore,
  serializeActorsForFirestore,
} from "../../src/lib/firestore-service";

const RULES_PATH = resolve(process.cwd(), "firestore.rules");
const BLUEPRINT_PATH = resolve(process.cwd(), "firebase-blueprint.json");

describe("Firestore Security Rules & Blueprint Synchronicity", () => {
  const rules = readFileSync(RULES_PATH, "utf8");
  const blueprint = JSON.parse(readFileSync(BLUEPRINT_PATH, "utf8"));

  it("enforces Pillar 0 global default-deny safety net", () => {
    expect(rules).toContain("match /{document=**}");
    expect(rules).toContain("allow read, write: if false;");
  });

  it("isolates /users/{userId} PII with strict owner get and zero allow list", () => {
    const usersBlockMatch = rules.match(/match \/users\/\{userId\}\s*\{[\s\S]*?\n\s{4}\}/);
    expect(usersBlockMatch).not.toBeNull();
    const usersBlock = usersBlockMatch![0];
    expect(usersBlock).toContain("allow get: if isSignedIn() && isValidId(userId) && userId == request.auth.uid;");
    expect(usersBlock).not.toContain("allow list");
    expect(usersBlock).toContain("isVerifiedUser()");
    expect(usersBlock).toContain("incoming().createdAt == existing().createdAt");
    expect(rules).toContain("data.email == '' || data.email == request.auth.token.email");
  });

  it("enforces owner isolation, verified writes, and immutable keys on /studioSessions/{sessionId}", () => {
    const sessionsBlockMatch = rules.match(
      /match \/studioSessions\/\{sessionId\}\s*\{[\s\S]*?\n\s{4}\}/
    );
    expect(sessionsBlockMatch).not.toBeNull();
    const block = sessionsBlockMatch![0];
    expect(block).toContain("sessionId == 'workspace_' + request.auth.uid");
    expect(block).toContain("resource != null && existing().ownerId == request.auth.uid");
    expect(block).toContain("allow list: if isSignedIn() && resource.data.ownerId == request.auth.uid;");
    expect(block).toContain("isVerifiedUser()");
    expect(block).toContain("isValidStudioSession(incoming())");
    expect(block).toContain("incoming().ownerId == existing().ownerId");
    expect(block).toContain("incoming().createdAt == existing().createdAt");
    expect(block).toContain("incoming().updatedAt == request.time");
    expect(block).toContain("affectedKeys().hasOnly");
  });

  it("synchronizes every collection declared in firebase-blueprint.json with firestore.rules", () => {
    const collections = Object.keys(blueprint.firestore);
    expect(collections).toEqual(
      expect.arrayContaining([
        "/users/{userId}",
        "/studioSessions/{sessionId}",
        "/scripts/{scriptId}",
        "/programs/{programId}",
        "/voiceAnalyses/{analysisId}",
        "/roadmapProgress/{userId}",
        "/renderedAudio/{assetId}",
        "/renderedAudio/{assetId}/chunks/{chunkId}",
        "/quickStartScores/{scoreId}",
        "/profileFiles/{fileId}",
        "/profileFiles/{fileId}/chunks/{chunkId}",
        "/adminEmailConfig/{configId}",
        "/adminEmailLogs/{logId}",
        "/adminApiKeys/{keyId}",
        "/siteAnalytics/{dateKey}",
      ])
    );
    for (const path of collections) {
      expect(rules).toContain(`match ${path}`);
    }
  });

  it("protects /renderedAudio, binary chunks, and /quickStartScores with owner isolation and admin-only hero/quick-start publishing", () => {
    const audioBlockMatch = rules.match(
      /match \/renderedAudio\/\{assetId\}\s*\{[\s\S]*?\n\s{4}\}/
    );
    expect(audioBlockMatch).not.toBeNull();
    const audioBlock = audioBlockMatch![0];
    expect(audioBlock).toContain("isValidRenderedAudioAsset(incoming())");
    expect(audioBlock).toContain("incoming().isPublicHero == false || isAdmin()");
    expect(audioBlock).toContain("incoming().isSharedQuickStart == false || isAdmin()");
    expect(audioBlock).toContain("existing().ownerId == request.auth.uid");
    expect(audioBlock).toContain("(isSignedIn() && resource.data.isSharedQuickStart == true)");

    const chunksBlockMatch = rules.match(
      /match \/renderedAudio\/\{assetId\}\/chunks\/\{chunkId\}\s*\{[\s\S]*?\n\s{4}\}/
    );
    expect(chunksBlockMatch).not.toBeNull();
    const chunksBlock = chunksBlockMatch![0];
    expect(chunksBlock).toContain("isValidRenderedAudioChunk(incoming())");
    expect(chunksBlock).toContain("isPublicHero == true");
    expect(chunksBlock).toContain("isSharedQuickStart == true");
    expect(rules).toContain("data.payload is bytes && data.payload.size() >= 1 && data.payload.size() <= 524288");

    const quickStartMatch = rules.match(
      /match \/quickStartScores\/\{scoreId\}\s*\{[\s\S]*?\n\s{4}\}/
    );
    expect(quickStartMatch).not.toBeNull();
    const quickStartBlock = quickStartMatch![0];
    expect(quickStartBlock).toContain("isValidQuickStartScore(incoming())");
    expect(quickStartBlock).toContain("isSignedIn() && resource.data.isSharedQuickStart == true");
    expect(quickStartBlock).toContain("isAdmin()");
  });

  it("protects /profileFiles large file vault and Firebase storage.rules with owner isolation and MIME allowlists", () => {
    const filesBlockMatch = rules.match(
      /match \/profileFiles\/\{fileId\}\s*\{[\s\S]*?\n\s{4}\}/
    );
    expect(filesBlockMatch).not.toBeNull();
    const filesBlock = filesBlockMatch![0];
    expect(filesBlock).toContain("isValidProfileFile(incoming())");
    expect(filesBlock).toContain("existing().ownerId == request.auth.uid");
    expect(filesBlock).toContain("resource.data.ownerId == request.auth.uid");

    const fileChunksMatch = rules.match(
      /match \/profileFiles\/\{fileId\}\/chunks\/\{chunkId\}\s*\{[\s\S]*?\n\s{4}\}/
    );
    expect(fileChunksMatch).not.toBeNull();
    const fileChunksBlock = fileChunksMatch![0];
    expect(fileChunksBlock).toContain("isValidProfileFileChunk(incoming())");
    expect(fileChunksBlock).toContain("get(/databases/$(database)/documents/profileFiles/$(fileId)).data.ownerId == request.auth.uid");

    const storageRules = readFileSync(resolve(process.cwd(), "storage.rules"), "utf8");
    expect(storageRules).toContain("allow read, write: if false;");
    expect(storageRules).toContain("match /users/{userId}/vault/{fileId}/{fileName}");
    expect(storageRules).toContain("request.resource.size <= 524288000");
    expect(storageRules).toContain("isAllowedVaultContentType(request.resource.contentType)");
  });

  it("restricts admin email config, immutable email logs, hashed API keys, and site analytics strictly to verified admin", () => {
    const emailCfgBlock = rules.match(
      /match \/adminEmailConfig\/\{configId\}\s*\{[\s\S]*?\n\s{4}\}/
    )?.[0];
    expect(emailCfgBlock).toBeDefined();
    expect(emailCfgBlock).toContain("isAdmin()");
    expect(emailCfgBlock).toContain("isValidAdminEmailConfig(incoming())");

    const emailLogsBlock = rules.match(
      /match \/adminEmailLogs\/\{logId\}\s*\{[\s\S]*?\n\s{4}\}/
    )?.[0];
    expect(emailLogsBlock).toBeDefined();
    expect(emailLogsBlock).toContain("isAdmin()");
    expect(emailLogsBlock).toContain("allow update: if false;");
    expect(emailLogsBlock).toContain("isValidAdminEmailLog(incoming())");

    const apiKeysBlock = rules.match(
      /match \/adminApiKeys\/\{keyId\}\s*\{[\s\S]*?\n\s{4}\}/
    )?.[0];
    expect(apiKeysBlock).toBeDefined();
    expect(apiKeysBlock).toContain("isAdmin()");
    expect(apiKeysBlock).toContain("incoming().keyHash == existing().keyHash");
    expect(apiKeysBlock).toContain("incoming().keyPrefix == existing().keyPrefix");
    expect(rules).toContain("data.keyHash.matches('^[a-f0-9]{64}$')");

    const analyticsBlock = rules.match(
      /match \/siteAnalytics\/\{dateKey\}\s*\{[\s\S]*?\n\s{4}\}/
    )?.[0];
    expect(analyticsBlock).toBeDefined();
    expect(analyticsBlock).toContain("isAdmin()");
    expect(analyticsBlock).toContain("isValidSiteAnalyticsDay(incoming())");
  });

  it("enforces volumetric payload caps synchronized with firebase-blueprint.json", () => {
    const sessionProps = blueprint.entities.StudioSession.properties;
    expect(rules).toContain(`data.sessionName.size() <= ${sessionProps.sessionName.maxLength}`);
    expect(rules).toContain(`data.scriptText.size() <= ${sessionProps.scriptText.maxLength}`);
    expect(rules).toContain(`data.title.size() <= ${sessionProps.title.maxLength}`);
    expect(rules).toContain("data.actors.size() <= 16");
    expect(rules).toContain("data.scenes.size() <= 40");
    expect(rules).toContain("data.perturbations.size() <= 40");
    expect(rules).toContain("data.takes.size() <= 20");
  });

  it("produces deterministic valid workspace session IDs and sanitizes out-of-range payloads", () => {
    const id = makeDefaultWorkspaceSessionId("uid-abc_123!@#");
    expect(id).toMatch(/^[a-zA-Z0-9_-]{1,128}$/);
    expect(id).toBe("workspace_uid-abc_123");

    const sanitized = sanitizePsychometricsForFirestore({
      trauma: 99,
      entropy: -5,
      stability: Number.NaN,
      rsi: { real: 4, symbolic: -1, imaginary: 0.5 },
      disc: { D: 2, I: -2, S: 0.4, C: 0.8 },
    });
    expect(sanitized.trauma).toBe(1);
    expect(sanitized.entropy).toBe(0);
    expect(sanitized.stability).toBe(0.55);
    expect(sanitized.rsi.real).toBe(1);
    expect(sanitized.rsi.symbolic).toBe(0);

    const manyActors = Array.from({ length: 24 }, (_, idx) => ({
      id: `a-${idx}`,
      name: `Actor ${idx}`,
      role: "Role",
      disc: { D: 3, I: -1, S: 0.5, C: 0.5 },
      instrumentId: "violin" as const,
    }));
    const serialized = serializeActorsForFirestore(manyActors);
    expect(serialized).toHaveLength(16);
    expect(serialized[0].disc.D).toBe(1);
    expect(serialized[0].disc.I).toBe(0);
  });
});
