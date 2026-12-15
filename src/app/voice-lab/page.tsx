import { VoiceLabWorkspace } from "@/components/VoiceLabWorkspace";
import { StudioAuthGate } from "@/components/StudioAuthGate";

export default function VoiceLabPage() {
  return (
    <StudioAuthGate workspaceLabel="Voice Lab">
      <VoiceLabWorkspace />
    </StudioAuthGate>
  );
}
