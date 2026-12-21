'use client';

import { useState, useEffect, useRef, useId, type ReactNode } from 'react';
import { Search, Loader2, Lock, X } from 'lucide-react';
import { apiFetch } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';

export interface ParishionerLookup {
  id: string;
  christian_name: string | null;
  full_name: string;
  birth_date: string | null;
  /** Returned by the search endpoint; absent on initialSelected. */
  household_id?: string | null;
  relationship_to_head?: string | null;
  gender?: 'MALE' | 'FEMALE' | null;
  /** Set by a marriage search: why this person cannot be picked. */
  unavailable_reason?: string | null;
}

interface ParishionerSearchComboboxProps {
  value: string | null; // ID of selected parishioner
  onChange: (id: string | null, parishioner?: ParishionerLookup) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  initialSelected?: ParishionerLookup | null;
  /** id of the search input; the label points at it. Generated when omitted. */
  id?: string;
  /** Shown under "no results", e.g. a link to add the parishioner first. */
  emptyAction?: ReactNode;
  /** Only people of this gender. */
  gender?: 'MALE' | 'FEMALE';
  /**
   * A bride or groom: the deceased are left out, and people who cannot marry
   * (married to someone else, priest, religious) are shown but cannot be picked.
   */
  forMarriage?: boolean;
  /** A spouse for this person: also the other gender, and no blood relatives. */
  spouseFor?: string | null;
}

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Search-as-you-type parishioner picker, following the WAI-ARIA combobox
 * pattern: arrow keys move through the results, Enter picks, Escape closes.
 */
export function ParishionerSearchCombobox({
  value,
  onChange,
  label = 'Người lãnh nhận',
  placeholder = 'Nhập họ tên giáo dân...',
  error,
  disabled = false,
  required = false,
  initialSelected = null,
  id,
  emptyAction,
  gender,
  forMarriage = false,
  spouseFor = null,
}: ParishionerSearchComboboxProps) {
  const autoId = useId();
  const inputId = id ?? `parishioner-${autoId}`;
  const listboxId = `${inputId}-listbox`;
  const errId = `${inputId}-error`;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ParishionerLookup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  // The query the current results answer; until it matches, a search is pending.
  const [resultsFor, setResultsFor] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selected, setSelected] = useState<ParishionerLookup | null>(initialSelected);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Derived during render: a query shorter than 2 chars never shows results.
  const visibleResults = query.length >= 2 ? results : [];
  const showPanel = !selected && isOpen && query.length >= 2;
  const activeOption = showPanel && activeIndex >= 0 && activeIndex < visibleResults.length
    ? `${listboxId}-${activeIndex}`
    : undefined;

  // If value is cleared from outside (e.g. form reset), clear local state.
  // Adjusted during render when the prop changes, instead of in an effect.
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (!value) {
      setSelected(null);
      setQuery('');
      setResults([]);
    }
  }

  const [prevInitialSelected, setPrevInitialSelected] = useState(initialSelected);
  if (initialSelected !== prevInitialSelected) {
    setPrevInitialSelected(initialSelected);
    if (initialSelected) setSelected(initialSelected);
  }

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    // Short queries show no results (see visibleResults); nothing to fetch.
    if (!query || query.length < 2) return;

    // A slower answer to an older query must not replace a newer one.
    let stale = false;
    const fetchResults = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams({ q: query, limit: '10' });
        if (gender) params.set('gender', gender);
        if (forMarriage) params.set('for_marriage', 'true');
        if (spouseFor) params.set('spouse_for', spouseFor);
        const data = await apiFetch<ParishionerLookup[]>(`/api/v1/parishioners/search?${params.toString()}`);
        if (stale) return;
        setResults(data || []);
        setResultsFor(query);
        setSearchFailed(false);
        setActiveIndex(data && data.length > 0 ? 0 : -1);
      } catch {
        if (stale) return;
        setResults([]);
        setResultsFor(query);
        setSearchFailed(true);
      } finally {
        if (!stale) setIsLoading(false);
      }
    };

    const debounce = setTimeout(fetchResults, SEARCH_DEBOUNCE_MS);
    return () => {
      stale = true;
      clearTimeout(debounce);
    };
  }, [query, gender, forMarriage, spouseFor]);

  const handleSelect = (person: ParishionerLookup) => {
    if (person.unavailable_reason) return;
    setSelected(person);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    onChange(person.id, person);
  };

  const handleClear = () => {
    setSelected(null);
    onChange(null);
    // The search input replaces the chip: put the caret there.
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setIsOpen(true);
        if (visibleResults.length > 0) {
          setActiveIndex((i) => (i + 1) % visibleResults.length);
        }
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (visibleResults.length > 0) {
          setActiveIndex((i) => (i <= 0 ? visibleResults.length - 1 : i - 1));
        }
        break;
      case 'Enter':
        // Enter picks the highlighted (or first) result instead of submitting the form.
        e.preventDefault();
        if (visibleResults.length > 0) {
          handleSelect(visibleResults[activeIndex >= 0 ? activeIndex : 0]);
        }
        break;
      case 'Escape':
        if (isOpen) {
          e.preventDefault();
          setIsOpen(false);
        }
        break;
    }
  };

  const formatName = (p: ParishionerLookup) => {
    return `${p.christian_name ? p.christian_name + ' ' : ''}${p.full_name}`;
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && (
        <label htmlFor={inputId} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
          {label}
          {required && <span className="text-primary ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}

      {selected ? (
        <div
          id={inputId}
          tabIndex={-1}
          aria-describedby={error ? errId : undefined}
          className={`relative flex items-center justify-between w-full px-4 py-2 bg-surface border rounded-md outline-none transition-all ${error ? 'border-error ring-1 ring-error' : 'border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'} ${disabled ? 'opacity-70 cursor-not-allowed' : ''} min-h-12`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <Lock className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
            <div className="flex flex-col overflow-hidden leading-tight">
              <span className="font-bold text-on-surface truncate">
                {formatName(selected)}
              </span>
              {selected.birth_date && (
                <span className="text-[11px] text-on-surface-variant font-medium">
                  Sinh ngày: {formatDate(selected.birth_date)}
                </span>
              )}
            </div>
          </div>
          {!disabled && (
            <button
              aria-label={label ? `Xóa lựa chọn ${label.toLowerCase()}` : 'Xóa lựa chọn'}
              title="Xóa lựa chọn"
              type="button"
              onClick={handleClear}
              className="shrink-0 -mr-2 h-11 w-11 flex items-center justify-center rounded-md hover:bg-hover-bg text-on-surface-variant hover:text-error transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="relative group/input">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant group-focus-within/input:text-primary transition-colors" aria-hidden="true" />
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showPanel}
            aria-controls={listboxId}
            aria-activedescendant={activeOption}
            aria-label={label ? undefined : placeholder}
            aria-required={required || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errId : undefined}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className={`w-full pl-10 pr-10 py-3 bg-surface border rounded-md outline-none text-base md:text-sm font-body text-on-surface placeholder:text-on-surface-variant transition-all min-h-12 ${
              error ? 'border-error focus:ring-2 focus:ring-error/20' : 'border-outline focus:ring-2 focus:ring-primary/20 focus:border-primary'
            } ${disabled ? 'opacity-70 cursor-not-allowed' : ''}`}
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.length < 2) {
                setResults([]);
                setSearchFailed(false);
              }
              setActiveIndex(-1);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
          />
          {isLoading && (
            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin" aria-hidden="true" />
          )}
        </div>
      )}

      {error && (
        <p id={errId} className="mt-1 flex items-center gap-1 text-xs text-error font-medium">
          <span className="material-symbols-outlined text-sm" aria-hidden="true">error</span> {error}
        </p>
      )}

      {/* The listbox stays in the DOM so aria-controls always points somewhere. */}
      <ul
        id={listboxId}
        role="listbox"
        aria-label={label ? `Kết quả tìm ${label.toLowerCase()}` : 'Kết quả tìm giáo dân'}
        hidden={!showPanel || visibleResults.length === 0}
        className="absolute z-50 w-full mt-1 py-1 bg-surface border border-outline rounded-sm shadow-xl max-h-60 overflow-y-auto"
      >
        {visibleResults.map((person, index) => (
          <li
            key={person.id}
            id={`${listboxId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            aria-disabled={person.unavailable_reason ? true : undefined}
            // mousedown keeps focus in the input; click picks.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleSelect(person)}
            onMouseEnter={() => setActiveIndex(index)}
            className={`px-4 py-2 min-h-11 transition-colors flex flex-col justify-center ${
              person.unavailable_reason ? 'cursor-not-allowed' : 'cursor-pointer'
            } ${index === activeIndex ? 'bg-hover-bg' : ''}`}
          >
            <span className={`font-display font-medium ${person.unavailable_reason ? 'text-on-surface-variant' : 'text-on-surface'}`}>
              {formatName(person)}
            </span>
            {person.birth_date && (
              <span className="text-xs text-on-surface-variant font-body">
                Sinh ngày: {formatDate(person.birth_date)}
              </span>
            )}
            {person.unavailable_reason && (
              <span className="text-xs text-error font-body">Không chọn được: {person.unavailable_reason}</span>
            )}
          </li>
        ))}
      </ul>

      {showPanel && visibleResults.length === 0 && (
        <div
          role="status"
          className="absolute z-50 w-full mt-1 bg-surface border border-outline rounded-sm shadow-xl p-4 text-center text-sm text-on-surface-variant"
        >
          {isLoading || resultsFor !== query ? (
            'Đang tìm kiếm...'
          ) : searchFailed ? (
            <span className="text-error">Không tìm được, vui lòng thử lại.</span>
          ) : (
            <>
              <p>Không tìm thấy giáo dân nào.</p>
              {emptyAction && <div className="mt-2">{emptyAction}</div>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
