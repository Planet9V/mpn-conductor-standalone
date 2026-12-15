"use client";

import { useEffect } from "react";

/**
 * ArchitecturalMotionShell
 * 1. Drives scroll-responsive header compression (`data-scrolled="true"`) via a
 *    single rAF-throttled passive scroll observer (and sets `--read-progress`
 *    only as a fallback if CSS `animation-timeline: scroll()` is unsupported).
 * 2. Applies weighted architectural inertia smoothing strictly to coarse
 *    desktop mouse-wheel scrolling on the root viewport—never hijacking
 *    trackpad gestures, nested scroll containers, form inputs, or
 *    `prefers-reduced-motion` users.
 */
export function ArchitecturalMotionShell() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const root = document.documentElement;
    const supportsCssScrollTimeline =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("animation-timeline: scroll()");

    let scrollRaf = 0;
    const syncScrollState = () => {
      scrollRaf = 0;
      const y = window.scrollY || 0;
      root.dataset.scrolled = y > 24 ? "true" : "false";
      if (!supportsCssScrollTimeline) {
        const maxScroll = Math.max(
          1,
          document.documentElement.scrollHeight - window.innerHeight
        );
        const ratio = Math.max(0, Math.min(1, y / maxScroll));
        root.style.setProperty("--read-progress", ratio.toFixed(4));
      }
    };

    const onScroll = () => {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(syncScrollState);
      }
    };

    syncScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    // Weighted inertia scroll acceleration & deceleration for discrete mouse wheels
    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let targetY = window.scrollY;
    let currentY = window.scrollY;
    let wheelRaf = 0;
    let isAnimatingWheel = false;

    const hasScrollableAncestor = (el: EventTarget | null): boolean => {
      let node = el as HTMLElement | null;
      while (node && node !== document.body && node !== document.documentElement) {
        const tag = node.tagName;
        if (
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          tag === "INPUT" ||
          node.dataset?.nativeScroll === "true" ||
          node.classList?.contains("score-scroll")
        ) {
          return true;
        }
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if (
          (overflowY === "auto" || overflowY === "scroll") &&
          node.scrollHeight > node.clientHeight + 2
        ) {
          return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    const stepInertia = () => {
      const diff = targetY - currentY;
      if (Math.abs(diff) < 0.6) {
        window.scrollTo(0, targetY);
        currentY = targetY;
        isAnimatingWheel = false;
        wheelRaf = 0;
        return;
      }
      // Architectural ease-out deceleration factor (weighted settle)
      currentY += diff * 0.14;
      window.scrollTo(0, currentY);
      wheelRaf = window.requestAnimationFrame(stepInertia);
    };

    const onWheel = (e: WheelEvent) => {
      if (prefersReduced || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      // Only intercept discrete mouse-wheel notches (not fine trackpad pixel deltas)
      const isDiscreteWheel =
        e.deltaMode === 1 || (e.deltaMode === 0 && Math.abs(e.deltaY) >= 48);
      if (!isDiscreteWheel) return;
      if (hasScrollableAncestor(e.target)) return;

      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;

      e.preventDefault();
      const deltaPx = e.deltaMode === 1 ? e.deltaY * 36 : e.deltaY;
      if (!isAnimatingWheel) {
        currentY = window.scrollY;
        targetY = currentY;
        isAnimatingWheel = true;
      }
      targetY = Math.max(0, Math.min(maxScroll, targetY + deltaPx * 1.08));
      if (!wheelRaf) {
        wheelRaf = window.requestAnimationFrame(stepInertia);
      }
    };

    const cancelWheelInertia = () => {
      if (wheelRaf) {
        window.cancelAnimationFrame(wheelRaf);
        wheelRaf = 0;
      }
      isAnimatingWheel = false;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", cancelWheelInertia, { passive: true });
    window.addEventListener("keydown", cancelWheelInertia, { passive: true });

    return () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      cancelWheelInertia();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", cancelWheelInertia);
      window.removeEventListener("keydown", cancelWheelInertia);
    };
  }, []);

  return null;
}
