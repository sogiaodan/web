'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { apiFetch } from '@/lib/api-client';
import { FieldLabel, FieldError, getInputCls, errorId } from './FormPrimitives';

// ─── Typeahead Lookup ─────────────────────────────────────────────────────────

export interface TypeaheadResult {
  id: string;
  label: string;
  sub?: string;
  /** Extra fields of the picked record the caller needs (e.g. a household's head id). */
  meta?: Record<string, unknown>;
}

const TYPEAHEAD_DEBOUNCE_MS = 250;

/**
 * Free-text search that links a record, following the WAI-ARIA combobox
 * pattern: arrow keys move through the results, Enter picks, Escape closes.
 * Text typed without picking links nothing: callers should flag it on submit
 * (`displayText.trim() && !value`).
 */
export function TypeaheadInput<T>({
  id,
  label,
  required,
  value,
  displayText,
  onDisplayTextChange,
  onSelect,
  onClear,
  fetchUrl,
  mapResult,
  placeholder,
  disabled,
  error,
  gender,
  icon = 'person_search',
}: {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  displayText: string;
  onDisplayTextChange: (v: string) => void;
  onSelect: (item: TypeaheadResult) => void;
  onClear: () => void;
  fetchUrl: (q: string) => string;
  mapResult: (data: T) => TypeaheadResult;
  placeholder: string;
  disabled?: boolean;
  error?: string;
  gender?: 'MALE' | 'FEMALE';
  /** Material Symbol shown at the start of the field. */
  icon?: string;
}) {
  const listboxId = `${id}-listbox`;
  const [results, setResults] = useState<TypeaheadResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  // Bumped on every search so a slow answer to an older query is ignored.
  const requestRef = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  const search = useCallback(
    (q: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (!q.trim()) {
        requestRef.current++;
        setLoading(false);
        setResults([]);
        setOpen(false);
        return;
      }
      setLoading(true);
      setOpen(true);
      const request = ++requestRef.current;
      debounceRef.current = setTimeout(async () => {
        try {
          let url = fetchUrl(q);
          if (gender) url += `&gender=${gender}`;
          const body = await apiFetch<{ items?: unknown[] } | unknown[]>(url);
          if (request !== requestRef.current) return;
          const rows = Array.isArray(body) ? body : (body?.items || []);
          const data = rows.map((item) => mapResult(item as T));
          setResults(data);
          setFailed(false);
          setActiveIndex(data.length > 0 ? 0 : -1);
        } catch {
          if (request !== requestRef.current) return;
          setResults([]);
          setFailed(true);
        } finally {
          if (request === requestRef.current) setLoading(false);
        }
      }, TYPEAHEAD_DEBOUNCE_MS);
    },
    [fetchUrl, mapResult, gender]
  );

  const pick = (r: TypeaheadResult) => {
    onSelect(r);
    onDisplayTextChange(r.label);
    setOpen(false);
    setActiveIndex(-1);
  };

  const handleChange = (v: string) => {
    onDisplayTextChange(v);
    setActiveIndex(-1);
    // Editing the text after a pick must not keep the old link (the field
    // would show one person while the record links another).
    if (value) onClear();
    if (!v) {
      onClear();
      setResults([]);
      setOpen(false);
      return;
    }
    search(v);
  };

  const showPanel = open && !!displayText;
  const showList = showPanel && !loading && results.length > 0;
  const activeOption = showList && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (displayText) setOpen(true);
        if (results.length > 0) setActiveIndex((i) => (i + 1) % results.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (results.length > 0) setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
        break;
      case 'Enter':
        // Enter picks the highlighted (or first) result instead of submitting the whole form.
        e.preventDefault();
        if (showList) pick(results[activeIndex >= 0 ? activeIndex : 0]);
        break;
      case 'Escape':
        if (open) {
          e.preventDefault();
          setOpen(false);
        }
        break;
    }
  };

  return (
    <div className="space-y-1.5 relative" ref={containerRef}>
      <FieldLabel htmlFor={id} required={required}>{label}</FieldLabel>
      <div className="relative">
        <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
          {icon}
        </span>
        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listboxId}
          aria-activedescendant={activeOption}
          aria-required={required || undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId(id) : undefined}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={displayText}
          onChange={(e) => handleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          className={`${getInputCls(disabled, !!error)} pl-10 pr-12`}
        />
        {value && (
          <button
            type="button"
            aria-label={`Xóa ${label.toLowerCase()} đã chọn`}
            onClick={() => {
              onClear(); onDisplayTextChange(''); setResults([]); setOpen(false);
              inputRef.current?.focus();
            }}
            className="absolute right-0.5 top-1/2 -translate-y-1/2 h-11 w-11 flex items-center justify-center rounded-md text-on-surface-variant hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="material-symbols-outlined text-lg" aria-hidden="true">close</span>
          </button>
        )}
      </div>
      <FieldError id={errorId(id)} message={error} />

      {/* The listbox stays in the DOM so aria-controls always points somewhere. */}
      <ul
        id={listboxId}
        role="listbox"
        aria-label={`Kết quả tìm ${label.toLowerCase()}`}
        hidden={!showList}
        className="absolute left-0 right-0 top-full mt-1 bg-surface border border-outline rounded shadow-lg z-45 max-h-52 overflow-y-auto"
      >
        {results.map((r, index) => (
          <li
            key={r.id}
            id={`${listboxId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // mousedown keeps focus in the input; click picks.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => pick(r)}
            onMouseEnter={() => setActiveIndex(index)}
            className={`px-4 py-3 cursor-pointer border-b border-outline last:border-0 transition-colors ${
              index === activeIndex ? 'bg-hover-bg' : ''
            }`}
          >
            <p className="text-sm font-semibold text-on-surface font-body">{r.label}</p>
            {r.sub && <p className="text-xs text-on-surface-variant font-body">{r.sub}</p>}
          </li>
        ))}
      </ul>

      {showPanel && !showList && (
        <div role="status" className="absolute left-0 right-0 top-full mt-1 bg-surface border border-outline rounded shadow-lg z-45 p-4 text-center text-sm font-body">
          {loading ? (
            <span className="text-on-surface-variant">Đang tìm kiếm...</span>
          ) : failed ? (
            <span className="text-error">Không tìm được, vui lòng thử lại.</span>
          ) : (
            <span className="text-on-surface-variant">Không tìm thấy kết quả</span>
          )}
        </div>
      )}
    </div>
  );
}
