import React, { Suspense } from "react";
import { LargeFileVaultWorkspace } from "@/components/LargeFileVaultWorkspace";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export default function VaultPage() {
  return (
    <StudioAuthGate workspaceLabel="Large File Vault">
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-[var(--ui-ink-muted)]">
            Loading Large File Vault…
          </div>
        }
      >
        <LargeFileVaultWorkspace />
      </Suspense>
    </StudioAuthGate>
  );
}
