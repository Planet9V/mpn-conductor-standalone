import crypto from "node:crypto";

export interface SmtpVaultMetadata {
  hasOverride: boolean;
  source: "vault" | "env" | "none";
  smtpUser: string;
  hasPassword: boolean;
  updatedAtIso: string | null;
  updatedBy: string | null;
}

interface EncryptedSmtpVaultRecord {
  smtpUser: string;
  ivHex: string | null;
  authTagHex: string | null;
  ciphertextHex: string | null;
  updatedAtIso: string;
  updatedBy: string;
}

interface SmtpVaultGlobalState {
  key: Buffer;
  record: EncryptedSmtpVaultRecord | null;
}

const GLOBAL_VAULT_SYMBOL = Symbol.for("mpn.conservatory.smtpVault.v1");

function getVaultState(): SmtpVaultGlobalState {
  const g = globalThis as unknown as Record<symbol, SmtpVaultGlobalState | undefined>;
  if (!g[GLOBAL_VAULT_SYMBOL]) {
    const envSecret = process.env.ADMIN_VAULT_SECRET?.trim();
    const key = envSecret
      ? crypto.scryptSync(envSecret, "mpn-conservatory-smtp-vault-v1", 32)
      : crypto.randomBytes(32);
    g[GLOBAL_VAULT_SYMBOL] = {
      key,
      record: null,
    };
  }
  return g[GLOBAL_VAULT_SYMBOL]!;
}

function encryptSecret(plaintext: string, key: Buffer): {
  ivHex: string;
  authTagHex: string;
  ciphertextHex: string;
} {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return {
    ivHex: iv.toString("hex"),
    authTagHex: authTag.toString("hex"),
    ciphertextHex: encrypted.toString("hex"),
  };
}

function decryptSecret(
  record: EncryptedSmtpVaultRecord,
  key: Buffer
): string | null {
  if (!record.ivHex || !record.authTagHex || !record.ciphertextHex) {
    return null;
  }
  try {
    const decipher = crypto.createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(record.ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(record.authTagHex, "hex"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(record.ciphertextHex, "hex")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}

export function getSmtpVaultMetadata(): SmtpVaultMetadata {
  const state = getVaultState();
  const envUser = process.env.SMTP_USER?.trim() || "";
  const envHasPass = Boolean(process.env.SMTP_PASS?.trim());

  if (state.record) {
    const vaultHasPass = Boolean(
      state.record.ciphertextHex && state.record.ivHex && state.record.authTagHex
    );
    return {
      hasOverride: true,
      source: "vault",
      smtpUser: state.record.smtpUser || envUser,
      hasPassword: vaultHasPass || envHasPass,
      updatedAtIso: state.record.updatedAtIso,
      updatedBy: state.record.updatedBy,
    };
  }

  if (envUser || envHasPass) {
    return {
      hasOverride: false,
      source: "env",
      smtpUser: envUser,
      hasPassword: envHasPass,
      updatedAtIso: null,
      updatedBy: null,
    };
  }

  return {
    hasOverride: false,
    source: "none",
    smtpUser: "",
    hasPassword: false,
    updatedAtIso: null,
    updatedBy: null,
  };
}

export function saveSmtpVaultCredentials(params: {
  smtpUser: string;
  smtpPass?: string;
  updatedBy: string;
}): SmtpVaultMetadata {
  const state = getVaultState();
  const cleanUser = params.smtpUser.trim().slice(0, 200);
  const cleanPass = typeof params.smtpPass === "string" ? params.smtpPass.trim() : "";

  let ivHex = state.record?.ivHex ?? null;
  let authTagHex = state.record?.authTagHex ?? null;
  let ciphertextHex = state.record?.ciphertextHex ?? null;

  if (cleanPass.length > 0) {
    const encrypted = encryptSecret(cleanPass.slice(0, 512), state.key);
    ivHex = encrypted.ivHex;
    authTagHex = encrypted.authTagHex;
    ciphertextHex = encrypted.ciphertextHex;
  }

  state.record = {
    smtpUser: cleanUser,
    ivHex,
    authTagHex,
    ciphertextHex,
    updatedAtIso: new Date().toISOString(),
    updatedBy: params.updatedBy.trim().toLowerCase().slice(0, 254),
  };

  return getSmtpVaultMetadata();
}

export function clearSmtpVaultCredentials(): SmtpVaultMetadata {
  const state = getVaultState();
  state.record = null;
  return getSmtpVaultMetadata();
}

export function resolveEffectiveSmtpAuth(overrideUser?: string): {
  user: string;
  pass: string;
  source: "vault" | "env" | "none";
} {
  const state = getVaultState();
  const envUser = process.env.SMTP_USER?.trim() || "";
  const envPass = process.env.SMTP_PASS?.trim() || "";

  if (state.record) {
    const vaultPass = decryptSecret(state.record, state.key) || "";
    const user =
      state.record.smtpUser ||
      (typeof overrideUser === "string" ? overrideUser.trim() : "") ||
      envUser;
    const pass = vaultPass || envPass;
    if (user || pass) {
      return {
        user,
        pass,
        source: vaultPass ? "vault" : envPass ? "env" : "none",
      };
    }
  }

  const fallbackUser =
    (typeof overrideUser === "string" && overrideUser.trim()) || envUser;
  if (fallbackUser || envPass) {
    return {
      user: fallbackUser,
      pass: envPass,
      source: envPass ? "env" : "none",
    };
  }

  return { user: "", pass: "", source: "none" };
}
