"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";
import {
  ADMIN_EMAIL,
  AI_ACTION_COSTS,
  getPlanDefinition,
  type BillingCycle,
  type PlanTier,
} from "@/lib/saas-plans";
import {
  adminAdmitWaitlistEntry,
  adminListAllMemberships,
  adminListWaitlist,
  adminUpdateMemberPlan,
  adminUpdateRegistrationConfig,
  type MembershipRecord,
  type WaitlistEntryRecord,
} from "@/lib/firestore-service";
import {
  API_KEY_SCOPE_OPTIONS,
  DEFAULT_ADMIN_EMAIL_CONFIG,
  adminAddOrInviteMember,
  adminRemoveMember,
  adminSetMemberLockStatus,
  adminTriggerFirebasePasswordReset,
  createAdminApiKeyRecord,
  deleteAdminApiKey,
  getAdminEmailConfig,
  interpolateEmailTemplate,
  listAdminApiKeys,
  listAdminEmailLogs,
  loadAdminPlatformStats,
  logAdminEmailEvent,
  saveAdminEmailConfig,
  setAdminApiKeyStatus,
  syncSiteAnalyticsDayToFirestore,
  type AdminApiKeyRecord,
  type AdminEmailConfig,
  type AdminEmailLogCategory,
  type AdminEmailLogProvider,
  type AdminEmailLogRecord,
  type AdminEmailLogStatus,
  type AdminEmailProvider,
  type AdminPlatformStats,
} from "@/lib/admin-service";
import { getAuthRequestHeaders } from "@/lib/safe-fetch";
import type { QuotaSnapshot } from "@/lib/server/api-quota-guard";
import type { ServerIntegrationStatusItem } from "@/app/api/admin/system-status/route";
import type { DailyVisitBucket } from "@/lib/server/site-analytics-store";
import type { SmtpVaultMetadata } from "@/lib/server/smtp-vault";

type AdminTab = "overview" | "users" | "email" | "keys";

interface SystemStatusPayload {
  ok: boolean;
  integrations: ServerIntegrationStatusItem[];
  quota: QuotaSnapshot;
  smtpVault?: SmtpVaultMetadata;
  analytics: {
    today: DailyVisitBucket;
    history: DailyVisitBucket[];
    totals: {
      totalVisits: number;
      uniqueVisitors: number;
      mobileVisits: number;
      tabletVisits: number;
      desktopVisits: number;
      routeCounts: Record<string, number>;
    };
  };
  serverInfo: {
    uptimeSec: number;
    nodeVersion: string;
    defaultSmtpHost: string;
    defaultSmtpPort: number;
    defaultSmtpUser: string;
    defaultFromEmail: string;
  };
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

function formatShortDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function AdminConsoleWorkspace() {
  const { user, isAdmin, registrationStatus, refreshMembership } = useAuth();
  const userUid = user?.uid ?? null;

  const [activeTab, setActiveTab] = useState<AdminTab>("overview");
  const [busy, setBusy] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    tone: "info" | "success" | "error";
    text: string;
  } | null>(null);

  // Core data stores
  const [members, setMembers] = useState<MembershipRecord[]>([]);
  const [waitlist, setWaitlist] = useState<WaitlistEntryRecord[]>([]);
  const [emailConfig, setEmailConfig] = useState<AdminEmailConfig>(
    DEFAULT_ADMIN_EMAIL_CONFIG
  );
  const [emailLogs, setEmailLogs] = useState<AdminEmailLogRecord[]>([]);
  const [apiKeys, setApiKeys] = useState<AdminApiKeyRecord[]>([]);
  const [platformStats, setPlatformStats] = useState<AdminPlatformStats | null>(
    null
  );
  const [systemStatus, setSystemStatus] = useState<SystemStatusPayload | null>(
    null
  );

  // User management UI state
  const [userSearch, setUserSearch] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState<
    "all" | "active" | "locked" | "invited"
  >("all");
  const [userTierFilter, setUserTierFilter] = useState<"all" | PlanTier>("all");
  const [showAddUserForm, setShowAddUserForm] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserName, setNewUserName] = useState("");
  const [newUserTier, setNewUserTier] = useState<PlanTier>("founder");
  const [newUserBonus, setNewUserBonus] = useState(0);
  const [newUserSendWelcome, setNewUserSendWelcome] = useState(true);

  const [lockTarget, setLockTarget] = useState<MembershipRecord | null>(null);
  const [lockReasonInput, setLockReasonInput] = useState("");
  const [lockSendEmail, setLockSendEmail] = useState(true);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);

  // Direct Notification modal/drawer state
  const [notifyTarget, setNotifyTarget] = useState<MembershipRecord | null>(
    null
  );
  const [notifyTemplateKey, setNotifyTemplateKey] = useState("custom");
  const [notifySubject, setNotifySubject] = useState("");
  const [notifyBody, setNotifyBody] = useState("");

  // Email quick-send test & encrypted server SMTP vault state
  const [testRecipient, setTestRecipient] = useState(ADMIN_EMAIL);
  const [testSubject, setTestSubject] = useState(
    "MPN Conservatory — Live SMTP Verification"
  );
  const [testBody, setTestBody] = useState(
    "This is a live SMTP verification test dispatched from the MPN Conservatory Administrator Console (Powered by Eigenia)."
  );
  const [showCustomTestFields, setShowCustomTestFields] = useState(false);
  const [testVerifyFeedback, setTestVerifyFeedback] = useState<{
    tone: "success" | "error" | "info";
    text: string;
  } | null>(null);
  const [smtpVault, setSmtpVault] = useState<SmtpVaultMetadata | null>(null);
  const [vaultSmtpUser, setVaultSmtpUser] = useState("");
  const [vaultSmtpPass, setVaultSmtpPass] = useState("");
  const [showVaultPassword, setShowVaultPassword] = useState(false);
  const [vaultBusy, setVaultBusy] = useState(false);

  // API key creation state
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyDescription, setNewKeyDescription] = useState("");
  const [newKeyRateLimit, setNewKeyRateLimit] = useState(120);
  const [newKeyScopes, setNewKeyScopes] = useState<string[]>([
    "scripts:read",
    "scores:generate",
  ]);
  const [revealedKeyOnce, setRevealedKeyOnce] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Cohort controls
  const [capInput, setCapInput] = useState<number>(
    registrationStatus?.founderCap ?? 50
  );
  const [waitlistOpenInput, setWaitlistOpenInput] = useState<boolean>(
    registrationStatus?.waitlistOpen ?? true
  );

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin || !userUid) return;
    setBusy(true);
    try {
      const headers = await getAuthRequestHeaders();
      const [
        fetchedMembers,
        fetchedWaitlist,
        fetchedEmailCfg,
        fetchedEmailLogs,
        fetchedKeys,
        sysRes,
      ] = await Promise.all([
        adminListAllMemberships(),
        adminListWaitlist(),
        getAdminEmailConfig(),
        listAdminEmailLogs(50),
        listAdminApiKeys(),
        fetch("/api/admin/system-status", {
          method: "GET",
          headers: { Accept: "application/json", ...headers },
          cache: "no-store",
        }).catch(() => null),
      ]);

      setMembers(fetchedMembers);
      setWaitlist(fetchedWaitlist);
      setEmailConfig(fetchedEmailCfg);
      setEmailLogs(fetchedEmailLogs);
      setApiKeys(fetchedKeys);

      const stats = await loadAdminPlatformStats(
        fetchedMembers,
        fetchedWaitlist.length,
        fetchedEmailLogs.length,
        fetchedKeys
      );
      setPlatformStats(stats);

      if (sysRes && sysRes.ok) {
        const payload = (await sysRes.json()) as SystemStatusPayload;
        setSystemStatus(payload);
        if (payload.smtpVault) {
          setSmtpVault(payload.smtpVault);
          setVaultSmtpUser(
            payload.smtpVault.smtpUser ||
              fetchedEmailCfg.smtpUser ||
              payload.serverInfo?.defaultSmtpUser ||
              ""
          );
        } else if (fetchedEmailCfg.smtpUser) {
          setVaultSmtpUser(fetchedEmailCfg.smtpUser);
        }
        if (payload.analytics?.today?.totalVisits > 0) {
          void syncSiteAnalyticsDayToFirestore(payload.analytics.today);
        }
      }
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not synchronize admin data.",
      });
    } finally {
      setBusy(false);
    }
  }, [isAdmin, userUid]);

  useEffect(() => {
    if (!isAdmin || !userUid) return;
    let cancelled = false;
    void (async () => {
      if (!cancelled) {
        await loadAllAdminData();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin, userUid, loadAllAdminData]);

  // Helper to dispatch an email via /api/admin/email/send + log to /adminEmailLogs
  const dispatchAdminEmail = useCallback(
    async (params: {
      to: string;
      subject: string;
      body: string;
      category: AdminEmailLogCategory;
      verifyConnection?: boolean;
    }): Promise<{
      delivered: boolean;
      status: AdminEmailLogStatus;
      detail: string;
    }> => {
      if (!userUid) {
        return {
          delivered: false,
          status: "failed",
          detail: "Not signed in.",
        };
      }

      if (emailConfig.provider === "firebase_only") {
        const detail =
          "Email hosting is set to Firebase Auth Only. Switch Delivery Mode to Custom SMTP, Resend, or SendGrid to dispatch custom notification emails.";
        await logAdminEmailEvent(userUid, {
          recipientEmail: params.to,
          subject: params.subject,
          category: params.category,
          provider: "unconfigured",
          status: "not_configured",
          detail,
        }).catch(() => {});
        return { delivered: false, status: "not_configured", detail };
      }

      const headers = await getAuthRequestHeaders();
      const res = await fetch("/api/admin/email/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...headers,
        },
        body: JSON.stringify({
          to: params.to,
          subject: params.subject,
          body: params.body,
          provider: emailConfig.provider,
          fromName: emailConfig.fromName,
          fromEmail: emailConfig.fromEmail,
          replyTo: emailConfig.replyToEmail,
          smtpHost: emailConfig.smtpHost,
          smtpPort: emailConfig.smtpPort,
          smtpSecure: emailConfig.smtpSecure,
          smtpUser: vaultSmtpUser.trim() || emailConfig.smtpUser,
          verifyConnection: Boolean(params.verifyConnection),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        delivered?: boolean;
        status?: AdminEmailLogStatus;
        provider?: AdminEmailLogProvider;
        detail?: string;
        error?: string;
      };

      const status: AdminEmailLogStatus =
        data.status === "sent" ||
        data.status === "not_configured" ||
        data.status === "failed"
          ? data.status
          : res.ok && data.delivered
          ? "sent"
          : "failed";
      const provider: AdminEmailLogProvider =
        data.provider === "smtp" ||
        data.provider === "resend" ||
        data.provider === "sendgrid" ||
        data.provider === "firebase_auth" ||
        data.provider === "unconfigured"
          ? data.provider
          : "unconfigured";
      const detail =
        data.detail ||
        data.error ||
        (status === "sent" ? "Email delivered." : "Email could not be sent.");

      await logAdminEmailEvent(userUid, {
        recipientEmail: params.to,
        subject: params.subject,
        category: params.category,
        provider,
        status,
        detail,
      }).catch(() => {});

      const freshLogs = await listAdminEmailLogs(50).catch(() => null);
      if (freshLogs) setEmailLogs(freshLogs);

      return { delivered: status === "sent", status, detail };
    },
    [userUid, emailConfig, vaultSmtpUser]
  );

  // Filtered member list
  const filteredMembers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (
        userStatusFilter !== "all" &&
        (m.accountStatus ?? "active") !== userStatusFilter
      ) {
        return false;
      }
      if (userTierFilter !== "all" && m.tier !== userTierFilter) {
        return false;
      }
      if (!q) return true;
      return (
        m.email.toLowerCase().includes(q) ||
        m.displayName.toLowerCase().includes(q) ||
        m.ownerId.toLowerCase().includes(q)
      );
    });
  }, [members, userSearch, userStatusFilter, userTierFilter]);

  // Top routes sorted
  const topRoutes = useMemo(() => {
    const counts = systemStatus?.analytics?.totals?.routeCounts ?? {};
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [systemStatus]);

  // --- Handlers: User Management ---

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    setBusy(true);
    setStatusBanner(null);
    try {
      await adminAddOrInviteMember({
        email: newUserEmail,
        displayName: newUserName,
        tier: newUserTier,
        bonusCredits: newUserBonus,
        status: "invited",
      });

      let notice = `Added ${newUserEmail.trim().toLowerCase()} (${getPlanDefinition(newUserTier).name}).`;
      if (newUserSendWelcome) {
        const welcomeTpl = emailConfig.templates.find(
          (t) => t.key === "welcome"
        );
        const subject = interpolateEmailTemplate(
          welcomeTpl?.subject ||
            "Welcome to MPN Conservatory — Your Studio Seat Is Ready",
          {
            name: newUserName || newUserEmail.split("@")[0] || "Composer",
            email: newUserEmail.trim().toLowerCase(),
            tier: getPlanDefinition(newUserTier).name,
          }
        );
        const body = interpolateEmailTemplate(
          welcomeTpl?.body ||
            "Your MPN Conservatory seat is ready. Sign in with Google to enter your studio.",
          {
            name: newUserName || newUserEmail.split("@")[0] || "Composer",
            email: newUserEmail.trim().toLowerCase(),
            tier: getPlanDefinition(newUserTier).name,
          }
        );
        const mailRes = await dispatchAdminEmail({
          to: newUserEmail.trim().toLowerCase(),
          subject,
          body,
          category: "welcome",
        });
        notice += ` Email: ${mailRes.detail}`;
      }

      setNewUserEmail("");
      setNewUserName("");
      setNewUserBonus(0);
      setShowAddUserForm(false);
      await loadAllAdminData();
      setStatusBanner({ tone: "success", text: notice });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not add user.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleChangeMemberTier = async (
    member: MembershipRecord,
    nextTier: PlanTier
  ) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      const cycle: BillingCycle =
        nextTier === "founder" || nextTier === "waitlist" || nextTier === "admin"
          ? "none"
          : "monthly";
      await adminUpdateMemberPlan(member.ownerId, {
        tier: nextTier,
        billingCycle: cycle,
      });
      await loadAllAdminData();
      setStatusBanner({
        tone: "success",
        text: `Updated ${member.email} to ${getPlanDefinition(nextTier).name}.`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Unable to update tier.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleGrantBonus = async (member: MembershipRecord, delta: number) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      await adminUpdateMemberPlan(member.ownerId, {
        tier: member.tier,
        bonusCreditsDelta: delta,
      });
      await loadAllAdminData();
      setStatusBanner({
        tone: "success",
        text: `Granted +${delta} bonus credits to ${member.email}.`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Unable to grant credits.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmLock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockTarget) return;
    setBusy(true);
    setStatusBanner(null);
    try {
      const reason =
        lockReasonInput.trim() ||
        "Account locked by Conservatory administrator.";
      await adminSetMemberLockStatus(lockTarget.ownerId, true, reason);

      let msg = `Locked account ${lockTarget.email}. Access is blocked immediately.`;
      if (lockSendEmail && lockTarget.email) {
        const tpl = emailConfig.templates.find(
          (t) => t.key === "account_locked"
        );
        const vars = {
          name: lockTarget.displayName,
          email: lockTarget.email,
          reason,
          tier: getPlanDefinition(lockTarget.tier).name,
        };
        const mailRes = await dispatchAdminEmail({
          to: lockTarget.email,
          subject: interpolateEmailTemplate(
            tpl?.subject || "Your MPN Conservatory Account Was Locked",
            vars
          ),
          body: interpolateEmailTemplate(
            tpl?.body || `Your account has been locked. Reason: ${reason}`,
            vars
          ),
          category: "lock_notice",
        });
        msg += ` Notice: ${mailRes.detail}`;
      }

      setLockTarget(null);
      setLockReasonInput("");
      await loadAllAdminData();
      setStatusBanner({ tone: "success", text: msg });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Unable to lock user.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockMember = async (member: MembershipRecord) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      await adminSetMemberLockStatus(member.ownerId, false, "");
      let msg = `Unlocked ${member.email}. Full workspace access restored.`;
      const tpl = emailConfig.templates.find(
        (t) => t.key === "account_unlocked" && t.enabled
      );
      if (tpl && member.email && emailConfig.provider !== "firebase_only") {
        const vars = {
          name: member.displayName,
          email: member.email,
          tier: getPlanDefinition(member.tier).name,
        };
        const mailRes = await dispatchAdminEmail({
          to: member.email,
          subject: interpolateEmailTemplate(tpl.subject, vars),
          body: interpolateEmailTemplate(tpl.body, vars),
          category: "unlock_notice",
        });
        msg += ` Notice: ${mailRes.detail}`;
      }
      await loadAllAdminData();
      setStatusBanner({ tone: "success", text: msg });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Unable to unlock user.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordReset = async (member: MembershipRecord) => {
    if (!userUid) return;
    setBusy(true);
    setStatusBanner(null);
    try {
      const result = await adminTriggerFirebasePasswordReset(
        member.ownerId,
        member.email,
        userUid
      );
      await loadAllAdminData();
      setStatusBanner({
        tone: result.ok ? "success" : "info",
        text: `Password reset for ${member.email}: ${result.detail}`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not send password reset email.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (member: MembershipRecord) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      await adminRemoveMember(member.ownerId, member.email);
      setConfirmRemoveUid(null);
      await loadAllAdminData();
      setStatusBanner({
        tone: "success",
        text: `Removed ${member.email} from the Conservatory directory.`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not remove member.",
      });
    } finally {
      setBusy(false);
    }
  };

  const openNotifyDrawer = (member: MembershipRecord) => {
    setNotifyTarget(member);
    setNotifyTemplateKey("custom");
    setNotifySubject(`Update regarding your MPN Conservatory account`);
    setNotifyBody(
      `Hello ${member.displayName},\n\nWe are reaching out from MPN Conservatory regarding your account (${member.email}).\n\nWarm regards,\nMPN Conservatory`
    );
  };

  const applyNotifyTemplate = (key: string) => {
    setNotifyTemplateKey(key);
    if (!notifyTarget || key === "custom") return;
    const tpl = emailConfig.templates.find((t) => t.key === key);
    if (!tpl) return;
    const vars = {
      name: notifyTarget.displayName,
      email: notifyTarget.email,
      tier: getPlanDefinition(notifyTarget.tier).name,
      reason: notifyTarget.lockedReason || "Administrative review",
    };
    setNotifySubject(interpolateEmailTemplate(tpl.subject, vars));
    setNotifyBody(interpolateEmailTemplate(tpl.body, vars));
  };

  const handleSendDirectNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyTarget) return;
    setBusy(true);
    setStatusBanner(null);
    try {
      const res = await dispatchAdminEmail({
        to: notifyTarget.email,
        subject: notifySubject,
        body: notifyBody,
        category: "notification",
      });
      setNotifyTarget(null);
      setStatusBanner({
        tone: res.delivered ? "success" : "info",
        text: `Notification to ${notifyTarget.email}: ${res.detail}`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to send notification.",
      });
    } finally {
      setBusy(false);
    }
  };

  // --- Handlers: Email Configuration & Test ---

  const handleSaveEmailConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    setBusy(true);
    setStatusBanner(null);
    try {
      const nextConfig: AdminEmailConfig = {
        ...emailConfig,
        smtpUser: vaultSmtpUser.trim() || emailConfig.smtpUser,
      };
      await saveAdminEmailConfig(userUid, nextConfig);
      setEmailConfig(nextConfig);
      setStatusBanner({
        tone: "success",
        text: "SMTP relay settings, auto-responses, and email templates synced to Firestore.",
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not save email configuration.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSmtpCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setVaultBusy(true);
    setStatusBanner(null);
    try {
      const headers = await getAuthRequestHeaders();
      const res = await fetch("/api/admin/smtp-credentials", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...headers,
        },
        body: JSON.stringify({
          smtpUser: vaultSmtpUser.trim(),
          smtpPass: vaultSmtpPass,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        vault?: SmtpVaultMetadata;
        error?: string;
      };
      if (!res.ok || !data.vault) {
        throw new Error(data.error || "Could not save SMTP credentials.");
      }
      setSmtpVault(data.vault);
      setVaultSmtpPass("");
      setEmailConfig((prev) => ({ ...prev, smtpUser: data.vault!.smtpUser }));
      setStatusBanner({
        tone: "success",
        text: "SMTP credentials encrypted with AES-256-GCM in the server Admin Vault.",
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not save SMTP credentials.",
      });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleClearSmtpCredentials = async () => {
    setVaultBusy(true);
    setStatusBanner(null);
    try {
      const headers = await getAuthRequestHeaders();
      const res = await fetch("/api/admin/smtp-credentials", {
        method: "DELETE",
        headers: { Accept: "application/json", ...headers },
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        vault?: SmtpVaultMetadata;
        error?: string;
      };
      if (!res.ok || !data.vault) {
        throw new Error(data.error || "Could not clear SMTP credential override.");
      }
      setSmtpVault(data.vault);
      setVaultSmtpUser(data.vault.smtpUser || "");
      setVaultSmtpPass("");
      setStatusBanner({
        tone: "info",
        text: "Cleared Admin Vault SMTP override. Falling back to server environment variables.",
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Could not clear SMTP credential override.",
      });
    } finally {
      setVaultBusy(false);
    }
  };

  const handleSendTestEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusBanner(null);
    setTestVerifyFeedback(null);
    try {
      const res = await dispatchAdminEmail({
        to: testRecipient,
        subject: testSubject,
        body: testBody,
        category: "test",
        verifyConnection: true,
      });
      const tone = res.delivered
        ? "success"
        : res.status === "failed"
        ? "error"
        : "info";
      setTestVerifyFeedback({
        tone,
        text: res.detail,
      });
      setStatusBanner({
        tone,
        text: `SMTP Verification (${testRecipient}): ${res.detail}`,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Test email dispatch failed.";
      setTestVerifyFeedback({ tone: "error", text: msg });
      setStatusBanner({
        tone: "error",
        text: msg,
      });
    } finally {
      setBusy(false);
    }
  };

  const updateTemplateField = (
    idx: number,
    patch: Partial<AdminEmailConfig["templates"][number]>
  ) => {
    setEmailConfig((prev) => ({
      ...prev,
      templates: prev.templates.map((t, i) =>
        i === idx ? { ...t, ...patch } : t
      ),
    }));
  };

  // --- Handlers: API Keys ---

  const toggleNewKeyScope = (scopeId: string) => {
    setNewKeyScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((s) => s !== scopeId)
        : [...prev, scopeId]
    );
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userUid) return;
    if (!newKeyName.trim()) {
      setStatusBanner({
        tone: "error",
        text: "Please enter a name for the new API key.",
      });
      return;
    }
    setBusy(true);
    setStatusBanner(null);
    setRevealedKeyOnce(null);
    try {
      const headers = await getAuthRequestHeaders();
      const res = await fetch("/api/admin/keys/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...headers,
        },
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || "Failed to generate secure API key.");
      }
      const generated = (await res.json()) as {
        plaintextKey: string;
        keyPrefix: string;
        keyHash: string;
      };

      await createAdminApiKeyRecord(userUid, {
        name: newKeyName.trim(),
        keyPrefix: generated.keyPrefix,
        keyHash: generated.keyHash,
        scopes: newKeyScopes.length > 0 ? newKeyScopes : ["scripts:read"],
        rateLimitPerMin: newKeyRateLimit,
        description: newKeyDescription.trim(),
      });

      setRevealedKeyOnce(generated.plaintextKey);
      setCopiedKey(false);
      setNewKeyName("");
      setNewKeyDescription("");
      await loadAllAdminData();
      setStatusBanner({
        tone: "success",
        text: "API key issued. Copy the plaintext token below now — only its SHA-256 hash is stored.",
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Could not generate API key.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleKeyStatus = async (keyRecord: AdminApiKeyRecord) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      const nextStatus = keyRecord.status === "active" ? "revoked" : "active";
      await setAdminApiKeyStatus(keyRecord.id, nextStatus);
      await loadAllAdminData();
      setStatusBanner({
        tone: "success",
        text:
          nextStatus === "revoked"
            ? `Revoked API key "${keyRecord.name}".`
            : `Reactivated API key "${keyRecord.name}".`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Could not update API key status.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteApiKey = async (keyRecord: AdminApiKeyRecord) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      await deleteAdminApiKey(keyRecord.id);
      await loadAllAdminData();
      setStatusBanner({
        tone: "success",
        text: `Deleted API key record "${keyRecord.name}".`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Could not delete API key.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyRevealedKey = async () => {
    if (!revealedKeyOnce) return;
    try {
      await navigator.clipboard.writeText(revealedKeyOnce);
      setCopiedKey(true);
    } catch {
      setCopiedKey(false);
    }
  };

  // --- Handlers: Cohort & Waitlist ---

  const handleSaveCohortCap = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusBanner(null);
    try {
      const updated = await adminUpdateRegistrationConfig({
        founderCap: capInput,
        waitlistOpen: waitlistOpenInput,
      });
      await refreshMembership();
      setStatusBanner({
        tone: "success",
        text: `Cohort saved: ${updated.founderCount} / ${updated.founderCap} Founder seats claimed.`,
      });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Unable to update cohort cap.",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAdmitWaitlist = async (
    entry: WaitlistEntryRecord,
    tier: PlanTier
  ) => {
    setBusy(true);
    setStatusBanner(null);
    try {
      await adminAdmitWaitlistEntry(entry, tier);
      let msg = `Admitted ${entry.email} as ${getPlanDefinition(tier).name}.`;
      const tpl = emailConfig.templates.find(
        (t) => t.key === "seat_approved" && t.enabled
      );
      if (tpl && emailConfig.provider !== "firebase_only") {
        const vars = {
          name: entry.displayName,
          email: entry.email,
          tier: getPlanDefinition(tier).name,
        };
        const mailRes = await dispatchAdminEmail({
          to: entry.email,
          subject: interpolateEmailTemplate(tpl.subject, vars),
          body: interpolateEmailTemplate(tpl.body, vars),
          category: "welcome",
        });
        msg += ` Email: ${mailRes.detail}`;
      }
      await Promise.all([loadAllAdminData(), refreshMembership()]);
      setStatusBanner({ tone: "success", text: msg });
    } catch (err) {
      setStatusBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Unable to admit waitlist entry.",
      });
    } finally {
      setBusy(false);
    }
  };

  // Strict non-admin gate
  if (!isAdmin) {
    return (
      <section className="mx-auto my-12 max-w-xl rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-8 shadow-[var(--ui-shadow-card)]">
        <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ui-accent)]">
          <Shield className="h-4 w-4" />
          <span>Administrator Access Required</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-semibold text-[var(--ui-ink)]">
          Conservatory Control Center
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
          This area is restricted to the verified Conservatory administrator
          account. Return to your Studio workspace or view plan details.
        </p>
        <div className="mt-6 flex items-center gap-3">
          <Link
            href="/studio"
            className="btn-sheen rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
          >
            Return to Studio
          </Link>
          <Link
            href="/pricing"
            className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-4 py-2 text-xs font-medium text-[var(--ui-ink)]"
          >
            Plans &amp; Credits
          </Link>
        </div>
      </section>
    );
  }

  const historyDays = systemStatus?.analytics?.history ?? [];
  const maxDayVisits = Math.max(
    1,
    ...historyDays.map((d) => d.totalVisits || 0)
  );
  const totals = systemStatus?.analytics?.totals;
  const founderCap = registrationStatus?.founderCap ?? 50;
  const founderCount = registrationStatus?.founderCount ?? 0;

  const emailProviderConfigured =
    emailConfig.provider === "resend"
      ? Boolean(
          systemStatus?.integrations.find((i) => i.envVar === "RESEND_API_KEY")
            ?.configured
        )
      : emailConfig.provider === "sendgrid"
      ? Boolean(
          systemStatus?.integrations.find(
            (i) => i.envVar === "SENDGRID_API_KEY"
          )?.configured
        )
      : emailConfig.provider === "smtp"
      ? Boolean(
          (smtpVault?.hasPassword ||
            systemStatus?.integrations.find((i) => i.envVar === "SMTP_PASS")
              ?.configured) &&
            (emailConfig.smtpHost.trim() ||
              systemStatus?.serverInfo?.defaultSmtpHost)
        )
      : true;

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    {
      id: "overview",
      label: "Analytics & Stats",
      icon: <BarChart3 className="h-3.5 w-3.5" />,
    },
    {
      id: "users",
      label: "Users & Roles",
      icon: <Users className="h-3.5 w-3.5" />,
    },
    {
      id: "email",
      label: "SMTP & Email",
      icon: <Mail className="h-3.5 w-3.5" />,
    },
    {
      id: "keys",
      label: "API Keys & System",
      icon: <KeyRound className="h-3.5 w-3.5" />,
    },
  ];

  const welcomeTemplateIndex = emailConfig.templates.findIndex(
    (t) => t.key === "welcome"
  );
  const welcomeEnabled =
    welcomeTemplateIndex >= 0
      ? emailConfig.templates[welcomeTemplateIndex].enabled
      : true;

  return (
    <div
      data-testid="admin-control-center"
      className="w-full space-y-6 pb-12"
    >
      {/* Clean Open Architectural Header (matches Platform Operations & Analytics layout) */}
      <header className="flex flex-col gap-4 border-b border-[var(--ui-border)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-[var(--ui-accent-vivid)]">
            Administrator Console · Powered by Eigenia
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-[var(--ui-ink)] sm:text-[34px] sm:leading-tight">
            Platform Operations &amp; Analytics
          </h1>
          <p className="mt-1.5 text-xs text-[var(--ui-ink-secondary)]">
            Signed in as verified admin {user?.email || ADMIN_EMAIL}
            {systemStatus?.serverInfo && (
              <span className="ml-2 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                · Uptime {formatUptime(systemStatus.serverInfo.uptimeSec)}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/pricing"
            className="glow-outline-hover rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3.5 py-2 text-xs font-medium text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]"
          >
            Public Plans
          </Link>
          <button
            type="button"
            onClick={() =>
              void Promise.all([loadAllAdminData(), refreshMembership()])
            }
            disabled={busy}
            className="glow-outline-hover inline-flex items-center gap-2 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-4 py-2 text-xs font-semibold text-[var(--ui-ink)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`}
            />
            <span>Refresh Metrics</span>
          </button>
        </div>
      </header>

      {/* Segmented 4-Tab Bar */}
      <div className="flex items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Admin Sections"
          className="touch-scroll-x inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-1 shadow-[var(--ui-shadow-card)]"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[var(--ui-accent-vivid)] text-white shadow-[0_0_16px_var(--ui-accent-glow)]"
                    : "text-[var(--ui-ink-secondary)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-ink)]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status Notification Banner */}
      {statusBanner && (
        <div
          role="status"
          className={`flex items-start justify-between gap-4 rounded-[var(--ui-radius-card)] border px-4 py-3 text-xs ${
            statusBanner.tone === "error"
              ? "border-red-500/50 bg-red-500/10 text-[var(--ui-ink)]"
              : statusBanner.tone === "success"
              ? "border-[var(--ui-accent)]/50 bg-[var(--ui-accent-soft)] text-[var(--ui-ink)]"
              : "border-[var(--ui-border-strong)] bg-[var(--ui-surface)] text-[var(--ui-ink)]"
          }`}
        >
          <span className="leading-relaxed">{statusBanner.text}</span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setStatusBanner(null)}
            className="shrink-0 text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 1: OVERVIEW & STATISTICS                                     */}
      {/* ================================================================ */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Primary KPI Strip */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 shadow-[var(--ui-shadow-card)]">
              <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                Registered Users
              </div>
              <div className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--ui-ink)]">
                {platformStats?.totalUsers ?? members.length}
              </div>
              <p className="mt-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                {platformStats?.activeUsers ?? 0} active ·{" "}
                {platformStats?.invitedUsers ?? 0} invited ·{" "}
                {platformStats?.lockedUsers ?? 0} locked
              </p>
            </div>

            <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 shadow-[var(--ui-shadow-card)]">
              <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                Site Visits (14 Days)
              </div>
              <div className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--ui-ink)]">
                {totals?.totalVisits ?? 0}
              </div>
              <p className="mt-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                {totals?.uniqueVisitors ?? 0} unique sessions ·{" "}
                {systemStatus?.analytics?.today?.totalVisits ?? 0} today
              </p>
            </div>

            <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 shadow-[var(--ui-shadow-card)]">
              <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                AI Compute &amp; Spend Guard
              </div>
              <div className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--ui-ink)]">
                {platformStats?.totalCreditsUsedThisMonth ?? 0} cr
              </div>
              <p className="mt-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                Daily guard: {systemStatus?.quota?.globalDailyCreditsUsed ?? 0}{" "}
                / {systemStatus?.quota?.globalDailyCreditCap ?? 25000} cr
              </p>
            </div>

            <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 shadow-[var(--ui-shadow-card)]">
              <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
                Cloud Audio &amp; Vault Storage
              </div>
              <div className="mt-2 font-mono-tabular text-3xl font-semibold text-[var(--ui-ink)]">
                {formatBytes(
                  (platformStats?.totalRenderedAudioBytes ?? 0) +
                    (platformStats?.totalVaultBytes ?? 0)
                )}
              </div>
              <p className="mt-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                {platformStats?.totalRenderedAudioCount ?? 0} audio masters ·{" "}
                {platformStats?.totalVaultFileCount ?? 0} vault files
              </p>
            </div>
          </section>

          {/* 14-Day Visits Trend + Device & Route Breakdown */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] lg:col-span-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                    Live Traffic Telemetry
                  </div>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ui-ink)]">
                    14-Day Site Visits &amp; Unique Sessions
                  </h2>
                </div>
                <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                  Peak {maxDayVisits}/day
                </span>
              </div>

              <div className="mt-5 w-full overflow-x-auto">
                <svg
                  viewBox="0 0 560 170"
                  role="img"
                  aria-label="14-day site visit trend bar chart"
                  className="h-44 w-full min-w-[420px]"
                >
                  {/* Baseline rules */}
                  <line
                    x1="12"
                    y1="138"
                    x2="548"
                    y2="138"
                    stroke="currentColor"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                  />
                  <line
                    x1="12"
                    y1="74"
                    x2="548"
                    y2="74"
                    stroke="currentColor"
                    strokeOpacity="0.08"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  {historyDays.map((day, idx) => {
                    const slotWidth = 536 / Math.max(1, historyDays.length);
                    const barW = Math.max(12, Math.min(26, slotWidth - 10));
                    const x = 12 + idx * slotWidth + (slotWidth - barW) / 2;
                    const totalH =
                      day.totalVisits > 0
                        ? Math.max(6, (day.totalVisits / maxDayVisits) * 116)
                        : 2;
                    const uniqueH =
                      day.uniqueVisitors > 0
                        ? Math.max(4, (day.uniqueVisitors / maxDayVisits) * 116)
                        : 0;
                    const label = day.dateKey.slice(5);
                    return (
                      <g key={day.dateKey}>
                        <rect
                          x={x}
                          y={138 - totalH}
                          width={barW}
                          height={totalH}
                          rx="2"
                          fill="var(--ui-accent-vivid)"
                          fillOpacity={day.totalVisits > 0 ? 0.32 : 0.1}
                          className="chart-bar-interactive"
                        >
                          <title>
                            {day.dateKey}: {day.totalVisits} visits,{" "}
                            {day.uniqueVisitors} unique
                          </title>
                        </rect>
                        {uniqueH > 0 && (
                          <rect
                            x={x}
                            y={138 - uniqueH}
                            width={barW}
                            height={uniqueH}
                            rx="2"
                            fill="var(--ui-accent-vivid)"
                            fillOpacity="0.94"
                            className="chart-bar-interactive"
                          />
                        )}
                        {idx % 2 === 0 && (
                          <text
                            x={x + barW / 2}
                            y="156"
                            textAnchor="middle"
                            fontSize="9"
                            fill="currentColor"
                            fillOpacity="0.58"
                            className="font-mono-tabular"
                          >
                            {label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-5 border-t border-[var(--ui-border)] pt-3 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                <span>Desktop: {totals?.desktopVisits ?? 0}</span>
                <span>Tablet: {totals?.tabletVisits ?? 0}</span>
                <span>Mobile: {totals?.mobileVisits ?? 0}</span>
                <span className="ml-auto text-[var(--ui-ink-muted)]">
                  Dark fill = Unique · Light fill = Total Visits
                </span>
              </div>
            </div>

            <div className="space-y-5 lg:col-span-5">
              {/* Top Routes */}
              <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
                <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                  Route Traffic
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ui-ink)]">
                  Most Visited Workspaces
                </h2>
                {topRoutes.length === 0 ? (
                  <p className="mt-3 text-xs text-[var(--ui-ink-secondary)]">
                    Visits will appear automatically as pages are navigated.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {topRoutes.map(([route, count]) => {
                      const pct = Math.min(
                        100,
                        Math.round(
                          (count / Math.max(1, totals?.totalVisits ?? 1)) * 100
                        )
                      );
                      return (
                        <div key={route}>
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono-tabular font-medium text-[var(--ui-ink)]">
                              {route}
                            </span>
                            <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ui-border)]">
                            <div
                              className="h-full bg-[var(--ui-accent)]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Plan Tier Distribution */}
              <div className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
                <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                  Cohort &amp; Plan Mix
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 font-mono-tabular text-xs">
                  {(
                    [
                      ["founder", "Founder"],
                      ["creator", "Creator"],
                      ["pro", "Pro"],
                      ["ensemble", "Ensemble"],
                      ["waitlist", "Waitlist"],
                      ["admin", "Admin"],
                    ] as const
                  ).map(([tierKey, label]) => (
                    <div
                      key={tierKey}
                      className="rounded border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-3 py-2"
                    >
                      <div className="text-[10px] uppercase text-[var(--ui-ink-muted)]">
                        {label}
                      </div>
                      <div className="mt-0.5 text-base font-semibold text-[var(--ui-ink)]">
                        {platformStats?.tierCounts?.[tierKey] ?? 0}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Recent Metered AI Usage Events */}
          <section className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                  <Activity className="h-3.5 w-3.5" />
                  <span>AI Compute Ledger</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ui-ink)]">
                  Recent Platform AI Usage Events
                </h2>
              </div>
              <span className="font-mono-tabular text-xs text-[var(--ui-ink-muted)]">
                {platformStats?.totalEmailsSent ?? emailLogs.length} emails
                logged · {platformStats?.activeApiKeysCount ?? 0} active API
                keys
              </span>
            </div>

            {!platformStats || platformStats.recentUsageEvents.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--ui-ink-secondary)]">
                No metered AI usage events recorded yet.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded border border-[var(--ui-border)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                    <tr>
                      <th className="px-3 py-2.5">Action</th>
                      <th className="px-3 py-2.5">Endpoint</th>
                      <th className="px-3 py-2.5">User ID</th>
                      <th className="px-3 py-2.5 text-right">Credits</th>
                      <th className="px-3 py-2.5 text-right">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ui-border)]">
                    {platformStats.recentUsageEvents.map((ev) => (
                      <tr key={ev.id}>
                        <td className="px-3 py-2 font-medium text-[var(--ui-ink)]">
                          {AI_ACTION_COSTS[
                            ev.actionKey as keyof typeof AI_ACTION_COSTS
                          ]?.label ?? ev.actionKey}
                        </td>
                        <td className="px-3 py-2 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                          {ev.endpoint || "—"}
                        </td>
                        <td className="px-3 py-2 font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                          {ev.ownerId.slice(0, 14)}…
                        </td>
                        <td className="px-3 py-2 text-right font-mono-tabular font-semibold text-[var(--ui-accent)]">
                          -{ev.credits}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                          {formatShortDate(ev.createdAtIso)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 2: USER MANAGEMENT                                           */}
      {/* ================================================================ */}
      {activeTab === "users" && (
        <div className="space-y-6">
          {/* Toolbar & Filters */}
          <section className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-5 shadow-[var(--ui-shadow-card)]">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-1 flex-wrap items-center gap-2.5">
                <div className="relative min-w-[220px] flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ui-ink-muted)]" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search email, name, or user ID…"
                    className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] py-2 pl-9 pr-3 text-xs text-[var(--ui-ink)] outline-none focus:border-[var(--ui-accent)]"
                  />
                </div>
                <select
                  aria-label="Filter users by account status"
                  value={userStatusFilter}
                  onChange={(e) =>
                    setUserStatusFilter(
                      e.target.value as "all" | "active" | "locked" | "invited"
                    )
                  }
                  className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-2 text-xs text-[var(--ui-ink)]"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="locked">Locked</option>
                  <option value="invited">Invited</option>
                </select>
                <select
                  aria-label="Filter users by plan tier"
                  value={userTierFilter}
                  onChange={(e) =>
                    setUserTierFilter(e.target.value as "all" | PlanTier)
                  }
                  className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-2 text-xs text-[var(--ui-ink)]"
                >
                  <option value="all">All Plans</option>
                  <option value="founder">Founder</option>
                  <option value="creator">Creator</option>
                  <option value="pro">Pro</option>
                  <option value="ensemble">Ensemble</option>
                  <option value="waitlist">Waitlist</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowAddUserForm((v) => !v)}
                className="btn-sheen inline-flex items-center justify-center gap-1.5 rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] hover:bg-[var(--ui-accent-hover)]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>{showAddUserForm ? "Close Form" : "Add / Invite User"}</span>
              </button>
            </div>

            {/* Inline Add / Invite User Form */}
            {showAddUserForm && (
              <form
                onSubmit={(e) => void handleAddUser(e)}
                className="mt-5 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] p-4"
              >
                <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-accent)]">
                  Add or Invite Conservatory Member
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label
                      htmlFor="add-user-email"
                      className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Email Address
                    </label>
                    <input
                      id="add-user-email"
                      type="email"
                      required
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="composer@example.com"
                      className="mt-1 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="add-user-name"
                      className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Display Name
                    </label>
                    <input
                      id="add-user-name"
                      type="text"
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Elena Vance"
                      className="mt-1 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="add-user-tier"
                      className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Plan Tier
                    </label>
                    <select
                      id="add-user-tier"
                      value={newUserTier}
                      onChange={(e) =>
                        setNewUserTier(e.target.value as PlanTier)
                      }
                      className="mt-1 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                    >
                      <option value="founder">Founder Free (150 cr)</option>
                      <option value="creator">Creator (600 cr)</option>
                      <option value="pro">Conservatory Pro (2,000 cr)</option>
                      <option value="ensemble">Ensemble (6,000 cr)</option>
                      <option value="waitlist">Waitlist</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="add-user-bonus"
                      className="block text-[11px] font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Bonus Credits
                    </label>
                    <input
                      id="add-user-bonus"
                      type="number"
                      min={0}
                      max={100000}
                      value={newUserBonus}
                      onChange={(e) => setNewUserBonus(Number(e.target.value))}
                      className="mt-1 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 font-mono-tabular text-xs text-[var(--ui-ink)]"
                    />
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--ui-ink)]">
                    <input
                      type="checkbox"
                      checked={newUserSendWelcome}
                      onChange={(e) => setNewUserSendWelcome(e.target.checked)}
                    />
                    <span>Send welcome / invite email using template</span>
                  </label>
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-sheen rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] disabled:opacity-60"
                  >
                    Create Member Record
                  </button>
                </div>
              </form>
            )}

            {/* Lock Confirmation Inline Drawer */}
            {lockTarget && (
              <form
                onSubmit={(e) => void handleConfirmLock(e)}
                className="mt-5 rounded border border-red-500/40 bg-red-500/5 p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-red-500">
                    <Lock className="h-3.5 w-3.5" />
                    <span>Lock Account · {lockTarget.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLockTarget(null)}
                    className="text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                  >
                    Cancel
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-12">
                  <input
                    type="text"
                    maxLength={280}
                    value={lockReasonInput}
                    onChange={(e) => setLockReasonInput(e.target.value)}
                    placeholder="Reason displayed to the user (e.g., Pending billing review or policy hold)"
                    className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)] md:col-span-8"
                  />
                  <div className="flex items-center justify-end gap-3 md:col-span-4">
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--ui-ink)]">
                      <input
                        type="checkbox"
                        checked={lockSendEmail}
                        onChange={(e) => setLockSendEmail(e.target.checked)}
                      />
                      <span>Email notice</span>
                    </label>
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                    >
                      Confirm Lock
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Direct Notification Compose Drawer */}
            {notifyTarget && (
              <form
                onSubmit={(e) => void handleSendDirectNotification(e)}
                className="mt-5 rounded border border-[var(--ui-accent)]/50 bg-[var(--ui-surface-subtle)] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ui-accent)]">
                    <Mail className="h-3.5 w-3.5" />
                    <span>Send Notification to {notifyTarget.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label="Choose email template"
                      value={notifyTemplateKey}
                      onChange={(e) => applyNotifyTemplate(e.target.value)}
                      className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-2.5 py-1 text-xs text-[var(--ui-ink)]"
                    >
                      <option value="custom">Custom Message</option>
                      {emailConfig.templates.map((tpl) => (
                        <option key={tpl.key} value={tpl.key}>
                          Template: {tpl.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setNotifyTarget(null)}
                      className="text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                    >
                      Close
                    </button>
                  </div>
                </div>
                <div className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={notifySubject}
                    onChange={(e) => setNotifySubject(e.target.value)}
                    placeholder="Email subject"
                    className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                  />
                  <textarea
                    rows={4}
                    required
                    maxLength={6000}
                    value={notifyBody}
                    onChange={(e) => setNotifyBody(e.target.value)}
                    className="w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                      Provider: {emailConfig.provider} · From{" "}
                      {emailConfig.fromEmail || ADMIN_EMAIL}
                    </span>
                    <button
                      type="submit"
                      disabled={busy}
                      className="btn-sheen inline-flex items-center gap-1.5 rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Send Email</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </section>

          {/* Users Table */}
          <section className="rounded-[var(--ui-radius-card)] border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] shadow-[var(--ui-shadow-card)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Plan Tier</th>
                    <th className="px-3 py-3">Credits</th>
                    <th className="px-4 py-3 text-right">Account Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ui-border)]">
                  {filteredMembers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-8 text-center text-xs text-[var(--ui-ink-secondary)]"
                      >
                        No members match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((member) => {
                      const isPrimaryAdmin =
                        member.email.toLowerCase() === ADMIN_EMAIL;
                      const status = member.accountStatus ?? "active";
                      const isLocked = status === "locked";
                      return (
                        <tr key={member.ownerId}>
                          <td className="px-4 py-3">
                            <div className="font-medium text-[var(--ui-ink)]">
                              {member.displayName}
                              {member.founderSeatNumber > 0 && (
                                <span className="ml-2 font-mono-tabular text-[10px] text-[var(--ui-accent)]">
                                  Seat #{member.founderSeatNumber}
                                </span>
                              )}
                            </div>
                            <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                              {member.email}
                            </div>
                            {member.lockedReason && isLocked && (
                              <div className="mt-1 text-[11px] text-red-500">
                                Locked: {member.lockedReason}
                              </div>
                            )}
                            {member.lastPasswordResetAt && (
                              <div className="mt-0.5 font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                                Reset sent:{" "}
                                {formatShortDate(member.lastPasswordResetAt)}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 font-mono-tabular text-[11px] uppercase">
                            <span
                              className={
                                isLocked
                                  ? "font-semibold text-red-500"
                                  : status === "invited"
                                  ? "font-semibold text-amber-500"
                                  : "font-semibold text-[var(--ui-accent)]"
                              }
                            >
                              {status}
                            </span>
                          </td>
                          <td className="px-3 py-3">
                            <select
                              aria-label={`Plan tier for ${member.email}`}
                              value={member.tier}
                              disabled={busy || isPrimaryAdmin}
                              onChange={(e) =>
                                void handleChangeMemberTier(
                                  member,
                                  e.target.value as PlanTier
                                )
                              }
                              className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2 py-1 text-xs text-[var(--ui-ink)] disabled:opacity-60"
                            >
                              <option value="founder">Founder Free</option>
                              <option value="creator">Creator</option>
                              <option value="pro">Conservatory Pro</option>
                              <option value="ensemble">Ensemble</option>
                              <option value="waitlist">Waitlist</option>
                              {member.tier === "admin" && (
                                <option value="admin">Admin</option>
                              )}
                            </select>
                          </td>
                          <td className="px-3 py-3 font-mono-tabular text-[var(--ui-ink)]">
                            <div>
                              {member.tier === "admin"
                                ? "Unlimited"
                                : `${member.creditsUsedThisMonth} / ${
                                    member.monthlyCreditLimit +
                                    member.bonusCredits
                                  }`}
                            </div>
                            {!isPrimaryAdmin && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handleGrantBonus(member, 400)
                                }
                                className="mt-1 text-[10px] font-semibold text-[var(--ui-accent)] hover:underline"
                              >
                                +400 bonus cr
                              </button>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => openNotifyDrawer(member)}
                                title="Send custom or template email notification"
                                className="inline-flex items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                              >
                                <Mail className="h-3 w-3" />
                                <span>Notify</span>
                              </button>

                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void handlePasswordReset(member)
                                }
                                title="Send official Firebase password reset email"
                                className="inline-flex items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                              >
                                <KeyRound className="h-3 w-3" />
                                <span>Reset PW</span>
                              </button>

                              {!isPrimaryAdmin &&
                                (isLocked ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      void handleUnlockMember(member)
                                    }
                                    className="inline-flex items-center gap-1 rounded border border-[var(--ui-accent)]/60 bg-[var(--ui-accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ui-accent)]"
                                  >
                                    <Unlock className="h-3 w-3" />
                                    <span>Unlock</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => {
                                      setLockTarget(member);
                                      setLockReasonInput("");
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-amber-600 hover:border-amber-500"
                                  >
                                    <Lock className="h-3 w-3" />
                                    <span>Lock</span>
                                  </button>
                                ))}

                              {!isPrimaryAdmin &&
                                (confirmRemoveUid === member.ownerId ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() =>
                                        void handleRemoveMember(member)
                                      }
                                      className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700"
                                    >
                                      Confirm Remove
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRemoveUid(null)}
                                      className="rounded border border-[var(--ui-border)] px-2 py-1 text-[11px] text-[var(--ui-ink-muted)]"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      setConfirmRemoveUid(member.ownerId)
                                    }
                                    title="Remove user from Conservatory directory"
                                    className="inline-flex items-center gap-1 rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2 py-1 text-[11px] font-medium text-red-500 hover:border-red-500"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span>Remove</span>
                                  </button>
                                ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
          {/* Founding Cohort Cap & Priority Waitlist Queue (integrated inside Users & Roles) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={(e) => void handleSaveCohortCap(e)}
              className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] lg:col-span-5"
            >
              <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                Founding Cohort Cap
              </h2>
              <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
                Control complimentary founding seats and waitlist intake.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="console-founder-cap"
                    className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                  >
                    Founder Free Cap
                  </label>
                  <input
                    id="console-founder-cap"
                    type="number"
                    min={0}
                    max={10000}
                    value={capInput}
                    onChange={(e) => setCapInput(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 font-mono-tabular text-sm text-[var(--ui-ink)]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-[var(--ui-ink-secondary)]">
                    Seats Claimed
                  </span>
                  <div className="mt-1.5 rounded-md border border-[var(--ui-border)] bg-[var(--ui-bg)] px-3 py-2 font-mono-tabular text-sm font-semibold text-[var(--ui-ink)]">
                    {founderCount} / {founderCap}
                  </div>
                </div>
              </div>
              <label className="mt-4 inline-flex items-center gap-2 text-xs text-[var(--ui-ink)]">
                <input
                  type="checkbox"
                  checked={waitlistOpenInput}
                  onChange={(e) => setWaitlistOpenInput(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--ui-accent-vivid)]"
                />
                <span>Accept new waitlist applications when cohort is full</span>
              </label>
              <div className="mt-5">
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-sheen inline-flex items-center gap-2 rounded-md bg-[var(--ui-accent-vivid)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Cohort Cap</span>
                </button>
              </div>
            </form>

            <section className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                    Priority Waitlist Queue ({waitlist.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--ui-ink-secondary)]">
                    Admit applicants directly into Founding or Creator plans.
                  </p>
                </div>
              </div>
              {waitlist.length === 0 ? (
                <p className="mt-4 text-xs text-[var(--ui-ink-secondary)]">
                  No waitlist applicants yet.
                </p>
              ) : (
                <div className="mt-4 max-h-64 overflow-auto rounded-md border border-[var(--ui-border)]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                      <tr>
                        <th className="px-3 py-2.5">Applicant</th>
                        <th className="px-3 py-2.5">Note</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-3 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--ui-border)]">
                      {waitlist.map((entry) => (
                        <tr key={entry.id}>
                          <td className="px-3 py-2.5">
                            <div className="font-medium text-[var(--ui-ink)]">
                              {entry.displayName}
                            </div>
                            <div className="font-mono-tabular text-[11px] text-[var(--ui-ink-muted)]">
                              {entry.email}
                            </div>
                          </td>
                          <td className="max-w-xs px-3 py-2.5 text-[var(--ui-ink-secondary)]">
                            {entry.note || "—"}
                          </td>
                          <td className="px-3 py-2.5 font-mono-tabular uppercase text-[var(--ui-accent)]">
                            {entry.status}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            {entry.status !== "admitted" && (
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleAdmitWaitlist(entry, "founder")
                                  }
                                  className="rounded-md bg-[var(--ui-accent-vivid)] px-2.5 py-1 text-[11px] font-semibold text-white"
                                >
                                  Admit Founder
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleAdmitWaitlist(entry, "creator")
                                  }
                                  className="rounded-md border border-[var(--ui-border-strong)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)]"
                                >
                                  Grant Creator
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: SMTP & EMAIL (2-Column Relay + Admin Vault + Live Test)   */}
      {/* ================================================================ */}
      {activeTab === "email" && (
        <div className="space-y-6">
          {/* Primary 2-Column Split Grid matching Platform Operations & Analytics layout */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            {/* LEFT COLUMN: Outbound SMTP Relay Configuration */}
            <form
              onSubmit={(e) => void handleSaveEmailConfig(e)}
              className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)] lg:col-span-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[var(--ui-ink)]">
                    Outbound SMTP Relay Configuration
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                    Non-secret relay settings sync securely to Firestore. SMTP
                    authentication passwords remain strictly in server Secrets
                    (SMTP_USER / SMTP_PASS).
                  </p>
                </div>

                {/* Compact Delivery Provider Selector */}
                <div className="flex flex-col items-end gap-1">
                  <select
                    id="email-provider"
                    aria-label="Email Delivery Provider"
                    value={emailConfig.provider}
                    onChange={(e) =>
                      setEmailConfig((prev) => ({
                        ...prev,
                        provider: e.target.value as AdminEmailProvider,
                      }))
                    }
                    className="rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ui-ink)]"
                  >
                    <option value="smtp">Custom SMTP Relay</option>
                    <option value="resend">Resend HTTPS API</option>
                    <option value="sendgrid">SendGrid v3 Mail API</option>
                    <option value="firebase_only">Firebase Auth Only</option>
                  </select>
                  <span className="font-mono-tabular text-[10px]">
                    {emailProviderConfigured ? (
                      <span className="inline-flex items-center gap-1 text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Relay Ready</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-500">
                        <AlertTriangle className="h-3 w-3" />
                        <span>Credentials Needed</span>
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                {/* Row 1: SMTP Hostname + Port */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label
                      htmlFor="smtp-host"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      SMTP Hostname
                    </label>
                    <input
                      id="smtp-host"
                      type="text"
                      maxLength={200}
                      value={emailConfig.smtpHost}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          smtpHost: e.target.value,
                        }))
                      }
                      placeholder="smtp.hostinger.com"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label
                      htmlFor="smtp-port"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Port
                    </label>
                    <select
                      id="smtp-port"
                      value={emailConfig.smtpPort}
                      onChange={(e) => {
                        const port = Number(e.target.value) || 465;
                        setEmailConfig((prev) => ({
                          ...prev,
                          smtpPort: port,
                          smtpSecure: port === 465 ? true : port === 587 ? false : prev.smtpSecure,
                        }));
                      }}
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2.5 text-sm text-[var(--ui-ink)]"
                    >
                      <option value={465}>465 (TLS / SSL)</option>
                      <option value={587}>587 (STARTTLS)</option>
                      <option value={2525}>2525 (Alt Relay)</option>
                      <option value={25}>25 (Standard)</option>
                      {![465, 587, 2525, 25].includes(emailConfig.smtpPort) && (
                        <option value={emailConfig.smtpPort}>
                          {emailConfig.smtpPort} (Custom)
                        </option>
                      )}
                    </select>
                  </div>
                </div>

                {/* Row 2: Sender Display Name + From Email Address */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="email-from-name"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Sender Display Name
                    </label>
                    <input
                      id="email-from-name"
                      type="text"
                      required
                      maxLength={120}
                      value={emailConfig.fromName}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          fromName: e.target.value,
                        }))
                      }
                      placeholder="MPN Conservatory"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="email-from-address"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      From Email Address
                    </label>
                    <input
                      id="email-from-address"
                      type="email"
                      maxLength={254}
                      value={emailConfig.fromEmail}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          fromEmail: e.target.value,
                        }))
                      }
                      placeholder="studio@eigenia.nl"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>
                </div>

                {/* Row 3: Reply-To Address + Support & Alerts Inbox */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="email-reply-to"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Reply-To Address (Optional)
                    </label>
                    <input
                      id="email-reply-to"
                      type="email"
                      maxLength={254}
                      value={emailConfig.replyToEmail}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          replyToEmail: e.target.value,
                        }))
                      }
                      placeholder="support@eigenia.app"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="email-support-address"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Support &amp; Alerts Inbox
                    </label>
                    <input
                      id="email-support-address"
                      type="email"
                      maxLength={254}
                      value={emailConfig.supportEmail}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          supportEmail: e.target.value,
                        }))
                      }
                      placeholder="support@eigenia.app"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>
                </div>

                {/* Checkboxes */}
                <div className="space-y-2.5 pt-2">
                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]">
                    <input
                      type="checkbox"
                      checked={emailConfig.smtpSecure}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          smtpSecure: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[var(--ui-accent-vivid)]"
                    />
                    <span>
                      Force implicit TLS/SSL connection (standard for port 465)
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]">
                    <input
                      type="checkbox"
                      checked={emailConfig.autoReplyEnabled}
                      onChange={(e) =>
                        setEmailConfig((prev) => ({
                          ...prev,
                          autoReplyEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded accent-[var(--ui-accent-vivid)]"
                    />
                    <span>
                      Dispatch automated support &amp; waitlist replies to
                      incoming inquiries
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--ui-ink-secondary)] hover:text-[var(--ui-ink)]">
                    <input
                      type="checkbox"
                      checked={welcomeEnabled}
                      onChange={(e) => {
                        if (welcomeTemplateIndex >= 0) {
                          updateTemplateField(welcomeTemplateIndex, {
                            enabled: e.target.checked,
                          });
                        }
                      }}
                      className="h-4 w-4 rounded accent-[var(--ui-accent-vivid)]"
                    />
                    <span>
                      Send welcome &amp; onboarding briefing to newly registered
                      composers
                    </span>
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={busy}
                    className="btn-sheen inline-flex items-center gap-2 rounded-md bg-[var(--ui-accent-vivid)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save SMTP Configuration</span>
                  </button>
                </div>
              </div>
            </form>

            {/* RIGHT COLUMN: Stacked SMTP Authentication Credentials + Verify & Send Test Email */}
            <div className="space-y-6 lg:col-span-5">
              {/* Card A: SMTP Authentication Credentials (Server Admin Vault) */}
              <form
                onSubmit={(e) => void handleSaveSmtpCredentials(e)}
                className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                    SMTP Authentication Credentials
                  </h2>
                  <span className="shrink-0 font-mono-tabular text-[11px] font-semibold text-emerald-500">
                    Admin Vault
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ui-ink-secondary)]">
                  Encrypted with AES-256-GCM on the server (never stored in
                  Firestore or returned to the browser).
                </p>

                <div className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="vault-smtp-user"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      SMTP Username (SMTP_USER)
                    </label>
                    <input
                      id="vault-smtp-user"
                      type="text"
                      required
                      maxLength={200}
                      value={vaultSmtpUser}
                      onChange={(e) => setVaultSmtpUser(e.target.value)}
                      placeholder="jim@eigenia.nl"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="vault-smtp-pass"
                        className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                      >
                        SMTP Password (SMTP_PASS)
                      </label>
                      {smtpVault?.hasPassword ? (
                        <span className="font-mono-tabular text-[11px] font-medium text-emerald-500">
                          Saved &amp; encrypted
                        </span>
                      ) : (
                        <span className="font-mono-tabular text-[11px] font-medium text-amber-500">
                          Not configured
                        </span>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        id="vault-smtp-pass"
                        type={showVaultPassword ? "text" : "password"}
                        autoComplete="new-password"
                        maxLength={512}
                        value={vaultSmtpPass}
                        onChange={(e) => setVaultSmtpPass(e.target.value)}
                        placeholder={
                          smtpVault?.hasPassword
                            ? "Leave blank to keep existing password, or enter new"
                            : "Enter SMTP relay password or app password"
                        }
                        className="w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] py-2.5 pl-3.5 pr-10 text-sm text-[var(--ui-ink)]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowVaultPassword((v) => !v)}
                        aria-label={
                          showVaultPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                      >
                        {showVaultPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={vaultBusy}
                      className="btn-sheen inline-flex items-center gap-2 rounded-md bg-[var(--ui-accent-vivid)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Save SMTP Credentials</span>
                    </button>
                    <button
                      type="button"
                      disabled={vaultBusy || !smtpVault?.hasOverride}
                      onClick={() => void handleClearSmtpCredentials()}
                      className="glow-outline-hover inline-flex items-center gap-1.5 rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--ui-ink)] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Clear Override</span>
                    </button>
                  </div>

                  <p className="text-[11px] text-[var(--ui-ink-muted)]">
                    {smtpVault?.updatedAtIso
                      ? `Last updated ${new Date(
                          smtpVault.updatedAtIso
                        ).toLocaleString()} by ${smtpVault.updatedBy || ADMIN_EMAIL}`
                      : smtpVault?.source === "env"
                      ? "Active credentials loaded from server environment secrets."
                      : "Enter your SMTP username and password above to enable encrypted server relay."}
                  </p>
                </div>
              </form>

              {/* Card B: Verify & Send Test Email */}
              <form
                onSubmit={(e) => void handleSendTestEmail(e)}
                className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]"
              >
                <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                  Verify &amp; Send Test Email
                </h2>

                <div className="mt-4 space-y-4">
                  <div>
                    <label
                      htmlFor="test-email-to"
                      className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                    >
                      Test Recipient Email
                    </label>
                    <input
                      id="test-email-to"
                      type="email"
                      required
                      value={testRecipient}
                      onChange={(e) => setTestRecipient(e.target.value)}
                      placeholder="mckenneyengineers@gmail.com"
                      className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3.5 py-2.5 text-sm text-[var(--ui-ink)]"
                    />
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowCustomTestFields((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                    >
                      {showCustomTestFields ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {showCustomTestFields
                          ? "Hide custom subject & message"
                          : "Customize test subject & message"}
                      </span>
                    </button>

                    {showCustomTestFields && (
                      <div className="mt-3 space-y-3">
                        <div>
                          <label
                            htmlFor="test-email-subject"
                            className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                          >
                            Test Subject
                          </label>
                          <input
                            id="test-email-subject"
                            type="text"
                            required
                            maxLength={200}
                            value={testSubject}
                            onChange={(e) => setTestSubject(e.target.value)}
                            className="mt-1 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="test-email-body"
                            className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                          >
                            Test Message Body
                          </label>
                          <textarea
                            id="test-email-body"
                            rows={3}
                            required
                            maxLength={6000}
                            value={testBody}
                            onChange={(e) => setTestBody(e.target.value)}
                            className="mt-1 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--ui-inverse-bg)] px-4 py-2.5 text-sm font-semibold text-[var(--ui-inverse-ink)] transition-opacity hover:opacity-90 disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {busy
                        ? "Running SMTP Verification…"
                        : "Run Live SMTP Verification"}
                    </span>
                  </button>

                  {testVerifyFeedback && (
                    <div
                      className={`rounded-md border px-3 py-2.5 text-xs leading-relaxed ${
                        testVerifyFeedback.tone === "success"
                          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : testVerifyFeedback.tone === "error"
                          ? "border-red-500/40 bg-red-500/10 text-red-500"
                          : "border-[var(--ui-border-strong)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)]"
                      }`}
                    >
                      {testVerifyFeedback.text}
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>

          {/* Below-the-Fold Full-Width: Automatic Responses & Notification Templates */}
          <form
            onSubmit={(e) => void handleSaveEmailConfig(e)}
            className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--ui-border)] pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
                  Auto-Responder &amp; Lifecycle Notification Templates
                </h2>
                <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
                  Customize automated support replies and transactional
                  templates. Supported tokens: {"{{name}}"} · {"{{email}}"} ·{" "}
                  {"{{tier}}"} · {"{{reason}}"}
                </p>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="btn-sheen inline-flex items-center gap-2 rounded-md bg-[var(--ui-accent-vivid)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--ui-accent-hover)] disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Templates &amp; Auto-Reply</span>
              </button>
            </div>

            {/* Auto-Reply Editor */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-b border-[var(--ui-border)] pb-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <label
                  htmlFor="auto-reply-subject"
                  className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                >
                  Automatic Reply Subject
                </label>
                <input
                  id="auto-reply-subject"
                  type="text"
                  maxLength={200}
                  value={emailConfig.autoReplySubject}
                  onChange={(e) =>
                    setEmailConfig((prev) => ({
                      ...prev,
                      autoReplySubject: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                />
              </div>
              <div className="lg:col-span-7">
                <label
                  htmlFor="auto-reply-body"
                  className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                >
                  Automatic Reply Body
                </label>
                <textarea
                  id="auto-reply-body"
                  rows={3}
                  maxLength={4000}
                  value={emailConfig.autoReplyBody}
                  onChange={(e) =>
                    setEmailConfig((prev) => ({
                      ...prev,
                      autoReplyBody: e.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-bg)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                />
              </div>
            </div>

            {/* Lifecycle Templates Grid */}
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {emailConfig.templates.map((tpl, idx) => (
                <div
                  key={tpl.key}
                  className="rounded-lg border border-[var(--ui-border)] bg-[var(--ui-bg)] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs font-semibold text-[var(--ui-ink)]">
                      {tpl.name}
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ui-ink-secondary)]">
                      <input
                        type="checkbox"
                        checked={tpl.enabled}
                        onChange={(e) =>
                          updateTemplateField(idx, {
                            enabled: e.target.checked,
                          })
                        }
                        className="accent-[var(--ui-accent-vivid)]"
                      />
                      <span>Enabled</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    aria-label={`${tpl.name} subject`}
                    maxLength={200}
                    value={tpl.subject}
                    onChange={(e) =>
                      updateTemplateField(idx, { subject: e.target.value })
                    }
                    className="mt-2.5 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                  <textarea
                    rows={3}
                    aria-label={`${tpl.name} body`}
                    maxLength={4000}
                    value={tpl.body}
                    onChange={(e) =>
                      updateTemplateField(idx, { body: e.target.value })
                    }
                    className="mt-2 w-full rounded-md border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-1.5 text-xs text-[var(--ui-ink)]"
                  />
                </div>
              ))}
            </div>
          </form>

          {/* Sent Email & Verification Audit Trail */}
          <section className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
            <h2 className="font-display text-xl font-semibold text-[var(--ui-ink)]">
              Sent Email &amp; Verification Log ({emailLogs.length})
            </h2>
            <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
              Immutable ledger of SMTP test verifications, password resets, and
              account notifications.
            </p>
            {emailLogs.length === 0 ? (
              <p className="mt-4 text-xs text-[var(--ui-ink-secondary)]">
                Dispatched notifications, password resets, and test emails will
                appear here.
              </p>
            ) : (
              <div className="mt-4 max-h-[340px] overflow-auto rounded-md border border-[var(--ui-border)]">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                    <tr>
                      <th className="px-3 py-2.5">Recipient</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ui-border)]">
                    {emailLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-3 py-2.5">
                          <div className="font-mono-tabular text-[11px] font-medium text-[var(--ui-ink)]">
                            {log.recipientEmail}
                          </div>
                          <div className="max-w-[360px] truncate text-[11px] text-[var(--ui-ink-muted)]">
                            {log.detail || log.subject}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-[10px] uppercase text-[var(--ui-ink-secondary)]">
                          {log.category.replace(/_/g, " ")}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-[10px] uppercase">
                          <span
                            className={
                              log.status === "sent"
                                ? "font-semibold text-emerald-500"
                                : log.status === "not_configured"
                                ? "font-semibold text-amber-500"
                                : "font-semibold text-red-500"
                            }
                          >
                            {log.status.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono-tabular text-[10px] text-[var(--ui-ink-muted)]">
                          {formatShortDate(log.createdAtIso)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 4: API KEY MANAGEMENT                                        */}
      {/* ================================================================ */}
      {activeTab === "keys" && (
        <div className="space-y-6">
          {/* One-Time Key Reveal Banner */}
          {revealedKeyOnce && (
            <section className="rounded-[var(--ui-radius-card)] border-2 border-[var(--ui-accent)] bg-[var(--ui-accent-soft)] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-mono-tabular text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
                  Copy Your New API Key Now — Shown Only Once
                </div>
                <button
                  type="button"
                  onClick={() => setRevealedKeyOnce(null)}
                  className="text-xs text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
                >
                  Dismiss
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] px-3 py-2 font-mono-tabular text-xs text-[var(--ui-ink)]">
                  {revealedKeyOnce}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopyRevealedKey()}
                  className="btn-sheen inline-flex items-center gap-1.5 rounded bg-[var(--ui-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--ui-accent-ink)]"
                >
                  {copiedKey ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Key</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          )}

          {/* Issue New Scoped API Key */}
          <form
            onSubmit={(e) => void handleCreateApiKey(e)}
            className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]"
          >
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
              Issued Conservatory Platform Keys
            </div>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[var(--ui-ink)]">
              Generate Scoped API Key
            </h2>
            <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
              Keys are generated cryptographically on the server and persisted
              only as a SHA-256 hash and non-secret prefix.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="new-key-name"
                  className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                >
                  Key Label
                </label>
                <input
                  id="new-key-name"
                  type="text"
                  required
                  maxLength={120}
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g., Stage Cue Automation"
                  className="mt-1.5 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-key-desc"
                  className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                >
                  Purpose / Notes
                </label>
                <input
                  id="new-key-desc"
                  type="text"
                  maxLength={300}
                  value={newKeyDescription}
                  onChange={(e) => setNewKeyDescription(e.target.value)}
                  placeholder="Optional integration notes"
                  className="mt-1.5 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3 py-2 text-xs text-[var(--ui-ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-key-rate"
                  className="block text-xs font-medium text-[var(--ui-ink-secondary)]"
                >
                  Rate Limit (requests / min)
                </label>
                <input
                  id="new-key-rate"
                  type="number"
                  min={1}
                  max={10000}
                  value={newKeyRateLimit}
                  onChange={(e) =>
                    setNewKeyRateLimit(Number(e.target.value) || 60)
                  }
                  className="mt-1.5 w-full rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-3 py-2 font-mono-tabular text-xs text-[var(--ui-ink)]"
                />
              </div>
            </div>

            <div className="mt-4">
              <span className="block text-xs font-medium text-[var(--ui-ink-secondary)]">
                Authorized Scopes
              </span>
              <div className="mt-2 flex flex-wrap gap-3">
                {API_KEY_SCOPE_OPTIONS.map((scope) => (
                  <label
                    key={scope.id}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--ui-ink)]"
                  >
                    <input
                      type="checkbox"
                      checked={newKeyScopes.includes(scope.id)}
                      onChange={() => toggleNewKeyScope(scope.id)}
                    />
                    <span>{scope.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <button
                type="submit"
                disabled={busy}
                className="btn-sheen inline-flex items-center gap-1.5 rounded bg-[var(--ui-accent)] px-4 py-2 text-xs font-semibold text-[var(--ui-accent-ink)] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Generate API Key</span>
              </button>
            </div>
          </form>

          {/* Issued Keys Registry */}
          <section className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
            <h3 className="font-mono-tabular text-xs font-semibold uppercase tracking-[0.12em] text-[var(--ui-ink-muted)]">
              Issued Keys ({apiKeys.length})
            </h3>
            {apiKeys.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--ui-ink-secondary)]">
                No Conservatory platform API keys have been issued yet.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded border border-[var(--ui-border)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                    <tr>
                      <th className="px-3 py-2.5">Name</th>
                      <th className="px-3 py-2.5">Prefix</th>
                      <th className="px-3 py-2.5">Scopes</th>
                      <th className="px-3 py-2.5">Limit</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ui-border)]">
                    {apiKeys.map((k) => (
                      <tr key={k.id}>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[var(--ui-ink)]">
                            {k.name}
                          </div>
                          {k.description && (
                            <div className="text-[11px] text-[var(--ui-ink-muted)]">
                              {k.description}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                          {k.keyPrefix}••••
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-[11px] text-[var(--ui-ink-secondary)]">
                          {k.scopes.join(" · ")}
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-[11px] text-[var(--ui-ink)]">
                          {k.rateLimitPerMin}/min
                        </td>
                        <td className="px-3 py-2.5 font-mono-tabular text-[10px] uppercase">
                          <span
                            className={
                              k.status === "active"
                                ? "font-semibold text-[var(--ui-accent)]"
                                : "font-semibold text-red-500"
                            }
                          >
                            {k.status}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleKeyStatus(k)}
                              className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent)]"
                            >
                              {k.status === "active" ? "Revoke" : "Restore"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteApiKey(k)}
                              className="rounded border border-[var(--ui-border-strong)] bg-[var(--ui-surface-subtle)] px-2 py-1 text-[11px] text-red-500 hover:border-red-500"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Server Environment Integration Health (Boolean Configured/Missing Only) */}
          <section className="arch-card rounded-xl border border-[var(--ui-border-strong)] bg-[var(--ui-surface)] p-6 shadow-[var(--ui-shadow-card)]">
            <div className="font-mono-tabular text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--ui-accent)]">
              Server-Side Environment Secrets
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-[var(--ui-ink)]">
              Upstream Provider Key Health
            </h2>
            <p className="mt-1 text-xs text-[var(--ui-ink-secondary)]">
              Displays live presence status only. Secret values remain strictly
              on the server runtime and are never transmitted to the browser.
            </p>
            <div className="mt-4 overflow-x-auto rounded border border-[var(--ui-border)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--ui-surface-subtle)] font-mono-tabular text-[10px] uppercase tracking-[0.1em] text-[var(--ui-ink-muted)]">
                  <tr>
                    <th className="px-3 py-2.5">Integration</th>
                    <th className="px-3 py-2.5">Environment Variable</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ui-border)]">
                  {(systemStatus?.integrations ?? []).map((item) => (
                    <tr key={item.envVar}>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[var(--ui-ink)]">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[var(--ui-ink-muted)]">
                          {item.description}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular text-[11px] text-[var(--ui-ink)]">
                        {item.envVar}
                      </td>
                      <td className="px-3 py-2.5 font-mono-tabular text-[10px] uppercase text-[var(--ui-ink-muted)]">
                        {item.category}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-tabular text-[11px] font-semibold">
                        <span
                          className={
                            item.configured
                              ? "text-[var(--ui-accent)]"
                              : "text-amber-500"
                          }
                        >
                          {item.configured ? "Configured" : "Not Set"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
