import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth, db } from "./firebase";
import {
  handleFirestoreError,
  OperationType,
  type MemberAccountStatus,
  type MembershipRecord,
  type UsageEventRecord,
} from "./firestore-service";
import {
  ADMIN_EMAIL,
  getCurrentBillingPeriodKey,
  getPlanDefinition,
  type BillingCycle,
  type PlanTier,
} from "./saas-plans";

// ============================================================================
// Admin Domain Types
// ============================================================================

export type AdminEmailProvider =
  | "smtp"
  | "resend"
  | "sendgrid"
  | "firebase_only";

export type AdminEmailLogCategory =
  | "password_reset"
  | "notification"
  | "test"
  | "welcome"
  | "lock_notice"
  | "unlock_notice"
  | "auto_reply";

export type AdminEmailLogProvider =
  | "smtp"
  | "resend"
  | "sendgrid"
  | "firebase_auth"
  | "unconfigured";

export type AdminEmailLogStatus = "sent" | "not_configured" | "failed";

export interface AdminEmailTemplate {
  key: string;
  name: string;
  enabled: boolean;
  subject: string;
  body: string;
}

export interface AdminEmailConfig {
  provider: AdminEmailProvider;
  fromName: string;
  fromEmail: string;
  replyToEmail: string;
  supportEmail: string;
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  autoReplyEnabled: boolean;
  autoReplySubject: string;
  autoReplyBody: string;
  templates: AdminEmailTemplate[];
  updatedBy?: string;
  updatedAtIso?: string;
}

export interface AdminEmailLogRecord {
  id: string;
  recipientEmail: string;
  subject: string;
  category: AdminEmailLogCategory;
  provider: AdminEmailLogProvider;
  status: AdminEmailLogStatus;
  detail: string;
  sentBy: string;
  createdAtIso?: string;
}

export interface AdminApiKeyRecord {
  id: string;
  name: string;
  keyPrefix: string;
  keyHash: string;
  scopes: string[];
  rateLimitPerMin: number;
  status: "active" | "revoked";
  description: string;
  lastUsedAt: string;
  createdBy: string;
  createdAtIso?: string;
  updatedAtIso?: string;
}

export interface SiteAnalyticsDayRecord {
  dateKey: string;
  totalVisits: number;
  uniqueVisitors: number;
  mobileVisits: number;
  tabletVisits: number;
  desktopVisits: number;
  routeCounts: Record<string, number>;
  updatedAtIso?: string;
}

export interface AdminPlatformStats {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  invitedUsers: number;
  waitlistCount: number;
  tierCounts: Record<PlanTier, number>;
  totalCreditsUsedThisMonth: number;
  totalCreditsAllocated: number;
  totalUsageEvents: number;
  recentUsageEvents: UsageEventRecord[];
  totalRenderedAudioCount: number;
  totalRenderedAudioBytes: number;
  totalVaultFileCount: number;
  totalVaultBytes: number;
  totalEmailsSent: number;
  activeApiKeysCount: number;
}

export const API_KEY_SCOPE_OPTIONS = [
  { id: "scripts:read", label: "Scripts (Read)" },
  { id: "scripts:write", label: "Scripts (Write)" },
  { id: "scores:generate", label: "Score Generation" },
  { id: "audio:render", label: "Orchestral & Voice Render" },
  { id: "vault:read", label: "File Vault (Read)" },
  { id: "analytics:read", label: "Analytics (Read)" },
] as const;

export const DEFAULT_ADMIN_EMAIL_CONFIG: AdminEmailConfig = {
  provider: "smtp",
  fromName: "MPN Conservatory",
  fromEmail: ADMIN_EMAIL,
  replyToEmail: ADMIN_EMAIL,
  supportEmail: ADMIN_EMAIL,
  smtpHost: "",
  smtpPort: 465,
  smtpSecure: true,
  smtpUser: "",
  autoReplyEnabled: true,
  autoReplySubject: "We received your message — MPN Conservatory",
  autoReplyBody:
    "Thank you for contacting MPN Conservatory.\n\nOur studio team has received your inquiry and will reply within one business day. For urgent account or seat admission requests, reply directly to this message with your registered email address.\n\nWarm regards,\nMPN Conservatory",
  templates: [
    {
      key: "welcome",
      name: "Welcome & Cohort Admission",
      enabled: true,
      subject: "Welcome to MPN Conservatory — Your Studio Seat Is Ready",
      body: "Hello {{name}},\n\nYour MPN Conservatory studio account ({{email}}) is now active on the {{tier}} plan. Sign in with Google to open your private Studio, Observatory, Voice Lab, and File Vault.\n\nWarm regards,\nMPN Conservatory",
    },
    {
      key: "seat_approved",
      name: "Waitlist Seat Approved",
      enabled: true,
      subject: "Your MPN Conservatory Seat Has Been Approved",
      body: "Hello {{name}},\n\nGood news — your waitlist request has been approved and your account ({{email}}) has been upgraded to {{tier}}. Refresh your Studio tab to begin composing immediately.\n\nWarm regards,\nMPN Conservatory",
    },
    {
      key: "password_reset",
      name: "Password Reset Notice",
      enabled: true,
      subject: "Password Reset Link Sent — MPN Conservatory",
      body: "Hello {{name}},\n\nAn administrator triggered a password reset link for your MPN Conservatory account ({{email}}). Check your inbox for the official Firebase reset email. If you sign in with Google, you can continue using Google Sign-In directly.\n\nWarm regards,\nMPN Conservatory",
    },
    {
      key: "account_locked",
      name: "Account Locked Notice",
      enabled: true,
      subject: "Action Required: Your MPN Conservatory Account Was Locked",
      body: "Hello {{name}},\n\nYour MPN Conservatory account ({{email}}) has been temporarily locked by an administrator.\n\nReason: {{reason}}\n\nPlease reply to this email if you believe this was in error or need assistance restoring access.",
    },
    {
      key: "account_unlocked",
      name: "Account Restored Notice",
      enabled: true,
      subject: "Your MPN Conservatory Account Has Been Restored",
      body: "Hello {{name}},\n\nYour MPN Conservatory account ({{email}}) has been unlocked and full workspace access is restored. You may sign in and resume your sessions at any time.\n\nWarm regards,\nMPN Conservatory",
    },
    {
      key: "quota_warning",
      name: "Monthly AI Credit Advisory",
      enabled: true,
      subject: "MPN Conservatory — Monthly AI Credit Balance Update",
      body: "Hello {{name}},\n\nYour MPN Conservatory account ({{email}}) is approaching its monthly cloud AI credit allowance. Local score engraving, Exact Score WAV playback, and 3D Cinema rendering remain unlimited at 0 credits.\n\nWarm regards,\nMPN Conservatory",
    },
  ],
};

// ============================================================================
// Internal Helpers
// ============================================================================

function tsToIso(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === "string") return val;
  const maybeTs = val as Timestamp;
  if (typeof maybeTs.toDate === "function") {
    return maybeTs.toDate().toISOString();
  }
  return undefined;
}

function makeAdminDocId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeDeterministicInviteId(email: string): string {
  const clean = email.trim().toLowerCase();
  let hash = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    hash ^= clean.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const slug = clean
    .replace(/[^a-z0-9]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 32);
  return `inv_${slug}_${(hash >>> 0).toString(36)}`;
}

export function interpolateEmailTemplate(
  templateText: string,
  vars: Record<string, string>
): string {
  return templateText.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    return vars[key] ?? "";
  });
}

// ============================================================================
// Email Hosting & Templates Config (/adminEmailConfig/primary)
// ============================================================================

export async function getAdminEmailConfig(): Promise<AdminEmailConfig> {
  const path = "adminEmailConfig/primary";
  try {
    const snap = await getDoc(doc(db, "adminEmailConfig", "primary"));
    if (!snap.exists()) {
      return { ...DEFAULT_ADMIN_EMAIL_CONFIG };
    }
    const data = snap.data();
    const provider: AdminEmailProvider =
      data.provider === "smtp" ||
      data.provider === "resend" ||
      data.provider === "sendgrid" ||
      data.provider === "firebase_only"
        ? data.provider
        : DEFAULT_ADMIN_EMAIL_CONFIG.provider;
    const rawTemplates = Array.isArray(data.templates)
      ? (data.templates as Record<string, unknown>[])
      : [];
    const templates: AdminEmailTemplate[] =
      rawTemplates.length > 0
        ? rawTemplates.slice(0, 12).map((t, idx) => ({
            key: String(t.key ?? `tpl_${idx + 1}`).slice(0, 48),
            name: String(t.name ?? `Template ${idx + 1}`).slice(0, 100),
            enabled: t.enabled !== false,
            subject: String(t.subject ?? "").slice(0, 200),
            body: String(t.body ?? "").slice(0, 4000),
          }))
        : DEFAULT_ADMIN_EMAIL_CONFIG.templates;

    return {
      provider,
      fromName: String(data.fromName ?? DEFAULT_ADMIN_EMAIL_CONFIG.fromName),
      fromEmail: String(data.fromEmail ?? DEFAULT_ADMIN_EMAIL_CONFIG.fromEmail),
      replyToEmail: String(
        data.replyToEmail ?? DEFAULT_ADMIN_EMAIL_CONFIG.replyToEmail
      ),
      supportEmail: String(
        data.supportEmail ?? DEFAULT_ADMIN_EMAIL_CONFIG.supportEmail
      ),
      smtpHost: String(data.smtpHost ?? ""),
      smtpPort: Math.max(1, Math.min(65535, Math.round(Number(data.smtpPort ?? 587)))),
      smtpSecure: Boolean(data.smtpSecure),
      smtpUser: String(data.smtpUser ?? ""),
      autoReplyEnabled: Boolean(data.autoReplyEnabled),
      autoReplySubject: String(
        data.autoReplySubject ?? DEFAULT_ADMIN_EMAIL_CONFIG.autoReplySubject
      ),
      autoReplyBody: String(
        data.autoReplyBody ?? DEFAULT_ADMIN_EMAIL_CONFIG.autoReplyBody
      ),
      templates,
      updatedBy: typeof data.updatedBy === "string" ? data.updatedBy : undefined,
      updatedAtIso: tsToIso(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveAdminEmailConfig(
  adminUid: string,
  config: AdminEmailConfig
): Promise<void> {
  const path = "adminEmailConfig/primary";
  const ref = doc(db, "adminEmailConfig", "primary");
  const cleanTemplates = (config.templates || []).slice(0, 12).map((t, idx) => ({
    key: (t.key || `tpl_${idx + 1}`).trim().slice(0, 48),
    name: (t.name || `Template ${idx + 1}`).trim().slice(0, 100),
    enabled: Boolean(t.enabled),
    subject: (t.subject || "").trim().slice(0, 200),
    body: (t.body || "").trim().slice(0, 4000),
  }));

  const payload = {
    provider: config.provider,
    fromName: (config.fromName || "MPN Conservatory").trim().slice(0, 120),
    fromEmail: (config.fromEmail || "").trim().toLowerCase().slice(0, 254),
    replyToEmail: (config.replyToEmail || "").trim().toLowerCase().slice(0, 254),
    supportEmail: (config.supportEmail || "").trim().toLowerCase().slice(0, 254),
    smtpHost: (config.smtpHost || "").trim().slice(0, 200),
    smtpPort: Math.max(1, Math.min(65535, Math.round(Number(config.smtpPort) || 587))),
    smtpSecure: Boolean(config.smtpSecure),
    smtpUser: (config.smtpUser || "").trim().slice(0, 200),
    autoReplyEnabled: Boolean(config.autoReplyEnabled),
    autoReplySubject: (config.autoReplySubject || "").trim().slice(0, 200),
    autoReplyBody: (config.autoReplyBody || "").trim().slice(0, 4000),
    templates: cleanTemplates,
    updatedBy: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Sent Email & Notification Audit Log (/adminEmailLogs/{logId})
// ============================================================================

export async function listAdminEmailLogs(
  max = 50
): Promise<AdminEmailLogRecord[]> {
  const path = "adminEmailLogs";
  try {
    const q = query(
      collection(db, path),
      orderBy("createdAt", "desc"),
      limit(Math.max(1, Math.min(100, max)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        recipientEmail: String(data.recipientEmail ?? ""),
        subject: String(data.subject ?? ""),
        category: (data.category as AdminEmailLogCategory) ?? "notification",
        provider: (data.provider as AdminEmailLogProvider) ?? "unconfigured",
        status: (data.status as AdminEmailLogStatus) ?? "not_configured",
        detail: String(data.detail ?? ""),
        sentBy: String(data.sentBy ?? ""),
        createdAtIso: tsToIso(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function logAdminEmailEvent(
  adminUid: string,
  entry: {
    recipientEmail: string;
    subject: string;
    category: AdminEmailLogCategory;
    provider: AdminEmailLogProvider;
    status: AdminEmailLogStatus;
    detail: string;
  }
): Promise<string> {
  const docId = makeAdminDocId("eml");
  const path = `adminEmailLogs/${docId}`;
  try {
    await setDoc(doc(db, "adminEmailLogs", docId), {
      recipientEmail: entry.recipientEmail.trim().toLowerCase().slice(0, 254),
      subject: (entry.subject || "Conservatory Notice").trim().slice(0, 200),
      category: entry.category,
      provider: entry.provider,
      status: entry.status,
      detail: (entry.detail || "").trim().slice(0, 500),
      sentBy: adminUid,
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ============================================================================
// Issued Platform API Keys (/adminApiKeys/{keyId})
// ============================================================================

export async function listAdminApiKeys(): Promise<AdminApiKeyRecord[]> {
  const path = "adminApiKeys";
  try {
    const q = query(
      collection(db, path),
      orderBy("createdAt", "desc"),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name ?? "API Key"),
        keyPrefix: String(data.keyPrefix ?? "mpn_live_"),
        keyHash: String(data.keyHash ?? ""),
        scopes: Array.isArray(data.scopes)
          ? data.scopes.filter((s): s is string => typeof s === "string")
          : [],
        rateLimitPerMin: Math.max(
          1,
          Math.round(Number(data.rateLimitPerMin ?? 60))
        ),
        status: data.status === "revoked" ? "revoked" : "active",
        description: String(data.description ?? ""),
        lastUsedAt: String(data.lastUsedAt ?? ""),
        createdBy: String(data.createdBy ?? ""),
        createdAtIso: tsToIso(data.createdAt),
        updatedAtIso: tsToIso(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAdminApiKeyRecord(
  adminUid: string,
  input: {
    name: string;
    keyPrefix: string;
    keyHash: string;
    scopes: string[];
    rateLimitPerMin: number;
    description: string;
  }
): Promise<string> {
  const docId = makeAdminDocId("key");
  const path = `adminApiKeys/${docId}`;
  const cleanScopes = Array.from(
    new Set(
      (input.scopes || [])
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 64)
    )
  ).slice(0, 10);
  if (cleanScopes.length === 0) {
    cleanScopes.push("scripts:read");
  }

  try {
    await setDoc(doc(db, "adminApiKeys", docId), {
      name: (input.name || "Conservatory API Key").trim().slice(0, 120),
      keyPrefix: input.keyPrefix.trim().slice(0, 32),
      keyHash: input.keyHash.trim().toLowerCase(),
      scopes: cleanScopes,
      rateLimitPerMin: Math.max(
        1,
        Math.min(10_000, Math.round(Number(input.rateLimitPerMin) || 60))
      ),
      status: "active",
      description: (input.description || "").trim().slice(0, 300),
      lastUsedAt: "",
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function setAdminApiKeyStatus(
  keyId: string,
  status: "active" | "revoked"
): Promise<void> {
  const path = `adminApiKeys/${keyId}`;
  try {
    await updateDoc(doc(db, "adminApiKeys", keyId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminApiKey(keyId: string): Promise<void> {
  const path = `adminApiKeys/${keyId}`;
  try {
    await deleteDoc(doc(db, "adminApiKeys", keyId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Site Visit Analytics Snapshots (/siteAnalytics/{dateKey})
// ============================================================================

export async function listSiteAnalyticsDays(
  max = 30
): Promise<SiteAnalyticsDayRecord[]> {
  const path = "siteAnalytics";
  try {
    const q = query(
      collection(db, path),
      orderBy("dateKey", "desc"),
      limit(Math.max(1, Math.min(60, max)))
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        dateKey: String(data.dateKey ?? d.id),
        totalVisits: Math.max(0, Math.round(Number(data.totalVisits ?? 0))),
        uniqueVisitors: Math.max(0, Math.round(Number(data.uniqueVisitors ?? 0))),
        mobileVisits: Math.max(0, Math.round(Number(data.mobileVisits ?? 0))),
        tabletVisits: Math.max(0, Math.round(Number(data.tabletVisits ?? 0))),
        desktopVisits: Math.max(0, Math.round(Number(data.desktopVisits ?? 0))),
        routeCounts:
          data.routeCounts && typeof data.routeCounts === "object"
            ? (data.routeCounts as Record<string, number>)
            : {},
        updatedAtIso: tsToIso(data.updatedAt),
      };
    });
  } catch {
    return [];
  }
}

export async function syncSiteAnalyticsDayToFirestore(day: {
  dateKey: string;
  totalVisits: number;
  uniqueVisitors: number;
  mobileVisits: number;
  tabletVisits: number;
  desktopVisits: number;
  routeCounts: Record<string, number>;
}): Promise<void> {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(day.dateKey)) return;
  try {
    await setDoc(doc(db, "siteAnalytics", day.dateKey), {
      dateKey: day.dateKey,
      totalVisits: Math.max(0, Math.round(day.totalVisits)),
      uniqueVisitors: Math.max(0, Math.round(day.uniqueVisitors)),
      mobileVisits: Math.max(0, Math.round(day.mobileVisits)),
      tabletVisits: Math.max(0, Math.round(day.tabletVisits)),
      desktopVisits: Math.max(0, Math.round(day.desktopVisits)),
      routeCounts: day.routeCounts || {},
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("[Admin] Could not archive daily analytics snapshot:", err);
  }
}

// ============================================================================
// Admin User Lifecycle Operations (Add, Lock/Unlock, Password Reset, Remove)
// ============================================================================

export async function adminAddOrInviteMember(input: {
  email: string;
  displayName: string;
  tier: PlanTier;
  bonusCredits?: number;
  status?: MemberAccountStatus;
}): Promise<string> {
  const email = input.email.trim().toLowerCase().slice(0, 254);
  if (!email || !email.includes("@")) {
    throw new Error("A valid email address is required.");
  }
  const docId = makeDeterministicInviteId(email);
  const path = `memberships/${docId}`;
  const planDef = getPlanDefinition(input.tier);
  const billingCycle: BillingCycle =
    input.tier === "creator" ||
    input.tier === "pro" ||
    input.tier === "ensemble"
      ? "monthly"
      : "none";

  try {
    await setDoc(doc(db, "memberships", docId), {
      ownerId: docId,
      email,
      displayName: (input.displayName || email.split("@")[0] || "Composer")
        .trim()
        .slice(0, 140),
      tier: input.tier,
      billingCycle,
      founderSeatNumber: 0,
      monthlyCreditLimit: planDef.monthlyCredits,
      creditsUsedThisMonth: 0,
      bonusCredits: Math.max(
        0,
        Math.min(1_000_000, Math.round(Number(input.bonusCredits ?? 0)))
      ),
      billingPeriodKey: getCurrentBillingPeriodKey(),
      accountStatus: input.status ?? "invited",
      lockedReason: "",
      lastPasswordResetAt: "",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminSetMemberLockStatus(
  targetUid: string,
  locked: boolean,
  reason = ""
): Promise<void> {
  const path = `memberships/${targetUid}`;
  try {
    await updateDoc(doc(db, "memberships", targetUid), {
      accountStatus: locked ? "locked" : "active",
      lockedReason: locked ? reason.trim().slice(0, 300) : "",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminTriggerFirebasePasswordReset(
  targetUid: string,
  targetEmail: string,
  adminUid: string
): Promise<{ ok: boolean; detail: string }> {
  const cleanEmail = targetEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@")) {
    throw new Error("Member has no valid email address on file.");
  }

  let detail = "";
  let status: AdminEmailLogStatus = "sent";

  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    detail =
      "Firebase Auth password reset email dispatched directly to the user's inbox.";
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : "";
    status = "failed";
    detail =
      code === "auth/user-not-found"
        ? "No email/password Firebase account exists for this address (user may sign in via Google OAuth only)."
        : err instanceof Error
        ? err.message
        : "Firebase Auth could not dispatch password reset email.";
  }

  // Record timestamp on membership doc when reset succeeded
  if (status === "sent") {
    try {
      await updateDoc(doc(db, "memberships", targetUid), {
        lastPasswordResetAt: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal metadata timestamp update
    }
  }

  await logAdminEmailEvent(adminUid, {
    recipientEmail: cleanEmail,
    subject: "Password Reset Link — MPN Conservatory",
    category: "password_reset",
    provider: "firebase_auth",
    status,
    detail,
  }).catch(() => {});

  return { ok: status === "sent", detail };
}

export async function adminRemoveMember(
  targetUid: string,
  targetEmail: string
): Promise<void> {
  if (targetEmail.trim().toLowerCase() === ADMIN_EMAIL) {
    throw new Error("The primary administrator account cannot be removed.");
  }
  const path = `memberships/${targetUid}`;
  try {
    await deleteDoc(doc(db, "memberships", targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Platform-Wide Admin Statistics Aggregator
// ============================================================================

export async function loadAdminPlatformStats(
  members: MembershipRecord[],
  waitlistCount: number,
  emailLogsCount: number,
  apiKeys: AdminApiKeyRecord[]
): Promise<AdminPlatformStats> {
  const tierCounts: Record<PlanTier, number> = {
    admin: 0,
    founder: 0,
    creator: 0,
    pro: 0,
    ensemble: 0,
    waitlist: 0,
  };

  let activeUsers = 0;
  let lockedUsers = 0;
  let invitedUsers = 0;
  let totalCreditsUsedThisMonth = 0;
  let totalCreditsAllocated = 0;

  for (const m of members) {
    tierCounts[m.tier] = (tierCounts[m.tier] ?? 0) + 1;
    if (m.accountStatus === "locked") lockedUsers += 1;
    else if (m.accountStatus === "invited") invitedUsers += 1;
    else activeUsers += 1;

    totalCreditsUsedThisMonth += m.creditsUsedThisMonth;
    if (m.tier !== "admin") {
      totalCreditsAllocated += m.monthlyCreditLimit + m.bonusCredits;
    }
  }

  const [usageSnap, audioSnap, vaultSnap] = await Promise.all([
    getDocs(
      query(collection(db, "usageEvents"), orderBy("createdAt", "desc"), limit(150))
    ).catch(() => null),
    getDocs(query(collection(db, "renderedAudio"), limit(250))).catch(() => null),
    getDocs(query(collection(db, "profileFiles"), limit(250))).catch(() => null),
  ]);

  const recentUsageEvents: UsageEventRecord[] = [];
  if (usageSnap) {
    for (const d of usageSnap.docs) {
      const data = d.data();
      recentUsageEvents.push({
        id: d.id,
        ownerId: String(data.ownerId ?? ""),
        actionKey: String(data.actionKey ?? "ai_action"),
        credits: Math.max(0, Math.round(Number(data.credits ?? 0))),
        endpoint: String(data.endpoint ?? ""),
        createdAtIso: tsToIso(data.createdAt),
      });
    }
  }

  let totalRenderedAudioBytes = 0;
  if (audioSnap) {
    for (const d of audioSnap.docs) {
      totalRenderedAudioBytes += Math.max(
        0,
        Number(d.data().byteLength ?? 0)
      );
    }
  }

  let totalVaultBytes = 0;
  if (vaultSnap) {
    for (const d of vaultSnap.docs) {
      totalVaultBytes += Math.max(0, Number(d.data().byteLength ?? 0));
    }
  }

  return {
    totalUsers: members.length,
    activeUsers,
    lockedUsers,
    invitedUsers,
    waitlistCount,
    tierCounts,
    totalCreditsUsedThisMonth,
    totalCreditsAllocated,
    totalUsageEvents: recentUsageEvents.length,
    recentUsageEvents: recentUsageEvents.slice(0, 20),
    totalRenderedAudioCount: audioSnap?.size ?? 0,
    totalRenderedAudioBytes,
    totalVaultFileCount: vaultSnap?.size ?? 0,
    totalVaultBytes,
    totalEmailsSent: emailLogsCount,
    activeApiKeysCount: apiKeys.filter((k) => k.status === "active").length,
  };
}
