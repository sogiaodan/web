'use client';

import { useHouseholdDetailQuery } from "../../queries/useHouseholdDetailQuery";
import { useZonesQuery } from "@/lib/queries/useZonesQuery";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Link from "next/link";
import { ArrowLeft, Church } from "lucide-react";
import { useSplitHousehold } from "../../queries/useHouseholdMutations";
import { DatePicker } from "@/components/dashboard/shared/DatePicker";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";

const splitSchema = z.object({
  household_code: z.string().trim().min(1, 'Mã hộ là bắt buộc'),
  zone_id: z.string().min(1, 'Giáo khu là bắt buộc'),
  address: z.string().optional(),
  pastoral_notes: z.string().optional(),
  physical_book_no: z.string().optional(),
  book_issue_date: z.string().optional(),
});

type SplitFormValues = z.infer<typeof splitSchema>;

export default function HouseholdSplitClient({ id }: { id: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const childId = searchParams.get('child_id');
  
  const { data: householdData, isLoading: isHouseholdLoading } = useHouseholdDetailQuery(id);
  const { data: zonesData, isLoading: isZonesLoading } = useZonesQuery();
  const splitMutation = useSplitHousehold(id);

  const child = householdData?.current_members?.find(m => m.id === childId);

  const [pendingValues, setPendingValues] = useState<SplitFormValues | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  const { register, handleSubmit, control, setError, formState: { errors } } = useForm<SplitFormValues>({
    resolver: zodResolver(splitSchema),
    values: householdData ? {
      zone_id: householdData.zone_id || '',
      address: householdData.address || '',
      household_code: '',
      pastoral_notes: '',
      physical_book_no: '',
      book_issue_date: '',
    } : undefined,
    resetOptions: {
      keepDirtyValues: true, // Prevent overwriting user input if data re-fetches
    }
  });

  // Splitting cannot be undone: the form only opens a confirmation, which commits.
  const onSubmit = (data: SplitFormValues) => {
    setSubmitError(null);
    setPendingValues(data);
  };

  const confirmSplit = () => {
    if (!childId || !pendingValues) return;

    // Empty optional fields are left out: the API rejects "" for the issue date
    // (IsISO8601), which made every split without a Ngày cấp sổ fail.
    const newHousehold = Object.fromEntries(
      Object.entries(pendingValues).filter(([, v]) => typeof v === 'string' ? v.trim() !== '' : v != null),
    );

    splitMutation.mutate({
      new_household: newHousehold,
      head_id: childId,
      member_ids: [childId],
    }, {
      onSuccess: (result) => {
        setPendingValues(null);
        toast.success('Đã tách hộ thành công.');
        router.push(`/dashboard/households/${result?.id ?? id}`);
      },
      onError: (err) => {
        setPendingValues(null);
        const message = err instanceof Error ? err.message : 'Không thể tách hộ. Vui lòng thử lại.';
        setSubmitError(message);
        if (err instanceof ApiError && err.code === 'HOUSEHOLD_CODE_DUPLICATE') {
          setError('household_code', { message: 'Mã hộ này đã được dùng. Vui lòng chọn mã khác.' }, { shouldFocus: true });
        }
        toast.error(message);
      },
    });
  };

  useEffect(() => {
    if (pendingValues) confirmButtonRef.current?.focus();
  }, [pendingValues]);

  if (isHouseholdLoading || isZonesLoading) {
    return (
      <div className="flex-1 flex justify-center items-center h-full">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (!householdData || !child) {
    return (
      <div className="flex-1 p-8 text-center text-muted">
        Không tìm thấy thông tin hoặc giáo dân không hợp lệ để tách hộ.
        <div className="mt-4">
          <Link href={`/dashboard/households/${id}`} className="text-primary hover:underline">
            Quay lại Chi tiết Hộ giáo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-background-light">
      <header className="h-16 flex items-center px-8 border-b border-border-color bg-surface shrink-0">
        <Link href={`/dashboard/households/${id}`} className="flex items-center gap-2 text-muted hover:text-foreground transition-colors mr-4">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <h1 className="font-display font-bold text-xl text-text-main flex items-center gap-2">
          <Church className="w-5 h-5 text-primary" />
          Thiết lập Hộ giáo mới (Tách hộ)
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto p-8">
        <form onSubmit={handleSubmit(onSubmit)} className="max-w-3xl mx-auto space-y-8 pb-32">
          
          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="px-6 py-4 border-b border-outline bg-background/50">
              <h3 className="font-semibold text-lg text-primary flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">person</span>
                Thông tin Chủ Hộ mới
              </h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50">
              <div>
                <label className="block text-xs font-bold text-muted mb-1 uppercase tracking-wider">Họ và tên</label>
                <div className="text-foreground font-medium">{child.christian_name} {child.full_name}</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted mb-1 uppercase tracking-wider">Tình trạng hôn phối (sau khi tách)</label>
                <div className="text-emerald-700 font-medium font-semibold bg-emerald-100 inline-block px-2 py-0.5 rounded text-sm">Đã kết hôn</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted mb-1 uppercase tracking-wider">Vai trò trong Hộ mới</label>
                <div className="text-primary font-bold">Chủ hộ</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted mb-1 uppercase tracking-wider">Hộ gốc</label>
                <div className="text-foreground text-sm">
                  {householdData.head ? `Gia đình ${householdData.head.christian_name} ${householdData.head.full_name} ` : ''}
                  <span className="text-muted">({householdData.household_code})</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-surface border border-outline rounded-md overflow-hidden">
            <div className="px-6 py-4 border-b border-outline">
              <h3 className="font-semibold text-lg text-primary">Thông tin Hộ giáo</h3>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div>
                <label className="block text-xs font-bold text-muted mb-2 uppercase tracking-wider">Mã hộ giáo mới <span className="text-primary">*</span></label>
                <input
                  type="text"
                  {...register('household_code')}
                  className={`w-full px-3 py-2 border rounded-sm outline-none transition-colors ${errors.household_code ? 'border-primary ring-1 ring-primary/20' : 'border-outline focus:border-primary/50'}`}
                  placeholder="Ví dụ: HG-001"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                />
                {errors.household_code && <p className="text-primary text-xs mt-1">{errors.household_code.message}</p>}
              </div>

              <div>
                <label className="block text-xs font-bold text-muted mb-2 uppercase tracking-wider">Giáo khu <span className="text-primary">*</span></label>
                <select
                  {...register('zone_id')}
                  className={`w-full px-3 py-2 border rounded-sm outline-none transition-colors ${errors.zone_id ? 'border-primary ring-1 ring-primary/20' : 'border-outline focus:border-primary/50'} bg-white`}
                >
                  <option value="">Chọn giáo khu</option>
                  {(zonesData?.items || []).map(z => (
                    <option key={z.id} value={z.id}>{z.name}</option>
                  ))}
                </select>
                {errors.zone_id && <p className="text-primary text-xs mt-1">{errors.zone_id.message}</p>}
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-muted mb-2 uppercase tracking-wider">Địa chỉ thường trú</label>
                <input
                  type="text"
                  {...register('address')}
                  className="w-full px-3 py-2 border border-outline rounded-sm outline-none transition-colors focus:border-primary/50"
                  placeholder="Nhập địa chỉ đầy đủ..."
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted mb-2 uppercase tracking-wider">Số quyển / STT</label>
                <input
                  type="text"
                  {...register('physical_book_no')}
                  className="w-full px-3 py-2 border border-outline rounded-sm outline-none transition-colors focus:border-primary/50"
                  placeholder="Nhập số quyển sổ gốc (nếu có)"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-muted mb-2 uppercase tracking-wider">Ngày cấp sổ</label>
                <Controller
                  control={control}
                  name="book_issue_date"
                  render={({ field }) => (
                    <DatePicker
                      value={field.value}
                      onChange={field.onChange}
                      max={new Date().toLocaleDateString('en-CA')}
                    />
                  )}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-muted mb-2 uppercase tracking-wider">Ghi chú mục vụ</label>
                <textarea
                  {...register('pastoral_notes')}
                  className="w-full px-3 py-2 border border-outline rounded-sm outline-none transition-colors focus:border-primary/50 min-h-[80px] resize-y"
                  placeholder="Ghi chú thêm về hộ giáo..."
                />
              </div>

            </div>
          </div>

          {submitError && (
            <div role="alert" className="flex items-start gap-2 rounded-sm border border-error/30 bg-error-bg px-4 py-3 text-sm text-error">
              <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">error</span>
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-6 border-t border-outline">
            <Link 
              href={`/dashboard/households/${id}`}
              className="px-6 py-2.5 rounded-sm border border-outline font-semibold text-foreground hover:bg-hover-bg transition-colors"
            >
              Hủy bỏ
            </Link>
            <button
              type="submit"
              disabled={splitMutation.isPending}
              className="px-6 py-2.5 rounded-sm bg-primary text-white font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              Tiến hành tách hộ
            </button>
          </div>
        </form>
      </div>

      {pendingValues && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="split-confirm-title"
            className="w-full max-w-lg rounded-md bg-surface p-6 shadow-2xl"
            onKeyDown={(e) => { if (e.key === 'Escape' && !splitMutation.isPending) setPendingValues(null); }}
          >
            <h2 id="split-confirm-title" className="font-display text-lg font-bold text-on-surface">
              Xác nhận tách hộ
            </h2>
            <ul className="mt-4 space-y-2 text-sm text-on-surface">
              <li>
                <strong>{child.christian_name} {child.full_name}</strong> sẽ rời hộ{' '}
                <strong>{householdData.household_code}</strong> và trở thành Chủ hộ của hộ mới{' '}
                <strong>{pendingValues.household_code}</strong>.
              </li>
              <li>Tình trạng hôn phối được ghi là <strong>Đã kết hôn</strong>.</li>
              <li>Giáo khu: <strong>{zonesData?.items?.find((z) => z.id === pendingValues.zone_id)?.name ?? '—'}</strong>.</li>
            </ul>
            <p className="mt-4 rounded-sm border border-secondary/20 bg-secondary-container px-3 py-2 text-sm text-secondary">
              Thao tác này không hoàn tác được. Hãy kiểm tra lại trước khi xác nhận.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setPendingValues(null)}
                disabled={splitMutation.isPending}
                className="min-h-[44px] px-5 rounded-sm border border-outline text-sm font-semibold text-on-surface hover:bg-hover-bg transition-colors disabled:opacity-50"
              >
                Quay lại sửa
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                onClick={confirmSplit}
                disabled={splitMutation.isPending}
                className="min-h-[44px] px-5 rounded-sm bg-primary text-sm font-semibold text-white hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {splitMutation.isPending && <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent motion-safe:animate-spin" aria-hidden="true" />}
                Xác nhận tách hộ
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
