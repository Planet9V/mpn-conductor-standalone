"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogIn, LogOut, Upload } from "lucide-react";
import { useAuth } from "@/context/AppProviders";

const NAV_ITEMS = [
  { href: "/", label: "Studio" },
  { href: "/observatory", label: "Observatory" },
  { href: "/mpn-conductor", label: "Wizard" },
  { href: "/scripts", label: "Scripts" },
  { href: "/voice-lab", label: "Voice Lab" },
  { href: "/wiki", label: "Wiki" },
];

export function NavigationHeader() {
  const pathname = usePathname();
  const { user, authReady, signIn, signOut } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DFD3] bg-[#FBF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element typographic wordmark */}
        <Link
          href="/"
          title="MPN Conservatory: The McKenney–Lacan Engine — Catastrophe & Cadence"
          className="font-display shrink-0 whitespace-nowrap text-2xl font-semibold tracking-tight text-[#1C1917] transition-colors hover:text-[#7C2D36]"
        >
          MPN Conservatory
        </Link>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-b-2 border-[#7C2D36] text-[#1C1917]"
                    : "text-[#57534E] hover:text-[#1C1917]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Auth status & primary Import Script action */}
        <div className="flex shrink-0 items-center gap-2.5">
          {authReady && (
            <>
              {user ? (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  title={`Signed in as ${user.email ?? user.displayName ?? "Composer"} — click to sign out`}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[#E5DFD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#D4CBB9] hover:text-[#1C1917]"
                >
                  <span className="max-w-[110px] truncate">
                    {user.displayName?.split(" ")[0] || user.email?.split("@")[0] || "Account"}
                  </span>
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded border border-[#E5DFD3] bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#7C2D36] hover:text-[#7C2D36]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </button>
              )}
            </>
          )}

          <Link
            href="/scripts?import=1"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded bg-[#7C2D36] px-3 py-1.5 text-xs font-semibold text-[#FBF9F5] transition-colors hover:bg-[#63222A]"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import Play</span>
          </Link>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#E5DFD3] px-4 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap shrink-0 rounded px-2.5 py-1 text-xs font-medium ${
                active
                  ? "bg-[#7C2D36] text-[#FBF9F5]"
                  : "text-[#57534E] hover:bg-[#F4EFE6]"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
