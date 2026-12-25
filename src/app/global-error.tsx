"use client";

import { useEffect } from "react";
import {
  APP_NAME,
  APP_VERSION,
  SUPPORT_EMAIL,
  buildSupportMailtoHref,
} from "@/lib/app-meta";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[MPN Conservatory Global Error]", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-[100dvh] items-center justify-center bg-[#efeff2] px-5 py-12 font-sans text-[#111214] antialiased dark:bg-[#0b0c0e] dark:text-[#f6f7f9]">
        <div className="w-full max-w-md rounded-xl border border-[#d8d9e0] bg-white p-7 text-center shadow-lg dark:border-[#262932] dark:bg-[#141519]">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#737682]">
            {APP_NAME} · v{APP_VERSION}
          </p>
          <h1 className="mt-2 text-2xl font-semibold">
            Application recovery required
          </h1>
          <p className="mt-2.5 text-sm text-[#53565f] dark:text-[#a7abb6]">
            An unexpected error interrupted the Conservatory shell. Reloading will restore your workspace cleanly.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="rounded-lg bg-[#d94e04] px-4 py-2 text-sm font-medium text-white hover:bg-[#b84000]"
            >
              Reload Workspace
            </button>
            <a
              href="/studio"
              className="rounded-lg border border-[#d8d9e0] px-4 py-2 text-sm font-medium hover:bg-[#e6e7ec] dark:border-[#262932] dark:hover:bg-[#1c1e24]"
            >
              Open Studio
            </a>
          </div>
          <p className="mt-5 text-xs text-[#737682]">
            Support:{" "}
            <a
              href={buildSupportMailtoHref("Global shell error")}
              className="font-medium text-[#d94e04] hover:underline"
            >
              {SUPPORT_EMAIL}
            </a>
          </p>
        </div>
      </body>
    </html>
  );
}
