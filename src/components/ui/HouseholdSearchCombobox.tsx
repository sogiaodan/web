'use client';

import { useState, useEffect, useRef, useId } from 'react';
import { Search, Loader2, Lock, X } from 'lucide-react';
import { apiFetch } from '@/lib/api-client';

interface HouseholdLookup {
  id: string;
  household_code: string;
  head?: {
    full_name: string;
    christian_name?: string | null;
  };
}

interface HouseholdSearchComboboxProps {
  value: string | null;
  onChange: (id: string | null, household?: HouseholdLookup) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  required?: boolean;
  /** id of the search input; the label points at it. Generated when omitted. */
  id?: string;
}

const SEARCH_DEBOUNCE_MS = 250;

/**
 * Search-as-you-type household picker (WAI-ARIA combobox, same behaviour as
 * ParishionerSearchCombobox): arrow keys move, Enter picks, Escape closes.
 */
export function HouseholdSearchCombobox({
  value,
  onChange,
  label = 'Tìm kiếm Hộ giáo',
  placeholder = 'Nhập mã số hộ giáo...',
  error,
  disabled = false,
  required = false,
  id,
}: HouseholdSearchComboboxProps) {
  const autoId = useId();
  const inputId = id ?? `household-${autoId}`;
  const listboxId = `${inputId}-listbox`;
  const errId = `${inputId}-error`;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<HouseholdLookup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  // The query the current results answer; until it matches, a search is pending.
  const [resultsFor, setResultsFor] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [selected, setSelected] = useState<HouseholdLookup | null>(null);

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
        const data = await apiFetch<{ items?: HouseholdLookup[] }>(
          `/api/v1/households?search=${encodeURIComponent(query)}&limit=10`,
        );
        if (stale) return;
        const items = data?.items || [];
        setResults(items);
        setResultsFor(query);
        setSearchFailed(false);
        setActiveIndex(items.length > 0 ? 0 : -1);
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
  }, [query]);

  const handleSelect = (household: HouseholdLookup) => {
    setSelected(household);
    setQuery('');
    setIsOpen(false);
    setActiveIndex(-1);
    onChange(household.id, household);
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

  const formatSub = (h: HouseholdLookup) => {
    if (!h.head) return 'Chưa có chủ hộ';
    return `Chủ hộ: ${h.head.christian_name ? h.head.christian_name + ' ' : ''}${h.head.full_name}`;
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && (
        <label htmlFor={inputId} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2">
          {label}
          {required && <span className="text-primary ml-0.5" aria-hidden="true">*</span>}
        </label>
      )}

      {selected ? (
        <div
          id={inputId}
          tabIndex={-1}
          aria-describedby={error ? errId : undefined}
          className={`relative flex items-center justify-between w-full px-4 py-2 min-h-12 bg-surface border rounded-sm outline-none ${error ? 'border-error ring-1 ring-error' : 'border-outline'} ${disabled ? 'opacity-70 cursor-not-allowed' : ''}`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <Lock className="h-4 w-4 text-on-surface-variant shrink-0" aria-hidden="true" />
            <div className="flex flex-col overflow-hidden">
              <span className="font-display font-medium text-on-surface truncate">
                {selected.household_code}
              </span>
              <span className="text-xs text-on-surface-variant font-body">
                {formatSub(selected)}
              </span>
            </div>
          </div>
          {!disabled && (
            <button
              aria-label={label ? `Xóa lựa chọn ${label.toLowerCase()}` : 'Xóa hộ giáo đã chọn'}
              title="Xóa lựa chọn"
              type="button"
              onClick={handleClear}
              className="shrink-0 -mr-2 h-11 w-11 flex items-center justify-center rounded hover:bg-hover-bg text-on-surface-variant hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      ) : (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant" aria-hidden="true" />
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
            className={`w-full pl-9 pr-10 py-3 bg-surface border rounded outline-none text-base md:text-sm font-body text-on-surface placeholder:text-on-surface-variant transition-all hover:border-[#A8A29E] focus:ring-1 ${
              error ? 'border-error focus:border-error focus:ring-error' : 'border-outline focus:border-primary focus:ring-primary'
            } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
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
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin" aria-hidden="true" />
          )}
        </div>
      )}

      {error && (
        <p id={errId} className="mt-1 flex items-center gap-1 text-xs text-error font-medium font-body">
          <span className="material-symbols-outlined text-xs" aria-hidden="true">error</span> {error}
        </p>
      )}

      {/* The listbox stays in the DOM so aria-controls always points somewhere. */}
      <ul
        id={listboxId}
        role="listbox"
        aria-label={label ? `Kết quả tìm ${label.toLowerCase()}` : 'Kết quả tìm hộ giáo'}
        hidden={!showPanel || visibleResults.length === 0}
        className="absolute z-50 w-full mt-1 py-1 bg-surface border border-outline rounded-sm shadow-xl max-h-60 overflow-y-auto"
      >
        {visibleResults.map((household, index) => (
          <li
            key={household.id}
            id={`${listboxId}-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            // mousedown keeps focus in the input; click picks.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleSelect(household)}
            onMouseEnter={() => setActiveIndex(index)}
            className={`px-4 py-2 min-h-11 cursor-pointer transition-colors border-b border-outline-variant last:border-0 flex flex-col justify-center ${
              index === activeIndex ? 'bg-hover-bg' : ''
            }`}
          >
            <span className="font-body font-semibold text-on-surface block">
              {household.household_code}
            </span>
            <span className="text-xs text-on-surface-variant font-body block">
              {formatSub(household)}
            </span>
          </li>
        ))}
      </ul>

      {showPanel && visibleResults.length === 0 && (
        <div
          role="status"
          className="absolute z-50 w-full mt-1 bg-surface border border-outline rounded-sm shadow-xl p-4 text-center text-sm text-on-surface-variant font-body"
        >
          {isLoading || resultsFor !== query ? (
            'Đang tìm kiếm...'
          ) : searchFailed ? (
            <span className="text-error">Không tìm được, vui lòng thử lại.</span>
          ) : (
            'Không tìm thấy hộ giáo nào.'
          )}
        </div>
      )}
    </div>
  );
}
