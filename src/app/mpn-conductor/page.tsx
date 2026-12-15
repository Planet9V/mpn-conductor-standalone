import { OrchestrationWizard } from "@/components/OrchestrationWizard";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export default function ConductorWizardPage() {
  return (
    <StudioAuthGate workspaceLabel="Orchestration Wizard">
      <OrchestrationWizard />
    </StudioAuthGate>
  );
}
