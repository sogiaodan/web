"use client";

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ParishGroupDetail } from '@/types/parish-group';
import { useCreateParishGroup, useUpdateParishGroup } from '../queries/useParishGroupMutations';
import { FieldLabel, FieldError, getInputCls, SectionHeader, errorId, fieldA11y, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';
import { IconGalleryPicker, PRESET_ICONS } from './IconGalleryPicker';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';

const formSchema = z.object({
  name: z.string().min(1, 'Vui lòng nhập tên hội đoàn'),
  description: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  established_date: z.string().optional().nullable(),
  icon_url: z.string().optional().nullable(),
  is_active: z.boolean(),
});

type FormValues = z.infer<typeof formSchema>;

interface Props {
  initialData?: ParishGroupDetail;
  isEdit?: boolean;
}

export function CreateEditGroupForm({ initialData, isEdit }: Props) {
  const router = useRouter();
  const createMutation = useCreateParishGroup();
  const updateMutation = useUpdateParishGroup(initialData?.id || '');

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || '',
      description: initialData?.description || '',
      category: initialData?.category || null,
      established_date: initialData?.established_date || '',
      icon_url: initialData?.icon_url || null,
      is_active: initialData ? initialData.is_active : true,
    },
  });

  // Set only after a save went through: a failed save keeps the guard on.
  const [saved, setSaved] = useState(false);
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(isDirty && !saved);
  const exitHref = isEdit && initialData?.id ? `/dashboard/parish-groups/${initialData.id}` : '/dashboard/parish-groups';

  const onSubmit = async (data: FormValues) => {
    try {
      // ── Sanitize Data ──────────────────────────────────────────────────────
      const payload: Record<string, unknown> = { ...data };
      
      // 1. If date is empty string, convert to null to satisfy API
      if (payload.established_date === '') {
        payload.established_date = null;
      }

      if (isEdit) {
        await updateMutation.mutateAsync(payload);
        setSaved(true);
        toast.success('Cập nhật hội đoàn thành công');
        router.push(`/dashboard/parish-groups/${initialData?.id}`);
      } else {
        // 2. Remove is_active on create (API doesn't allow it for CreateDto)
        delete payload.is_active;
        
        const result = await createMutation.mutateAsync(payload);
        setSaved(true);
        toast.success('Tạo hội đoàn thành công');
        router.push(`/dashboard/parish-groups/${result.id}`);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Có lỗi xảy ra khi lưu hội đoàn');
    }
  };

  const onInvalid = () => {
    toast.error('Vui lòng kiểm tra: Tên hội đoàn');
    focusFirstInvalid(['pg-name']);
  };


  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      className="space-y-6 md:space-y-8 bg-surface rounded border border-outline p-4 sm:p-6 md:p-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 duration-500"
    >
      {leaveDialog}
      <SectionHeader icon="info" title="Thông tin cơ bản" subtitle="Các thông tin chính của hội đoàn" />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-1.5 col-span-1 md:col-span-2">
          <FieldLabel htmlFor="pg-name" required>Tên hội đoàn</FieldLabel>
          <input
            {...register('name')}
            {...fieldA11y('pg-name', errors.name?.message)}
            aria-required="true"
            autoComplete="off"
            className={getInputCls(isSubmitting, !!errors.name)}
            placeholder="VD: Ca đoàn Thiên Thần"
          />
          <FieldError id={errorId('pg-name')} message={errors.name?.message} />
        </div>

        <div className="space-y-1.5 col-span-1 md:col-span-2">
          <FieldLabel htmlFor="pg-description">Mô tả / Sứ mạng</FieldLabel>
          <textarea
            {...register('description')}
            {...fieldA11y('pg-description', errors.description?.message)}
            className={getInputCls(isSubmitting, !!errors.description)}
            rows={3}
            placeholder="Viết vài dòng mô tả về hội đoàn..."
          />
          <FieldError id={errorId('pg-description')} message={errors.description?.message} />
        </div>


        <Controller
          control={control}
          name="established_date"
          render={({ field }) => (
            <DatePicker
              id="pg-established-date"
              label="Ngày thành lập"
              value={field.value || ''}
              onChange={field.onChange}
              error={errors.established_date?.message}
            />
          )}
        />

        {isEdit && (
          <label className="inline-flex min-h-11 items-center gap-3 mt-6 cursor-pointer w-fit self-end">
            <input
              type="checkbox"
              {...register('is_active')}
              className="h-5 w-5 shrink-0 cursor-pointer rounded-sm accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            />
            <span className="text-sm font-medium text-on-surface">Hội đoàn đang hoạt động</span>
          </label>
        )}
      </div>

      <div className="pt-6 border-t border-outline">
        <Controller
          control={control}
          name="icon_url"
          render={({ field }) => (
            <IconGalleryPicker 
              value={field.value || null} 
              onChange={(val) => {
                field.onChange(val);
                if (val === null) {
                  setValue('category', null);
                } else {
                  const icon = PRESET_ICONS.find(i => i.path === val);
                  if (icon) setValue('category', icon.label);
                }
              }} 
            />
          )}
        />
      </div>

      <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t border-outline">
        <button
          type="button"
          onClick={() => requestLeave(() => router.push(exitHref))}
          className="px-8 h-12 rounded-sm font-bold border-2 border-outline text-on-surface hover:bg-hover-bg transition-colors w-full sm:w-auto"
        >
          Hủy bỏ
        </button>
        <PrimaryButton type="submit" isLoading={isSubmitting} className="w-full sm:w-auto min-w-[140px]">
          {isEdit ? 'Lưu thay đổi' : 'Tạo mới'}
        </PrimaryButton>
      </div>
    </form>
  );
}
