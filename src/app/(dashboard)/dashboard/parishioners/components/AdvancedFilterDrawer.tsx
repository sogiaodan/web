'use client';

import { useEffect, useId, useRef, useState, useTransition } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Zone } from '@/types/zone';
import { SaintNameSelect } from '@/components/dashboard/shared/SaintNameSelect';

const STATUS_OPTIONS = [
  { value: 'RESIDING', label: 'Đang cư trú' },
  { value: 'ABSENT', label: 'Vắng mặt' },
  { value: 'MOVED', label: 'Chuyển xứ' },
  { value: 'DECEASED', label: 'Đã qua đời' },
];


interface Props {
  zones: Zone[];
}

export function AdvancedFilterDrawer({ zones }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const uid = useId();

  // Local state mirrors URL params
  const [localFilters, setLocalFilters] = useState({
    christian_name: searchParams.get('christian_name') || '',
    age_min: searchParams.get('age_min') || '',
    age_max: searchParams.get('age_max') || '',
    gender: searchParams.get('gender') || '',
    status: searchParams.getAll('status').length > 0
      ? searchParams.getAll('status')
      : searchParams.get('status')
        ? [searchParams.get('status')!]
        : [],
    marital_status: searchParams.get('marital_status') || '',
    zone_id: searchParams.get('zone_id') || '',
  });


  // Sync local state when URL or open state changes
  useEffect(() => {
    const statuses = searchParams.getAll('status');
    const singleStatus = searchParams.get('status');
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocalFilters({
      christian_name: searchParams.get('christian_name') || '',
      age_min: searchParams.get('age_min') || '',
      age_max: searchParams.get('age_max') || '',
      gender: searchParams.get('gender') || '',
      status: statuses.length > 0 ? statuses : (singleStatus ? [singleStatus] : []),
      marital_status: searchParams.get('marital_status') || '',
      zone_id: searchParams.get('zone_id') || '',
    });
  }, [searchParams, isOpen]);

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

  const hasActiveFilters =
    searchParams.has('christian_name') ||
    searchParams.has('age_min') ||
    searchParams.has('age_max') ||
    searchParams.has('gender') ||
    searchParams.has('status') ||
    searchParams.has('marital_status') ||
    searchParams.has('zone_id');

  const activeCount = [
    searchParams.get('christian_name'),
    searchParams.get('age_min') || searchParams.get('age_max'),
    searchParams.get('gender'),
    searchParams.get('status'),
    searchParams.get('marital_status'),
    searchParams.get('zone_id'),
  ].filter(Boolean).length;

  const setStatus = (value: string) => {
    setLocalFilters((p) => {
      const has = p.status.includes(value);
      return {
        ...p,
        status: has ? p.status.filter((s) => s !== value) : [...p.status, value],
      };
    });
  };

  const handleApply = () => {
    const params = new URLSearchParams(searchParams.toString());
    const FILTER_KEYS = ['christian_name', 'age_min', 'age_max', 'gender', 'status', 'marital_status', 'zone_id', 'page'];
    FILTER_KEYS.forEach((k) => params.delete(k));

    if (localFilters.christian_name) params.set('christian_name', localFilters.christian_name);
    if (localFilters.age_min) params.set('age_min', localFilters.age_min);
    if (localFilters.age_max) params.set('age_max', localFilters.age_max);
    if (localFilters.gender) params.set('gender', localFilters.gender);
    
    // Set all selected statuses
    localFilters.status.forEach(s => params.append('status', s));

    if (localFilters.marital_status) params.set('marital_status', localFilters.marital_status);
    if (localFilters.zone_id) params.set('zone_id', localFilters.zone_id);

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
    setIsOpen(false);
  };

  const handleClear = () => {
    setLocalFilters({
      christian_name: '', age_min: '', age_max: '',
      gender: '', status: [], marital_status: '', zone_id: '',
    });
    const params = new URLSearchParams(searchParams.toString());
    ['christian_name', 'age_min', 'age_max', 'gender', 'status', 'marital_status', 'zone_id', 'page'].forEach((k) => params.delete(k));
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
    setIsOpen(false);
  };

  return (
    <>
      {/* Trigger Button */}
      <button
        id="filter-drawer-btn"
        ref={triggerRef}
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={`h-12 px-4 flex items-center gap-2 border text-sm font-medium rounded transition-all active:scale-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
          hasActiveFilters
            ? 'border-primary text-primary bg-primary/5'
            : 'border-outline text-on-surface-variant hover:bg-hover-bg hover:border-outline-variant'
        }`}
      >
        <span className="material-symbols-outlined text-lg" aria-hidden="true">tune</span>
        <span>Bộ lọc</span>
        {activeCount > 0 && (
          <span className="inline-flex items-center justify-center w-5 h-5 bg-primary text-white text-[11px] font-bold rounded-full">
            {activeCount}
          </span>
        )}
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-on-surface/40 backdrop-blur-[2px]"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Drawer */}
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Bộ lọc nâng cao"
        className={`fixed top-0 right-0 bottom-0 z-50 w-full md:w-[400px] bg-surface border-l border-outline flex flex-col shadow-2xl transition-[transform,visibility] duration-300 ease-in-out ${
          isOpen ? 'translate-x-0 visible' : 'translate-x-full invisible'
        }`}
      >
        {/* Header */}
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
            className="w-11 h-11 -mr-2 flex items-center justify-center rounded hover:bg-hover-bg text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Đóng bộ lọc"
          >
            <span className="material-symbols-outlined" aria-hidden="true">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8">

            <SaintNameSelect
              value={localFilters.christian_name}
              onChange={(val) => setLocalFilters(p => ({ ...p, christian_name: val }))}
              gender={localFilters.gender}
            />

          {/* ── Độ tuổi ── */}
          <div className="space-y-2">
            <p id={`${uid}-age`} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Độ tuổi
            </p>
            <div role="group" aria-labelledby={`${uid}-age`} className="flex items-center gap-3">
              <div className="flex-1 relative">
                <input
                  type="number"
                  value={localFilters.age_min}
                  onChange={(e) => setLocalFilters((p) => ({ ...p, age_min: e.target.value }))}
                  placeholder="Từ"
                  aria-label="Tuổi từ"
                  min={0}
                  max={150}
                  className="w-full bg-surface border border-outline rounded px-4 py-3 text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>
              <span className="text-on-surface-variant text-sm shrink-0" aria-hidden="true">—</span>
              <div className="flex-1 relative">
                <input
                  type="number"
                  value={localFilters.age_max}
                  onChange={(e) => setLocalFilters((p) => ({ ...p, age_max: e.target.value }))}
                  placeholder="Đến"
                  aria-label="Tuổi đến"
                  min={0}
                  max={150}
                  className="w-full bg-surface border border-outline rounded px-4 py-3 text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all"
                />
              </div>
            </div>
          </div>

          {/* ── Giới tính ── */}
          <div className="space-y-2">
            <p id={`${uid}-gender`} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Giới tính
            </p>
            <div role="radiogroup" aria-labelledby={`${uid}-gender`} className="flex gap-3">
              {[
                { value: '', label: 'Tất cả', icon: 'people' },
                { value: 'MALE', label: 'Nam', icon: 'male' },
                { value: 'FEMALE', label: 'Nữ', icon: 'female' },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 min-h-11 border rounded cursor-pointer transition-all text-sm font-body font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary ${
                    localFilters.gender === opt.value
                      ? 'border-primary bg-primary/5 text-primary'
                      : 'border-outline text-on-surface-variant hover:border-primary/40 hover:bg-hover-bg'
                  }`}
                >
                  <input
                    type="radio"
                    name="filter-gender"
                    value={opt.value}
                    checked={localFilters.gender === opt.value}
                    onChange={() => {
                      setLocalFilters((p) => ({
                        ...p,
                        gender: opt.value,
                        // Reset saint name when gender filter changes
                        christian_name: p.gender !== opt.value ? '' : p.christian_name
                      }));
                    }}
                    className="sr-only"
                  />
                  <span className="material-symbols-outlined text-sm" aria-hidden="true">{opt.icon}</span>
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* ── Tình trạng ── */}
          <div className="space-y-3">
            <p id={`${uid}-status`} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Tình trạng sinh hoạt
            </p>
            <div role="group" aria-labelledby={`${uid}-status`} className="space-y-2">
              {STATUS_OPTIONS.map((opt) => {
                const checked = localFilters.status.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className={`flex items-center gap-3 px-4 py-3 border rounded cursor-pointer transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary ${
                      checked
                        ? 'border-primary bg-primary/5'
                        : 'border-outline hover:border-primary/30 hover:bg-hover-bg'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => setStatus(opt.value)}
                      className="sr-only"
                    />
                    <div
                      aria-hidden="true"
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                        checked ? 'bg-primary border-primary' : 'border-outline-variant'
                      }`}
                    >
                      {checked && (
                        <span className="material-symbols-outlined text-white text-xs">check</span>
                      )}
                    </div>
                    <span
                      className={`text-sm font-body font-medium ${checked ? 'text-primary' : 'text-on-surface'}`}
                    >
                      {opt.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* ── Hôn nhân ── */}
          <div className="space-y-2">
            <label htmlFor={`${uid}-marital`} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Tình trạng hôn nhân
            </label>
            <div className="relative">
              <select
                id={`${uid}-marital`}
                value={localFilters.marital_status}
                onChange={(e) => setLocalFilters((p) => ({ ...p, marital_status: e.target.value }))}
                className="w-full appearance-none bg-surface border border-outline rounded px-4 py-3 text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all pr-10"
              >
                <option value="">Tất cả</option>
                <option value="MARRIED">Đã kết hôn</option>
                <option value="SINGLE">Độc thân</option>
                <option value="RELIGIOUS">Tu sĩ</option>
                <option value="PRIEST">Linh mục</option>
              </select>
              <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
                expand_more
              </span>
            </div>
          </div>

          {/* ── Giáo khu ── */}
          <div className="space-y-2">
            <label htmlFor={`${uid}-zone`} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em]">
              Giáo khu
            </label>
            <div className="relative">
              <select
                id={`${uid}-zone`}
                value={localFilters.zone_id}
                onChange={(e) => setLocalFilters((p) => ({ ...p, zone_id: e.target.value }))}
                className="w-full appearance-none bg-surface border border-outline rounded px-4 py-3 text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all pr-10"
              >
                <option value="">Tất cả giáo khu</option>
                {Array.isArray(zones) && zones.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
              <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
                expand_more
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-outline px-6 py-4 bg-surface">
          <div className="flex items-center gap-3">
            <button
              onClick={handleClear}
              className="flex-1 h-12 border border-outline text-on-surface-variant text-sm font-medium rounded hover:bg-hover-bg hover:border-outline-variant transition-all active:scale-95"
            >
              Xóa bộ lọc
            </button>
            <button
              id="apply-filters-btn"
              onClick={handleApply}
              className="flex-1 h-12 bg-primary text-white text-sm font-bold rounded hover:opacity-90 transition-all active:scale-95 flex items-center justify-center gap-2"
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
