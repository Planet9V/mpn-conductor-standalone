"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  FolderArchive,
  GraduationCap,
  Music,
} from "lucide-react";

const MOBILE_TABS = [
  { href: "/studio", label: "Studio", icon: Music },
  { href: "/scripts", label: "Scripts", icon: BookOpen },
  { href: "/epochs", label: "Academy", icon: GraduationCap },
  { href: "/vault", label: "Vault", icon: FolderArchive },
];

export function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ui-border-strong)] bg-[var(--ui-surface-glass-scrolled)] shadow-[0_-8px_28px_-12px_rgba(10,11,14,0.22)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:hidden"
    >
      <div className="mx-auto grid w-full max-w-2xl grid-cols-4">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            pathname === tab.href ||
            (tab.href !== "/" && pathname?.startsWith(`${tab.href}/`));

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] font-medium transition-all active:scale-95 ${
                active
                  ? "text-[var(--ui-accent)]"
                  : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 top-0 h-[2px] bg-[var(--ui-accent)]"
                />
              )}
              <Icon
                className={`h-4 w-4 transition-transform ${
                  active ? "scale-105" : ""
                }`}
              />
              <span className="max-w-full truncate">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
