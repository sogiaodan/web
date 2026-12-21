'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, MapPin, AlertCircle, Loader2, Info } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { useZones } from '@/components/providers/zones-provider';
import { SaintNameSelect } from '@/components/dashboard/shared/SaintNameSelect';
import { FieldLabel, FieldError, SectionHeader, getInputCls, errorId, fieldA11y, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { GenderSelect } from '@/components/dashboard/shared/GenderSelect';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';
import { TypeaheadInput, type TypeaheadResult } from '@/components/dashboard/shared/TypeaheadInput';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';
import { ApiError } from '@/lib/api-client';
import { useCreateHousehold } from '../queries/useHouseholdMutations';
import { householdDetails, type HouseholdLike } from '@/lib/person-label';

interface FormErrors {
  household_code?: string;
  zone_id?: string;
  gender?: string;
  christian_name?: string;
  full_name?: string;
  birth_date?: string;
  origin_household_id?: string;
}

// On-screen order of the validated fields, with the id each control carries
// and the name used in the "please check" toast.
const FIELD_ORDER: { key: keyof FormErrors; id: string; name: string }[] = [
  { key: 'household_code', id: 'hh-code', name: 'Mã hộ giáo' },
  { key: 'zone_id', id: 'hh-zone', name: 'Giáo khu' },
  { key: 'gender', id: 'hh-gender', name: 'Giới tính' },
  { key: 'christian_name', id: 'hh-christian-name', name: 'Tên Thánh' },
  { key: 'full_name', id: 'hh-full-name', name: 'Họ và tên' },
  { key: 'birth_date', id: 'hh-birth-date', name: 'Ngày sinh' },
  { key: 'origin_household_id', id: 'hh-origin', name: 'Hộ giáo của phụ mẫu' },
];

const selectArrow = { backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%23736C67' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='M19 9l-7 7-7-7' /%3E%3C/svg%3E")` };
const selectCls = ' appearance-none bg-no-repeat bg-[right_1rem_center] bg-[length:1em_1em] pr-10';

export default function AddHouseholdPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const errorBoxRef = useRef<HTMLDivElement>(null);

  const { zones } = useZones();
  const createHousehold = useCreateHousehold();

  const [showOptional, setShowOptional] = useState(false);
  const [showHeadOptional, setShowHeadOptional] = useState(false);

  const [formData, setFormData] = useState({
    // Household Info
    household_code: '',
    address: '',
    zone_id: '',
    book_issue_date: '',
    physical_book_no: '',
    marital_status: 'MARRIED',
    pastoral_notes: '',
    
    // Head of Household Info (Parishioner)
    christian_name: '',
    full_name: '',
    nick_name: '',
    // No default: a skipped choice must not silently save a woman as Nam.
    gender: '' as 'MALE' | 'FEMALE' | '',
    birth_date: '',
    father_id: '',
    mother_id: '',
    origin_household_id: '',
  });

  const [originHouseholdText, setOriginHouseholdText] = useState('');
  const [saved, setSaved] = useState(false);

  // What the form held when it opened, to tell whether anything was typed.
  const snapshot = JSON.stringify([formData, originHouseholdText]);
  const [initialSnapshot] = useState(snapshot);
  // Hủy bỏ and the back link are plain links: useLeaveGuard asks before them.
  const { dialog: leaveDialog } = useLeaveGuard(!saved && snapshot !== initialSnapshot);

  const clearError = (key: keyof FormErrors) =>
    setErrors((p) => (p[key] ? { ...p, [key]: undefined } : p));

  const householdFetchUrl = (q: string) =>
    `/api/v1/households?search=${encodeURIComponent(q)}&limit=8`;

  const mapHouseholdResult = (h: HouseholdLike & {
    id: string;
    head?: HouseholdLike['head'] & { id: string; gender: string };
    spouse?: HouseholdLike['spouse'] & { id: string; gender: string };
  }): TypeaheadResult => ({
    id: h.id,
    label: `Hộ giáo: ${h.household_code}`,
    sub: householdDetails(h),
    meta: {
      head: h.head,
      spouse: h.spouse
    }
  });

  const handleSelectHousehold = (item: TypeaheadResult) => {
    const meta = item.meta as { 
      head?: { id: string; gender: string }; 
      spouse?: { id: string; gender: string }; 
    } | undefined;
    
    const head = meta?.head;
    const spouse = meta?.spouse;
    
    let fId = '';
    let mId = '';
    
    if (head?.gender === 'MALE') fId = head.id;
    else if (head?.gender === 'FEMALE') mId = head.id;
    
    if (spouse?.gender === 'MALE') fId = spouse.id;
    else if (spouse?.gender === 'FEMALE') mId = spouse.id;
    
    setFormData(p => ({
      ...p,
      origin_household_id: item.id,
      father_id: fId,
      mother_id: mId
    }));
    clearError('origin_household_id');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    clearError(name as keyof FormErrors);
  };

  const validate = (): FormErrors => {
    const found: FormErrors = {};
    if (!formData.household_code.trim()) found.household_code = 'Vui lòng nhập mã hộ giáo';
    if (zones.length > 0 && !formData.zone_id) found.zone_id = 'Vui lòng chọn giáo khu';
    if (!formData.gender) found.gender = 'Vui lòng chọn giới tính';
    if (!formData.christian_name.trim()) found.christian_name = 'Vui lòng chọn Tên Thánh';
    if (!formData.full_name.trim()) found.full_name = 'Họ và tên là bắt buộc';
    if (!formData.birth_date) found.birth_date = 'Ngày sinh là bắt buộc';
    // Text typed without picking a suggestion links nobody: say so instead of dropping it.
    if (originHouseholdText.trim() && !formData.origin_household_id) {
      found.origin_household_id = 'Chưa chọn hộ giáo từ danh sách gợi ý';
    }
    setErrors(found);
    return found;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const found = validate();
    const invalid = FIELD_ORDER.filter((f) => found[f.key]);
    if (invalid.length > 0) {
      toast.error(`Vui lòng kiểm tra: ${invalid.map((f) => f.name).join(', ')}`);
      focusFirstInvalid(invalid.map((f) => f.id));
      return;
    }

    try {
      // Create Household and Head in a single atomic request
      const payload = {
          household_code: formData.household_code,
          address: formData.address,
          zone_id: formData.zone_id || undefined,
          book_issue_date: formData.book_issue_date || undefined,
          physical_book_no: formData.physical_book_no || undefined,
          marital_status: formData.marital_status,
          pastoral_notes: formData.pastoral_notes || undefined,
          // Nested head data for atomic creation
          head: {
            christian_name: formData.christian_name,
            full_name: formData.full_name,
            nick_name: formData.nick_name || undefined,
            gender: formData.gender,
            birth_date: formData.birth_date,
            father_id: formData.father_id || undefined,
            mother_id: formData.mother_id || undefined,
            origin_household_id: formData.origin_household_id || undefined,
          }
      };

      const result = await createHousehold.mutateAsync(payload);

      // Success! Redirect to household detail
      // Note: apiFetch wrapper returns the 'data' field of the response, so result IS the data object if successful, or it contains the id.
      // E.g., result.id
      const newId = result.id;
      setSaved(true);
      toast.success('Đã tạo hộ giáo mới');
      router.push(`/dashboard/households/${newId}`);
      
    } catch (err: unknown) {
      const message = err instanceof Error && err.message ? err.message : 'Không lưu được hộ giáo, vui lòng thử lại.';
      toast.error(message);
      if (err instanceof ApiError && err.code === 'HOUSEHOLD_CODE_DUPLICATE') {
        setErrors((p) => ({ ...p, household_code: message }));
        focusFirstInvalid(['hh-code']);
        return;
      }
      setError(message);
      requestAnimationFrame(() => errorBoxRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
    }
  };

  const isSubmitting = createHousehold.isPending;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-8">
        <Link 
          href="/dashboard/households"
          className="inline-flex min-h-11 items-center text-sm text-on-surface-variant hover:text-primary transition-colors mb-2 group"
        >
          <ArrowLeft className="w-4 h-4 mr-1 transition-transform group-hover:-translate-x-1" aria-hidden="true" />
          Quay lại danh sách hộ giáo
        </Link>
        <h1 className="text-2xl md:text-4xl font-serif font-bold text-on-surface tracking-tight">
          Thiết Lập Hộ Giáo Mới
        </h1>

      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-8 pb-28 md:pb-20">
        {leaveDialog}
        {error && (
          <div ref={errorBoxRef} role="alert" className="bg-error-bg border border-error/30 p-4 rounded-sm flex items-start">
            <AlertCircle className="w-5 h-5 text-error mr-3 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-sm text-error font-medium">{error}</p>
          </div>
        )}

        {/* SECTION: HOUSEHOLD */}
        <section className="bg-surface rounded shadow-sm border border-outline">

          <SectionHeader
            icon="home"
            title="Thông Tin Hộ Giáo"
            className="px-4 sm:px-6 pt-6"
          />
          
          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="hh-code" required>Mã Hộ Giáo</FieldLabel>
              <input 
                {...fieldA11y('hh-code', errors.household_code)}
                aria-required="true"
                type="text"
                name="household_code"
                autoComplete="off"
                placeholder="Ví dụ: HG-001"
                value={formData.household_code}
                onChange={handleChange}
                disabled={isSubmitting}
                className={getInputCls(isSubmitting, !!errors.household_code)}
              />
              <FieldError id={errorId('hh-code')} message={errors.household_code} />
            </div>

            {zones.length > 0 && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="hh-zone" required>Giáo Khu</FieldLabel>
                <div className="relative">
                  <select 
                    {...fieldA11y('hh-zone', errors.zone_id)}
                    aria-required="true"
                    name="zone_id"
                    value={formData.zone_id}
                    onChange={handleChange}
                    disabled={isSubmitting}
                    className={getInputCls(isSubmitting, !!errors.zone_id) + selectCls}
                    style={selectArrow}
                  >
                    <option value="">-- Chọn Giáo Khu --</option>
                    {zones.map((zone: { id: string; name: string }) => (
                      <option key={zone.id} value={zone.id}>{zone.name}</option>
                    ))}
                  </select>
                </div>
                <FieldError id={errorId('hh-zone')} message={errors.zone_id} />
              </div>
            )}

            <div className="space-y-1.5">
              <FieldLabel htmlFor="hh-marital" required>Tình Trạng Hôn Phối</FieldLabel>
              <div className="relative">
                <select 
                  id="hh-marital"
                  name="marital_status"
                  value={formData.marital_status}
                  onChange={handleChange}
                  disabled={isSubmitting}
                  className={getInputCls(isSubmitting) + selectCls}
                  style={selectArrow}
                >
                  <option value="MARRIED">Đã kết hôn</option>
                  <option value="SINGLE">Độc thân</option>
                  <option value="RELIGIOUS">Tu sĩ</option>
                  <option value="PRIEST">Linh mục</option>
                </select>
              </div>
            </div>
            <DatePicker
              id="hh-book-date"
              label="Ngày Cấp Sổ"
              value={formData.book_issue_date}
              onChange={(val) => setFormData(p => ({ ...p, book_issue_date: val }))}
              disabled={isSubmitting}
              max={new Date().toLocaleDateString('en-CA')}
            />

            <div className="space-y-1.5">
              <FieldLabel htmlFor="hh-book-no">Số Sổ</FieldLabel>
              <input 
                id="hh-book-no"
                type="text"
                autoComplete="off"
                disabled={isSubmitting}
                name="physical_book_no"
                placeholder="Ví dụ: 05"
                value={formData.physical_book_no}
                onChange={handleChange}
                className={getInputCls(isSubmitting)}
              />
            </div>

            <div className="md:col-span-2 pt-2">
              <button
                type="button"
                onClick={() => setShowOptional(!showOptional)}
                aria-expanded={showOptional}
                className="flex min-h-11 items-center text-left text-sm font-bold text-primary hover:underline transition-colors"
              >
                <span aria-hidden="true" className="mr-2 h-5 w-5 shrink-0 bg-primary/10 rounded-full flex items-center justify-center font-serif">
                  {showOptional ? '−' : '+'}
                </span>
                {showOptional ? 'Ẩn bớt các trường không bắt buộc' : 'Hiển thị thêm các thông tin bổ sung (Địa chỉ, Ghi chú...)'}
              </button>
            </div>

            {showOptional && (
              <>
                <div className="space-y-1.5 md:col-span-2">
                  <FieldLabel htmlFor="hh-address">Địa Chỉ Cư Trú</FieldLabel>
                  <div className="relative">
                    <MapPin className="absolute left-4 top-3.5 w-4 h-4 text-on-surface-variant" aria-hidden="true" />
                    <textarea 
                      id="hh-address"
                      disabled={isSubmitting}
                      name="address"
                      rows={2}
                      placeholder="Số nhà, đường, giáo họ..."
                      value={formData.address}
                      onChange={handleChange}
                      className={getInputCls(isSubmitting) + " pl-12"}
                    />
                  </div>
                </div>



                <div className="space-y-1.5 md:col-span-2">
                  <FieldLabel htmlFor="hh-notes">Ghi Chú Mục Vụ</FieldLabel>
                  <textarea 
                    id="hh-notes"
                    disabled={isSubmitting}
                    name="pastoral_notes"
                    rows={3}
                    placeholder="Các thông tin lưu ý khác về hộ gia đình..."
                    value={formData.pastoral_notes}
                    onChange={handleChange}
                    className={getInputCls(isSubmitting)}
                  />
                </div>
              </>
            )}
          </div>
        </section>

        {/* SECTION: HEAD OF HOUSEHOLD */}
        <section className="bg-surface rounded shadow-sm border border-outline">

          <SectionHeader
            icon="person"
            title="Thông Tin Chủ Hộ"
            className="px-4 sm:px-6 pt-6"
          />
          
          <div className="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {/* Gender first: it decides which saints' names are offered. */}
            <GenderSelect
              id="hh-gender"
              value={formData.gender}
              onChange={(g) => { setFormData(p => ({...p, gender: g})); clearError('gender'); }}
              disabled={isSubmitting}
              required
              error={errors.gender}
              className="md:col-span-2"
            />

            <SaintNameSelect
              id="hh-christian-name"
              value={formData.christian_name}
              onChange={(val) => { setFormData(p => ({ ...p, christian_name: val })); clearError('christian_name'); }}
              gender={formData.gender}
              disabled={isSubmitting}
              required
              error={errors.christian_name}
            />

            <div className="space-y-1.5">
              <FieldLabel htmlFor="hh-full-name" required>Họ và Tên</FieldLabel>
              <input 
                {...fieldA11y('hh-full-name', errors.full_name)}
                aria-required="true"
                type="text"
                name="full_name"
                autoComplete="off"
                placeholder="Họ tên đầy đủ"
                value={formData.full_name}
                onChange={handleChange}
                disabled={isSubmitting}
                className={getInputCls(isSubmitting, !!errors.full_name)}
              />
              <FieldError id={errorId('hh-full-name')} message={errors.full_name} />
            </div>

            <DatePicker
              id="hh-birth-date"
              label="Ngày Sinh"
              required
              value={formData.birth_date}
              onChange={(val) => { setFormData(p => ({ ...p, birth_date: val })); clearError('birth_date'); }}
              disabled={isSubmitting}
              error={errors.birth_date}
              max={new Date().toLocaleDateString('en-CA')}
            />

            <div className="md:col-span-2 pt-2">
              <button
                type="button"
                onClick={() => setShowHeadOptional(!showHeadOptional)}
                aria-expanded={showHeadOptional}
                className="flex min-h-11 items-center text-left text-sm font-bold text-secondary hover:underline transition-colors"
              >
                <span aria-hidden="true" className="mr-2 h-5 w-5 shrink-0 bg-secondary/10 rounded-full flex items-center justify-center font-serif">
                  {showHeadOptional ? '−' : '+'}
                </span>
                {showHeadOptional ? 'Ẩn bớt thông tin bổ sung' : 'Bổ sung Bí danh / Tên hiệu...'}
              </button>
            </div>

            {showHeadOptional && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="hh-nick-name">Bí danh / Tên gọi ở nhà</FieldLabel>
                <input 
                  id="hh-nick-name"
                  type="text"
                  autoComplete="off"
                  disabled={isSubmitting}
                  name="nick_name"
                  placeholder="Bé Tí, Út, v.v..."
                  value={formData.nick_name}
                  onChange={handleChange}
                  className={getInputCls(isSubmitting)}
                />
              </div>
            )}

            {/* PARENT SELECTION (Genealogy) */}
            <div className="md:col-span-2 pt-6 border-t border-outline-variant">
              <SectionHeader
                icon="family_history"
                title="Thân Phụ & Thân Mẫu (Hộ Gốc)"
              />
              <div className="mt-4">
                <TypeaheadInput
                  id="hh-origin"
                  error={errors.origin_household_id}
                  icon="search"
                  label="Hộ Giáo Của Phụ Mẫu"
                  value={formData.origin_household_id}
                  displayText={originHouseholdText}
                  onDisplayTextChange={setOriginHouseholdText}
                  onSelect={handleSelectHousehold}
                  onClear={() => {
                    setFormData(p => ({
                      ...p,
                      origin_household_id: '',
                      father_id: '',
                      mother_id: ''
                    }));
                  }}
                  fetchUrl={householdFetchUrl}
                  mapResult={mapHouseholdResult}
                  placeholder="Nhập mã hộ hoặc tên chủ hộ của gia đình cha mẹ..."
                  disabled={isSubmitting}
                />
                <p className="mt-2 text-[11px] text-on-surface-variant italic">
                  * Hệ thống sẽ tự động nhận diện Cha/Mẹ từ hộ giáo được chọn để liên kết gia phả.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SUBMIT BUTTONS */}
        <div className="fixed bottom-0 left-0 right-0 p-4 bg-surface/95 backdrop-blur-md border-t border-outline flex items-center justify-center gap-4 z-40 md:relative md:bg-transparent md:border-none md:p-0 md:justify-end">
          <Link 
            href="/dashboard/households"
            className="min-h-11 flex items-center px-6 md:px-8 rounded-sm border-2 border-outline text-on-surface font-bold hover:bg-hover-bg transition-all active:scale-[0.98]"
          >
            Hủy Bỏ
          </Link>
          <button 
            type="submit"
            disabled={isSubmitting}
            className={`
              min-h-11 flex items-center px-6 md:px-10 py-3 rounded-sm font-bold text-white shadow-md transition-all bg-primary
              ${isSubmitting 
                ? 'opacity-60 cursor-not-allowed' 
                : 'hover:opacity-90 active:scale-[0.98]'
              }
            `}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-3 animate-spin" aria-hidden="true" />
                Đang xử lý...
              </>
            ) : (
              <>
                <Save className="w-5 h-5 mr-3" aria-hidden="true" />
                Lưu Hộ Giáo
              </>
            )}
          </button>
        </div>

      </form>

      <div className="mt-8 p-4 sm:p-6 bg-surface-container rounded border border-outline flex items-start">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mr-4 shrink-0 text-primary">
          <Info className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h2 className="font-bold text-on-surface leading-tight">Hướng dẫn nhập liệu</h2>
          <p className="text-sm text-on-surface-variant mt-1">
            Hệ thống sẽ đồng thời tạo mới thông tin Chủ hộ vào danh sách Giáo dân. Bạn có thể bổ sung các thành viên khác vào hộ này sau khi tạo thành công.
          </p>
        </div>
      </div>
    </div>
  );
}
