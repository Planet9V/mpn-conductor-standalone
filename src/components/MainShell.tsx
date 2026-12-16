"use client";

import React, { type ReactNode } from "react";
import { usePathname } from "next/navigation";

export function MainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isFullBleed = pathname === "/" || pathname === "/wiki";

  if (isFullBleed) {
    return (
      <main className="w-full overflow-x-clip pb-[calc(4.25rem+env(safe-area-inset-bottom))] md:pb-0">
        {children}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1680px] px-4 py-5 pb-[calc(5rem+env(safe-area-inset-bottom))] sm:px-6 md:pb-6 lg:px-8">
      {children}
    </main>
  );
}
