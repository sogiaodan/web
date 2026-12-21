'use client';

import React, { useState, useMemo, useEffect, useId } from 'react';
import { useSaintNamesQuery } from '@/lib/queries/useSaintNamesQuery';

interface SaintNameSelectProps {
  value: string;
  onChange: (value: string) => void;
  gender?: 'MALE' | 'FEMALE' | string;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  className?: string;
  /** id of the select; the label points at it. Generated when omitted. */
  id?: string;
}

// Fallback data while query loads — keeps the UI functional offline or on first paint
const FALLBACK_SAINTS = [
  { name: 'Giuse', is_popular: true, gender: 'MALE' },
  { name: 'Maria', is_popular: true, gender: 'FEMALE' },
  { name: 'Phêrô', is_popular: true, gender: 'MALE' },
  { name: 'Phaolô', is_popular: true, gender: 'MALE' },
  { name: 'Anna', is_popular: true, gender: 'FEMALE' },
  { name: 'Gioan', is_popular: true, gender: 'MALE' },
  { name: 'Têrêsa', is_popular: true, gender: 'FEMALE' },
];

export function SaintNameSelect({
  value,
  onChange,
  gender,
  label = 'Tên Thánh',
  required = false,
  disabled = false,
  error,
  className = '',
  id,
}: SaintNameSelectProps) {
  const autoId = useId();
  const selectId = id ?? `saint-${autoId}`;
  const errId = `${selectId}-error`;
  const [showAllSaints, setShowAllSaints] = useState(false);
  const { data: saintNamesRaw } = useSaintNamesQuery();

  const saintNames = saintNamesRaw ?? FALLBACK_SAINTS;

  const filteredSaints = useMemo(() => {
    const list = saintNames.filter((n: { name: string; is_popular: boolean; gender: string }) => {
      // The chosen name stays listed even when it is not a popular one.
      const matchesPopular = showAllSaints || n.is_popular || n.name === value;
      const matchesGender = !gender || n.gender === gender;
      return matchesPopular && matchesGender;
    });
    return list;
  }, [saintNames, showAllSaints, gender, value]);

  // A saint of the other gender would stay saved while the select shows
  // nothing: clear it when the gender changes.
  useEffect(() => {
    if (!value || !gender) return;
    const saint = saintNames.find((n: { name: string; gender: string }) => n.name === value);
    if (saint && saint.gender !== gender) onChange('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gender]);

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={selectId} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2">
          {label}
          {required && <span className="text-primary ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}
      <div className="space-y-2">
        <div className="relative">
          <select
            id={selectId}
            aria-required={required || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errId : undefined}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            className={`w-full appearance-none bg-surface border rounded px-4 py-3 text-base md:text-sm font-body text-on-surface focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all pr-10 ${
              disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-[#A8A29E]'
            } ${error ? 'border-error' : 'border-outline'}`}
          >
            <option value="">{required ? '-- Chọn Tên Thánh --' : 'Tất cả Tên Thánh'}</option>
            {filteredSaints.map((n: { name: string }) => (
              <option key={n.name} value={n.name}>
                {n.name}
              </option>
            ))}
          </select>
          <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
            expand_more
          </span>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => setShowAllSaints(!showAllSaints)}
            aria-pressed={showAllSaints}
            className="min-h-8 text-xs text-primary font-medium hover:underline flex items-center gap-1 transition-all"
          >
            <span className="material-symbols-outlined text-sm" aria-hidden="true">
              {showAllSaints ? 'unfold_less' : 'unfold_more'}
            </span>
            {showAllSaints ? 'Chỉ hiện Tên Thánh phổ biến' : 'Hiện tất cả Tên Thánh'}
          </button>
        )}
        {error && (
          <p id={errId} className="mt-1.5 text-xs font-body text-error flex items-center gap-1">
            <span className="material-symbols-outlined text-xs" aria-hidden="true">error</span>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
