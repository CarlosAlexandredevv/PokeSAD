"use client";

import { useLayoutEffect, useRef } from "react";

const modalStack: HTMLElement[] = [];
const FOCUSABLE = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/** Foco inicial, ciclo de Tab, Escape e retorno ao acionador, inclusive em modais aninhados. */
export function useModalFocus<T extends HTMLElement>(open: boolean, onEscape?: () => void) {
  const ref = useRef<T>(null);
  const escapeRef = useRef(onEscape);
  useLayoutEffect(() => { escapeRef.current = onEscape; }, [onEscape]);

  useLayoutEffect(() => {
    const candidate = ref.current;
    if (!open || !candidate) return;
    const dialog: T = candidate;
    const previous = document.activeElement;
    const oldTabIndex = dialog.getAttribute("tabindex");
    dialog.tabIndex = -1;
    modalStack.push(dialog);
    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(node => node.getClientRects().length && !node.closest('[hidden], [inert], [aria-hidden="true"]'));
    if (!dialog.contains(document.activeElement)) (focusable()[0] ?? dialog).focus();
    const isTop = () => modalStack.at(-1) === dialog;

    function inTranslator(target: EventTarget | null) {
      return target instanceof Element && Boolean(target.closest("#vlibras-app-root, #vlibras-access-wrapper, [vw], [id^='vlibras-']"));
    }
    function onKey(event: KeyboardEvent) {
      if (!isTop() || inTranslator(event.target)) return;
      if (event.key === "Escape" && escapeRef.current) {
        event.preventDefault();
        event.stopImmediatePropagation();
        escapeRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const nodes = focusable();
      const first = nodes[0];
      const last = nodes.at(-1);
      if (!first || !last) { event.preventDefault(); dialog.focus(); return; }
      if (!dialog.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
    function onFocus(event: FocusEvent) {
      if (isTop() && !inTranslator(event.target) && event.target instanceof Node && !dialog.contains(event.target)) (focusable()[0] ?? dialog).focus();
    }
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", onFocus);
    return () => {
      modalStack.splice(modalStack.indexOf(dialog), 1);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("focusin", onFocus);
      if (oldTabIndex === null) dialog.removeAttribute("tabindex"); else dialog.setAttribute("tabindex", oldTabIndex);
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [open]);
  return ref;
}
