'use client';

import React from 'react';

/**
 * Standard label for dashboard form fields
 */
export function FieldLabel({ children, required, className = '', htmlFor }: { children: React.ReactNode; required?: boolean; className?: string; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className={`block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2 ${className}`}>
      {children}
      {required && <span className="text-primary ml-0.5" aria-hidden="true">*</span>}
    </label>
  );
}

/**
 * Standard error message for dashboard form fields
 */
export function FieldError({ message, id }: { message?: string; id?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-xs font-body text-error flex items-center gap-1">
      <span className="material-symbols-outlined text-xs" aria-hidden="true">error</span>
      {message}
    </p>
  );
}

/**
 * Standard section header for dashboard forms
 */
export function SectionHeader({ icon, title, subtitle, className = '' }: { icon: string; title: string; subtitle?: string; className?: string }) {
  return (
    <div className={`flex items-center gap-3 mb-6 pb-4 border-b border-[#E7E5E4] ${className}`}>
      <div className="w-9 h-9 rounded bg-primary/10 flex items-center justify-center shrink-0">
        <span className="material-symbols-outlined text-primary text-lg" aria-hidden="true">{icon}</span>
      </div>
      <div>
        <h2 className="font-display font-bold text-on-surface text-base">{title}</h2>
        {subtitle && <p className="text-xs font-body text-on-surface-variant mt-0.5">{subtitle}</p>}
      </div>
    </div>
  );
}

/**
 * Props that tie an input to its error message for screen readers.
 * Pair with <FieldError id={errorId(id)} />.
 */
export function errorId(id: string) {
  return `${id}-error`;
}

export function fieldA11y(id: string, error?: string | boolean) {
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId(id) : undefined,
  } as const;
}

/**
 * Shared input classes for consistent styling.
 * 16px text on phones keeps iOS Safari from zooming into the field.
 */
export function getInputCls(disabled?: boolean, error?: boolean) {
  return `w-full bg-surface border rounded px-4 py-3 text-base md:text-sm font-body text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all ${
    error
      ? 'border-error focus:border-error focus:ring-error'
      : 'border-outline focus:border-primary'
  } ${
    disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-[#A8A29E]'
  }`;
}

/**
 * After a failed submit, bring the first invalid field into view and put the
 * caret in it. `ids` are in on-screen order; the first one present wins. An id
 * may point at a wrapper (e.g. a fieldset): its first control gets focus.
 */
export function focusFirstInvalid(ids: string[]) {
  // Wait a frame so error styles and conditional fields have rendered.
  requestAnimationFrame(() => {
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const target = el.matches('input, select, textarea, button, [tabindex]')
        ? el
        : el.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea, button');
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      (target ?? el).focus({ preventScroll: true });
      return;
    }
  });
}
