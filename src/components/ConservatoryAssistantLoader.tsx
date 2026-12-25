"use client";

import dynamic from "next/dynamic";

const ConservatoryAssistantDock = dynamic(
  () =>
    import("@/components/ConservatoryAssistantDock").then(
      (mod) => mod.ConservatoryAssistantDock
    ),
  { ssr: false }
);

export function ConservatoryAssistantLoader() {
  return <ConservatoryAssistantDock />;
}
