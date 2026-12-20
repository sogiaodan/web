'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, Lock, X } from 'lucide-react';

export interface ParishionerLookup {
  id: string;
  christian_name: string | null;
  full_name: string;
  birth_date: string | null;
}

interface ParishionerSearchComboboxProps {
  value: string | null; // ID of selected parishioner
  onChange: (id: string | null, parishioner?: ParishionerLookup) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  initialSelected?: ParishionerLookup | null;
}

export function ParishionerSearchCombobox({
  value,
  onChange,
  label = 'Người lãnh nhận',
  placeholder = 'Nhập họ tên giáo dân...',
  error,
  disabled = false,
  initialSelected = null,
}: ParishionerSearchComboboxProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ParishionerLookup[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selected, setSelected] = useState<ParishionerLookup | null>(initialSelected);

  const wrapperRef = useRef<HTMLDivElement>(null);
  // Derived during render: a query shorter than 2 chars never shows results.
  const visibleResults = query.length >= 2 ? results : [];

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

    const fetchResults = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/v1/parishioners/search?q=${encodeURIComponent(query)}&limit=10`);
        if (res.ok) {
          const json = (await res.json()) as { data: ParishionerLookup[] };
          setResults(json.data || []);
        }
      } catch (err: unknown) {
        console.error('Failed to search parishioners', err);
      } finally {
        setIsLoading(false);
      }
    };

    const debounce = setTimeout(fetchResults, 600);
    return () => clearTimeout(debounce);
  }, [query]);

  const handleSelect = (person: ParishionerLookup) => {
    setSelected(person);
    setQuery('');
    setIsOpen(false);
    onChange(person.id, person);
  };

  const handleClear = () => {
    setSelected(null);
    onChange(null);
  };

  const formatName = (p: ParishionerLookup) => {
    return `${p.christian_name ? p.christian_name + ' ' : ''}${p.full_name}`;
  };

  const formatDate = (d: string | null) => {
    if (!d) return '';
    try {
      return new Date(d).toLocaleDateString('vi-VN');
    } catch {
      return '';
    }
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {label && (
        <label className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
          {label}
        </label>
      )}

      {selected ? (
        <div className={`relative flex items-center justify-between w-full px-4 py-3 bg-surface border rounded-xl outline-none transition-all ${error ? 'border-red-500 ring-1 ring-red-500' : 'border-outline focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20'} ${disabled ? 'opacity-70 cursor-not-allowed' : ''} shadow-sm min-h-[48px]`}>
          <div className="flex items-center gap-3 overflow-hidden">
            <Lock className="h-4 w-4 text-primary shrink-0" />
            <div className="flex flex-col overflow-hidden leading-tight">
              <span className="font-bold text-on-surface truncate">
                {formatName(selected)}
              </span>
              {selected.birth_date && (
                <span className="text-[11px] text-on-surface-variant font-medium uppercase tracking-tighter">
                  Sinh ngày: {formatDate(selected.birth_date)}
                </span>
              )}
            </div>
          </div>
          {!disabled && (
            <button
              title="Xóa lựa chọn"
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded-lg hover:bg-surface-variant text-on-surface-variant hover:text-red-500 transition-all active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="relative group/input">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant group-focus-within/input:text-primary transition-colors" />
          <input
            type="text"
            className={`w-full pl-10 pr-10 py-3 bg-surface border rounded-xl outline-none text-sm font-body text-on-surface placeholder:text-on-surface-variant transition-all min-h-[48px] shadow-sm ${
              error ? 'border-red-500 focus:ring-2 focus:ring-red-500/20' : 'border-outline focus:ring-2 focus:ring-primary/20 focus:border-primary'
            } ${disabled ? 'opacity-70 cursor-not-allowed' : ''}`}
            placeholder={placeholder}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.length < 2) setResults([]);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={(e) => {
              // Enter picks the first result instead of submitting the form.
              if (e.key === 'Enter') {
                e.preventDefault();
                if (visibleResults.length > 0) handleSelect(visibleResults[0]);
              }
            }}
            disabled={disabled}
          />
          {isLoading && (
            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-4 w-4 text-primary animate-spin" />
          )}
        </div>
      )}

      {error && <p className="mt-1 flex items-center gap-1 text-xs text-red-500 font-medium"> <span className="material-symbols-outlined text-sm">error</span> {error}</p>}

      {!selected && isOpen && query.length >= 2 && (
        <div className="absolute z-50 w-full mt-1 bg-surface border border-outline rounded-sm shadow-xl max-h-60 overflow-y-auto">
          {isLoading && visibleResults.length === 0 ? (
            <div className="p-4 text-center text-sm text-on-surface-variant">Đang tìm kiếm...</div>
          ) : visibleResults.length > 0 ? (
            <ul className="py-1">
              {visibleResults.map((person) => (
                <li key={person.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(person)}
                    className="w-full text-left px-4 py-2 hover:bg-hover-bg transition-colors flex flex-col focus-visible:bg-hover-bg focus-visible:outline-none"
                  >
                    <span className="font-display font-medium text-on-surface">
                      {formatName(person)}
                    </span>
                    {person.birth_date && (
                      <span className="text-xs text-on-surface-variant font-body">
                        Sinh ngày: {formatDate(person.birth_date)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4 text-center text-sm text-on-surface-variant">
              Không tìm thấy giáo dân nào.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
