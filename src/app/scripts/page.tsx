import React, { Suspense } from "react";
import { ScriptLibraryWorkspace } from "@/components/ScriptLibraryWorkspace";

export default function ScriptsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm text-[#78716C]">
          Loading Play Script Library…
        </div>
      }
    >
      <ScriptLibraryWorkspace />
    </Suspense>
  );
}
