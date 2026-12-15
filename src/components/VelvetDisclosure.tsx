"use client";

import React, { type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

interface VelvetAccordionProps {
  open: boolean;
  children: ReactNode;
  className?: string;
  innerClassName?: string;
}

/**
 * Silky CSS Grid-row + opacity + translate deceleration accordion replacing
 * abrupt conditional open/close snapping across both public and studio views.
 */
export function VelvetAccordion({
  open,
  children,
  className = "",
  innerClassName = "",
}: VelvetAccordionProps) {
  return (
    <div
      data-open={open ? "true" : "false"}
      aria-hidden={!open}
      className={`velvet-accordion ${className}`}
    >
      <div className={`velvet-accordion-inner ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

interface VelvetDisclosureItemProps {
  index?: string;
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  testId?: string;
  tone?: "theme" | "light";
}

export function VelvetDisclosureItem({
  index,
  title,
  subtitle,
  open,
  onToggle,
  children,
  testId,
  tone = "theme",
}: VelvetDisclosureItemProps) {
  const isFixedLight = tone === "light";
  return (
    <div
      className={`border-b transition-colors duration-200 ${
        isFixedLight ? "border-[#dcdbd4]" : "border-[var(--ui-border)]"
      }`}
    >
      <button
        type="button"
        data-testid={testId}
        aria-expanded={open}
        onClick={onToggle}
        className={`group flex w-full items-center justify-between gap-4 py-5 text-left transition-colors ${
          isFixedLight
            ? "hover:text-[#1d3557]"
            : "hover:text-[var(--ui-accent)]"
        }`}
      >
        <div className="flex min-w-0 items-baseline gap-4">
          {index && (
            <span
              className={`font-mono-tabular shrink-0 text-xs font-medium ${
                isFixedLight ? "text-[#71717a]" : "text-[var(--ui-ink-muted)]"
              }`}
            >
              {index}
            </span>
          )}
          <div className="min-w-0">
            <span
              className={`font-display block text-xl font-normal leading-snug transition-colors sm:text-2xl ${
                isFixedLight
                  ? "text-[#141416] group-hover:text-[#1d3557]"
                  : "text-[var(--ui-ink)] group-hover:text-[var(--ui-accent)]"
              }`}
            >
              {title}
            </span>
            {subtitle && (
              <span
                className={`mt-1 block text-xs ${
                  isFixedLight ? "text-[#6b6b73]" : "text-[var(--ui-ink-muted)]"
                }`}
              >
                {subtitle}
              </span>
            )}
          </div>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-300 ${
            open
              ? isFixedLight
                ? "rotate-180 text-[#141416]"
                : "rotate-180 text-[var(--ui-accent)]"
              : isFixedLight
                ? "text-[#71717a] group-hover:text-[#141416]"
                : "text-[var(--ui-ink-muted)] group-hover:text-[var(--ui-ink)]"
          }`}
          style={{ transitionTimingFunction: "var(--ease-architectural)" }}
        />
      </button>

      <VelvetAccordion open={open}>
        <div
          className={`pb-6 pl-0 text-sm leading-relaxed sm:pl-9 ${
            isFixedLight ? "text-[#3f3f46]" : "text-[var(--ui-ink-secondary)]"
          }`}
        >
          {children}
        </div>
      </VelvetAccordion>
    </div>
  );
}
