import type { Metadata } from "next";
import { ObservatoryWorkspace } from "@/components/ObservatoryWorkspace";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export const metadata: Metadata = {
  title:
    "Diagnostic Observatory (Paused Preview) — MPN Conservatory | Powered by Eigenia",
  description:
    "Diagnostic Observatory preview route — currently paused while Studio, Wizard, and Voice Lab workflows are prioritized.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function ObservatoryPage() {
  return (
    <StudioAuthGate workspaceLabel="Diagnostic Observatory">
      <ObservatoryWorkspace />
    </StudioAuthGate>
  );
}
