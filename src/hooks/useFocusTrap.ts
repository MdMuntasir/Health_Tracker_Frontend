import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function focusableElements(panel: HTMLElement): HTMLElement[] {
  return Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      element.getAttribute("aria-hidden") !== "true" &&
      element.getAttribute("tabindex") !== "-1" &&
      element.offsetParent !== null,
  );
}

/**
 * Keyboard containment for a dialog-like surface (drawer, modal, mobile nav).
 *
 * - Moves focus into the panel only when focus is not already inside it, so an
 *   explicit `autoFocus` input keeps its place.
 * - Cycles Tab / Shift+Tab inside the panel.
 * - Calls `onEscape` for the Escape key.
 * - Restores focus to the element that opened the panel when it unmounts.
 *
 * Nested dialogs are supported: a panel only handles Tab when the active
 * element lives inside that same panel, so the topmost dialog keeps control.
 */
export function useFocusTrap(
  panelRef: RefObject<HTMLElement>,
  active: boolean,
  onEscape?: () => void,
): void {
  const escapeRef = useRef(onEscape);
  escapeRef.current = onEscape;

  useEffect(() => {
    if (!active) return;
    const panel = panelRef.current;
    if (!panel) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (!panel.contains(document.activeElement)) {
      const first = focusableElements(panel)[0] ?? panel;
      first.focus({ preventScroll: true });
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        escapeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;

      const node = panelRef.current;
      if (!node || !node.contains(document.activeElement)) return;

      const items = focusableElements(node);
      if (items.length === 0) {
        event.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }

      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;

      if (event.shiftKey && (current === first || current === node)) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previouslyFocused?.isConnected) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [active, panelRef]);
}
