'use client';

import { AlertTriangle, Archive, Database, Image as ImageIcon, RefreshCw, ShieldCheck } from 'lucide-react';
import clsx from 'clsx';
import { useStorageOverviewQuery } from '@/lib/queries/useSystemAdminQueries';
import { LoadingSection } from '@/components/ui/LoadingSection';
import { ErrorSection } from '@/components/ui/ErrorSection';
import { BackupTierSummary, StorageOverview } from '@/types/system-admin';
import { CONTACT_INFO } from '@/lib/configs';

// ─── Policy constants (display only; nothing is deleted automatically) ────────

/** Activity logs older than this are flagged for review. Not enforced. */
const LOG_REVIEW_AFTER_YEARS = 2;

const TIER_LABELS: Record<BackupTierSummary['tier'], string> = {
  daily: 'Hằng ngày',
  weekly: 'Hằng tuần',
  monthly: 'Hằng tháng',
  'pre-migrate': 'Trước khi nâng cấp CSDL',
  other: 'Khác',
};

const SECTION_LABELS: Record<StorageOverview['errors'][number]['section'], string> = {
  database: 'cơ sở dữ liệu',
  files: 'tệp trên R2',
  backups: 'bản sao lưu trên R2',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** i;
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: value < 10 && i > 0 ? 1 : 0 })} ${units[i]}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function isOlderThanYears(iso: string | null, years: number): boolean {
  if (!iso) return false;
  const cutoff = new Date();
  cutoff.setFullYear(cutoff.getFullYear() - years);
  return new Date(iso) < cutoff;
}

// ─── Building blocks ──────────────────────────────────────────────────────────

function SummaryCard({
  label, value, detail, icon: Icon, warn = false,
}: { label: string; value: string; detail?: React.ReactNode; icon: React.ElementType; warn?: boolean }) {
  return (
    <div className={clsx('rounded-sm border bg-surface p-6 shadow-sm', warn ? 'border-amber-400' : 'border-outline')}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[12px] font-medium uppercase tracking-wider text-muted">{label}</p>
          <p className="mt-2 font-serif text-3xl font-bold text-foreground">{value}</p>
        </div>
        <Icon className={clsx('h-6 w-6 shrink-0', warn ? 'text-amber-500' : 'text-primary/60')} aria-hidden="true" />
      </div>
      {detail && <div className="mt-3 text-xs text-muted space-y-1">{detail}</div>}
    </div>
  );
}

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={clsx('bg-white border border-outline rounded-sm shadow-sm overflow-hidden', className)}>
      <h2 className="font-serif text-lg font-bold text-primary px-6 pt-5 pb-3">{title}</h2>
      {children}
    </section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function StorageClientPage() {
  const { data, isLoading, isError, refetch, refresh, isRefreshing } = useStorageOverviewQuery();

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Dung Lượng &amp; Dữ Liệu</h1>
          <p className="text-muted mt-1 italic font-medium">
            Dung lượng cơ sở dữ liệu, tệp và bản sao lưu; chính sách lưu giữ dữ liệu (PDPA).
          </p>
        </div>
        <div className="flex items-center gap-3">
          {data && <span className="text-xs text-muted">Cập nhật lúc {formatDateTime(data.generatedAt)}</span>}
          <button
            type="button"
            onClick={() => refresh()}
            disabled={isRefreshing || isLoading}
            className="inline-flex items-center gap-2 border border-outline bg-white px-4 py-2 rounded-sm text-sm font-semibold text-foreground hover:bg-hover-bg disabled:opacity-50 min-h-[44px]"
          >
            <RefreshCw className={clsx('h-4 w-4', isRefreshing && 'animate-spin')} />
            Làm mới
          </button>
        </div>
      </div>

      {isLoading && <LoadingSection message="Đang tính dung lượng..." className="py-10" />}
      {isError && !data && <ErrorSection onRetry={() => refetch()} />}
      {data && <StorageContent data={data} />}
    </div>
  );
}

function StorageContent({ data }: { data: StorageOverview }) {
  const { database, files, backups } = data;
  const totalData = (database?.totalBytes ?? 0) + (files?.total.bytes ?? 0) + (backups?.total.bytes ?? 0);
  const oldLogs = data.churches.filter((c) => isOlderThanYears(c.activityLogs.oldestAt, LOG_REVIEW_AFTER_YEARS));
  const totalLogBytes = data.churches.reduce((s, c) => s + c.activityLogs.bytes, 0);
  const totalLogRows = data.churches.reduce((s, c) => s + c.activityLogs.rows, 0);
  const oldestLog = data.churches
    .map((c) => c.activityLogs.oldestAt)
    .filter((d): d is string => !!d)
    .sort()[0] ?? null;

  return (
    <>
      {data.errors.length > 0 && (
        <div className="flex gap-3 border border-amber-300 bg-amber-50 p-4 rounded-sm text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <p>
            Không đọc được: {data.errors.map((e) => SECTION_LABELS[e.section]).join(', ')}. Các số liệu còn lại vẫn đúng;
            chi tiết lỗi nằm trong log của API.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <SummaryCard
          label="Cơ sở dữ liệu"
          value={database ? formatBytes(database.totalBytes) : '—'}
          icon={Database}
          detail={database && (
            <>
              <p>Dữ liệu các giáo xứ: {formatBytes(database.churchBytes)}</p>
              <p>Hệ thống (public, danh mục): {formatBytes(database.otherBytes)}</p>
            </>
          )}
        />
        <SummaryCard
          label={data.storageProvider === 'r2' ? 'Tệp trên R2' : 'Tệp (ổ cục bộ)'}
          value={files ? formatBytes(files.total.bytes) : '—'}
          icon={ImageIcon}
          detail={files && <p>{files.total.objects.toLocaleString('vi-VN')} tệp (logo, ảnh bí tích…)</p>}
        />
        <SummaryCard
          label="Bản sao lưu trên R2"
          value={backups?.enabled ? formatBytes(backups.total.bytes) : 'Tắt'}
          icon={Archive}
          detail={backups && (backups.enabled
            ? <p>{backups.total.objects.toLocaleString('vi-VN')} bản sao lưu toàn hệ thống</p>
            : <p>Môi trường này không sao lưu (không có R2_BACKUP_BUCKET_NAME).</p>)}
        />
      </div>

      <p className="text-sm text-muted -mt-4">
        Tổng dữ liệu của hệ thống (CSDL + tệp + sao lưu): <strong className="text-foreground">{formatBytes(totalData)}</strong>
      </p>

      {backups?.enabled && (
        <Panel title="Bản sao lưu cơ sở dữ liệu">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-vellum/60 text-left text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-6 py-3 font-semibold">Loại</th>
                  <th className="px-6 py-3 font-semibold text-right">Số bản</th>
                  <th className="px-6 py-3 font-semibold text-right">Dung lượng</th>
                  <th className="px-6 py-3 font-semibold">Bản mới nhất</th>
                  <th className="px-6 py-3 font-semibold">Giữ trong</th>
                </tr>
              </thead>
              <tbody>
                {backups.tiers.map((t) => (
                  <tr key={t.tier} className="border-t border-outline/40">
                    <td className="px-6 py-3 font-medium">{TIER_LABELS[t.tier]}</td>
                    <td className="px-6 py-3 text-right tabular-nums">{t.objects.toLocaleString('vi-VN')}</td>
                    <td className="px-6 py-3 text-right tabular-nums">{formatBytes(t.bytes)}</td>
                    <td className="px-6 py-3">{formatDate(t.latestAt)}</td>
                    <td className="px-6 py-3">{t.retentionDays ? `${t.retentionDays} ngày` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel title="Dung lượng theo giáo xứ">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-vellum/60 text-left text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-6 py-3 font-semibold">Giáo xứ</th>
                <th className="px-6 py-3 font-semibold text-right">Cơ sở dữ liệu</th>
                <th className="px-6 py-3 font-semibold text-right">Trong đó: nhật ký</th>
                <th className="px-6 py-3 font-semibold">Nhật ký cũ nhất</th>
                <th className="px-6 py-3 font-semibold text-right">Tệp</th>
                <th className="px-6 py-3 font-semibold text-right">Tổng</th>
              </tr>
            </thead>
            <tbody>
              {data.churches.length === 0 && (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-muted italic">Chưa có giáo xứ nào.</td></tr>
              )}
              {data.churches.map((c) => {
                const oldLog = isOlderThanYears(c.activityLogs.oldestAt, LOG_REVIEW_AFTER_YEARS);
                return (
                  <tr key={c.id} className="border-t border-outline/40">
                    <td className="px-6 py-3">
                      <p className="font-medium text-foreground">{c.name}</p>
                      <p className="text-xs text-muted">
                        {c.schema_name}{c.status === 'INACTIVE' && ' · ngừng hoạt động'}
                      </p>
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums">{formatBytes(c.databaseBytes)}</td>
                    <td className="px-6 py-3 text-right tabular-nums">
                      {formatBytes(c.activityLogs.bytes)}
                      <span className="block text-xs text-muted">{c.activityLogs.rows.toLocaleString('vi-VN')} dòng</span>
                    </td>
                    <td className={clsx('px-6 py-3', oldLog && 'text-amber-700 font-semibold')}>
                      {formatDate(c.activityLogs.oldestAt)}
                      {oldLog && <span className="block text-xs font-normal">quá {LOG_REVIEW_AFTER_YEARS} năm</span>}
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums">
                      {formatBytes(c.files.bytes)}
                      <span className="block text-xs text-muted">{c.files.objects.toLocaleString('vi-VN')} tệp</span>
                    </td>
                    <td className="px-6 py-3 text-right tabular-nums font-semibold">{formatBytes(c.totalBytes)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="px-6 py-3 text-xs text-muted border-t border-outline/40">
          Bản sao lưu là bản chụp toàn hệ thống nên không chia theo giáo xứ. Dung lượng CSDL gồm cả chỉ mục.
        </p>
      </Panel>

      <Panel title="Chính sách dữ liệu (PDPA)">
        <div className="px-6 pb-6 space-y-5 text-sm text-foreground">
          <div className="flex gap-3 p-4 bg-amber-50 border-l-4 border-amber-400 rounded-r">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Nhật ký hoạt động hiện được giữ vô thời hạn, chưa có lịch xoá tự động.</p>
              <p className="text-muted">
                Hiện có {totalLogRows.toLocaleString('vi-VN')} dòng ({formatBytes(totalLogBytes)}), cũ nhất từ {formatDate(oldestLog)}.
                {' '}PDPA yêu cầu chỉ giữ dữ liệu cá nhân khi còn cần. Đề xuất xem xét khi nhật ký cũ hơn {LOG_REVIEW_AFTER_YEARS} năm
                {oldLogs.length > 0
                  ? `: hiện có ${oldLogs.length} giáo xứ vượt mốc này.`
                  : ' (hiện chưa giáo xứ nào vượt mốc này).'}
              </p>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Dữ liệu được giữ bao lâu</h3>
            <ul className="list-disc pl-5 space-y-1 text-muted">
              <li><strong className="text-foreground">Hồ sơ giáo dân, gia đình, bí tích:</strong> giữ trong suốt thời gian giáo xứ sử dụng hệ thống.</li>
              <li><strong className="text-foreground">Bản ghi đã xoá</strong> (giáo dân, gia đình, bí tích, hôn phối, giáo khu, đoàn thể, linh mục, chứng chỉ): xoá mềm, nghĩa là ẩn khỏi giao diện nhưng vẫn còn trong CSDL để có thể khôi phục. Hiện chưa có lịch xoá hẳn.</li>
              <li><strong className="text-foreground">Nhật ký hoạt động</strong> (ai thao tác gì trên dữ liệu): vô thời hạn, xem cảnh báo ở trên.</li>
              <li>
                <strong className="text-foreground">Bản sao lưu CSDL:</strong> hằng ngày 30 ngày, hằng tuần 90 ngày, hằng tháng 365 ngày,
                trước khi nâng cấp CSDL 90 ngày. R2 tự xoá bản hết hạn.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2">Bản sao lưu nằm ở đâu</h3>
            <ul className="list-disc pl-5 space-y-1 text-muted">
              <li>Chỉ trong một bucket R2 riêng tư (Cloudflare), không công khai, không lưu trên máy chủ.</li>
              <li>R2 mã hoá dữ liệu khi lưu, nhưng bản sao lưu <strong className="text-foreground">chưa được mã hoá phía hệ thống</strong>: ai có khoá R2 đều đọc được. Việc mã hoá đang chờ quyết định nơi giữ khoá.</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold mb-2 flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Yêu cầu về dữ liệu</h3>
            <p className="text-muted">
              Giáo xứ hoặc giáo dân muốn xem, sửa, xuất hoặc xoá dữ liệu cá nhân: gửi email tới{' '}
              <a href={`mailto:${CONTACT_INFO.email}`} className="font-semibold text-primary underline">{CONTACT_INFO.email}</a>,
              {' '}hoặc gửi qua form Liên hệ trên trang chủ (yêu cầu từ form chỉ hiện trong mục{' '}
              <strong className="text-foreground">CRM Inbox</strong>, không gửi email thông báo).
            </p>
          </div>
        </div>
      </Panel>
    </>
  );
}
