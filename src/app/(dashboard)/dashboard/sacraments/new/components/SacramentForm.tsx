'use client';

import { useForm, Controller, useWatch } from 'react-hook-form';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { apiFetch, ApiError } from '@/lib/api-client';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ParishionerSearchCombobox, ParishionerLookup } from '@/components/ui/ParishionerSearchCombobox';
import { PriestDropdown } from '@/components/ui/PriestDropdown';
import { BookInfoFields } from '@/components/ui/BookInfoFields';
import { SacramentType, SacramentListItem, SACRAMENT_TYPE_LABELS } from '@/types/sacrament';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/components/providers/auth-provider';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';
import { formatDate } from '@/lib/utils';
import { focusFirstInvalid, getInputCls } from '@/components/dashboard/shared/FormPrimitives';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';

const sacramentSchema = z.object({
  parishioner_id: z.string().min(1, 'Vui lòng chọn người lãnh nhận'),
  // Compare local calendar days as YYYY-MM-DD strings: new Date('YYYY-MM-DD') is
  // UTC midnight (07:00 in Vietnam), which rejected today's date before 07:00.
  date: z.string().min(1, 'Vui lòng chọn ngày lãnh nhận').refine((val) => {
    return val <= new Date().toLocaleDateString('en-CA');
  }, 'Ngày lãnh nhận không được lớn hơn ngày hiện tại'),
  place: z.string().optional(),
  minister_id: z.string().optional(),
  godparent_name: z.string().optional(),
  book_no: z.string().optional(),
  page_no: z.string().optional(),
  registry_number: z.string().optional(),
  note: z.string().optional(),
});

type SacramentFormValues = z.infer<typeof sacramentSchema>;

interface SacramentFormProps {
  type: SacramentType;
  id?: string;
  initialData?: Partial<SacramentFormValues>;
  initialParishioner?: ParishionerLookup | null;
  readOnly?: boolean;
  onCancel?: () => void;
}

import { useCreateSacrament, useUpdateSacrament } from '../../queries/useSacramentMutations';

export function SacramentForm({ type, id, initialData, initialParishioner, readOnly = false, onCancel }: SacramentFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  
  const createMutation = useCreateSacrament();
  const updateMutation = useUpdateSacrament(id || '');

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isDirty },
  } = useForm<SacramentFormValues>({
    resolver: zodResolver(sacramentSchema),
    defaultValues: {
      parishioner_id: initialData?.parishioner_id || '',
      date: initialData?.date || '',
      place: initialData?.place || (user?.church_name 
        ? (user.church_name.toLowerCase().startsWith('giáo xứ') ? user.church_name : `Giáo xứ ${user.church_name}`) 
        : ''),
      minister_id: initialData?.minister_id || '',
      godparent_name: initialData?.godparent_name || '',
      book_no: initialData?.book_no || '',
      page_no: initialData?.page_no || '',
      registry_number: initialData?.registry_number || '',
      note: initialData?.note || '',
    },
  });

  const isEdit = !!id;
  const typeLabel = SACRAMENT_TYPE_LABELS[type];
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Set only after a save went through: a failed save keeps the guard on.
  const [saved, setSaved] = useState(false);
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(!readOnly && isDirty && !saved);

  // One live record per person and type (API rule): warn as soon as the
  // recipient is picked instead of after the whole form is filled in.
  const selectedParishionerId = useWatch({ control, name: 'parishioner_id' });
  const { data: existing } = useQuery<{ items: SacramentListItem[] }, Error>({
    queryKey: ['sacraments', 'existing', type, selectedParishionerId],
    queryFn: () => apiFetch<{ items: SacramentListItem[] }>(
      `/api/v1/sacraments?type=${type}&parishioner_id=${encodeURIComponent(selectedParishionerId)}&limit=1`,
    ),
    enabled: !isEdit && !readOnly && !!selectedParishionerId,
  });
  const existingRecord = !isEdit && selectedParishionerId ? existing?.items?.[0] : undefined;

  const onSubmit = async (data: SacramentFormValues) => {
    if (readOnly || existingRecord) return;
    setSubmitError(null);
    try {
      const payload: Record<string, unknown> = { ...data };
      if (!payload.minister_id) delete payload.minister_id;
      if (!payload.date) delete payload.date;
      if (!payload.godparent_name) delete payload.godparent_name;

      if (isEdit) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { parishioner_id, ...updateData } = payload;
        await updateMutation.mutateAsync(updateData);
      } else {
        payload.type = type;
        await createMutation.mutateAsync(payload);
      }

      setSaved(true);
      toast.success(isEdit ? 'Cập nhật bí tích thành công!' : 'Ghi nhận bí tích thành công!');
      router.push(`/dashboard/sacraments?type=${type}`);
    } catch (err: unknown) {
      const message = err instanceof ApiError && err.status === 409
        ? `Giáo dân này đã có bản ghi Bí tích ${typeLabel}.`
        : (err instanceof Error && err.message) || 'Có lỗi xảy ra khi lưu bí tích.';
      setSubmitError(message);
      toast.error(message);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  // Fields in on-screen order, so the caret lands on the first one to fix.
  const onInvalid = (errs: Partial<Record<keyof SacramentFormValues, unknown>>) => {
    const order: [keyof SacramentFormValues, string][] = [
      ['parishioner_id', 'sf-parishioner'],
      ['date', 'sf-date'],
    ];
    focusFirstInvalid(order.filter(([k]) => errs[k]).map(([, id]) => id));
  };

  const fieldCls = (extra = '') =>
    `${getInputCls(readOnly)} rounded-sm ${readOnly ? 'bg-surface-container' : ''} ${extra}`;

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="space-y-6">
      {leaveDialog}
      <div className="bg-surface rounded-sm border border-outline p-4 sm:p-6">
        <div className="space-y-6">
          <Controller
            control={control}
            name="parishioner_id"
            render={({ field }) => (
              <ParishionerSearchCombobox
                id="sf-parishioner"
                required
                value={field.value}
                onChange={(id) => field.onChange(id || '')}
                error={errors.parishioner_id?.message}
                disabled={readOnly || isEdit}
                initialSelected={initialParishioner}
                emptyAction={
                  <Link
                    href="/dashboard/households"
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary underline"
                  >
                    Thêm giáo dân từ trang Hộ giáo (mở tab mới)
                  </Link>
                }
              />
            )}
          />

          {existingRecord && (
            <div role="alert" className="flex items-start gap-2 rounded-sm border border-secondary/20 bg-secondary-container px-4 py-3 text-sm text-secondary">
              <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">warning</span>
              <span>
                Giáo dân này đã có bản ghi Bí tích {typeLabel}
                {existingRecord.date ? ` (ngày ${formatDate(existingRecord.date)})` : ''}. Mỗi người chỉ có một bản ghi cho mỗi bí tích.{' '}
                <Link href={`/dashboard/sacraments/${existingRecord.id}`} className="font-semibold underline">
                  Xem bản ghi
                </Link>
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <DatePicker
                  id="sf-date"
                  label="Ngày lãnh nhận"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  error={errors.date?.message}
                  disabled={readOnly}
                  max={new Date().toLocaleDateString('en-CA')}
                  className="w-full"
                />
              )}
            />

            <div>
              <label htmlFor="sf-place" className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
                Nơi lãnh nhận
              </label>
              <input
                id="sf-place"
                type="text"
                disabled={readOnly}
                {...register('place')}
                placeholder="Ví dụ: Giáo xứ Kẻ Sặt..."
                className={fieldCls()}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Controller
              control={control}
              name="minister_id"
              render={({ field }) => (
                <PriestDropdown
                  id="sf-minister"
                  value={field.value || null}
                  onChange={(id) => field.onChange(id || '')}
                  error={errors.minister_id?.message}
                  disabled={readOnly}
                />
              )}
            />

            <div>
              <label htmlFor="sf-godparent" className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
                Người đỡ đầu
              </label>
              <input
                id="sf-godparent"
                type="text"
                disabled={readOnly}
                {...register('godparent_name')}
                placeholder="VD: Giuse Nguyễn Văn A"
                autoComplete="off"
                className={fieldCls()}
              />
            </div>
          </div>
        </div>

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

        <div className="mt-6">
          <label htmlFor="sf-note" className="block text-[11px] font-bold text-on-surface-variant uppercase tracking-widest mb-1">
            Ghi chú
          </label>
          <textarea
            id="sf-note"
            {...register('note')}
            disabled={readOnly}
            rows={3}
            placeholder="Ghi chú thêm về bí tích..."
            className={fieldCls('resize-none')}
          />
        </div>
      </div>

      {submitError && (
        <div role="alert" className="flex items-start gap-2 rounded-sm border border-error/30 bg-error-bg px-4 py-3 text-sm text-error">
          <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">error</span>
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4">
        {!readOnly && (
          <button
            type="submit"
            disabled={isSubmitting || !!existingRecord}
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-primary text-white px-6 py-3 rounded-sm font-bold text-sm hover:bg-primary/90 transition-colors shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed order-1 sm:order-2"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isEdit ? 'CẬP NHẬT BẢN GHI' : 'GHI NHẬN BẢN GHI'}
          </button>
        )}
        <button
          type="button"
          onClick={() => requestLeave(() => {
            if (onCancel) {
              onCancel();
            } else {
              router.push(`/dashboard/sacraments?type=${type}`);
            }
          })}
          className="w-full sm:w-auto min-h-11 px-6 py-3 text-sm font-bold text-primary hover:bg-hover-bg rounded-sm transition-colors border border-primary sm:border-transparent focus-visible:border-outline order-2 sm:order-1"
        >
          Hủy bỏ
        </button>
      </div>
    </form>
  );
}
