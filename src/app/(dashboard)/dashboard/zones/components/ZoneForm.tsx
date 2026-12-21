'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreateZoneDto, ZoneDetail } from '@/types/zone';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { useCreateZone, useUpdateZone } from '../queries/useZoneMutations';
import { ParishionerSearchCombobox } from '@/components/ui/ParishionerSearchCombobox';
import { FieldLabel, FieldError, getInputCls, errorId, fieldA11y, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';

interface ZoneFormProps {
  initialData?: ZoneDetail;
  isEdit?: boolean;
}

export function ZoneForm({ initialData, isEdit }: ZoneFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<CreateZoneDto>({
    name: initialData?.name || '',
    head_id: initialData?.head?.id || '',
    description: initialData?.description || '',
  });
  const [nameError, setNameError] = useState<string | undefined>();

  const createZone = useCreateZone();
  const updateZone = useUpdateZone(initialData?.id || '');

  const [initialHead] = useState(() =>
    initialData?.head
      ? {
          id: initialData.head.id,
          christian_name: initialData.head.christian_name ?? null,
          full_name: initialData.head.full_name,
          birth_date: null,
        }
      : null,
  );

  // What the form held when it opened, to tell whether anything was typed.
  const snapshot = JSON.stringify(formData);
  const [initialSnapshot] = useState(snapshot);
  // Set only after a save went through: a failed save keeps the guard on.
  const [saved, setSaved] = useState(false);
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(!saved && snapshot !== initialSnapshot);
  const exitHref = isEdit && initialData?.id ? `/dashboard/zones/${initialData.id}` : '/dashboard/zones';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setNameError('Vui lòng nhập tên giáo khu');
      toast.error('Vui lòng kiểm tra: Tên giáo khu');
      focusFirstInvalid(['zf-name']);
      return;
    }

    try {
      const payload = {
        ...formData,
        // A cleared head must reach the API as null on edit: undefined would keep the old one.
        head_id: formData.head_id || (isEdit ? null : undefined),
        description: formData.description || undefined
      };

      if (isEdit) {
        await updateZone.mutateAsync(payload as CreateZoneDto);
        toast.success('Cập nhật giáo khu thành công');
      } else {
        await createZone.mutateAsync(payload as CreateZoneDto);
        toast.success('Tạo giáo khu mới thành công');
      }
      setSaved(true);
      router.push(exitHref);
      
    } catch (err: unknown) {
      const error = err as Error;
      toast.error(error.message || 'Lỗi kết nối');
      if (error.message?.includes('Tên giáo khu đã tồn tại')) {
        setNameError(error.message);
        focusFirstInvalid(['zf-name']);
      }
    }
  };

  const isSubmitting = createZone.isPending || updateZone.isPending;

  return (
    <div className="bg-surface border border-outline rounded p-4 md:p-12 max-w-3xl mx-auto shadow-sm relative corner-accent mt-6">
      <div aria-hidden="true" className="absolute top-0 right-0 w-12 h-12 bg-primary/10 rounded-bl-[20px]" />
      
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-display font-bold text-primary mb-2">
          {isEdit ? 'Chỉnh sửa Giáo khu' : 'Thêm Giáo khu mới'}
        </h1>
        <p className="text-sm font-body text-on-surface-variant">
          Nhập thông tin chi tiết để thiết lập đơn vị quản lý địa giới mới cho Giáo xứ.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6 relative">
        {leaveDialog}
        <div>
          <FieldLabel htmlFor="zf-name" required>Tên Giáo khu</FieldLabel>
          <input
            {...fieldA11y('zf-name', nameError)}
            aria-required="true"
            type="text"
            autoComplete="off"
            maxLength={200}
            disabled={isSubmitting}
            value={formData.name}
            onChange={e => { setFormData(p => ({ ...p, name: e.target.value })); setNameError(undefined); }}
            placeholder="Ví dụ: Giáo khu Phanxicô Xaviê"
            className={getInputCls(isSubmitting, !!nameError)}
          />
          <FieldError id={errorId('zf-name')} message={nameError} />
        </div>

        <div className="space-y-2">
          <ParishionerSearchCombobox
            id="zf-head"
            label="Trưởng Giáo khu"
            placeholder="Tìm kiếm giáo dân để bổ nhiệm..."
            value={formData.head_id || null}
            onChange={(id) => setFormData(p => ({ ...p, head_id: id || '' }))}
            initialSelected={initialHead}
            disabled={isSubmitting}
          />
          <p className="text-xs font-body italic text-on-surface-variant">
            Lưu ý: Chỉ những giáo dân đã có trong hệ thống mới có thể được chọn làm trưởng giáo khu.
          </p>
        </div>

        <div>
          <FieldLabel htmlFor="zf-description">Mô tả / Địa giới</FieldLabel>
          <textarea
            id="zf-description"
            rows={4}
            disabled={isSubmitting}
            value={formData.description}
            onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
            placeholder="Mô tả phạm vi địa lý, các tuyến đường hoặc khu vực thuộc giáo khu này..."
            className={`${getInputCls(isSubmitting)} min-h-[120px] resize-y`}
          />
        </div>

        {/* System Helper Box */}
        <div className="flex gap-3 bg-surface-container/50 border border-outline rounded-sm p-4">
          <span className="material-symbols-outlined text-[20px] text-primary shrink-0 mt-0.5" aria-hidden="true">info</span>
          <div>
            <h2 className="text-sm font-bold text-on-surface mb-1">Lưu ý hệ thống</h2>
            <p className="text-xs font-body text-on-surface-variant leading-relaxed">
              Dữ liệu sau khi lưu sẽ tự động được đồng bộ với hệ thống thống kê của Giáo xứ. Bạn có thể cập nhật chi tiết ranh giới địa lý sau.
            </p>
          </div>
        </div>

        <div className="flex flex-col md:flex-row items-center gap-4 pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full md:w-auto bg-primary text-white px-8 py-3 rounded shadow-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <Loader2 className="h-5 w-5 animate-spin text-current shrink-0" aria-hidden="true" />
            ) : (
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">save</span>
            )}
            {isEdit ? 'Cập nhật' : 'Lưu Giáo khu'}
          </button>
          <button
            type="button"
            onClick={() => requestLeave(() => router.push(exitHref))}
            disabled={isSubmitting}
            className="w-full md:w-auto border border-primary text-primary px-8 py-3 rounded font-bold hover:bg-primary/5 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Hủy
          </button>
        </div>
      </form>

      {/* Footer Info */}


      {/* Watermark */}
      <div aria-hidden="true" className="absolute bottom-4 right-4 pointer-events-none opacity-[0.03] select-none text-[120px] leading-none">
        ⚜
      </div>
    </div>
  );
}
