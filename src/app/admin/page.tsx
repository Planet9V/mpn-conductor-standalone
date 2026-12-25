import type { Metadata } from "next";
import { StudioAuthGate } from "@/components/StudioAuthGate";
import { AdminConsoleWorkspace } from "@/components/AdminConsoleWorkspace";

export const metadata: Metadata = {
  title: "Platform Operations & Analytics — MPN Conservatory | Powered by Eigenia",
  description:
    "Platform usage analytics, site visits, user lifecycle management, transactional email hosting, and scoped API key governance — Powered by Eigenia.",
};

export default function AdminPage() {
  return (
    <StudioAuthGate workspaceLabel="Admin Control Center">
      <AdminConsoleWorkspace />
    </StudioAuthGate>
  );
}
