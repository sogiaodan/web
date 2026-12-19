'use client';

import { useState } from 'react';
import { AlertTriangle, CalendarClock, CheckCircle2, ExternalLink, XCircle } from 'lucide-react';
import clsx from 'clsx';
import { useInfrastructureQuery, useUpdateInfraExpiryMutation } from '@/lib/queries/useSystemAdminQueries';
import { LoadingSection } from '@/components/ui/LoadingSection';
import { ErrorSection } from '@/components/ui/ErrorSection';
import { expiryLabel, formatIsoDate, nextDay } from '@/lib/infra-expiry';
import type { InfraExpiry, InfraExpiryLevel } from '@/types/system-admin';

const LEVEL_STYLE: Record<InfraExpiryLevel, { border: string; badge: string; icon: React.ElementType }> = {
  ok: { border: 'border-outline', badge: 'bg-green-50 text-green-800 border-green-200', icon: CheckCircle2 },
  warning: { border: 'border-amber-400', badge: 'bg-amber-50 text-amber-900 border-amber-300', icon: AlertTriangle },
  expired: { border: 'border-red-500', badge: 'bg-red-50 text-red-800 border-red-300', icon: XCircle },
};

function ExpiryCard({ item, today }: { item: InfraExpiry; today: string }) {
  const [date, setDate] = useState('');
  const update = useUpdateInfraExpiryMutation();
  const style = LEVEL_STYLE[item.level];
  const Icon = style.icon;
  const inputId = `expiry-${item.key}`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    update.mutate({ key: item.key, expiresAt: date }, { onSuccess: () => setDate('') });
  };

  return (
    <section className={clsx('bg-white border-2 rounded-sm shadow-sm p-6 flex flex-col gap-5', style.border)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">{item.provider}</p>
          <h2 className="font-serif text-xl font-bold text-primary">{item.name}</h2>
        </div>
        <span className={clsx('inline-flex items-center gap-1.5 border rounded-sm px-2.5 py-1 text-sm font-semibold', style.badge)}>
          <Icon className="h-4 w-4" aria-hidden="true" />
          {expiryLabel(item)}
        </span>
      </div>

      <div>
        <p className="text-xs text-muted">Hết hạn</p>
        <p className="font-serif text-4xl font-bold text-foreground">{formatIsoDate(item.expiresAt)}</p>
        <p className="mt-2 text-sm text-foreground"><span className="text-muted">Nếu quên: </span>{item.impact}</p>
        <p className="mt-1 text-sm text-foreground"><span className="text-muted">Tài khoản: </span>{item.account}</p>
      </div>

      <div>
        <p className="text-sm font-semibold text-foreground mb-2">Cách gia hạn</p>
        <ol className="list-decimal pl-5 space-y-1 text-sm text-foreground">
          {item.howToRenew.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <a
          href={item.renewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
        >
          Mở trang gia hạn <ExternalLink className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>

      <form onSubmit={submit} className="border-t border-outline pt-4 flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={inputId} className="text-sm font-semibold text-foreground">Ngày hết hạn mới</label>
          <input
            id={inputId}
            type="date"
            required
            min={nextDay(today)}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 rounded-sm border border-outline bg-white px-3 text-base text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
        </div>
        <button
          type="submit"
          disabled={!date || update.isPending}
          className="h-11 px-5 rounded-sm bg-primary text-white text-sm font-semibold shadow-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {update.isPending ? 'Đang lưu...' : 'Lưu ngày mới'}
        </button>
        <p className="w-full text-xs text-muted">
          Cập nhật lần cuối {new Date(item.updatedAt).toLocaleDateString('vi-VN')}
          {item.updatedBy ? ` bởi ${item.updatedBy}` : ''}.
        </p>
      </form>
    </section>
  );
}

export default function InfrastructureClientPage() {
  const { data, isLoading, error, refetch } = useInfrastructureQuery();

  if (isLoading) return <LoadingSection message="Đang tải thông tin hạ tầng..." className="py-16" />;
  if (error || !data) return <ErrorSection message="Không thể tải thông tin hạ tầng" onRetry={() => refetch()} />;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="font-serif text-3xl font-bold text-foreground flex items-center gap-3">
          <CalendarClock className="h-7 w-7 text-primary" aria-hidden="true" />
          Hạ tầng &amp; gia hạn
        </h1>
        <p className="text-muted mt-1 max-w-3xl">
          Hai thứ có ngày hết hạn. Trang tổng quan sẽ cảnh báo khi còn {data.warnMonths} tháng hoặc ít hơn.
          Sau khi gia hạn, nhập ngày hết hạn mới ở đây.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {data.expiries.map((item) => <ExpiryCard key={item.key} item={item} today={data.today} />)}
      </div>

      <section className="bg-white border border-outline rounded-sm shadow-sm overflow-hidden">
        <div className="px-6 pt-5 pb-3">
          <h2 className="font-serif text-lg font-bold text-primary">Dịch vụ hạ tầng đang phụ thuộc</h2>
          <p className="text-sm text-muted">Không có ngày hết hạn. Khoá của các dịch vụ này chỉ cần đổi khi nghi bị lộ.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-vellum/60 text-left text-muted">
              <tr>
                <th className="px-6 py-3 font-medium">Dịch vụ</th>
                <th className="px-6 py-3 font-medium">Dùng cho</th>
                <th className="px-6 py-3 font-medium">Tài khoản</th>
                <th className="px-6 py-3 font-medium">Hết hạn</th>
              </tr>
            </thead>
            <tbody>
              {data.services.map((s) => (
                <tr key={s.name} className="border-t border-outline">
                  <td className="px-6 py-3 font-semibold text-foreground whitespace-nowrap">{s.name}</td>
                  <td className="px-6 py-3 text-foreground min-w-[16rem]">{s.usedFor}</td>
                  <td className="px-6 py-3 text-foreground whitespace-nowrap">{s.account ?? '—'}</td>
                  <td className="px-6 py-3 text-muted whitespace-nowrap">Không</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
