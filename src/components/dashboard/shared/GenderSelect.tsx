'use client';

import React from 'react';

interface GenderSelectProps {
  value: 'MALE' | 'FEMALE' | string;
  onChange: (value: 'MALE' | 'FEMALE') => void;
  label?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  className?: string;
  variant?: 'cards' | 'toggle';
  /** id of the fieldset, e.g. to focus it after a failed submit. */
  id?: string;
}

export function GenderSelect({
  value,
  onChange,
  label = 'Giới tính',
  required = false,
  disabled = false,
  error,
  className = '',
  variant = 'cards',
  id,
}: GenderSelectProps) {
  const groupId = React.useId();
  const errId = `${groupId}-error`;
  const options = [
    { value: 'MALE' as const, label: 'Nam', icon: 'male' },
    { value: 'FEMALE' as const, label: 'Nữ', icon: 'female' },
  ];

  const labelCls = "block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2";
  const legendId = `${groupId}-legend`;
  const legend = label ? (
    <legend id={legendId} className={labelCls}>
      {label}
      {required && <span className="text-primary ml-0.5" aria-hidden="true">*</span>}
    </legend>
  ) : (
    <legend id={legendId} className="sr-only">Giới tính</legend>
  );
  const errorText = error ? (
    <p id={errId} className="mt-1.5 text-xs font-body text-error flex items-center gap-1">
      <span className="material-symbols-outlined text-xs" aria-hidden="true">error</span>
      {error}
    </p>
  ) : null;

  if (variant === 'toggle') {
    return (
      <fieldset
        id={id}
        className={`space-y-1.5 min-w-0 ${className}`}
        aria-describedby={error ? errId : undefined}
      >
        {legend}
        <div className={`flex bg-surface-container p-1 rounded border h-[46px] w-full md:w-max ${error ? 'border-error' : 'border-outline'}`}>
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              aria-pressed={value === opt.value}
              onClick={() => onChange(opt.value)}
              className={`flex-1 md:px-8 rounded text-sm font-bold transition-all flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                value === opt.value
                  ? 'bg-surface text-primary shadow-sm border border-outline/50'
                  : 'text-on-surface-variant hover:text-on-surface'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">{opt.icon}</span>
              {opt.label}
            </button>
          ))}
        </div>
        {errorText}
      </fieldset>
    );
  }

  return (
    <fieldset
      id={id}
      role="radiogroup"
      aria-labelledby={legendId}
      aria-required={required || undefined}
      className={`space-y-2 min-w-0 ${className}`}
      aria-describedby={error ? errId : undefined}
    >
      {legend}
      <div className="flex flex-wrap gap-3">
        {options.map((opt) => (
          <label
            key={opt.value}
            className={`flex-1 min-w-[120px] min-h-11 flex items-center gap-3 px-5 py-3 border rounded cursor-pointer transition-all group has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary has-[:focus-visible]:ring-offset-1 ${
              disabled ? 'opacity-50 cursor-not-allowed' : ''
            } ${
              value === opt.value
                ? 'border-primary bg-primary/5'
                : 'border-outline hover:border-primary/40 hover:bg-hover-bg'
            }`}
          >
            <input
              type="radio"
              name={`gender-${groupId}`}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => !disabled && onChange(opt.value)}
              disabled={disabled}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`material-symbols-outlined text-xl ${
                value === opt.value ? 'text-primary' : 'text-on-surface-variant'
              }`}
            >
              {opt.icon}
            </span>
            <span
              className={`font-body font-semibold text-sm ${
                value === opt.value ? 'text-primary' : 'text-on-surface'
              }`}
            >
              {opt.label}
            </span>
            {value === opt.value && (
              <span className="material-symbols-outlined text-primary text-sm ml-auto" aria-hidden="true">
                check_circle
              </span>
            )}
          </label>
        ))}
      </div>
      {errorText}
    </fieldset>
  );
}
