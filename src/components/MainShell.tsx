"use client";

import React, { type ReactNode } from "react";
import { usePathname } from "next/navigation";

export function MainShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isFullBleed = pathname === "/" || pathname === "/wiki";

  if (isFullBleed) {
    return <main className="w-full overflow-x-clip">{children}</main>;
  }

  return (
    <main className="mx-auto max-w-[1680px] px-4 py-5 sm:px-6 lg:px-8">
      {children}
    </main>
  );
}
