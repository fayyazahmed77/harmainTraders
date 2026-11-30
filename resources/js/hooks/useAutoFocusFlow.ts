import React, { useEffect } from "react";

type FocusableEl = HTMLElement | null;
type FocusTarget = React.RefObject<FocusableEl> | (() => FocusableEl);

function resolveTarget(target: FocusTarget): FocusableEl {
  if (typeof target === "function") {
    return target();
  }
  return target.current;
}

function isElementFocusable(el: FocusableEl): el is HTMLElement {
  if (!el) return false;
  if (!el.isConnected) return false;
  if ((el as HTMLButtonElement | HTMLInputElement).disabled) return false;
  // offsetParent is null for display:none elements (e.g. hidden md:block vs block md:hidden)
  if (el.offsetParent === null) {
    const style = window.getComputedStyle(el);
    if (style.position !== "fixed" || style.display === "none" || style.visibility === "hidden") {
      return false;
    }
  }
  return true;
}

/**
 * Focus the first currently visible & enabled element from the provided refs/getters.
 * Optionally selects text if the focused element is an <input> / <textarea>.
 */
export function focusFirstVisible(
  targets: FocusTarget[],
  options: { selectText?: boolean } = {}
): boolean {
  if (typeof window === "undefined") return false;

  for (const target of targets) {
    const el = resolveTarget(target);
    if (isElementFocusable(el)) {
      el.focus({ preventScroll: false });
      if (
        options.selectText &&
        (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)
      ) {
        try {
          el.select();
        } catch {
          // Ignore selection errors on unsupported input types (e.g. number/time)
        }
      }
      return true;
    }
  }
  return false;
}

/**
 * Schedule focusing the first visible target after React commits state & Radix finishes animations.
 * Retries once briefly if the target is still mounting/enabling (e.g. AnimatePresence bar).
 */
export function scheduleVisibleFocus(
  targets: FocusTarget[],
  options: { delayMs?: number; selectText?: boolean; retries?: number } = {}
): () => void {
  if (typeof window === "undefined") return () => {};

  const { delayMs = 35, selectText = false, retries = 3 } = options;
  let cancelled = false;
  let attempt = 0;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const tryFocus = () => {
    if (cancelled) return;
    if (focusFirstVisible(targets, { selectText })) return;
    attempt += 1;
    if (attempt <= retries) {
      timerId = setTimeout(tryFocus, 45);
    }
  };

  timerId = setTimeout(tryFocus, delayMs);

  return () => {
    cancelled = true;
    if (timerId !== null) clearTimeout(timerId);
  };
}

/**
 * Mount-time auto-focus hook. Safely focuses the first visible target once on page load
 * unless a modal/dialog is already open or the user already focused an interactive field.
 */
export function useMountAutoFocus(
  targets: FocusTarget[],
  options: { enabled?: boolean; delayMs?: number; selectText?: boolean } = {}
) {
  const { enabled = true, delayMs = 60, selectText = false } = options;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    let cancelled = false;
    const timer = setTimeout(() => {
      if (cancelled) return;
      const active = document.activeElement as HTMLElement | null;
      // Do not steal focus if a modal/dialog is open or user already focused a form field
      if (
        active &&
        active !== document.body &&
        active !== document.documentElement &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.closest('[role="dialog"]'))
      ) {
        return;
      }
      focusFirstVisible(targets, { selectText });
    }, delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/**
 * Intercepts plain Tab (without Shift/Ctrl/Alt/Meta) on Step 1 trigger
 * and jumps focus directly to Step 2 if a visible, enabled target exists.
 * Leaves Shift+Tab and all other keys untouched.
 */
export function handleTabJump(
  e: React.KeyboardEvent,
  nextTargets: FocusTarget[],
  options: { selectText?: boolean } = {}
): boolean {
  if (
    e.key === "Tab" &&
    !e.shiftKey &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey
  ) {
    const moved = focusFirstVisible(nextTargets, options);
    if (moved) {
      e.preventDefault();
      return true;
    }
  }
  return false;
}
