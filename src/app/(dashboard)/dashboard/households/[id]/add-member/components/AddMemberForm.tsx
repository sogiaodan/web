'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Household } from '@/types/household';
import { ParishionerLookup, ParishionerGender } from '@/types/parishioner';
import { SaintNameSelect } from '@/components/dashboard/shared/SaintNameSelect';
import { FieldLabel, FieldError, SectionHeader, getInputCls, errorId, fieldA11y, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { TypeaheadInput, type TypeaheadResult } from '@/components/dashboard/shared/TypeaheadInput';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';
import { GenderSelect } from '@/components/dashboard/shared/GenderSelect';
import { useAddMemberToHousehold } from '../../../queries/useHouseholdMutations';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';
import { householdDetails, personDetails, personName, type HouseholdLike } from '@/lib/person-label';
import { maritalOptions } from '@/lib/marital-status';

// ─── Form state ───────────────────────────────────────────────────────────────

interface FormData {
  christian_name: string;
  full_name: string;
  nick_name: string;
  gender: ParishionerGender | '';
  birth_date: string;
  father_id: string;
  mother_id: string;
  phone_number: string;
  occupation: string;
  is_non_catholic: boolean;
  status: string;
  marital_status: string;
  date_of_death: string;
  relationship_to_head: string;
  origin_household_id: string;
  existing_parishioner_id: string;
}

interface FormErrors {
  existing_parishioner_id?: string;
  gender?: string;
  christian_name?: string;
  full_name?: string;
  birth_date?: string;
  origin_household_id?: string;
  father_id?: string;
  mother_id?: string;
}

// On-screen order of the validated fields, with the id each control carries
// and the name used in the "please check" toast.
const FIELD_ORDER: { key: keyof FormErrors; id: string; name: string }[] = [
  { key: 'existing_parishioner_id', id: 'am-existing', name: 'Giáo dân có sẵn' },
  { key: 'gender', id: 'am-gender', name: 'Giới tính' },
  { key: 'christian_name', id: 'am-christian-name', name: 'Tên Thánh' },
  { key: 'full_name', id: 'am-full-name', name: 'Họ và tên' },
  { key: 'birth_date', id: 'am-birth-date', name: 'Ngày sinh' },
  { key: 'origin_household_id', id: 'am-origin-household', name: 'Hộ gốc' },
  { key: 'father_id', id: 'am-father', name: 'Thân phụ' },
  { key: 'mother_id', id: 'am-mother', name: 'Thân mẫu' },
];

const asGender = (v: string | null): ParishionerGender | '' =>
  v === 'MALE' || v === 'FEMALE' ? v : '';

// ─── Main Form ────────────────────────────────────────────────────────────────

export function AddMemberForm({ household }: { household: Household }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramRel = searchParams.get('relationship');
  const paramGender = searchParams.get('gender');

  const addMemberMutation = useAddMemberToHousehold(household.id);

  const [errors, setErrors] = useState<FormErrors>({});

  const initialRel = (paramRel === 'SPOUSE' && household.spouse) ? 'CHILD' : (paramRel ?? 'CHILD');

  const [formData, setFormData] = useState<FormData>({
    christian_name: '',
    full_name: '',
    nick_name: '',
    // No default: a skipped choice must not silently save a woman as Nam.
    // The spouse card passes the gender opposite the head's.
    gender: asGender(paramGender),
    birth_date: '',
    father_id: '',
    mother_id: '',
    phone_number: '',
    occupation: '',
    is_non_catholic: false,
    status: 'RESIDING',
    marital_status: initialRel === 'SPOUSE' ? 'MARRIED' : 'SINGLE',
    date_of_death: '',
    relationship_to_head: initialRel,
    origin_household_id: '',
    existing_parishioner_id: '',
  });

  const [fatherText, setFatherText] = useState('');
  const [motherText, setMotherText] = useState('');
  const [originText, setOriginText] = useState('');
  const [existingText, setExistingText] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedParishionerRole, setSelectedParishionerRole] = useState<string | null>(null);
  const [selectedParishionerBirthDate, setSelectedParishionerBirthDate] = useState<string | null>(null);
  const [selectedHouseholdId, setSelectedHouseholdId] = useState<string | null>(null);
  const [selectedMarried, setSelectedMarried] = useState(false);
  const [selectedGender, setSelectedGender] = useState<string | null>(null);

  const [saved, setSaved] = useState(false);
  // What the form held when it opened, to tell whether anything was typed.
  const snapshot = JSON.stringify([formData, fatherText, motherText, originText, existingText]);
  const [baseline, setBaseline] = useState(snapshot);
  const isDirty = !saved && snapshot !== baseline;
  // People saved with "Lưu và thêm người khác" since the form opened.
  const [addedNames, setAddedNames] = useState<string[]>([]);
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(isDirty);
  const detailHref = `/dashboard/households/${household.id}`;

  const set = (key: keyof FormData, value: FormData[keyof FormData]) =>
    setFormData((p) => ({ ...p, [key]: value }));

  // After "Lưu và thêm người khác": clear the person, keep what siblings
  // share (relationship, status, chosen parents and origin), ask gender first.
  const startNext = () => {
    const keepRel = formData.relationship_to_head === 'CHILD' || formData.relationship_to_head === 'GRANDCHILD';
    const next: FormData = {
      christian_name: '', full_name: '', nick_name: '', gender: '', birth_date: '',
      father_id: keepRel ? formData.father_id : '',
      mother_id: keepRel ? formData.mother_id : '',
      phone_number: '', occupation: '', is_non_catholic: false,
      status: formData.status === 'DECEASED' ? 'RESIDING' : formData.status,
      marital_status: 'SINGLE', date_of_death: '',
      relationship_to_head: keepRel ? formData.relationship_to_head : 'CHILD',
      origin_household_id: keepRel ? formData.origin_household_id : '',
      existing_parishioner_id: '',
    };
    const nextFather = keepRel ? fatherText : '';
    const nextMother = keepRel ? motherText : '';
    const nextOrigin = keepRel ? originText : '';
    setFormData(next);
    setFatherText(nextFather);
    setMotherText(nextMother);
    setOriginText(nextOrigin);
    setExistingText('');
    setShowSearch(false);
    setSelectedParishionerRole(null);
    setSelectedParishionerBirthDate(null);
    setSelectedHouseholdId(null);
    setSelectedMarried(false);
    setSelectedGender(null);
    setErrors({});
    setBaseline(JSON.stringify([next, nextFather, nextMother, nextOrigin, '']));
    // Opened from the spouse card (?relationship=SPOUSE locks the field): the
    // next person is a child, so drop the lock.
    if (paramRel || paramGender) router.replace(`/dashboard/households/${household.id}/add-member`, { scroll: false });
    requestAnimationFrame(() => focusFirstInvalid(['am-gender']));
  };
  const clearError = (key: keyof FormErrors) =>
    setErrors((p) => (p[key] ? { ...p, [key]: undefined } : p));

  const validate = (): FormErrors => {
    const newErrors: FormErrors = {};
    // Text typed without picking a suggestion links nobody: say so instead of dropping it.
    const unpicked = 'Chưa chọn từ danh sách gợi ý';
    if (formData.existing_parishioner_id) {
      // Linking an existing parishioner: only the relationship is asked.
    } else {
      if (showSearch && existingText.trim()) newErrors.existing_parishioner_id = unpicked;
      if (!formData.gender) newErrors.gender = 'Vui lòng chọn giới tính';
      if (!formData.is_non_catholic && !formData.christian_name.trim()) {
        newErrors.christian_name = 'Tên Thánh là bắt buộc đối với Giáo dân';
      }
      if (!formData.full_name.trim()) newErrors.full_name = 'Họ và tên là bắt buộc';
      if (!formData.birth_date) newErrors.birth_date = 'Ngày sinh là bắt buộc';
    }
    if (formData.relationship_to_head === 'SPOUSE') {
      if (originText.trim() && !formData.origin_household_id) newErrors.origin_household_id = unpicked;
    } else {
      if (fatherText.trim() && !formData.father_id) newErrors.father_id = unpicked;
      if (motherText.trim() && !formData.mother_id) newErrors.mother_id = unpicked;
    }
    setErrors(newErrors);
    return newErrors;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // "Lưu và thêm người khác" stays on the form for the next family member.
    const again = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('data-again') === 'true';
    const found = validate();
    const invalid = FIELD_ORDER.filter((f) => found[f.key]);
    if (invalid.length > 0) {
      toast.error(`Vui lòng kiểm tra: ${invalid.map((f) => f.name).join(', ')}`);
      focusFirstInvalid(invalid.map((f) => f.id));
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        christian_name: formData.christian_name || undefined,
        full_name: formData.full_name,
        nick_name: formData.nick_name || undefined,
        gender: (formData.gender as ParishionerGender) || undefined,
        birth_date: formData.birth_date || undefined,
        father_id: formData.father_id || undefined,
        mother_id: formData.mother_id || undefined,
        phone_number: formData.phone_number || undefined,
        occupation: formData.occupation || undefined,
        is_non_catholic: formData.is_non_catholic,
        status: formData.status,
        relationship_to_head: formData.relationship_to_head,
        existing_parishioner_id: formData.existing_parishioner_id || undefined,
        marital_status: formData.relationship_to_head === 'SPOUSE' 
          ? (household.head?.marital_status || formData.marital_status) 
          : formData.marital_status,
        date_of_death: formData.status === 'DECEASED' ? (formData.date_of_death || undefined) : null,
        origin_household_id: formData.origin_household_id || undefined,
      };

      const result = await addMemberMutation.mutateAsync(payload);
      const message = result?.linked_only
        ? 'Đã gắn quan hệ. Người này vẫn ở hộ của mình.'
        : formData.existing_parishioner_id ? 'Đã thêm giáo dân vào hộ' : 'Thêm thành viên mới thành công';
      if (again) {
        toast.success(message, { description: 'Nhập tiếp người khác.' });
        setAddedNames((n) => [...n, formData.full_name || existingText]);
        startNext();
        return;
      }
      setSaved(true);
      toast.success(message);
      router.push(detailHref);
      router.refresh();
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Lỗi hệ thống');
    }
  };

  const isSubmitting = addMemberMutation.isPending;

  const parishionerFetchUrlAll = (q: string) =>
    `/api/v1/parishioners/search?q=${encodeURIComponent(q)}&limit=8`;

  const mapParishioner = (p: ParishionerLookup): TypeaheadResult => ({
    id: p.id,
    label: personName(p),
    sub: personDetails(p),
    meta: {
      role: p.relationship_to_head,
      birth_date: p.birth_date,
      household_id: p.household_id ?? null,
      marital_status: p.marital_status ?? null,
      gender: p.gender ?? null,
    }
  });
  
  const householdFetchUrl = (q: string) =>
    `/api/v1/households?search=${encodeURIComponent(q)}&limit=8&exclude_ids=${household.id}`;

  const mapHouseholdResult = (h: HouseholdLike & {
    id: string;
    head?: HouseholdLike['head'] & { id: string };
    spouse?: HouseholdLike['spouse'] & { id: string };
  }): TypeaheadResult => {
    // The couple's father and mother by gender (the head is not always the man).
    const couple = [h.head, h.spouse].filter((p): p is NonNullable<typeof p> => !!p);
    return {
      id: h.id,
      label: `Hộ giáo: ${h.household_code}`,
      sub: householdDetails(h),
      meta: {
        father_id: couple.find((p) => p.gender === 'MALE')?.id,
        mother_id: couple.find((p) => p.gender === 'FEMALE')?.id,
      },
    };
  };

  const handleSelectHousehold = (item: TypeaheadResult) => {
    const meta = item.meta as { father_id?: string; mother_id?: string } | undefined;
    setFormData(p => ({
      ...p,
      origin_household_id: item.id,
      father_id: meta?.father_id || p.father_id,
      mother_id: meta?.mother_id || p.mother_id
    }));
    clearError('origin_household_id');
  };

  const handleClearParent = (type: 'FATHER' | 'MOTHER') => {
    set(type === 'FATHER' ? 'father_id' : 'mother_id', '');
  };

  const head = household.head;
  const spouse = household.spouse;

  let inferredFather: typeof head | null = null;
  let inferredMother: typeof head | null = null;

  if (formData.relationship_to_head === 'CHILD') {
    if (head?.gender === 'MALE') inferredFather = head;
    else if (head?.gender === 'FEMALE') inferredMother = head;

    if (spouse?.gender === 'MALE') inferredFather = spouse;
    else if (spouse?.gender === 'FEMALE') inferredMother = spouse;
  }

  const isSelectedUserHead = formData.existing_parishioner_id === head?.id;
  const isSelectedUserSpouse = formData.existing_parishioner_id === spouse?.id;
  
  // If the searched person is already a HEAD or SPOUSE in ANY household, hide the option.
  const isPersonAlreadyAuthoritative = selectedParishionerRole === 'HEAD' || selectedParishionerRole === 'SPOUSE';
  // If the person is already a CHILD in their own household, they shouldn't be added as CHILD again elsewhere.
  const isPersonAlreadyChild = selectedParishionerRole === 'CHILD';

  let isPersonOlderThanHead = false;
  if (head?.birth_date) {
    const headDate = new Date(head.birth_date);
    const personDateStr = formData.existing_parishioner_id 
      ? selectedParishionerBirthDate 
      : formData.birth_date;
      
    if (personDateStr) {
      const personDate = new Date(personDateStr);
      if (!isNaN(personDate.getTime()) && personDate < headDate) {
        isPersonOlderThanHead = true;
      }
    }
  }

  // A spouse is of the other gender (the API also checks kinship and marriages).
  const isSameGenderAsHead = !!selectedGender && !!head?.gender && selectedGender === head.gender;
  const hideSpouseOption = !!household.spouse || isSelectedUserHead || isSelectedUserSpouse || isPersonAlreadyAuthoritative || isSameGenderAsHead;
  // A married person without a household cannot move in as a child (domain.md, "Family links").
  const selectedLivesElsewhere = !!selectedHouseholdId && selectedHouseholdId !== household.id;
  const hideChildOption = isPersonAlreadyChild || isPersonOlderThanHead || (selectedMarried && !selectedHouseholdId);

  // Auto-correct relationship if CHILD is currently selected but no longer valid.
  // Adjusted during render (not in an effect); the guard makes it converge in
  // one extra render because the value is no longer 'CHILD' afterwards.
  if (hideChildOption && formData.relationship_to_head === 'CHILD' && paramRel !== 'SPOUSE') {
    set('relationship_to_head', 'PARENT'); // Switch to a valid neutral fallback
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8 pb-20">
      {leaveDialog}
      <div className="mb-8 md:mb-10 text-center">
        <h2 className="text-xl md:text-3xl font-display font-bold text-on-surface mb-3">Thêm thành viên Hộ giáo</h2>
        <div className="inline-flex items-center justify-center gap-2 text-on-surface-variant bg-surface-container px-4 py-2 rounded-full border border-outline">
          <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">family_history</span>
          <span className="text-sm font-medium font-body">Hộ giáo: {household.head?.full_name || 'Không rõ chủ hộ'}</span>
        </div>
      </div>

      {/* ── COLLAPSIBLE SEARCH SECTION ── */}
      <div className="flex flex-col items-center">
        <button
          type="button"
          aria-expanded={showSearch}
          aria-controls="am-existing-panel"
          onClick={() => {
              const nextShow = !showSearch;
              setShowSearch(nextShow);
              // When hiding the search panel, clear any selected person so the new-member form reappears
              if (!nextShow) {
                set('existing_parishioner_id', '');
                setExistingText('');
                setSelectedParishionerRole(null);
                setSelectedParishionerBirthDate(null);
                clearError('existing_parishioner_id');
              }
            }}
          className={`flex min-h-11 items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
            showSearch 
              ? 'bg-primary text-white shadow-md' 
              : 'text-on-surface-variant bg-surface-container hover:bg-hover-bg border border-outline'
          }`}
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">
            {showSearch ? 'keyboard_arrow_up' : 'person_search'}
          </span>
          <span className="text-sm font-semibold font-body">
            {showSearch ? 'Ẩn tìm kiếm giáo dân' : 'Tìm giáo dân đã có sẵn (Gắn kết quan hệ)'}
          </span>
        </button>
        
        {showSearch && (
          <div id="am-existing-panel" className="w-full mt-6 bg-surface-container-low border-2 border-dashed border-outline rounded-md p-4 sm:p-6 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-4 duration-300">
            <div className="flex flex-col md:flex-row gap-6 items-end">
              <div className="flex-1">
                <TypeaheadInput
                  id="am-existing"
                  label="Tìm giáo dân đã có sẵn trong hệ thống"
                  value={formData.existing_parishioner_id}
                  displayText={existingText}
                  onDisplayTextChange={setExistingText}
                  error={errors.existing_parishioner_id}
                  onSelect={(item) => {
                    set('existing_parishioner_id', item.id);
                    clearError('existing_parishioner_id');
                    const role = item.meta?.role as string | null;
                    const bDate = item.meta?.birth_date as string | null;
                    setSelectedParishionerRole(role);
                    setSelectedParishionerBirthDate(bDate);
                    setSelectedHouseholdId((item.meta?.household_id as string | null) ?? null);
                    setSelectedMarried(item.meta?.marital_status === 'MARRIED');
                    setSelectedGender((item.meta?.gender as string | null) ?? null);
                  }}
                  onClear={() => {
                    set('existing_parishioner_id', '');
                    setExistingText('');
                    setSelectedParishionerRole(null);
                    setSelectedParishionerBirthDate(null);
                    setSelectedHouseholdId(null);
                    setSelectedMarried(false);
                    setSelectedGender(null);
                  }}
                  fetchUrl={parishionerFetchUrlAll}
                  mapResult={mapParishioner}
                  placeholder="Nhập tên giáo dân hoặc mã định danh..."
                  disabled={isSubmitting}
                />
              </div>
              {formData.existing_parishioner_id && (
                <div className="w-full md:w-64">
                   <div className="space-y-1.5">
                      <FieldLabel htmlFor="am-existing-relationship" required>Quan hệ với Chủ hộ</FieldLabel>
                      <div className="relative">
                        <select
                          id="am-existing-relationship"
                          aria-required="true"
                          value={formData.relationship_to_head}
                          onChange={(e) => {
                            const rel = e.target.value;
                            setFormData((p) => ({
                              ...p,
                              relationship_to_head: rel,
                              // Reset non-catholic flag when switching away from SPOUSE
                              is_non_catholic: rel === 'SPOUSE' ? p.is_non_catholic : false,
                              christian_name: rel === 'SPOUSE' && p.is_non_catholic ? '' : p.christian_name,
                              marital_status: rel === 'SPOUSE' ? 'MARRIED' : (p.marital_status === 'MARRIED' ? 'SINGLE' : p.marital_status),
                            }));
                          }}
                          disabled={isSubmitting}
                          className={`${getInputCls(isSubmitting)} appearance-none pr-10`}
                        >
                          {!hideChildOption && <option value="CHILD">Con cái</option>}
                          {!hideSpouseOption && <option value="SPOUSE">Vợ/Chồng</option>}
                          <option value="PARENT">Cha mẹ</option>
                        </select>
                        <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">expand_more</span>
                      </div>
                    </div>
                </div>
              )}
            </div>
            {!formData.existing_parishioner_id ? (
              <p className="mt-3 text-sm text-on-surface-variant">
                Dùng khi người con đã lập gia đình và có hộ riêng: người đó vẫn ở hộ của mình và được ghi là con đã tách hộ của hộ này.
              </p>
            ) : selectedLivesElsewhere ? (
              <p role="status" className="mt-4 flex items-start gap-2 rounded-sm border border-outline-variant bg-surface px-3 py-2 text-sm text-on-surface">
                <span className="material-symbols-outlined text-lg leading-none text-secondary" aria-hidden="true">info</span>
                <span>
                  {formData.relationship_to_head === 'PARENT'
                    ? 'Người này đang ở một hộ khác và sẽ giữ nguyên hộ đó. Chủ hộ được ghi là con của người này, và hộ gốc của chủ hộ là hộ của cha mẹ.'
                    : 'Người này đã có hộ riêng và sẽ giữ nguyên hộ đó. Người này được ghi là con của hộ này, hiện ở mục Thành viên đã tách hộ.'}
                </span>
              </p>
            ) : selectedMarried && !selectedHouseholdId ? (
              <p className="mt-4 text-sm text-on-surface-variant">
                Người này đã kết hôn nên không thể vào hộ làm con: người đã kết hôn phải có hộ riêng.
              </p>
            ) : null}
          </div>
        )}
      </div>

      {!formData.existing_parishioner_id && (
        <div className="bg-surface border border-outline rounded p-4 sm:p-6">
          <SectionHeader
            icon="person"
            title="Thông tin cá nhân"
            subtitle="Tên Thánh, họ tên, ngày sinh và giới tính"
          />

          {/* Gender first: it decides which saints' names are offered. */}
          <GenderSelect
            id="am-gender"
            value={formData.gender}
            onChange={(g) => { set('gender', g); clearError('gender'); }}
            disabled={isSubmitting || formData.relationship_to_head === 'SPOUSE'}
            required
            error={errors.gender}
            className="mb-6"
          />
          {formData.relationship_to_head === 'SPOUSE' && (
            <p className="-mt-4 mb-6 text-xs text-on-surface-variant font-body">
              Giới tính được xác định tự động theo phối ngẫu của Chủ hộ.
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             {!formData.is_non_catholic && (
               <SaintNameSelect
                  id="am-christian-name"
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

            <div className="space-y-1.5">
              <FieldLabel htmlFor="am-full-name" required>Họ và Tên</FieldLabel>
              <input
                {...fieldA11y('am-full-name', errors.full_name)}
                aria-required="true"
                type="text"
                autoComplete="off"
                value={formData.full_name}
                onChange={(e) => { set('full_name', e.target.value); clearError('full_name'); }}
                placeholder="Nhập đầy đủ họ tên"
                disabled={isSubmitting}
                className={getInputCls(isSubmitting, !!errors.full_name)}
              />
              <FieldError id={errorId('am-full-name')} message={errors.full_name} />
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="am-nick-name">Bí danh</FieldLabel>
              <input
                id="am-nick-name"
                type="text"
                autoComplete="off"
                value={formData.nick_name}
                onChange={(e) => set('nick_name', e.target.value)}
                placeholder="Tên thường gọi (nếu có)"
                disabled={isSubmitting}
                className={getInputCls(isSubmitting)}
              />
            </div>

            <DatePicker
              id="am-birth-date"
              label="Ngày sinh"
              required
              value={formData.birth_date}
              onChange={(val) => {
                set('birth_date', val);
                if (errors.birth_date) setErrors(p => ({ ...p, birth_date: undefined }));
              }}
              disabled={isSubmitting}
              error={errors.birth_date}
              max={new Date().toLocaleDateString('en-CA')}
            />

            <div className="space-y-1.5">
              <FieldLabel htmlFor="am-status" required>Trạng thái</FieldLabel>
              <div className="relative">
                <select
                  id="am-status"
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
                <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">expand_more</span>
              </div>
            </div>

            {formData.status === 'DECEASED' && (
               <DatePicker
                  id="am-date-of-death"
                  label="Ngày qua đời"
                  value={formData.date_of_death}
                  onChange={(val) => set('date_of_death', val)}
                  disabled={isSubmitting}
                  max={new Date().toLocaleDateString('en-CA')}
               />
            )}

            {/* -- Marital status (hidden for SPOUSE as they inherit MARRIED status) -- */}
            {formData.relationship_to_head !== 'SPOUSE' && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="am-marital-status">Tình trạng hôn nhân</FieldLabel>
                <div className="relative">
                  <select
                    id="am-marital-status"
                    value={formData.marital_status}
                    onChange={(e) => set('marital_status', e.target.value)}
                    disabled={isSubmitting}
                    className={`${getInputCls(isSubmitting)} appearance-none pr-10`}
                  >
                    {/* A child in a household is never married (a married person gets their own household), but may be widowed or separated. */}
                    {maritalOptions({ allowMarried: formData.relationship_to_head !== 'CHILD' }).map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">expand_more</span>
                </div>
              </div>
            )}

            {!formData.existing_parishioner_id && (
              <div className="space-y-1.5">
                <FieldLabel htmlFor="am-relationship" required>Quan hệ với Chủ hộ</FieldLabel>
                {paramRel === 'SPOUSE' ? (
                  // Coming from the spouse card — lock the relationship, no changing allowed
                  <div id="am-relationship" className={`${getInputCls(false)} flex items-center gap-2 bg-surface-container cursor-not-allowed opacity-80`}>
                    <span className="material-symbols-outlined text-primary text-sm" aria-hidden="true">favorite</span>
                    <span className="font-medium">{head?.gender === 'MALE' ? 'Vợ' : 'Chồng'}</span>
                    <span className="material-symbols-outlined text-muted text-sm ml-auto" aria-hidden="true">lock</span>
                  </div>
                ) : (
                  <div className="relative">
                    <select
                      id="am-relationship"
                      aria-required="true"
                      value={formData.relationship_to_head}
                      onChange={(e) => {
                        const rel = e.target.value;
                        setFormData((p) => ({
                          ...p,
                          relationship_to_head: rel,
                          // Reset non-catholic flag when switching away from SPOUSE
                          is_non_catholic: rel === 'SPOUSE' ? p.is_non_catholic : false,
                          christian_name: rel === 'SPOUSE' && p.is_non_catholic ? '' : p.christian_name,
                          marital_status: rel === 'SPOUSE' ? 'MARRIED' : (p.marital_status === 'MARRIED' ? 'SINGLE' : p.marital_status),
                        }));
                      }}
                      disabled={isSubmitting}
                      className={`${getInputCls(isSubmitting)} appearance-none pr-10`}
                    >
                      {!hideChildOption && <option value="CHILD">Con cái</option>}
                      {!hideSpouseOption && <option value="SPOUSE">Vợ/Chồng</option>}
                      <option value="PARENT">Cha mẹ</option>
                      <option value="GRANDCHILD">Cháu</option>
                    </select>
                    <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">expand_more</span>
                  </div>
                )}
                {formData.relationship_to_head === 'PARENT' && (
                  <p className="flex items-start gap-1.5 text-xs text-secondary bg-secondary-container border border-secondary/20 rounded px-3 py-2 mt-1 font-body">
                    <span className="material-symbols-outlined text-sm flex-shrink-0 mt-0.5" aria-hidden="true">info</span>
                    <span>Chỉ thêm <strong>Cha/Mẹ</strong> vào hộ này nếu họ không có sổ hộ giáo riêng. Nếu có, hãy dùng tính năng “Tìm giáo dân có sẵn” để gắn kết quan hệ.</span>
                  </p>
                )}
                {formData.relationship_to_head === 'GRANDCHILD' && (
                  <p className="flex items-start gap-1.5 text-xs text-secondary bg-secondary-container border border-secondary/20 rounded px-3 py-2 mt-1 font-body">
                    <span className="material-symbols-outlined text-sm flex-shrink-0 mt-0.5" aria-hidden="true">info</span>
                    <span>Chỉ thêm <strong>Cháu</strong> vào hộ này nếu cha mẹ cháu chưa có sổ hộ giáo. Nếu có, hãy thêm <strong>Cháu</strong> vào sổ đó.</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {formData.relationship_to_head === 'SPOUSE' && (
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
                    if (newVal) clearError('christian_name');
                  }}
                  className="h-5 w-5 shrink-0 cursor-pointer rounded-sm accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                />
                <span className="text-sm font-body text-on-surface">
                  Không phải Công giáo (vợ/chồng khác đạo)
                </span>
              </label>
            </div>
          )}
        </div>
      )}

      {formData.relationship_to_head === 'SPOUSE' && head && !formData.existing_parishioner_id && (
        <div className="bg-surface border border-outline rounded p-4 sm:p-6">
          <SectionHeader
            icon="favorite"
            title="Thông tin Vợ / Chồng"
            subtitle="Tự động liên kết hôn phối với Chủ hộ"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <p className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2">Phối ngẫu (Chủ hộ)</p>
                <div className="p-3 border border-outline bg-surface-container rounded flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-on-surface font-body">{[head.christian_name, head.full_name].filter(Boolean).join(' ')}</p>
                    <p className="text-xs text-on-surface-variant font-body">Vai trò: Chủ hộ</p>
                  </div>
                  <span className="material-symbols-outlined text-primary text-xl" aria-hidden="true">favorite</span>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* ── SECTION: FAMILY (Genealogy) ── */}
      <div className="bg-surface border border-outline rounded p-4 sm:p-6">
        <SectionHeader
          icon="family_restroom"
          title="Thân phụ và Thân mẫu"
          subtitle="Thông tin cha mẹ ruột của thành viên đang thêm."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {formData.relationship_to_head === 'SPOUSE' ? (
          <div className="md:col-span-2">
            <TypeaheadInput
              id="am-origin-household"
              label="Hộ giáo của Phụ mẫu (Hộ gốc)"
              value={formData.origin_household_id}
              displayText={originText}
              onDisplayTextChange={setOriginText}
              error={errors.origin_household_id}
              onSelect={handleSelectHousehold}
              onClear={() => {
                set('origin_household_id', '');
                set('father_id', '');
                set('mother_id', '');
              }}
              fetchUrl={householdFetchUrl}
              mapResult={mapHouseholdResult}
              placeholder="Nhập mã hộ hoặc tên chủ hộ của gia đình cha mẹ..."
              disabled={isSubmitting}
            />
            <p className="mt-2 text-[11px] text-on-surface-variant italic font-body">
              * Hệ thống sẽ tự động liên kết thành viên này là con cái trong hộ giáo được chọn.
            </p>
          </div>
        ) : (
          <>
            {inferredFather ? (
              <div className="space-y-1.5">
                <p className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2">Thân phụ (Cha)</p>
                <div className="p-3 border border-outline bg-surface-container rounded flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-on-surface font-body">{[inferredFather.christian_name, inferredFather.full_name].filter(Boolean).join(' ')}</p>
                    <p className="text-xs text-on-surface-variant font-body">Đã nhận diện từ Hộ giáo</p>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant text-xl" aria-hidden="true">shield_person</span>
                </div>
              </div>
            ) : (
              <TypeaheadInput
                id="am-father"
                label="Thân phụ (Cha)"
                value={formData.father_id}
                displayText={fatherText}
                onDisplayTextChange={setFatherText}
                error={errors.father_id}
                onSelect={(item) => { set('father_id', item.id); clearError('father_id'); }}
                onClear={() => handleClearParent('FATHER')}
                fetchUrl={parishionerFetchUrlAll}
                mapResult={mapParishioner}
                placeholder="Tìm kiếm giáo dân nam..."
                disabled={isSubmitting}
                gender="MALE"
              />
            )}

            {inferredMother ? (
              <div className="space-y-1.5">
                <p className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-2">Thân mẫu (Mẹ)</p>
                <div className="p-3 border border-outline bg-surface-container rounded flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-on-surface font-body">{[inferredMother.christian_name, inferredMother.full_name].filter(Boolean).join(' ')}</p>
                    <p className="text-xs text-on-surface-variant font-body">Đã nhận diện từ Hộ giáo</p>
                  </div>
                  <span className="material-symbols-outlined text-on-surface-variant text-xl" aria-hidden="true">pregnant_woman</span>
                </div>
              </div>
            ) : (
              <TypeaheadInput
                id="am-mother"
                label="Thân mẫu (Mẹ)"
                value={formData.mother_id}
                displayText={motherText}
                onDisplayTextChange={setMotherText}
                error={errors.mother_id}
                onSelect={(item) => { set('mother_id', item.id); clearError('mother_id'); }}
                onClear={() => handleClearParent('MOTHER')}
                fetchUrl={parishionerFetchUrlAll}
                mapResult={mapParishioner}
                placeholder="Tìm kiếm giáo dân nữ..."
                disabled={isSubmitting}
                gender="FEMALE"
              />
            )}
          </>
        )}
        </div>
      </div>

      {!formData.existing_parishioner_id && (
        <div className="bg-surface border border-outline rounded p-4 sm:p-6">
          <SectionHeader
            icon="contact_phone"
            title="Thông tin liên hệ"
            subtitle="Số điện thoại và nghề nghiệp (không bắt buộc)"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="am-phone">Số điện thoại</FieldLabel>
              <div className="relative">
                <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">phone</span>
                <input
                  id="am-phone"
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
              <FieldLabel htmlFor="am-occupation">Nghề nghiệp</FieldLabel>
              <div className="relative">
                <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">work</span>
                <input
                  id="am-occupation"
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
      )}

      {addedNames.length > 0 && (
        <p role="status" className="flex items-start gap-2 rounded-sm border border-success/20 bg-success-bg px-4 py-3 text-sm text-success">
          <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">check_circle</span>
          <span>Đã lưu {addedNames.length} người trong lượt này: {addedNames.join(', ')}.</span>
        </p>
      )}

      {/* SUBMIT BUTTONS */}
      <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-3 pt-6 border-t border-outline">
        <button
          type="button"
          onClick={() => requestLeave(() => router.push(detailHref))}
          disabled={isSubmitting}
          className="w-full sm:w-auto h-12 px-6 border border-outline text-on-surface text-sm font-medium rounded hover:bg-hover-bg transition-all active:scale-95 disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          data-again="true"
          disabled={isSubmitting}
          className="w-full sm:w-auto h-12 px-6 border border-primary text-primary text-sm font-bold rounded hover:bg-hover-bg transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          <span className="material-symbols-outlined text-lg" aria-hidden="true">person_add</span>
          <span>Lưu và thêm người khác</span>
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto h-12 px-8 bg-primary text-white text-sm font-bold rounded hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-current shrink-0" aria-hidden="true" />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-lg" aria-hidden="true">save</span>
              <span>Lưu thông tin</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
