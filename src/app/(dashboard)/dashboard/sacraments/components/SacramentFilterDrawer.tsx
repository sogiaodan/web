'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';

export function SacramentFilterDrawer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // Local state mirrors URL params
  const [localFilters, setLocalFilters] = useState({
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || '',
  });

  // Sync local state when URL changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocalFilters({
      date_from: searchParams.get('date_from') || '',
      date_to: searchParams.get('date_to') || '',
    });
  }, [searchParams]);

  // Escape closes; Tab stays inside the open drawer.
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
      if (e.key === 'Tab' && wasOpen.current && drawerRef.current) {
        const items = drawerRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'
        );
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, []);

  // Focus moves into the drawer when it opens and back to the trigger when it closes.
  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      closeRef.current?.focus();
    } else if (wasOpen.current) {
      wasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [isOpen]);

  // Prevent body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  const hasActiveFilters = searchParams.has('date_from') || searchParams.has('date_to');

  let activeCount = 0;
  if (searchParams.get('date_from') || searchParams.get('date_to')) activeCount++;

  const handleApply = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('date_from');
    params.delete('date_to');
    params.delete('page');

    if (localFilters.date_from) params.set('date_from', localFilters.date_from);
    if (localFilters.date_to) params.set('date_to', localFilters.date_to);

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
    setIsOpen(false);
  };

  const handleClear = () => {
    setLocalFilters({ date_from: '', date_to: '' });
    const params = new URLSearchParams(searchParams.toString());
    params.delete('date_from');
    params.delete('date_to');
    params.delete('page');
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setIsOpen(true)}
        aria-label="Lọc"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`flex items-center justify-center gap-2 px-4 h-[40px] md:h-9 border rounded-sm transition-all focus-visible:ring-2 focus-visible:ring-primary ${
          hasActiveFilters ? 'border-primary text-primary bg-primary/5' : 'bg-surface text-on-surface border-outline hover:bg-hover-bg'
        }`}
      >
        <span className="material-symbols-outlined text-sm" aria-hidden="true">filter_list</span>
        <span className="hidden md:inline">Lọc</span>
        {activeCount > 0 && (
          <span className="inline-flex items-center justify-center w-5 h-5 bg-primary text-white text-[11px] font-bold rounded-full ml-1">
            {activeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/40 backdrop-blur-[2px]"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer layout matching system */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Bộ lọc nâng cao"
        className={`fixed top-0 right-0 bottom-0 z-50 w-full md:w-[400px] bg-surface border-l border-outline flex flex-col shadow-2xl transition-[transform,visibility] duration-300 ease-in-out ${
          isOpen ? 'translate-x-0 visible' : 'translate-x-full invisible'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline shrink-0">
          <div>
            <h2 className="font-display font-bold text-xl text-on-surface">Bộ lọc nâng cao</h2>
            {activeCount > 0 && (
              <p className="text-xs font-body text-primary mt-0.5">{activeCount} bộ lọc đang áp dụng</p>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setIsOpen(false)}
            className="w-11 h-11 -mr-2 flex items-center justify-center rounded hover:bg-hover-bg text-on-surface-variant hover:text-on-surface transition-colors focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Đóng bộ lọc"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">
          <div className="space-y-4">
            <p id="sacrament-filter-range" className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Khoảng thời gian lãnh nhận
            </p>
            <div role="group" aria-labelledby="sacrament-filter-range" className="flex items-center gap-3">
              <div className="flex-1 relative">
                <DatePicker
                  label="Từ ngày"
                  value={localFilters.date_from}
                  onChange={(val) => setLocalFilters((p) => ({ ...p, date_from: val }))}
                />
              </div>
              <span className="text-on-surface-variant text-sm shrink-0 mt-5" aria-hidden="true">—</span>
              <div className="flex-1 relative">
                <DatePicker
                  label="Đến ngày"
                  value={localFilters.date_to}
                  onChange={(val) => setLocalFilters((p) => ({ ...p, date_to: val }))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-outline px-6 py-4 bg-surface">
          <div className="flex items-center gap-3">
            <button
              onClick={handleClear}
              className="flex-1 h-12 border border-outline text-on-surface-variant text-sm font-medium rounded hover:bg-hover-bg hover:border-on-surface-variant transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-primary"
            >
              Xóa bộ lọc
            </button>
            <button
              onClick={handleApply}
              className="flex-1 h-12 bg-primary text-white text-sm font-bold rounded hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">check</span>
              Áp dụng
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
