'use client';

import { useEffect, useRef } from 'react';

const TABBABLE =
  'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]';

/**
 * Keyboard behaviour for a hand-written modal: while `active`, focus moves in
 * (the [data-autofocus] element, else the first field, else the first button,
 * else the dialog itself), Tab stays inside, Escape closes unless `busy`, and
 * focus returns to the opener on close. Put the returned ref on the element
 * with role="dialog" (give it tabIndex={-1} if it may receive focus itself).
 */
export function useDialogFocus<T extends HTMLElement = HTMLDivElement>(
  active: boolean,
  onClose: () => void,
  busy = false,
) {
  const dialogRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  }, [onClose, busy]);

  useEffect(() => {
    if (!active) return;
    const returnTo = document.activeElement as HTMLElement | null;
    const root = dialogRef.current;
    const first =
      root?.querySelector<HTMLElement>('[data-autofocus]') ??
      root?.querySelector<HTMLElement>('input:not([readonly]):not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled])') ??
      root?.querySelector<HTMLElement>('button:not([disabled])') ??
      root;
    first?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busyRef.current) onCloseRef.current();
      if (e.key === 'Tab' && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll<HTMLElement>(TABBABLE);
        if (items.length === 0) return;
        const firstItem = items[0];
        const lastItem = items[items.length - 1];
        if (e.shiftKey && (document.activeElement === firstItem || document.activeElement === dialogRef.current)) {
          e.preventDefault();
          lastItem.focus();
        } else if (!e.shiftKey && document.activeElement === lastItem) {
          e.preventDefault();
          firstItem.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      returnTo?.focus?.();
    };
  }, [active]);

  return dialogRef;
}
