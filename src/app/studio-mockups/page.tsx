import type { Metadata } from "next";
import { StudioMockupsShowcase } from "@/components/studio-mockups/StudioMockupsShowcase";

export const metadata: Metadata = {
  title: "Studio Architecture Mockups — MPN Conservatory",
  description:
    "Review four zero-feature-loss Conductor Studio architectures: DAW Mode-Bar, Draggable Real-Panel Bento Grid, Score-Centered Workbench, and Progressive Focus Studio across Phone, Tablet, and Desktop.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function StudioMockupsPage() {
  return <StudioMockupsShowcase />;
}
