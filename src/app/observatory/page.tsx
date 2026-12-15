import type { Metadata } from "next";
import { ObservatoryWorkspace } from "@/components/ObservatoryWorkspace";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export const metadata: Metadata = {
  title:
    "Diagnostic Observatory & Concert Film Engine — MPN Conservatory",
  description:
    "Four-scale McKenney–Lacan psychometric calculus visualization, Thom Fold Dynamics, live acoustic waveform telemetry, opt-in cinema synthesis, and beat-locked archival film rendering.",
};

export default function ObservatoryPage() {
  return (
    <StudioAuthGate workspaceLabel="Diagnostic Observatory">
      <ObservatoryWorkspace />
    </StudioAuthGate>
  );
}
