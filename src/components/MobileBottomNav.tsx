"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  Eye,
  FolderArchive,
  Mic,
  Music,
  Shield,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";

const MOBILE_TABS = [
  { href: "/studio", label: "Studio", icon: Music },
  { href: "/observatory", label: "Cinema", icon: Eye },
  { href: "/mpn-conductor", label: "Wizard", icon: Wand2 },
  { href: "/scripts", label: "Scripts", icon: BookOpen },
  { href: "/voice-lab", label: "Voice", icon: Mic },
  { href: "/vault", label: "Vault", icon: FolderArchive },
  { href: "/pricing", label: "Plans", icon: CreditCard },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ui-border-strong)] bg-[var(--ui-surface-glass-scrolled)] shadow-[0_-8px_28px_-12px_rgba(10,11,14,0.22)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:hidden"
    >
      <div className="mx-auto grid w-full max-w-2xl grid-cols-7">
        {MOBILE_TABS.map((tab) => {
          const isAdminSlot = tab.href === "/pricing" && isAdmin;
          const Icon = isAdminSlot ? Shield : tab.icon;
          const targetHref = isAdminSlot ? "/admin" : tab.href;
          const active =
            pathname === targetHref ||
            (targetHref !== "/" && pathname?.startsWith(`${targetHref}/`));
          const label = isAdminSlot ? "Admin" : tab.label;

          return (
            <Link
              key={tab.href}
              href={targetHref}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[54px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-medium transition-all active:scale-95 ${
                active
                  ? "text-[var(--ui-accent)]"
                  : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-7 rounded-full bg-[var(--ui-accent-vivid)] shadow-[0_0_10px_var(--ui-accent-glow)]"
                />
              )}
              <Icon
                className={`h-4 w-4 transition-transform ${
                  active ? "scale-105" : ""
                }`}
              />
              <span className="max-w-full truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
