"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CreditCard,
  Eye,
  Mic,
  Music,
  Wand2,
} from "lucide-react";
import { useAuth } from "@/context/AppProviders";

const MOBILE_TABS = [
  { href: "/studio", label: "Studio", icon: Music },
  { href: "/observatory", label: "Cinema", icon: Eye },
  { href: "/mpn-conductor", label: "Wizard", icon: Wand2 },
  { href: "/scripts", label: "Scripts", icon: BookOpen },
  { href: "/voice-lab", label: "Voice", icon: Mic },
  { href: "/pricing", label: "Plans", icon: CreditCard },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const { isAdmin } = useAuth();

  return (
    <nav
      aria-label="Mobile workspace navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--ui-border-strong)] bg-[var(--ui-surface)]/95 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-6">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active =
            pathname === tab.href ||
            (tab.href !== "/" && pathname?.startsWith(`${tab.href}/`));
          const label =
            tab.href === "/pricing" && isAdmin ? "Admin" : tab.label;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-medium transition-colors ${
                active
                  ? "text-[var(--ui-accent)]"
                  : "text-[var(--ui-ink-muted)] hover:text-[var(--ui-ink)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
