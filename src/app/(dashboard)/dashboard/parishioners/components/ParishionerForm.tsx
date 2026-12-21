'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { ParishionerDetail, ParishionerLookup, ParishionerGender } from '@/types/parishioner';
import { SaintNameSelect } from '@/components/dashboard/shared/SaintNameSelect';
import { FieldLabel, FieldError, SectionHeader, getInputCls, errorId, fieldA11y, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';
import { GenderSelect } from '@/components/dashboard/shared/GenderSelect';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';
import Link from 'next/link';
import { apiFetch } from '@/lib/api-client';
import { formatDate } from '@/lib/utils';
// ─── Typeahead Lookup ─────────────────────────────────────────────────────────

interface TypeaheadResult {
  id: string;
  label: string;
  sub?: string;
}

const TYPEAHEAD_DEBOUNCE_MS = 250;

/**
 * Free-text search that links a record, following the WAI-ARIA combobox
 * pattern: arrow keys move through the results, Enter picks, Escape closes.
 */
function TypeaheadInput<T>({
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
          person_search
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
        className="absolute left-0 right-0 top-full mt-1 bg-surface border border-outline rounded shadow-lg z-30 max-h-52 overflow-y-auto"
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
        <div role="status" className="absolute left-0 right-0 top-full mt-1 bg-surface border border-outline rounded shadow-lg z-30 p-4 text-center text-sm font-body">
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

// ─── Form state ───────────────────────────────────────────────────────────────

interface FormData {
  christian_name: string;
  full_name: string;
  nick_name: string;
  gender: ParishionerGender | '';
  birth_date: string;
  father_id: string;
  mother_id: string;
  household_id: string;
  phone_number: string;
  occupation: string;
  is_non_catholic: boolean;
  status: string;
  marital_status: string;
  date_of_death: string;
}

interface FormErrors {
  christian_name?: string;
  full_name?: string;
  gender?: string;
  birth_date?: string;
  father_id?: string;
  mother_id?: string;
  household_id?: string;
}

// On-screen order of the validated fields, with the id each control carries
// and the name used in the "please check" toast.
const FIELD_ORDER: { key: keyof FormErrors; id: string; name: string }[] = [
  { key: 'gender', id: 'pf-gender', name: 'Giới tính' },
  { key: 'christian_name', id: 'pf-christian-name', name: 'Tên Thánh' },
  { key: 'full_name', id: 'pf-full-name', name: 'Họ và tên' },
  { key: 'birth_date', id: 'pf-birth-date', name: 'Ngày sinh' },
  { key: 'father_id', id: 'pf-father', name: 'Thân phụ' },
  { key: 'mother_id', id: 'pf-mother', name: 'Thân mẫu' },
  { key: 'household_id', id: 'pf-household', name: 'Hộ giáo' },
];

interface DuplicateMatch {
  id: string;
  christian_name: string | null;
  full_name: string;
  birth_date: string | null;
}

const normalizeName = (v: string) =>
  v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  initialData?: ParishionerDetail;
  isEdit?: boolean;
}

import { useCreateParishioner, useUpdateParishioner } from '../queries/useParishionerMutations';

export function ParishionerForm({ initialData, isEdit = false }: Props) {
  const router = useRouter();
  
  const createMutation = useCreateParishioner();
  const updateMutation = useUpdateParishioner(initialData?.id || '');

  const [errors, setErrors] = useState<FormErrors>({});

  const [formData, setFormData] = useState<FormData>(() => ({
    christian_name: initialData?.christian_name ?? '',
    full_name: initialData?.full_name ?? '',
    nick_name: initialData?.nick_name ?? '',
    // No default: a skipped choice must not silently save a woman as Nam.
    gender: initialData?.gender ?? '',
    birth_date: initialData?.birth_date ? initialData.birth_date.split('T')[0] : '',
    father_id: initialData?.father?.id ?? '',
    mother_id: initialData?.mother?.id ?? '',
    household_id: initialData?.household?.id ?? '',
    phone_number: initialData?.phone_number ?? '',
    occupation: initialData?.occupation ?? '',
    is_non_catholic: initialData?.is_non_catholic ?? false,
    status: initialData?.status ?? 'RESIDING',
    marital_status: initialData?.marital_status ?? 'SINGLE',
    date_of_death: initialData?.date_of_death ? initialData.date_of_death.split('T')[0] : '',
  }));

  // Typeahead display texts
  const [fatherText, setFatherText] = useState(
    initialData?.father
      ? [initialData.father.christian_name, initialData.father.full_name].filter(Boolean).join(' ')
      : ''
  );
  const [motherText, setMotherText] = useState(
    initialData?.mother
      ? [initialData.mother.christian_name, initialData.mother.full_name].filter(Boolean).join(' ')
      : ''
  );
  const [householdText, setHouseholdText] = useState(
    initialData?.household?.household_code ?? ''
  );

  const [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null);
  const [saved, setSaved] = useState(false);

  // What the form held when it opened, to tell whether anything was typed.
  const snapshot = JSON.stringify([formData, fatherText, motherText, householdText]);
  const [initialSnapshot] = useState(snapshot);
  const isDirty = !saved && snapshot !== initialSnapshot;
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(isDirty);
  const exitHref = isEdit && initialData?.id ? `/dashboard/parishioners/${initialData.id}` : '/dashboard/parishioners';

  const set = (key: keyof FormData, value: FormData[keyof FormData]) =>
    setFormData((p) => ({ ...p, [key]: value }));

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = (): FormErrors => {
    const newErrors: FormErrors = {};
    if (!formData.is_non_catholic && !formData.christian_name.trim()) {
      newErrors.christian_name = 'Tên Thánh là bắt buộc đối với Giáo dân';
    }
    if (!formData.full_name.trim()) newErrors.full_name = 'Họ và tên là bắt buộc';
    if (!formData.gender) newErrors.gender = 'Vui lòng chọn giới tính';
    if (!formData.birth_date) newErrors.birth_date = 'Ngày sinh là bắt buộc';
    // Text typed without picking a suggestion links nobody: say so instead of dropping it.
    if (fatherText.trim() && !formData.father_id) newErrors.father_id = 'Chưa chọn giáo dân từ danh sách gợi ý';
    if (motherText.trim() && !formData.mother_id) newErrors.mother_id = 'Chưa chọn giáo dân từ danh sách gợi ý';
    if (householdText.trim() && !formData.household_id) newErrors.household_id = 'Chưa chọn hộ giáo từ danh sách gợi ý';
    setErrors(newErrors);
    return newErrors;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  // Same name and birth date already in the parish: show them before creating.
  const findDuplicates = async (): Promise<DuplicateMatch[]> => {
    try {
      const found = await apiFetch<DuplicateMatch[]>(
        `/api/v1/parishioners/search?q=${encodeURIComponent(formData.full_name.trim())}&limit=20`,
      );
      const name = normalizeName(formData.full_name);
      return (found || []).filter((p) =>
        normalizeName(p.full_name) === name && (p.birth_date || '').slice(0, 10) === formData.birth_date,
      );
    } catch {
      return []; // the check is a help, not a gate: never block saving on it
    }
  };

  const handleSubmit = async (e: React.SyntheticEvent, confirmedDuplicate = false) => {
    e.preventDefault();
    const found = validate();
    const invalid = FIELD_ORDER.filter((f) => found[f.key]);
    if (invalid.length > 0) {
      toast.error(`Vui lòng kiểm tra: ${invalid.map((f) => f.name).join(', ')}`);
      focusFirstInvalid(invalid.map((f) => f.id));
      return;
    }

    if (!isEdit && !confirmedDuplicate) {
      const matches = await findDuplicates();
      if (matches.length > 0) {
        setDuplicates(matches);
        return;
      }
    }
    setDuplicates(null);

    try {
      const payload = {
        christian_name: formData.christian_name || undefined,
        full_name: formData.full_name,
        nick_name: formData.nick_name || undefined,
        gender: formData.gender as ParishionerGender,
        birth_date: formData.birth_date || undefined,
        father_id: formData.father_id || undefined,
        mother_id: formData.mother_id || undefined,
        household_id: formData.household_id || undefined,
        phone_number: formData.phone_number || undefined,
        occupation: formData.occupation || undefined,
        is_non_catholic: formData.is_non_catholic,
        status: formData.status,
        marital_status: formData.marital_status,
        date_of_death: formData.status === 'DECEASED' ? (formData.date_of_death || undefined) : null,
      };

      if (isEdit) {
        // Explicitly omit fields that are not allowed by the Update DTO or are handled elsewhere
        const updateData: Record<string, unknown> = { ...payload };
        
        // If marital status is protected (locked by household system), don't send it in update
        const isMaritalProtected = !!initialData?.household?.id && 
                                  (initialData?.relationship_to_head === 'HEAD' || 
                                   initialData?.relationship_to_head === 'SPOUSE');
        
        if (isMaritalProtected) {
          delete updateData.marital_status;
          // A head or spouse leaves a household only through the household screens.
          delete updateData.household_id;
        }

        // A cleared link must reach the API as null: undefined (dropped from
        // the JSON) would keep the old value.
        for (const key of ['father_id', 'mother_id', 'household_id'] as const) {
          if (key in updateData && !formData[key]) updateData[key] = null;
        }
        
        await updateMutation.mutateAsync(updateData);
        setSaved(true);
      } else {
        const result = await createMutation.mutateAsync(payload);
        setSaved(true);
        const targetId = result.id;
        router.push(`/dashboard/parishioners/${targetId}`);
        router.refresh();
      }

      toast.success(
        isEdit ? 'Cập nhật thông tin giáo dân thành công' : 'Thêm giáo dân mới thành công'
      );

      if (isEdit) {
        router.push(`/dashboard/parishioners/${initialData?.id}`);
        router.refresh();
      }
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Lỗi hệ thống');
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // ── Parishioner search factory ────────────────────────────────────────────
  const parishionerFetchUrl = (q: string) =>
    `/api/v1/parishioners/search?q=${encodeURIComponent(q)}&limit=8`;

  const mapParishioner = (p: ParishionerLookup): TypeaheadResult => ({
    id: p.id,
    label: [p.christian_name, p.full_name].filter(Boolean).join(' ') + (p.nick_name ? ` (${p.nick_name})` : ''),
    sub: p.birth_date
      ? `Ngày sinh: ${new Date(p.birth_date).toLocaleDateString('vi-VN')}`
      : undefined,
  });

  // ── Household search factory ──────────────────────────────────────────────
  const householdFetchUrl = (q: string) =>
    `/api/v1/households?search=${encodeURIComponent(q)}&limit=8`;

  const mapHousehold = (h: { id: string; household_code: string; head?: { full_name: string } }): TypeaheadResult => ({
    id: h.id,
    label: `Mã hộ: ${h.household_code}`,
    sub: h.head ? `Chủ hộ: ${h.head.full_name}` : undefined,
  });

  const handleClearParent = (type: 'FATHER' | 'MOTHER') => {
    set(type === 'FATHER' ? 'father_id' : 'mother_id', '');

    if (formData.household_id) {
      const parentLabel = type === 'FATHER' ? 'Thân phụ' : 'Thân mẫu';
      toast.warning(
        `Cảnh báo: Giáo dân sẽ tự động bị xóa khỏi Hộ giáo do mất kết nối với ${parentLabel}.`
      );
      set('household_id', '');
      setHouseholdText('');
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      {leaveDialog}
      <div className="space-y-8">
        {/* ── Section 1: Personal Info ──────────────────────────────────────── */}
        <div className="bg-surface border border-outline rounded p-4 sm:p-6">
          <SectionHeader
            icon="person"
            title="Thông tin cá nhân"
            subtitle="Tên Thánh, họ tên, ngày sinh và giới tính"
          />

          <GenderSelect
            id="pf-gender"
            value={formData.gender}
            onChange={(g) => { set('gender', g); if (errors.gender) setErrors(p => ({ ...p, gender: undefined })); }}
            disabled={isSubmitting}
            required
            error={errors.gender}
            className="mb-6"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {!formData.is_non_catholic && (
              <SaintNameSelect
                id="pf-christian-name"
                value={formData.christian_name}
                onChange={(val) => {
                  set('christian_name', val);
                  if (errors.christian_name) setErrors(p => ({ ...p, christian_name: undefined }));
                }}
                gender={formData.gender}
                disabled={isSubmitting}
                required
                error={errors.christian_name}
              />
            )}

            {/* Full Name */}
            <div className="space-y-1.5">
              <FieldLabel htmlFor="pf-full-name" required>Họ và Tên</FieldLabel>
              <input
                {...fieldA11y('pf-full-name', errors.full_name)}
                aria-required="true"
                type="text"
                autoComplete="off"
                value={formData.full_name}
                onChange={(e) => { set('full_name', e.target.value); if (errors.full_name) setErrors(p => ({ ...p, full_name: undefined })); }}
                placeholder="Nguyễn Văn An"
                disabled={isSubmitting}
                className={getInputCls(isSubmitting, !!errors.full_name)}
              />
              <FieldError id={errorId('pf-full-name')} message={errors.full_name} />
            </div>

            {/* Nick Name */}
            <div className="space-y-1.5">
              <FieldLabel htmlFor="pf-nick-name">Bí danh</FieldLabel>
              <input
                id="pf-nick-name"
                type="text"
                autoComplete="off"
                value={formData.nick_name}
                onChange={(e) => set('nick_name', e.target.value)}
                placeholder="Tên hay gọi (nếu có)"
                disabled={isSubmitting}
                className={getInputCls(isSubmitting)}
              />
            </div>

            {/* Birth Date */}
            <DatePicker
              id="pf-birth-date"
              label="Ngày sinh"
              required
              value={formData.birth_date}
              onChange={(val) => {
                set('birth_date', val);
                if (errors.birth_date) setErrors(p => ({ ...p, birth_date: undefined }));
              }}
              disabled={isSubmitting}
              max={new Date().toLocaleDateString('en-CA')}
              error={errors.birth_date}
            />

            <div className="space-y-1.5">
              <div className="flex items-center gap-2 h-6 mb-2">
                <FieldLabel htmlFor="pf-status" required className="!mb-0">Trạng thái</FieldLabel>
              </div>
              <div className="relative">
                <select
                  id="pf-status"
                  value={formData.status}
                  onChange={(e) => set('status', e.target.value)}
                  disabled={isSubmitting}
                  className={`${getInputCls(isSubmitting)} appearance-none pr-10`}
                >
                  <option value="RESIDING">Đang cư trú</option>
                  <option value="ABSENT">Vắng mặt</option>
                  <option value="MOVED">Chuyển xứ</option>
                  <option value="DECEASED">Đã qua đời</option>
                </select>
                <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
                  expand_more
                </span>
              </div>
            </div>

            {/* Marital Status */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 group/label relative h-6 mb-2">
                <FieldLabel htmlFor="pf-marital-status" required className="!mb-0">Tình trạng hôn phối</FieldLabel>
                
                {/* Info Icon & Popover for protected status */}
                {isEdit && !!initialData?.household?.id && (initialData?.relationship_to_head === 'HEAD' || initialData?.relationship_to_head === 'SPOUSE') && (
                  <div className="relative group/info">
                    <div className="w-12 h-12 flex items-center justify-center -ml-3 -mr-3 -my-3 cursor-help">
                      <span className="material-symbols-outlined text-[#8B2635] text-[18px] leading-none align-middle hover:scale-110 transition-transform">info</span>
                    </div>
                    
                    {/* Popover Bubble */}
                    <div className="absolute left-[-10px] bottom-full mb-3 w-72 p-4 bg-white border border-[#8B2635]/20 rounded-md shadow-xl z-[60] 
                                    opacity-0 invisible group-hover/info:opacity-100 group-hover/info:visible transition-all duration-200 origin-bottom-left scale-95 group-hover/info:scale-100
                                    before:content-[''] before:absolute before:top-full before:left-3 before:border-8 before:border-transparent before:border-t-white
                                    after:content-[''] after:absolute after:top-full after:left-[11px] after:border-[9px] after:border-transparent after:border-t-[#8B2635]/10 after:-z-10">
                      <p className="text-[11px] text-on-surface-variant leading-relaxed mb-3">
                        Vì đây là <span className="font-bold italic">Chủ hộ / Phối ngẫu</span>, bạn cần cập nhật Tình trạng hôn phối đồng bộ cho cả hai tại trang quản lý Hộ giáo.
                      </p>
                      <button
                        type="button"
                        onClick={() => router.push(`/dashboard/households/${initialData.household!.id}`)}
                        className="w-full h-8 flex items-center justify-center gap-1.5 bg-[#8B2635] text-white text-[11px] font-bold rounded-sm hover:bg-[#8B2635]/90 transition-all uppercase tracking-wider"
                      >
                        <span className="material-symbols-outlined text-[14px]">family_history</span>
                        Đi tới trang Hộ giáo
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="relative">
                <select
                  id="pf-marital-status"
                  value={formData.marital_status}
                  onChange={(e) => set('marital_status', e.target.value)}
                  disabled={isSubmitting || (isEdit && !!initialData?.household?.id && (initialData?.relationship_to_head === 'HEAD' || initialData?.relationship_to_head === 'SPOUSE'))}
                  className={`${getInputCls(isSubmitting || (isEdit && !!initialData?.household?.id && (initialData?.relationship_to_head === 'HEAD' || initialData?.relationship_to_head === 'SPOUSE')))} appearance-none pr-10`}
                >
                  <option value="SINGLE">Độc Thân</option>
                  <option value="MARRIED">Đã Kết Hôn</option>
                  <option value="RELIGIOUS">Tu Sĩ</option>
                  <option value="PRIEST">Linh Mục</option>
                </select>
                <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
                  expand_more
                </span>
              </div>
            </div>

            {/* Date of Death (Conditional) */}
            {formData.status === 'DECEASED' && (
              <DatePicker
                id="pf-date-of-death"
                label="Ngày qua đời"
                value={formData.date_of_death}
                onChange={(val) => set('date_of_death', val)}
                disabled={isSubmitting}
                max={new Date().toLocaleDateString('en-CA')}
              />
            )}
          </div>

          {/* Non-Catholic checkbox */}
          <div className="mt-4">
            <label className="inline-flex min-h-11 items-center gap-3 cursor-pointer w-fit">
              <input
                type="checkbox"
                checked={formData.is_non_catholic}
                disabled={isSubmitting}
                onChange={(e) => {
                  const newVal = e.target.checked;
                  setFormData(p => ({
                    ...p,
                    is_non_catholic: newVal,
                    christian_name: newVal ? '' : p.christian_name
                  }));
                  if (newVal && errors.christian_name) setErrors(p => ({ ...p, christian_name: undefined }));
                }}
                className="h-5 w-5 shrink-0 cursor-pointer rounded-sm accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              />
              <span className="text-sm font-body text-on-surface">
                Không phải Công giáo (vợ/chồng khác đạo)
              </span>
            </label>
          </div>
        </div>

        {/* ── Section 2: Family Info ────────────────────────────────────────── */}
        <div className="bg-surface border border-outline rounded p-4 sm:p-6">
          <SectionHeader
            icon="family_restroom"
            title="Thông tin gia đình"
            subtitle="Thân phụ, thân mẫu và hộ giáo"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Father */}
            <TypeaheadInput
              id="pf-father"
              label="Thân phụ (Cha)"
              value={formData.father_id}
              displayText={fatherText}
              onDisplayTextChange={setFatherText}
              onSelect={(item) => { set('father_id', item.id); setErrors(p => ({ ...p, father_id: undefined })); }}
              error={errors.father_id}
              onClear={() => handleClearParent('FATHER')}
              fetchUrl={parishionerFetchUrl}
              mapResult={mapParishioner}
              placeholder="Tìm kiếm giáo dân nam..."
              disabled={isSubmitting}
              gender="MALE"
            />

            {/* Mother */}
            <TypeaheadInput
              id="pf-mother"
              label="Thân mẫu (Mẹ)"
              value={formData.mother_id}
              displayText={motherText}
              onDisplayTextChange={setMotherText}
              onSelect={(item) => { set('mother_id', item.id); setErrors(p => ({ ...p, mother_id: undefined })); }}
              error={errors.mother_id}
              onClear={() => handleClearParent('MOTHER')}
              fetchUrl={parishionerFetchUrl}
              mapResult={mapParishioner}
              placeholder="Tìm kiếm giáo dân nữ..."
              disabled={isSubmitting}
              gender="FEMALE"
            />
          </div>

          {/* Household */}
          <div className="mt-6">
            <TypeaheadInput
              id="pf-household"
              label="Hộ giáo"
              value={formData.household_id}
              displayText={householdText}
              onDisplayTextChange={setHouseholdText}
              onSelect={(item) => { set('household_id', item.id); setErrors(p => ({ ...p, household_id: undefined })); }}
              error={errors.household_id}
              onClear={() => set('household_id', '')}
              fetchUrl={householdFetchUrl}
              mapResult={mapHousehold}
              placeholder="Tìm kiếm mã hộ giáo..."
              disabled={isSubmitting}
            />
            <p className="mt-1.5 text-xs font-body text-on-surface-variant italic">
              Lưu ý: Hộ giáo xác định giáo khu và tình trạng cư trú của giáo dân.
            </p>
          </div>
        </div>

        {/* ── Section 3: Contact Info ───────────────────────────────────────── */}
        <div className="bg-surface border border-outline rounded p-4 sm:p-6">
          <SectionHeader
            icon="contact_phone"
            title="Thông tin liên hệ"
            subtitle="Số điện thoại và nghề nghiệp (không bắt buộc)"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="pf-phone">Số điện thoại</FieldLabel>
              <div className="relative">
                <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
                  phone
                </span>
                <input
                  id="pf-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  value={formData.phone_number}
                  onChange={(e) => set('phone_number', e.target.value)}
                  placeholder="09xxx..."
                  disabled={isSubmitting}
                  className={`${getInputCls(isSubmitting)} pl-10`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="pf-occupation">Nghề nghiệp</FieldLabel>
              <div className="relative">
                <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">
                  work
                </span>
                <input
                  id="pf-occupation"
                  type="text"
                  value={formData.occupation}
                  onChange={(e) => set('occupation', e.target.value)}
                  placeholder="Kỹ sư, Giáo viên, Nông dân..."
                  disabled={isSubmitting}
                  className={`${getInputCls(isSubmitting)} pl-10`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* ── Info note ─────────────────────────────────────────────────────── */}
        <div className="flex gap-3 bg-[#F5F5F4] border border-[#E7E5E4] rounded p-4">
          <span className="material-symbols-outlined text-primary text-lg shrink-0">info</span>
          <p className="text-xs font-body text-on-surface-variant leading-relaxed">
            Dữ liệu sau khi lưu sẽ tự động được đồng bộ với hệ thống Tiến trình Bí tích và Gia phả Ba đời.
            Thông tin Bí tích có thể được cập nhật riêng sau khi tạo hồ sơ.
          </p>
        </div>

        {/* ── Possible duplicate ────────────────────────────────────────────── */}
        {duplicates && duplicates.length > 0 && (
          <div role="alert" className="rounded-sm border border-secondary/20 bg-secondary-container p-4 text-sm text-secondary">
            <p className="flex items-center gap-2 font-semibold">
              <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">warning</span>
              Đã có {duplicates.length} giáo dân trùng họ tên và ngày sinh
            </p>
            <ul className="mt-2 space-y-1 pl-7">
              {duplicates.map((d) => (
                <li key={d.id}>
                  <Link href={`/dashboard/parishioners/${d.id}`} target="_blank" className="font-semibold underline">
                    {[d.christian_name, d.full_name].filter(Boolean).join(' ')}
                  </Link>
                  {d.birth_date ? `, sinh ngày ${formatDate(d.birth_date)}` : ''}
                </li>
              ))}
            </ul>
            <p className="mt-2 pl-7">Kiểm tra lại để tránh nhập một người hai lần. Nếu đây là người khác, bạn vẫn có thể lưu.</p>
            <div className="mt-3 flex flex-col gap-2 pl-7 sm:flex-row">
              <button
                type="button"
                onClick={(e) => handleSubmit(e, true)}
                disabled={isSubmitting}
                className="min-h-[44px] px-4 rounded-sm border border-secondary/40 bg-surface font-semibold text-secondary hover:bg-secondary-container transition-colors disabled:opacity-50"
              >
                Vẫn lưu giáo dân mới
              </button>
              <button
                type="button"
                onClick={() => setDuplicates(null)}
                className="min-h-[44px] px-4 rounded-sm font-semibold text-secondary hover:underline"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* ── Actions ───────────────────────────────────────────────────────── */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => requestLeave(() => router.push(exitHref))}
            disabled={isSubmitting}
            className="w-full sm:w-auto h-12 px-6 border border-outline text-on-surface text-sm font-medium rounded hover:bg-hover-bg transition-all active:scale-95 disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            id="parishioner-form-submit-btn"
            className="w-full sm:w-auto h-12 px-8 bg-primary text-white text-sm font-bold rounded hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-current shrink-0" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-lg">save</span>
                <span>{isEdit ? 'Cập nhật hồ sơ' : 'Lưu hồ sơ'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
