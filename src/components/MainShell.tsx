"use client";

import React, { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "./SiteFooter";

export function MainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isFullBleed = pathname === "/" || pathname === "/wiki";

  if (isFullBleed) {
    return (
      <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:min-h-[calc(100dvh-3.75rem)] md:pb-0">
        <main className="w-full flex-1 overflow-x-clip">{children}</main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col pb-[calc(3.75rem+env(safe-area-inset-bottom))] md:min-h-[calc(100dvh-3.75rem)] md:pb-0">
      <main
        data-testid="workspace-shell"
        className="mx-auto w-full max-w-[1680px] flex-1 overflow-x-clip py-5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
