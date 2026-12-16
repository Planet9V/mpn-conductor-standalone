import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  clearSmtpVaultCredentials,
  getSmtpVaultMetadata,
  resolveEffectiveSmtpAuth,
  saveSmtpVaultCredentials,
} from "../../src/lib/server/smtp-vault";

describe("smtp-vault AES-256-GCM server credential store", () => {
  const originalUser = process.env.SMTP_USER;
  const originalPass = process.env.SMTP_PASS;

  beforeEach(() => {
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    clearSmtpVaultCredentials();
  });

  afterEach(() => {
    clearSmtpVaultCredentials();
    if (originalUser === undefined) {
      delete process.env.SMTP_USER;
    } else {
      process.env.SMTP_USER = originalUser;
    }
    if (originalPass === undefined) {
      delete process.env.SMTP_PASS;
    } else {
      process.env.SMTP_PASS = originalPass;
    }
  });

  it("reports none when neither vault nor env credentials are set", () => {
    const meta = getSmtpVaultMetadata();
    expect(meta.hasOverride).toBe(false);
    expect(meta.source).toBe("none");
    expect(meta.hasPassword).toBe(false);
    expect(meta.smtpUser).toBe("");
    expect(resolveEffectiveSmtpAuth()).toEqual({
      user: "",
      pass: "",
      source: "none",
    });
  });

  it("encrypts and resolves SMTP credentials without exposing plaintext in metadata", () => {
    const secretPass = "super-secret-relay-password-9988!";
    const meta = saveSmtpVaultCredentials({
      smtpUser: "studio@eigenia.nl",
      smtpPass: secretPass,
      updatedBy: "mckenneyengineers@gmail.com",
    });

    expect(meta.hasOverride).toBe(true);
    expect(meta.source).toBe("vault");
    expect(meta.smtpUser).toBe("studio@eigenia.nl");
    expect(meta.hasPassword).toBe(true);
    expect(meta.updatedBy).toBe("mckenneyengineers@gmail.com");
    expect(meta.updatedAtIso).toBeTruthy();

    expect(JSON.stringify(meta)).not.toContain(secretPass);

    const resolved = resolveEffectiveSmtpAuth();
    expect(resolved).toEqual({
      user: "studio@eigenia.nl",
      pass: secretPass,
      source: "vault",
    });
  });

  it("preserves existing encrypted password when saving a new username with blank password", () => {
    saveSmtpVaultCredentials({
      smtpUser: "first@eigenia.nl",
      smtpPass: "initial-pass-1234",
      updatedBy: "mckenneyengineers@gmail.com",
    });

    const updatedMeta = saveSmtpVaultCredentials({
      smtpUser: "second@eigenia.nl",
      smtpPass: "",
      updatedBy: "mckenneyengineers@gmail.com",
    });

    expect(updatedMeta.smtpUser).toBe("second@eigenia.nl");
    expect(updatedMeta.hasPassword).toBe(true);

    const resolved = resolveEffectiveSmtpAuth();
    expect(resolved.user).toBe("second@eigenia.nl");
    expect(resolved.pass).toBe("initial-pass-1234");
    expect(resolved.source).toBe("vault");
  });

  it("falls back to server environment variables after clearing vault override", () => {
    process.env.SMTP_USER = "env-user@eigenia.nl";
    process.env.SMTP_PASS = "env-secret-pass";

    saveSmtpVaultCredentials({
      smtpUser: "vault-user@eigenia.nl",
      smtpPass: "vault-secret-pass",
      updatedBy: "mckenneyengineers@gmail.com",
    });

    expect(resolveEffectiveSmtpAuth().user).toBe("vault-user@eigenia.nl");
    expect(resolveEffectiveSmtpAuth().source).toBe("vault");

    const afterClear = clearSmtpVaultCredentials();
    expect(afterClear.hasOverride).toBe(false);
    expect(afterClear.source).toBe("env");
    expect(afterClear.smtpUser).toBe("env-user@eigenia.nl");
    expect(afterClear.hasPassword).toBe(true);

    const resolved = resolveEffectiveSmtpAuth();
    expect(resolved).toEqual({
      user: "env-user@eigenia.nl",
      pass: "env-secret-pass",
      source: "env",
    });
  });
});
