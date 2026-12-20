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
import { FieldLabel, FieldError, SectionHeader, getInputCls, fieldA11y, errorId } from "@/components/dashboard/shared/FormPrimitives";
import { useLeaveGuard } from "@/components/dashboard/shared/UnsavedChanges";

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
  const submitButtonRef = useRef<HTMLButtonElement>(null);
  const [done, setDone] = useState(false);

  const { register, handleSubmit, control, setError, formState: { errors, isDirty } } = useForm<SplitFormValues>({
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

  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(isDirty && !done);
  const detailHref = `/dashboard/households/${id}`;
  // A Link that asks first when the form has input; plain navigation otherwise.
  const guardedLeave = (e: React.MouseEvent) => {
    if (!isDirty || done) return;
    e.preventDefault();
    requestLeave(() => router.push(detailHref));
  };

  const closeConfirm = () => {
    setPendingValues(null);
    requestAnimationFrame(() => submitButtonRef.current?.focus());
  };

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
        setDone(true);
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

  const today = new Date().toLocaleDateString('en-CA');
  const infoLabelCls = "block text-[11px] font-bold text-on-surface-variant uppercase tracking-[0.12em] font-body mb-1";

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-vellum">
      {leaveDialog}
      <header className="h-16 flex items-center px-4 md:px-8 border-b border-outline bg-surface shrink-0">
        <Link
          href={detailHref}
          onClick={guardedLeave}
          aria-label="Quay lại chi tiết hộ"
          className="flex items-center justify-center h-11 w-11 -ml-2 mr-2 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-hover-bg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </Link>
        <h1 className="font-display font-bold text-lg md:text-xl text-on-surface flex items-center gap-2 min-w-0">
          <Church className="w-5 h-5 text-primary shrink-0" aria-hidden="true" />
          <span className="truncate">Thiết lập Hộ giáo mới (Tách hộ)</span>
        </h1>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 md:p-8">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="max-w-3xl mx-auto space-y-6 md:space-y-8 pb-32">

          <section className="bg-surface border border-outline rounded-md p-4 sm:p-6">
            <SectionHeader icon="person" title="Thông tin Chủ Hộ mới" subtitle="Người được tách ra làm chủ hộ mới" />
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <dt className={infoLabelCls}>Họ và tên</dt>
                <dd className="text-on-surface font-medium">{child.christian_name} {child.full_name}</dd>
              </div>
              <div>
                <dt className={infoLabelCls}>Tình trạng hôn phối (sau khi tách)</dt>
                <dd><span className="inline-block px-2 py-0.5 rounded-sm text-sm font-semibold text-success bg-success-bg">Đã kết hôn</span></dd>
              </div>
              <div>
                <dt className={infoLabelCls}>Vai trò trong Hộ mới</dt>
                <dd className="text-primary font-bold">Chủ hộ</dd>
              </div>
              <div>
                <dt className={infoLabelCls}>Hộ gốc</dt>
                <dd className="text-on-surface text-sm">
                  {householdData.head ? `Gia đình ${householdData.head.christian_name} ${householdData.head.full_name} ` : ''}
                  <span className="text-on-surface-variant">({householdData.household_code})</span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="bg-surface border border-outline rounded-md p-4 sm:p-6">
            <SectionHeader icon="home" title="Thông tin Hộ giáo" subtitle="Mã hộ, giáo khu và sổ gia đình của hộ mới" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

              <div>
                <FieldLabel htmlFor="split-code" required>Mã hộ giáo mới</FieldLabel>
                <input
                  {...fieldA11y('split-code', errors.household_code?.message)}
                  aria-required="true"
                  type="text"
                  {...register('household_code')}
                  className={getInputCls(false, !!errors.household_code)}
                  placeholder="Ví dụ: HG-001"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                />
                <FieldError id={errorId('split-code')} message={errors.household_code?.message} />
              </div>

              <div>
                <FieldLabel htmlFor="split-zone" required>Giáo khu</FieldLabel>
                <div className="relative">
                  <select
                    {...fieldA11y('split-zone', errors.zone_id?.message)}
                    aria-required="true"
                    {...register('zone_id')}
                    className={`${getInputCls(false, !!errors.zone_id)} appearance-none pr-10`}
                  >
                    <option value="">Chọn giáo khu</option>
                    {(zonesData?.items || []).map(z => (
                      <option key={z.id} value={z.id}>{z.name}</option>
                    ))}
                  </select>
                  <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-lg pointer-events-none">expand_more</span>
                </div>
                <FieldError id={errorId('split-zone')} message={errors.zone_id?.message} />
              </div>

              <div className="md:col-span-2">
                <FieldLabel htmlFor="split-address">Địa chỉ thường trú</FieldLabel>
                <input
                  id="split-address"
                  type="text"
                  {...register('address')}
                  className={getInputCls()}
                  placeholder="Nhập địa chỉ đầy đủ..."
                />
              </div>

              <div>
                <FieldLabel htmlFor="split-book-no">Số quyển / STT</FieldLabel>
                <input
                  id="split-book-no"
                  type="text"
                  {...register('physical_book_no')}
                  className={getInputCls()}
                  autoComplete="off"
                  placeholder="Số quyển sổ gốc (nếu có)"
                />
              </div>

              <Controller
                control={control}
                name="book_issue_date"
                render={({ field }) => (
                  <DatePicker
                    id="split-issue-date"
                    label="Ngày cấp sổ"
                    value={field.value}
                    onChange={field.onChange}
                    max={today}
                  />
                )}
              />

              <div className="md:col-span-2">
                <FieldLabel htmlFor="split-notes">Ghi chú mục vụ</FieldLabel>
                <textarea
                  id="split-notes"
                  {...register('pastoral_notes')}
                  className={`${getInputCls()} min-h-[80px] resize-y`}
                  placeholder="Ghi chú thêm về hộ giáo..."
                />
              </div>

            </div>
          </section>

          {submitError && (
            <div role="alert" className="flex items-start gap-2 rounded-sm border border-error/30 bg-error-bg px-4 py-3 text-sm text-error">
              <span className="material-symbols-outlined text-lg leading-none" aria-hidden="true">error</span>
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-6 border-t border-outline">
            <Link
              href={detailHref}
              onClick={guardedLeave}
              className="min-h-11 flex items-center justify-center px-6 rounded-sm border border-outline font-semibold text-on-surface hover:bg-hover-bg transition-colors"
            >
              Hủy bỏ
            </Link>
            <button
              ref={submitButtonRef}
              type="submit"
              disabled={splitMutation.isPending}
              className="min-h-11 px-6 rounded-sm bg-primary text-white font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
            onKeyDown={(e) => { if (e.key === 'Escape' && !splitMutation.isPending) closeConfirm(); }}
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
                onClick={closeConfirm}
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
