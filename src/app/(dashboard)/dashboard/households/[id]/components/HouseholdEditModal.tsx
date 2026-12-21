'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Household } from '@/types/household';
import { useZones } from '@/components/providers/zones-provider';
import { useUpdateHousehold } from '../../queries/useHouseholdMutations';
import { FieldLabel, FieldError, getInputCls, errorId, fieldA11y, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { Loader2, Save, X } from 'lucide-react';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';
import { ApiError } from '@/lib/api-client';
import { useDialogFocus } from '@/components/dashboard/shared/useDialogFocus';
import { householdMaritalOptions } from '@/lib/marital-status';

interface HouseholdEditModalProps {
  household: Household;
  isOpen: boolean;
  onClose: () => void;
}

interface FormErrors {
  household_code?: string;
  zone_id?: string;
}

const FIELD_ORDER: { key: keyof FormErrors; id: string; name: string }[] = [
  { key: 'household_code', id: 'he-code', name: 'Mã hộ giáo' },
  { key: 'zone_id', id: 'he-zone', name: 'Giáo khu' },
];

export function HouseholdEditModal({ household, isOpen, onClose }: HouseholdEditModalProps) {
  const { zones } = useZones();
  const updateHousehold = useUpdateHousehold(household.id);
  const [formData, setFormData] = useState({
    household_code: household.household_code || '',
    address: household.address || '',
    zone_id: household.zone_id || household.zone?.id || '',
    marital_status: household.head?.marital_status || 'MARRIED',
    physical_book_no: household.physical_book_no || '',
    book_issue_date: household.book_issue_date ? new Date(household.book_issue_date).toISOString().split('T')[0] : '',
    pastoral_notes: household.pastoral_notes || '',
  });
  const [errors, setErrors] = useState<FormErrors>({});

  const isSubmitting = updateHousehold.isPending;
  // Focus in on open, Tab trapped, Escape closes unless a save is running.
  const dialogRef = useDialogFocus(isOpen, onClose, isSubmitting);

  if (!isOpen) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors((p) => (p[name as keyof FormErrors] ? { ...p, [name]: undefined } : p));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: FormErrors = {};
    if (!formData.household_code.trim()) found.household_code = 'Vui lòng nhập mã hộ giáo';
    if (zones.length > 0 && !formData.zone_id) found.zone_id = 'Vui lòng chọn giáo khu';
    setErrors(found);
    const invalid = FIELD_ORDER.filter((f) => found[f.key]);
    if (invalid.length > 0) {
      toast.error(`Vui lòng kiểm tra: ${invalid.map((f) => f.name).join(', ')}`);
      focusFirstInvalid(invalid.map((f) => f.id));
      return;
    }

    try {
      // Clean up empty strings that might fail strict backend validation (like @IsDateString)
      const payload = {
        ...formData,
        book_issue_date: formData.book_issue_date || undefined,
      };

      await updateHousehold.mutateAsync(payload);
      toast.success('Đã cập nhật thông tin hộ giáo');
      onClose();
    } catch (err) {
      // A failed save must say so: the dialog stays open with what was typed.
      const message = err instanceof Error && err.message ? err.message : 'Không lưu được thay đổi, vui lòng thử lại.';
      toast.error(message);
      if (err instanceof ApiError && err.code === 'HOUSEHOLD_CODE_DUPLICATE') {
        setErrors((p) => ({ ...p, household_code: message }));
        focusFirstInvalid(['he-code']);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm motion-safe:animate-in motion-safe:fade-in duration-200"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="household-edit-title"
        aria-describedby="household-edit-desc"
        className="bg-surface w-full max-w-2xl rounded-sm shadow-2xl border border-outline flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 p-4 sm:p-6 border-b border-outline">
          <div>
            <h2 id="household-edit-title" className="text-xl font-display font-bold text-on-surface">Cập nhật thông tin Hộ giáo</h2>
            <p id="household-edit-desc" className="text-xs text-on-surface-variant mt-1">Sửa đổi thông tin cơ bản và tình trạng hôn phối đồng bộ</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng"
            className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full hover:bg-hover-bg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="w-5 h-5 text-on-surface-variant" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <form id="household-edit-form" onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <FieldLabel htmlFor="he-code" required>Mã Hộ Giáo</FieldLabel>
              <input
                {...fieldA11y('he-code', errors.household_code)}
                aria-required="true"
                type="text"
                name="household_code"
                autoComplete="off"
                value={formData.household_code}
                onChange={handleChange}
                disabled={isSubmitting}
                className={getInputCls(isSubmitting, !!errors.household_code)}
              />
              <FieldError id={errorId('he-code')} message={errors.household_code} />
            </div>

            <div className="space-y-1.5">
              <FieldLabel htmlFor="he-zone" required>Giáo Khu</FieldLabel>
              <select
                {...fieldA11y('he-zone', errors.zone_id)}
                aria-required="true"
                name="zone_id"
                value={formData.zone_id}
                onChange={handleChange}
                disabled={isSubmitting}
                className={`${getInputCls(isSubmitting, !!errors.zone_id)} appearance-none pr-10`}
              >
                <option value="">-- Chọn Giáo Khu --</option>
                {zones.map(zone => (
                  <option key={zone.id} value={zone.id}>{zone.name}</option>
                ))}
              </select>
              <FieldError id={errorId('he-zone')} message={errors.zone_id} />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <FieldLabel htmlFor="he-marital" required>Tình Trạng Hôn Phối (Đồng bộ)</FieldLabel>
              <div id="he-marital-note" className="bg-primary/5 border border-primary/10 p-4 rounded-sm mb-3">
                <p className="text-xs text-primary leading-relaxed">
                  <span className="font-bold uppercase tracking-wider block mb-1">Lưu ý quan trọng</span>
                  Việc thay đổi trạng thái này sẽ tự động cập nhật đồng bộ cho cả <span className="font-bold">Chủ hộ</span> và <span className="font-bold">Phối ngẫu</span> để đảm bảo tính nhất quán của hồ sơ gia đình.
                </p>
              </div>
              <select
                id="he-marital"
                aria-describedby="he-marital-note"
                name="marital_status"
                value={formData.marital_status}
                onChange={handleChange}
                disabled={isSubmitting}
                className={`${getInputCls(isSubmitting)} appearance-none pr-10`}
              >
                {householdMaritalOptions(!!household.spouse).map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <FieldLabel htmlFor="he-address">Địa Chỉ Cư Trú</FieldLabel>
              <textarea
                id="he-address"
                name="address"
                rows={2}
                value={formData.address}
                onChange={handleChange}
                disabled={isSubmitting}
                className={getInputCls(isSubmitting)}
              />
            </div>

            <DatePicker
              id="he-book-date"
              label="Ngày Cấp Sổ"
              value={formData.book_issue_date}
              onChange={(val) => setFormData((prev) => ({ ...prev, book_issue_date: val }))}
              disabled={isSubmitting}
            />

            <div className="space-y-1.5">
              <FieldLabel htmlFor="he-book-no">Số Sổ</FieldLabel>
              <input
                id="he-book-no"
                type="text"
                name="physical_book_no"
                autoComplete="off"
                value={formData.physical_book_no}
                onChange={handleChange}
                disabled={isSubmitting}
                className={getInputCls(isSubmitting)}
              />
            </div>

            <div className="space-y-1.5 md:col-span-2">
              <FieldLabel htmlFor="he-notes">Ghi Chú Mục Vụ</FieldLabel>
              <textarea
                id="he-notes"
                name="pastoral_notes"
                rows={3}
                value={formData.pastoral_notes}
                onChange={handleChange}
                disabled={isSubmitting}
                className={getInputCls(isSubmitting)}
              />
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="p-4 sm:p-6 border-t border-outline bg-surface-container-low flex items-center justify-end gap-4 rounded-b-sm">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-6 h-12 text-sm font-semibold text-on-surface-variant hover:text-on-surface transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="submit"
            form="household-edit-form"
            disabled={isSubmitting}
            className="px-8 h-12 bg-primary text-white text-sm font-bold rounded-sm shadow-md hover:bg-primary/90 transition-all active:scale-[0.98] flex items-center gap-2 disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                Đang lưu...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" aria-hidden="true" />
                Lưu thay đổi
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
