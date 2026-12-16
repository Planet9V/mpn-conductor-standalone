import type { Metadata } from "next";
import { StudioAuthGate } from "@/components/StudioAuthGate";
import { AdminConsoleWorkspace } from "@/components/AdminConsoleWorkspace";

export const metadata: Metadata = {
  title: "Admin Control Center — MPN Conservatory",
  description:
    "Platform usage analytics, site visits, user lifecycle management, transactional email hosting, and scoped API key governance.",
};

export default function AdminPage() {
  return (
    <StudioAuthGate workspaceLabel="Admin Control Center">
      <AdminConsoleWorkspace />
    </StudioAuthGate>
  );
}
