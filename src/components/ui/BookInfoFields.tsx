'use client';

import { useId } from 'react';

interface BookInfoFieldsProps {
  bookNo: string;
  onBookNoChange: (val: string) => void;
  pageNo: string;
  onPageNoChange: (val: string) => void;
  registryNumber: string;
  onRegistryNumberChange: (val: string) => void;
  errors?: {
    bookNo?: string;
    pageNo?: string;
    registryNumber?: string;
  };
  disabled?: boolean;
}

interface BookFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder: string;
  error?: string;
  disabled: boolean;
}

function BookField({ id, label, value, onChange, placeholder, error, disabled }: BookFieldProps) {
  const errId = `${id}-error`;
  return (
    <div>
      <label htmlFor={id} className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errId : undefined}
        className={`w-full min-h-11 bg-surface border rounded-sm px-3 py-2.5 text-base md:text-sm font-body focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all ${
          error ? 'border-error' : 'border-outline text-on-surface'
        } ${disabled ? 'opacity-70 cursor-not-allowed' : ''}`}
      />
      {error && <p id={errId} className="mt-1 text-xs text-error">{error}</p>}
    </div>
  );
}

export function BookInfoFields({
  bookNo,
  onBookNoChange,
  pageNo,
  onPageNoChange,
  registryNumber,
  onRegistryNumberChange,
  errors = {},
  disabled = false,
}: BookInfoFieldsProps) {
  const baseId = useId();
  return (
    <div className="bg-surface-container rounded-sm border border-outline p-4 sm:p-5 mt-6">
      <h2 className="font-display font-bold text-sm text-on-surface mb-4 pb-2 border-b border-outline">
        Thông tin Sổ lưu trữ
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <BookField
          id={`${baseId}-book`}
          label="Số Sổ / Cuốn"
          value={bookNo}
          onChange={onBookNoChange}
          placeholder="VD: II, 2..."
          error={errors.bookNo}
          disabled={disabled}
        />
        <BookField
          id={`${baseId}-page`}
          label="Số Trang"
          value={pageNo}
          onChange={onPageNoChange}
          placeholder="VD: 15, 30..."
          error={errors.pageNo}
          disabled={disabled}
        />
        <BookField
          id={`${baseId}-registry`}
          label="Số Danh Bộ"
          value={registryNumber}
          onChange={onRegistryNumberChange}
          placeholder="VD: 102, 345..."
          error={errors.registryNumber}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
