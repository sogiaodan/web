'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Guards a form with unsaved input: the browser asks before closing or
 * reloading the tab, a click on any in-app link (breadcrumb, sidebar) asks
 * first, and `requestLeave` asks before an exit the form drives itself
 * (Hủy, back arrow). Returns the dialog to render somewhere in the form.
 * The browser's own Back button is not covered.
 */
export function useLeaveGuard(dirty: boolean) {
  const router = useRouter();
  const [pending, setPending] = useState<(() => void) | null>(null);

  // Capture phase runs before next/link's handler, which skips navigation
  // when the click was already default-prevented.
  useEffect(() => {
    if (!dirty) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.('a[href]');
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== '_self') return; // opens elsewhere: nothing is lost
      if (link.hasAttribute('download')) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      const href = url.pathname + url.search + url.hash;
      setPending(() => () => router.push(href));
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [dirty, router]);

  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const requestLeave = useCallback(
    (leave: () => void) => {
      if (dirty) setPending(() => leave);
      else leave();
    },
    [dirty],
  );

  const dialog = (
    <DiscardChangesDialog
      open={pending !== null}
      onStay={() => setPending(null)}
      onLeave={() => {
        const leave = pending;
        setPending(null);
        leave?.();
      }}
    />
  );

  return { requestLeave, dialog };
}

function DiscardChangesDialog({ open, onStay, onLeave }: { open: boolean; onStay: () => void; onLeave: () => void }) {
  const stayRef = useRef<HTMLButtonElement>(null);
  const onStayRef = useRef(onStay);
  useEffect(() => {
    onStayRef.current = onStay;
  }, [onStay]);

  // Focus moves into the dialog on open and back to the trigger on close.
  useEffect(() => {
    if (!open) return;
    const returnTo = document.activeElement as HTMLElement | null;
    stayRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onStayRef.current();
      // Two buttons only: keep Tab inside the dialog.
      if (e.key === 'Tab') {
        const buttons = stayRef.current?.parentElement?.querySelectorAll<HTMLButtonElement>('button');
        if (!buttons || buttons.length === 0) return;
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      returnTo?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onStay} aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="discard-changes-title"
        aria-describedby="discard-changes-desc"
        className="relative w-full max-w-sm rounded-md bg-surface p-6 shadow-xl"
      >
        <h2 id="discard-changes-title" className="font-display text-lg font-bold text-on-surface">
          Bỏ thông tin đang nhập?
        </h2>
        <p id="discard-changes-desc" className="mt-2 text-sm text-on-surface-variant">
          Những gì bạn đã nhập trên trang này chưa được lưu và sẽ mất.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onLeave}
            className="min-h-11 rounded-sm border border-outline px-4 text-sm font-medium text-error hover:bg-error-bg transition-colors"
          >
            Bỏ thay đổi
          </button>
          <button
            ref={stayRef}
            type="button"
            onClick={onStay}
            className="min-h-11 rounded-sm bg-primary px-4 text-sm font-bold text-white hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Tiếp tục nhập
          </button>
        </div>
      </div>
    </div>
  );
}
