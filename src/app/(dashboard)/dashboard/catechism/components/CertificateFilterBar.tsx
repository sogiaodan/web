'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, Download, Loader2 } from 'lucide-react';

interface CertificateFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  onExport: () => void;
  isExporting?: boolean;
  total?: number;
}

export function CertificateFilterBar({
  search,
  onSearchChange,
  onExport,
  isExporting = false,
  total = 0,
}: CertificateFilterBarProps) {
  const [localSearch, setLocalSearch] = useState(search);

  // Sync external search changes (e.g. cleared via URL): adjust state during
  // render when the prop changes, instead of in an effect.
  const [prevSearch, setPrevSearch] = useState(search);
  if (search !== prevSearch) {
    setPrevSearch(search);
    setLocalSearch(search);
  }

  // 300ms debounce
  useEffect(() => {
    // Only trigger if localSearch is actually different from the URL state
    if (localSearch === search) return;

    const handler = setTimeout(() => {
      onSearchChange(localSearch);
    }, 600);
    return () => clearTimeout(handler);
  }, [localSearch, search, onSearchChange]);

  return (
    <div className="flex flex-col md:flex-row md:justify-end gap-2 mb-4">
      <div className="relative w-full md:w-72">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Tìm tên, số hiệu..."
          aria-label="Tìm chứng chỉ theo tên hoặc số hiệu"
          className="w-full pl-9 pr-4 py-2 bg-surface text-on-surface text-sm border border-outline rounded-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all h-[40px] md:h-9"
        />
      </div>

      <CertificateDateFilter />

      <button
        type="button"
        className="flex items-center justify-center gap-2 px-4 bg-surface text-on-surface border border-outline rounded-sm hover:bg-hover-bg transition-colors h-[40px] md:h-9 outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 disabled:cursor-not-allowed"
        onClick={onExport}
        disabled={isExporting || total === 0}
        aria-label={isExporting ? 'Đang xuất CSV' : 'Xuất CSV'}
      >
        {isExporting ? (
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
        ) : (
          <Download className="h-4 w-4" />
        )}
        <span className="hidden md:inline">{isExporting ? 'Đang xuất...' : 'Xuất CSV'}</span>
      </button>
    </div>
  );
}

// Inline date-range filter popover (extracted as separate concern)
function CertificateDateFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  const [localFilters, setLocalFilters] = useState({
    date_from: searchParams.get('date_from') || '',
    date_to: searchParams.get('date_to') || '',
  });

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

  const hasActiveFilters = searchParams.has('date_from') || searchParams.has('date_to');
  const activeCount = hasActiveFilters ? 1 : 0;

  const handleApply = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('date_from');
    params.delete('date_to');
    params.delete('page');
    if (localFilters.date_from) params.set('date_from', localFilters.date_from);
    if (localFilters.date_to) params.set('date_to', localFilters.date_to);
    startTransition(() => router.replace(`${pathname}?${params.toString()}`));
    setIsOpen(false);
  };

  const handleClear = () => {
    setLocalFilters({ date_from: '', date_to: '' });
    const params = new URLSearchParams(searchParams.toString());
    params.delete('date_from');
    params.delete('date_to');
    params.delete('page');
    startTransition(() => router.replace(`${pathname}?${params.toString()}`));
    setIsOpen(false);
  };

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setIsOpen(true)}
        aria-label="Lọc theo ngày cấp"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`flex items-center justify-center gap-2 px-4 h-[40px] md:h-9 border rounded-sm transition-all focus-visible:ring-2 focus-visible:ring-primary outline-none ${
          hasActiveFilters
            ? 'border-primary text-primary bg-primary/5'
            : 'bg-surface text-on-surface border-outline hover:bg-hover-bg'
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

      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Lọc theo ngày cấp"
        className={`fixed top-0 right-0 bottom-0 z-50 w-full md:w-[400px] bg-surface border-l border-outline flex flex-col shadow-2xl transition-[transform,visibility] duration-300 ease-in-out ${
          isOpen ? 'translate-x-0 visible' : 'translate-x-full invisible'
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline shrink-0">
          <div>
            <h2 className="font-display font-bold text-xl text-on-surface">Lọc theo ngày cấp</h2>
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
            <p id="certificate-filter-range" className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Khoảng thời gian cấp chứng chỉ
            </p>
            <div role="group" aria-labelledby="certificate-filter-range" className="flex items-center gap-3">
              <div className="flex-1 relative">
                <label htmlFor="certificate-filter-from" className="block text-xs font-medium text-on-surface-variant mb-1">Từ ngày</label>
                <input
                  id="certificate-filter-from"
                  type="date"
                  value={localFilters.date_from}
                  onChange={(e) => setLocalFilters((p) => ({ ...p, date_from: e.target.value }))}
                  className="w-full bg-surface border border-outline rounded px-3 py-2 text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>
              <span className="text-on-surface-variant text-sm shrink-0 mt-5" aria-hidden="true">—</span>
              <div className="flex-1 relative">
                <label htmlFor="certificate-filter-to" className="block text-xs font-medium text-on-surface-variant mb-1">Đến ngày</label>
                <input
                  id="certificate-filter-to"
                  type="date"
                  value={localFilters.date_to}
                  onChange={(e) => setLocalFilters((p) => ({ ...p, date_to: e.target.value }))}
                  className="w-full bg-surface border border-outline rounded px-3 py-2 text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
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
