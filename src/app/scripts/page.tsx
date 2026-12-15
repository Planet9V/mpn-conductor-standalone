import React, { Suspense } from "react";
import { ScriptLibraryWorkspace } from "@/components/ScriptLibraryWorkspace";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export default function ScriptsPage() {
  return (
    <StudioAuthGate workspaceLabel="Play Archive & Script Library">
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-[#78716C]">
            Loading Play Script Library…
          </div>
        }
      >
        <ScriptLibraryWorkspace />
      </Suspense>
    </StudioAuthGate>
  );
}
