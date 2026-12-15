# Firestore Security Specification — Musical Psychometric Notation Conservatory

## Phase 0: Data Invariants & Access Matrix

All six Firestore collections enforce Pillar 0 (`match /{document=**} { allow read, write: if false; }`) as a global default-deny safety net. Every collection is strictly owner-isolated by Firebase Auth UID (`request.auth.uid`).

### 1. `/users/{userId}` (`UserProfile` — Private PII)
- **Read (`get`)**: `isSignedIn() && isValidId(userId) && userId == request.auth.uid`
- **List (`list`)**: **EXPLICITLY DENIED** (no `allow list` clause) to prevent member directory enumeration and PII harvesting (`email`, `displayName`, `photoUrl`).
- **Create**: `isVerifiedUser() && isValidId(userId) && userId == request.auth.uid && isValidUserProfile(incoming()) && incoming().createdAt == request.time && incoming().updatedAt == request.time`
- **Update**: `isVerifiedUser() && isValidId(userId) && userId == request.auth.uid && isValidUserProfile(incoming()) && existing().ownerId == request.auth.uid && incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt && incoming().updatedAt == request.time && incoming().diff(existing()).affectedKeys().hasOnly(['displayName', 'email', 'photoUrl', 'uiTheme', 'performanceLanguage', 'lastActiveSessionId', 'updatedAt'])`
- **Delete**: `isVerifiedUser() && isValidId(userId) && userId == request.auth.uid`
- **Field Bounds (Synchronized with `firebase-blueprint.json`)**:
  - `ownerId`: string `1..128`, matches `^[a-zA-Z0-9_\-]+$`, equals `request.auth.uid`
  - `displayName`: string `1..140`
  - `email`: string `0..254`, must be `''` or equal `request.auth.token.email` (anti-spoofing)
  - `photoUrl`: string `0..1000`
  - `uiTheme`: enum `['cupertino', 'obsidian', 'monolith']`
  - `performanceLanguage`: enum `['en', 'nl', 'de', 'fr', 'it', 'es']`
  - `lastActiveSessionId`: string `0..128`
  - `createdAt`, `updatedAt`: server `timestamp`

### 2. `/studioSessions/{sessionId}` (`StudioSession` — Cloud Workspace Continuity)
- **Read (`get`)**: `isSignedIn() && isValidId(sessionId) && existing().ownerId == request.auth.uid`
- **List (`list`)**: `isSignedIn() && resource.data.ownerId == request.auth.uid` (requires client query `where("ownerId", "==", uid)` with bounded `limit(25)`)
- **Create**: `isVerifiedUser() && isValidId(sessionId) && isValidStudioSession(incoming()) && incoming().createdAt == request.time && incoming().updatedAt == request.time`
- **Update**: `isVerifiedUser() && isValidId(sessionId) && isValidStudioSession(incoming()) && existing().ownerId == request.auth.uid && incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt && incoming().updatedAt == request.time && incoming().diff(existing()).affectedKeys().hasOnly([...mutable fields...])`
- **Delete**: `isVerifiedUser() && isValidId(sessionId) && existing().ownerId == request.auth.uid`
- **Field Bounds (Synchronized with `firebase-blueprint.json`)**:
  - `ownerId`: string `1..128`, equals `request.auth.uid`
  - `sessionName`: string `1..160`
  - `isActiveWorkspace`: bool
  - `activeScriptId`: string `0..128`
  - `title`: string `1..200`, `author`: string `1..150`, `theme`: string `0..160`
  - `playIntro`: string `0..4000`, `playSetting`: string `0..2000`
  - `activeSceneIndex`: int/number `0..39`
  - `scriptText`: string `0..60000`
  - `styleId`: string `1..80`, `keyRoot`: string `1..8`, `timeSignature`: string `1..8`
  - `barCount`: number `4..64`
  - `singText`: bool, `vocalStyle`: string `1..40`
  - `performanceLanguage`: enum `['en', 'nl', 'de', 'fr', 'it', 'es']`
  - `calculusAuthority`: number `0..1`
  - `engravingTier`: enum `['concert', 'symbolic', 'full']`
  - `continuityGamma`: number `0.5..0.85`
  - `transitionMode`: enum `['entracte_pause', 'crossfade_attacca', 'pivot_bridge']`
  - `entractePauseSec`: number `0.4..5.0`
  - `normalizeLoudness`: bool
  - `psychometrics`: `isValidPsychometrics(data.psychometrics)`
  - `actors`: list `1..16`, `actors[0] is map`
  - `scenes`: list `1..40`, `scenes[0] is map`
  - `perturbations`: list `0..40`, empty or `perturbations[0] is map`
  - `takes`: list `0..20`, empty or `takes[0] is map`
  - `createdAt`, `updatedAt`: server `timestamp`

### 3. `/scripts/{scriptId}`, `/programs/{programId}`, `/voiceAnalyses/{analysisId}`, `/roadmapProgress/{userId}`
- Retain existing hardened owner-scoped schemas, `isVerifiedUser()` write gates, `request.time` timestamp anchors, strict `hasAll`/`hasOnly`, and `affectedKeys().hasOnly(...)` update whitelists.

---

## The Dirty Dozen — Adversarial Payloads & Expected Rejections

1. **Unauthenticated Read/Write**: Anonymous visitor attempts `get /studioSessions/workspace_alice` or `list /studioSessions` -> **DENIED** (`isSignedIn()` fails).
2. **Cross-Tenant Session Theft**: Authenticated Bob attempts `get` or `update` on Alice's `/studioSessions/workspace_alice` -> **DENIED** (`existing().ownerId == request.auth.uid` fails).
3. **Owner Hijack (Ownership Spoofing)**: Bob attempts `create` on `/studioSessions/s1` with `{ ownerId: "alice" }` -> **DENIED** (`data.ownerId == request.auth.uid` fails).
4. **Shadow Update / Immutable Field Mutation**: Alice attempts `update` on `/studioSessions/s1` altering `createdAt` or `ownerId` -> **DENIED** (`incoming().ownerId == existing().ownerId`, `incoming().createdAt == existing().createdAt`, and `affectedKeys().hasOnly(...)`).
5. **Email Spoofing on Profile**: Alice attempts `create`/`update` on `/users/alice` with `{ email: "admin@conservatory.org" }` -> **DENIED** (`data.email == '' || data.email == request.auth.token.email`).
6. **PII Directory Enumeration**: Authenticated Bob executes `list /users` to scrape emails/names -> **DENIED** (no `allow list` rule on `/users/{userId}`).
7. **Unverified Email Write**: Account with `email_verified: false` attempts `create` on `/studioSessions/s2` -> **DENIED** (`isVerifiedUser()` fails).
8. **Extra / Smuggled Privilege Field**: Alice writes `{ isAdmin: true, role: "superadmin" }` into `/users/alice` or `/studioSessions/s1` -> **DENIED** (`data.keys().hasOnly([...])` rejects unknown keys).
9. **Array / Payload Volumetric Overflow (DoS)**: Alice submits 60 scenes, 25 actors, 100 takes, or a 500KB `scriptText` (or base64 audio blob) -> **DENIED** (`scenes.size() <= 40`, `actors.size() <= 16`, `takes.size() <= 20`, `scriptText.size() <= 60000`).
10. **Out-of-Bounds Value Poisoning**: Alice submits `psychometrics.trauma = 99`, `calculusAuthority = -5`, `continuityGamma = 2.0`, or invalid `engravingTier = "root"` -> **DENIED** (range & enum checks fail).
11. **Backdated / Forged Timestamps**: Alice submits client-fabricated `createdAt` or `updatedAt` in the past/future -> **DENIED** (`incoming().createdAt == request.time && incoming().updatedAt == request.time`).
12. **Path Traversal / Malformed Document ID**: Client attempts write to `/studioSessions/..%2Fadmin` or empty/overlong ID -> **DENIED** (`isValidId(id)` regex `^[a-zA-Z0-9_\-]+$` `1..128`).
