'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ParishionerSearchCombobox, ParishionerLookup } from '@/components/ui/ParishionerSearchCombobox';
import { PriestDropdown } from '@/components/ui/PriestDropdown';
import { BookInfoFields } from '@/components/ui/BookInfoFields';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';
import { FieldLabel, getInputCls, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';

const marriageSchema = z.object({
  husband_id: z.string().min(1, 'Vui lòng chọn Chú rể'),
  wife_id: z.string().min(1, 'Vui lòng chọn Cô dâu'),
  marriage_date: z.string().min(1, 'Vui lòng chọn ngày cử hành').refine((val) => {
    // Local calendar day as YYYY-MM-DD (see SacramentForm): avoids the UTC parse.
    return val <= new Date().toLocaleDateString('en-CA');
  }, 'Ngày hôn phối không được lớn hơn ngày hiện tại'),
  place: z.string().optional(),
  status: z.enum(['VALID', 'ANNULLED', 'DRAFT']),
  witness_1_name: z.string().optional(),
  witness_2_name: z.string().optional(),
  minister_id: z.string().optional(),
  book_no: z.string().optional(),
  page_no: z.string().optional(),
  registry_number: z.string().optional(),
  note: z.string().optional(),
  is_mixed_religion: z.boolean(),
  create_household: z.boolean(),
  // Inline fields for mixed religion
  non_catholic_name: z.string().optional(),
  non_catholic_gender: z.enum(['MALE', 'FEMALE', '']).optional(),
});

type MarriageFormValues = z.infer<typeof marriageSchema>;

interface MarriageFormProps {
  id?: string;
  initialData?: Partial<MarriageFormValues>;
  initialHusband?: ParishionerLookup | null;
  initialWife?: ParishionerLookup | null;
  readOnly?: boolean;
}

import { useCreateMarriage, useUpdateMarriage } from '../../queries/useSacramentMutations';

export function MarriageForm({ id, initialData, initialHusband, initialWife, readOnly = false }: MarriageFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  
  const createMutation = useCreateMarriage();
  const updateMutation = useUpdateMarriage(id || '');

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<MarriageFormValues>({
    resolver: zodResolver(marriageSchema),
    defaultValues: {
      husband_id: initialData?.husband_id || '',
      wife_id: initialData?.wife_id || '',
      marriage_date: initialData?.marriage_date || '',
      place: initialData?.place || (user?.church_name 
        ? (user.church_name.toLowerCase().startsWith('giáo xứ') ? user.church_name : `Giáo xứ ${user.church_name}`) 
        : ''),
      status: initialData?.status || 'VALID',
      witness_1_name: initialData?.witness_1_name || '',
      witness_2_name: initialData?.witness_2_name || '',
      minister_id: initialData?.minister_id || '',
      book_no: initialData?.book_no || '',
      page_no: initialData?.page_no || '',
      registry_number: initialData?.registry_number || '',
      note: initialData?.note || '',
      is_mixed_religion: initialData?.is_mixed_religion || false,
      create_household: initialData?.create_household || false,
      non_catholic_name: initialData?.non_catholic_name || '',
      non_catholic_gender: initialData?.non_catholic_gender || '',
    },
  });

  const isEdit = !!id;
  const exitHref = '/dashboard/sacraments?type=MARRIAGE';
  // Set only after a save went through: a failed save keeps the guard on.
  const [saved, setSaved] = useState(false);
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(!readOnly && isDirty && !saved);
  // eslint-disable-next-line react-hooks/incompatible-library
  const isMixedReligion = watch('is_mixed_religion');
  const nonCatholicGender = watch('non_catholic_gender');
  // Each party's search offers only possible spouses of the other one.
  const husbandId = watch('husband_id');
  const wifeId = watch('wife_id');

  // A married couple gets its own household (domain.md, "Family links"): a
  // party living as a child in a household must leave it, so the new
  // household is required; a party who already heads one cannot be moved.
  const [parties, setParties] = useState<{ husband: ParishionerLookup | null; wife: ParishionerLookup | null }>({ husband: null, wife: null });
  const status = watch('status');
  const partyList = [parties.husband, parties.wife].filter((p): p is ParishionerLookup => !!p);
  const childParty = partyList.find((p) => p.household_id && p.relationship_to_head === 'CHILD');
  const coupleParty = partyList.find((p) => p.household_id && (p.relationship_to_head === 'HEAD' || p.relationship_to_head === 'SPOUSE'));
  const householdRequired = !isEdit && status !== 'DRAFT' && !!childParty && !coupleParty;
  const householdBlocked = !isEdit && !!coupleParty;
  const createHouseholdChecked = householdRequired || (!householdBlocked && !!watch('create_household'));
  const partyName = (p: ParishionerLookup) => [p.christian_name, p.full_name].filter(Boolean).join(' ');

  const onSubmit = async (data: MarriageFormValues) => {
    if (readOnly) return;
    try {
      // Create a clean payload object from data
      const { non_catholic_name, non_catholic_gender, ...cleanData } = data;
      const payload: Record<string, unknown> = { ...cleanData, create_household: createHouseholdChecked };

      // Map non_catholic_party if mixed religion
      if (data.is_mixed_religion && non_catholic_name && non_catholic_gender) {
        payload.non_catholic_party = {
          full_name: non_catholic_name,
          gender: non_catholic_gender
        };
      }

      // Remove empty string fields that cause validation errors
      if (!payload.minister_id) delete payload.minister_id;
      if (!payload.witness_1_name) delete payload.witness_1_name;
      if (!payload.witness_2_name) delete payload.witness_2_name;

      if (isEdit) {
        // Spouses, household creation and mixed religion are fixed after creation:
        // the update endpoint rejects these fields.
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { husband_id, wife_id, create_household, is_mixed_religion, non_catholic_party, ...updateData } = payload;
        await updateMutation.mutateAsync(updateData);
      } else {
        await createMutation.mutateAsync(payload);
      }

      setSaved(true);
      toast.success(isEdit ? 'Cập nhật Hôn phối thành công!' : 'Ghi nhận Hôn phối thành công!');
      router.push(exitHref);
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Có lỗi xảy ra khi lưu Hôn phối.');
    }
  };

  // Fields in on-screen order, so the caret lands on the first one to fix.
  const onInvalid = (errs: Partial<Record<keyof MarriageFormValues, unknown>>) => {
    const order: [keyof MarriageFormValues, string, string][] = [
      ['husband_id', 'mf-husband', 'Chú rể'],
      ['wife_id', 'mf-wife', 'Cô dâu'],
      ['marriage_date', 'mf-date', 'Ngày cử hành'],
    ];
    const invalid = order.filter(([k]) => errs[k]);
    if (invalid.length === 0) return;
    toast.error(`Vui lòng kiểm tra: ${invalid.map(([, , name]) => name).join(', ')}`);
    focusFirstInvalid(invalid.map(([, fieldId]) => fieldId));
  };

  const fieldCls = (extra = '') =>
    `${getInputCls(readOnly)} rounded-sm ${readOnly ? 'bg-surface-container' : ''} ${extra}`;

  const addParishionerLink = (
    <Link
      href="/dashboard/households"
      target="_blank"
      rel="noopener"
      className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline"
    >
      Thêm giáo dân từ trang Hộ giáo (mở tab mới)
    </Link>
  );

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-6">
      {leaveDialog}
      <div className="bg-surface rounded-sm border border-outline p-4 sm:p-6 space-y-6">
        
        {/* Tân nương / Tân lang */}
        <div>
          <h2 className="font-display font-bold text-sm text-on-surface mb-4 pb-2 border-b border-outline uppercase">
            Thông tin Tân hôn
          </h2>
          <div className="mb-4 hidden">
            <label className="flex items-center gap-2 cursor-pointer w-max">
              <input
                type="checkbox"
                disabled={readOnly || isEdit}
                {...register('is_mixed_religion')}
                className="w-4 h-4 rounded border-outline text-primary focus:ring-primary disabled:opacity-50"
              />
              <span className="text-sm font-medium text-on-surface">
                Hôn phối khác đạo (chuẩn khác biệt Tôn giáo)
              </span>
            </label>
          </div>

          {(!isMixedReligion || isEdit) ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Controller
                control={control}
                name="husband_id"
                render={({ field }) => (
                  <ParishionerSearchCombobox
                    id="mf-husband"
                    label="Chú rể (Tân lang)"
                    required
                    gender="MALE"
                    forMarriage
                    spouseFor={wifeId || null}
                    emptyAction={addParishionerLink}
                    value={field.value}
                    onChange={(id, person) => {
                      field.onChange(id || '');
                      setParties((p) => ({ ...p, husband: person ?? null }));
                    }}
                    error={errors.husband_id?.message}
                    disabled={readOnly || isEdit}
                    initialSelected={initialHusband}
                  />
                )}
              />
              <Controller
                control={control}
                name="wife_id"
                render={({ field }) => (
                  <ParishionerSearchCombobox
                    id="mf-wife"
                    label="Cô dâu (Tân nương)"
                    required
                    gender="FEMALE"
                    forMarriage
                    spouseFor={husbandId || null}
                    emptyAction={addParishionerLink}
                    value={field.value}
                    onChange={(id, person) => {
                      field.onChange(id || '');
                      setParties((p) => ({ ...p, wife: person ?? null }));
                    }}
                    error={errors.wife_id?.message}
                    disabled={readOnly || isEdit}
                    initialSelected={initialWife}
                  />
                )}
              />
            </div>
          ) : (
            <div className="p-5 border border-secondary/20 bg-secondary-container rounded-sm space-y-4">
              <p className="text-sm text-secondary font-medium mb-2">
                Hôn phối Khác Đạo: Chọn một người công giáo và nhập tên người ngoại đạo (sẽ được tạo tự động với tư cách &quot;Ngoại Giáo&quot;).
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Controller
                  control={control}
                  name="husband_id" // Maybe wife_id is selected, but user can choose which one. To simplify, we keep both inputs
                  render={({ field }) => (
                    <ParishionerSearchCombobox
                      id="mf-husband"
                      label="Người Công giáo"
                      forMarriage
                      // The other gender from the non-Catholic party, once chosen.
                      gender={nonCatholicGender === 'MALE' ? 'FEMALE' : nonCatholicGender === 'FEMALE' ? 'MALE' : undefined}
                      value={field.value}
                      onChange={(id, person) => {
                        field.onChange(id || '');
                        setParties({ husband: person ?? null, wife: null });
                      }}
                    />
                  )}
                />
                
                <div className="space-y-4">
                  <div>
                    <FieldLabel htmlFor="mf-noncatholic-name" required>Họ tên người Ngoại giáo</FieldLabel>
                    <input
                      id="mf-noncatholic-name"
                      type="text"
                      aria-required="true"
                      autoComplete="off"
                      disabled={readOnly}
                      {...register('non_catholic_name')}
                      placeholder="Nhập họ và tên..."
                      className={fieldCls()}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="mf-noncatholic-gender">Vai trò (Chú rể / Cô dâu)</FieldLabel>
                    <select
                      id="mf-noncatholic-gender"
                      disabled={readOnly}
                      {...register('non_catholic_gender')}
                      className={fieldCls()}
                    >
                      <option value="" disabled hidden>Chọn vai trò...</option>
                      <option value="MALE">Chú rể</option>
                      <option value="FEMALE">Cô dâu</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Thông tin Cử hành */}
        <div>
          <h2 className="font-display font-bold text-sm text-on-surface mb-4 pb-2 border-b border-outline uppercase">
            Thông tin Cử hành
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Controller
              control={control}
              name="marriage_date"
              render={({ field }) => (
                <DatePicker
                  id="mf-date"
                  label="Ngày Cử hành"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.marriage_date?.message}
                  disabled={readOnly}
                  max={new Date().toLocaleDateString('en-CA')}
                  className="w-full"
                />
              )}
            />

            <div>
              <FieldLabel htmlFor="mf-place">Nơi Cử hành</FieldLabel>
              <input
                id="mf-place"
                type="text"
                disabled={readOnly}
                {...register('place')}
                placeholder="Ví dụ: Giáo xứ Kẻ Sặt..."
                className={fieldCls()}
              />
            </div>

            <Controller
              control={control}
              name="minister_id"
              render={({ field }) => (
                <PriestDropdown
                  id="mf-minister"
                  label="Linh mục Chứng hôn"
                  value={field.value || null}
                  onChange={(id) => field.onChange(id || '')}
                  error={errors.minister_id?.message}
                  disabled={readOnly}
                />
              )}
            />

            <div>
              <FieldLabel htmlFor="mf-status">Trạng thái Hôn phối</FieldLabel>
              <select
                id="mf-status"
                disabled={readOnly}
                {...register('status')}
                className={fieldCls()}
              >
                <option value="VALID">Thành sự</option>
                <option value="DRAFT">Bản nháp / Tờ rao</option>
                <option value="ANNULLED">Tiêu hôn</option>
              </select>
            </div>
          </div>
        </div>

        {/* Người làm chứng */}
        <div>
          <h2 className="font-display font-bold text-sm text-on-surface mb-4 pb-2 border-b border-outline uppercase">
            Người làm chứng
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <FieldLabel htmlFor="mf-witness-1">Người làm chứng 1</FieldLabel>
              <input
                id="mf-witness-1"
                type="text"
                autoComplete="off"
                disabled={readOnly}
                {...register('witness_1_name')}
                placeholder="Họ và tên..."
                className={fieldCls()}
              />
            </div>
            <div>
              <FieldLabel htmlFor="mf-witness-2">Người làm chứng 2</FieldLabel>
              <input
                id="mf-witness-2"
                type="text"
                autoComplete="off"
                disabled={readOnly}
                {...register('witness_2_name')}
                placeholder="Họ và tên..."
                className={fieldCls()}
              />
            </div>
          </div>
        </div>

        {/* Sổ lưu trữ */}
        <Controller
          control={control}
          name="book_no"
          render={({ field: bookNoField }) => (
            <Controller
              control={control}
              name="page_no"
              render={({ field: pageNoField }) => (
                <Controller
                  control={control}
                  name="registry_number"
                  render={({ field: registryNumberField }) => (
                    <BookInfoFields
                      bookNo={bookNoField.value || ''}
                      onBookNoChange={bookNoField.onChange}
                      pageNo={pageNoField.value || ''}
                      onPageNoChange={pageNoField.onChange}
                      registryNumber={registryNumberField.value || ''}
                      onRegistryNumberChange={registryNumberField.onChange}
                    />
                  )}
                />
              )}
            />
          )}
        />

        {/* Ghi chú */}
        <div className="mt-6">
          <FieldLabel htmlFor="mf-note">Ghi chú</FieldLabel>
          <textarea
            id="mf-note"
            {...register('note')}
            disabled={readOnly}
            rows={3}
            placeholder="Ghi chú thêm về bí tích..."
            className={fieldCls('resize-none')}
          />
        </div>
      </div>

      {/* Household Creation Card */}
      <div className="bg-primary/5 border border-primary/20 rounded-sm p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div>
            <h2 id="mf-create-household-title" className="font-display font-bold text-primary text-base mb-1">
              Tạo Sổ Gia đình mới
            </h2>
            <p id="mf-create-household-desc" className="text-sm font-body text-primary">
              {householdRequired && childParty
                ? `Bắt buộc: ${partyName(childParty)} đang là con trong hộ cha mẹ. Người đã kết hôn phải có sổ gia đình riêng; hộ cha mẹ vẫn được ghi là hộ gốc.`
                : householdBlocked && coupleParty
                  ? `Không áp dụng: ${partyName(coupleParty)} đang là chủ hộ hoặc vợ/chồng của một hộ.`
                  : 'Chuyển đôi tân hôn sang sổ gia đình mới, làm chủ hộ và vợ/chồng. Hộ của cha mẹ mỗi người được giữ làm hộ gốc.'}
            </p>
          </div>
        </div>
        <label className="flex min-h-11 min-w-11 items-center justify-center gap-2 cursor-pointer shrink-0 mt-2 sm:mt-0 font-bold text-primary">
          <input
            type="checkbox"
            aria-labelledby="mf-create-household-title"
            aria-describedby="mf-create-household-desc"
            disabled={readOnly || householdRequired || householdBlocked}
            checked={createHouseholdChecked}
            onChange={(e) => setValue('create_household', e.target.checked, { shouldDirty: true })}
            className="w-6 h-6 cursor-pointer rounded-sm accent-primary disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          />
        </label>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4">
        {!readOnly && (
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-sm font-bold text-sm hover:bg-primary/90 transition-colors shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed order-1 sm:order-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isEdit ? 'CẬP NHẬT HÔN PHỐI' : 'Lưu Hôn Phối'}
          </button>
        )}
        <button
          type="button"
          onClick={() => requestLeave(() => router.push(exitHref))}
          className="w-full sm:w-auto px-6 py-3 text-sm font-bold text-primary hover:bg-hover-bg rounded-sm transition-colors border border-primary sm:border-transparent focus-visible:border-outline order-2 sm:order-1"
        >
          Hủy bỏ
        </button>
      </div>
    </form>
  );
}
