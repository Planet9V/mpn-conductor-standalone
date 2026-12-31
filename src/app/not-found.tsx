import Link from "next/link";
import { Compass, Music, Wand2, BookOpen, GraduationCap, FolderOpen, Mail } from "lucide-react";
import {
  APP_NAME,
  APP_VERSION,
  SUPPORT_EMAIL,
  buildSupportMailtoHref,
} from "@/lib/app-meta";

const QUICK_ROUTES = [
  { href: "/studio", label: "Conductor Studio", icon: Music },
  { href: "/mpn-conductor", label: "4-Step Wizard", icon: Wand2 },
  { href: "/scripts", label: "Script Library", icon: BookOpen },
  { href: "/epochs", label: "Academy", icon: GraduationCap },
  { href: "/vault", label: "File Vault", icon: FolderOpen },
];

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[68dvh] max-w-xl flex-col items-center justify-center px-5 py-16 text-center">
      <div className="w-full rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] p-8 shadow-[var(--ui-shadow-elevated)]">
        <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--ui-accent-soft)] text-[var(--ui-accent)]">
          <Compass className="h-5 w-5" />
        </div>
        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[var(--ui-ink-muted)]">
          404 · {APP_NAME} v{APP_VERSION}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--ui-ink)]">
          Page not found in the Conservatory
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--ui-ink-secondary)]">
          That route doesn&apos;t match an active score or studio room. Jump directly into a workspace below.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {QUICK_ROUTES.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-center gap-2 rounded-lg border border-[var(--ui-border)] bg-[var(--ui-surface-subtle)] px-3.5 py-2.5 text-sm font-medium text-[var(--ui-ink)] hover:border-[var(--ui-accent-ring)] hover:text-[var(--ui-accent)]"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-6 border-t border-[var(--ui-border)] pt-4 text-xs text-[var(--ui-ink-muted)]">
          Still looking for a page? Email{" "}
          <a
            href={buildSupportMailtoHref("Missing route / 404")}
            className="inline-flex items-center gap-1 font-medium text-[var(--ui-accent)] hover:underline"
          >
            <Mail className="h-3.5 w-3.5" />
            {SUPPORT_EMAIL}
          </a>
        </div>
      </div>
    </div>
  );
}
