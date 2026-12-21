'use client';

import { Household, ParishionerSummary } from '@/types/household';
import { AlertCircle, UserCheck, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { formatDate } from '@/lib/utils';

interface SplitHouseholdModalProps {
  isOpen: boolean;
  onClose: () => void;
  household: Household;
}

export function SplitHouseholdModal({ isOpen, onClose, household }: SplitHouseholdModalProps) {
  const router = useRouter();
  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Focus moves into the dialog on open, stays inside while it is open, and
  // returns to the button that opened it.
  useEffect(() => {
    if (!isOpen) return;
    const returnTo = document.activeElement as HTMLElement | null;
    const first = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]');
    (first ?? closeRef.current)?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseRef.current();
      if (e.key === 'Tab' && dialogRef.current) {
        const items = dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (items.length === 0) return;
        const firstItem = items[0];
        const lastItem = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstItem) { e.preventDefault(); lastItem.focus(); }
        else if (!e.shiftKey && document.activeElement === lastItem) { e.preventDefault(); firstItem.focus(); }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      returnTo?.focus?.();
    };
  }, [isOpen]);

  const children = (household.current_members || []).filter(
    (m: ParishionerSummary) => m.relationship_to_head === 'CHILD'
  );

  const handleSelectChild = (childId: string) => {
    onClose();
    router.push(`/dashboard/households/${household.id}/split?child_id=${childId}`);
  };

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
      onMouseDown={(e) => { if (e.target === overlayRef.current) onClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="split-modal-title"
        className="bg-background rounded-md shadow-xl w-full max-w-md flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-outline">
          <h2 id="split-modal-title" className="text-xl font-display font-bold text-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">church</span>
            Tách hộ
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-11 w-11 -mr-2 flex items-center justify-center rounded-md hover:bg-hover-bg transition-colors text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 p-4 sm:p-6">
          <div className="bg-secondary-container border border-secondary/20 rounded-md p-3 flex gap-3 text-secondary items-start">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-semibold mb-1">Lưu ý quan trọng</p>
              <p>
                Chỉ thực hiện tách hộ nếu con cái đã có <strong>Sổ gia đình Công giáo mới</strong> và vợ chồng đang sinh hoạt ổn định (cư trú) tại Giáo xứ.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h3 id="split-modal-pick" className="text-sm font-semibold text-on-surface">Chọn giáo dân để tách thành Hộ mới:</h3>

            {children.length === 0 ? (
              <p className="text-sm text-on-surface-variant italic px-1">
                Không có thành viên nào là con trong Hộ giáo này (hoặc chưa cập nhật quan hệ ‘Con’).
              </p>
            ) : (
              <div role="group" aria-labelledby="split-modal-pick" className="flex flex-col gap-2 max-h-[280px] overflow-y-auto">
                {children.map((child: ParishionerSummary, index: number) => (
                  <button
                    key={child.id}
                    type="button"
                    data-autofocus={index === 0 ? true : undefined}
                    onClick={() => handleSelectChild(child.id)}
                    className="flex justify-between items-center min-h-11 p-3 border border-outline rounded-md hover:border-primary/50 hover:bg-primary/5 transition-colors group cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <div>
                      <div className="font-bold text-on-surface text-sm">
                        {child.christian_name} {child.full_name}
                      </div>
                      <div className="text-xs text-on-surface-variant mt-0.5">
                        Ngày sinh: {formatDate(child.birth_date)}
                      </div>
                    </div>
                    <UserCheck aria-hidden="true" className="w-5 h-5 text-on-surface-variant opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-hover:text-primary transition-all shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
