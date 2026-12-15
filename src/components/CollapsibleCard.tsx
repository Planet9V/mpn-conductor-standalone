"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { VelvetAccordion } from "./VelvetDisclosure";

interface CollapsibleCardProps {
  title: string;
  subtitle?: string;
  summary?: React.ReactNode;
  icon?: React.ReactNode;
  headerActions?: React.ReactNode;
  defaultOpen?: boolean;
  isOpen?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

/**
 * Archival collapsible panel card with velvety CSS Grid-row + opacity deceleration,
 * accessible header toggle, unboxed collapsed summary metadata, and utility actions.
 */
export function CollapsibleCard({
  title,
  subtitle,
  summary,
  icon,
  headerActions,
  defaultOpen = true,
  isOpen: controlledOpen,
  onToggle,
  className = "",
  bodyClassName = "",
  children,
}: CollapsibleCardProps) {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !open;
    if (controlledOpen === undefined) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <section
      className={`arch-card rounded-[var(--ui-radius-card)] border border-[var(--ui-border)] bg-[var(--ui-surface)] ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          className="group flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ui-accent)]"
        >
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[var(--ui-border)] bg-[var(--ui-bg)] text-[var(--ui-ink-secondary)] transition-colors group-hover:border-[var(--ui-accent)] group-hover:text-[var(--ui-accent)]">
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-300 ${
                open ? "rotate-180" : ""
              }`}
              style={{ transitionTimingFunction: "var(--ease-architectural)" }}
            />
          </span>
          {icon && (
            <span className="shrink-0 text-[var(--ui-accent)]">{icon}</span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2 className="font-display truncate text-lg font-semibold leading-tight text-[var(--ui-ink)] transition-colors group-hover:text-[var(--ui-accent)]">
                {title}
              </h2>
              {!open && summary && (
                <span className="font-mono-tabular truncate text-[11px] text-[var(--ui-ink-muted)]">
                  {summary}
                </span>
              )}
            </div>
            {open && subtitle && (
              <p className="mt-0.5 text-xs text-[var(--ui-ink-muted)]">
                {subtitle}
              </p>
            )}
          </div>
        </button>

        {headerActions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {headerActions}
          </div>
        )}
      </div>

      <VelvetAccordion open={open}>
        <div
          className={`border-t border-[var(--ui-border)] px-4 py-4 ${bodyClassName}`}
        >
          {children}
        </div>
      </VelvetAccordion>
    </section>
  );
}
