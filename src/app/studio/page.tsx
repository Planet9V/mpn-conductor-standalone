import { ConductorWorkspace } from "@/components/ConductorWorkspace";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export default function StudioPage() {
  return (
    <StudioAuthGate workspaceLabel="Conservatory Studio">
      <ConductorWorkspace />
    </StudioAuthGate>
  );
}
