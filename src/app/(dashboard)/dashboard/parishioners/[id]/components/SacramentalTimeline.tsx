import Link from 'next/link';
import { SacramentEntry, MarriageInfo, SacramentType } from '@/types/parishioner';

// ─── Sacrament display metadata ───────────────────────────────────────────────

const SACRAMENT_META: Record<
  SacramentType,
  { label: string; icon: string; order: number }
> = {
  BAPTISM: { label: 'Rửa tội', icon: 'water_drop', order: 1 },
  EUCHARIST: { label: 'Rước lễ lần đầu', icon: 'church', order: 2 },
  CONFIRMATION: { label: 'Thêm sức', icon: 'local_fire_department', order: 3 },
  ANOINTING_OF_SICK: { label: 'Xức dầu Bệnh nhân', icon: 'healing', order: 4 },
  HOLY_ORDERS: { label: 'Truyền chức Thánh', icon: 'auto_stories', order: 5 },
};



function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

function formatMinisterName(name: string | null | undefined): string | null {
  if (!name) return null;
  const trimmed = name.trim();
  if (/^(lm\.?|linh\s+mục)\s/i.test(trimmed)) {
    return trimmed;
  }
  return `Lm. ${trimmed}`;
}

// ─── Single Timeline Entry ────────────────────────────────────────────────────

function TimelineEntry({
  sacrament,
  type,
  isLast,
}: {
  sacrament: SacramentEntry | null;
  type: SacramentType;
  isLast: boolean;
}) {
  const meta = SACRAMENT_META[type];
  const received = !!sacrament?.date;

  const content = (
    <div className={`pb-6 flex-1 min-w-0 ${received ? 'group' : ''}`}>
      {received && sacrament ? (
        <>
          {/* Date */}
          <p className="text-xs font-bold text-primary font-body tracking-wide mb-1">
            {formatDate(sacrament.date)}
          </p>
          {/* Sacrament name + link cue */}
          <p className="font-body font-semibold text-[#1C1917] text-base mb-2 leading-tight flex items-center gap-1">
            {meta?.label || sacrament.type}
            <span className="material-symbols-outlined text-sm text-on-surface-variant group-hover:text-primary transition-colors mt-[1px] leading-none">
              open_in_new
            </span>
          </p>
          {/* Details */}
          <div className="space-y-1.5">
            {sacrament.place && (
              <div className="flex items-center gap-1.5 text-sm text-on-surface-variant">
                <span className="material-symbols-outlined text-sm shrink-0">
                  location_on
                </span>
                <span className="font-body">{sacrament.place}</span>
              </div>
            )}
            {sacrament.minister_name && (
              <div className="flex items-center gap-1.5 text-sm text-on-surface-variant">
                <span className="material-symbols-outlined text-sm shrink-0">
                  person
                </span>
                <span className="font-body">{formatMinisterName(sacrament.minister_name)}</span>
              </div>
            )}
            {sacrament.godparent_name && (
              <div className="flex items-center gap-1.5 text-sm text-on-surface-variant">
                <span className="material-symbols-outlined text-sm shrink-0">
                  favorite
                </span>
                <span className="font-body">Người đỡ đầu: {sacrament.godparent_name}</span>
              </div>
            )}
          </div>
        </>
      ) : (
        /* Not received — muted dashed style per spec */
        <div className="pb-4">
          <p className="font-body font-medium text-base text-on-surface-variant">
            {meta?.label || 'Bí tích'}
          </p>
          <p className="text-xs text-on-surface-variant/50 font-body italic">Chưa ghi nhận</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex gap-4">
      {/* Timeline dot + line */}
      <div className="flex flex-col items-center shrink-0">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
            received
              ? 'bg-primary border-2 border-primary'
              : 'bg-[#FAFAF9] border-2 border-dashed border-[#D6D3D1]'
          }`}
        >
          <span
            className={`material-symbols-outlined text-sm ${
              received ? 'text-white' : 'text-on-surface-variant'
            }`}
          >
            {meta?.icon ?? 'radio_button_unchecked'}
          </span>
        </div>
        {!isLast && <div className="w-px flex-1 min-h-[24px] bg-[#E7E5E4] mt-1" />}
      </div>

      {/* Content — clickable only when received */}
      {received && sacrament?.id ? (
        <Link
          href={`/dashboard/sacraments/${sacrament.id}`}
          className="flex-1 min-w-0 hover:opacity-80 transition-opacity cursor-pointer"
        >
          {content}
        </Link>
      ) : (
        <div className="flex-1 min-w-0">{content}</div>
      )}
    </div>
  );
}

// ─── Marriage Entry ───────────────────────────────────────────────────────────

function MarriageEntry({ marriage, isLast }: { marriage: MarriageInfo | null; isLast: boolean }) {
  const received = !!marriage;

  const content = (
    <div className={`pb-6 flex-1 min-w-0 ${received ? 'group' : ''}`}>
      {received ? (
        <>
          <p className="text-xs font-bold text-primary font-body tracking-wide mb-1">
            {formatDate(marriage.marriage_date)}
          </p>
          <p className="font-body font-semibold text-[#1C1917] text-base mb-1 leading-tight flex items-center gap-1">
            Hôn phối
            <span className="material-symbols-outlined text-sm text-on-surface-variant group-hover:text-primary transition-colors mt-[1px] leading-none">
              open_in_new
            </span>
          </p>
          <div className="flex items-center gap-1.5 text-sm text-on-surface-variant">
            <span className="material-symbols-outlined text-sm shrink-0">person</span>
            <span className="font-body">
              {marriage.spouse.christian_name && `${marriage.spouse.christian_name} `}
              {marriage.spouse.full_name}
            </span>
          </div>
          {marriage.minister_name && (
            <div className="flex items-center gap-1.5 text-sm text-on-surface-variant mt-1.5">
              <span className="material-symbols-outlined text-sm shrink-0">person</span>
              <span className="font-body">{formatMinisterName(marriage.minister_name)}</span>
            </div>
          )}
        </>
      ) : (
        <div className="pb-4">
          <p className="font-body font-medium text-base text-on-surface-variant">Hôn phối</p>
          <p className="text-xs text-on-surface-variant/50 font-body italic">Chưa ghi nhận</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex gap-4">
      <div className="flex flex-col items-center shrink-0">
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
            received
              ? 'bg-primary border-2 border-primary'
              : 'bg-[#FAFAF9] border-2 border-dashed border-[#D6D3D1]'
          }`}
        >
          <span
            className={`material-symbols-outlined text-sm ${
              received ? 'text-white' : 'text-on-surface-variant'
            }`}
          >
            favorite
          </span>
        </div>
        {!isLast && <div className="w-px flex-1 min-h-[24px] bg-[#E7E5E4] mt-1" />}
      </div>

      {/* Content — clickable only when received */}
      {received && marriage?.id ? (
        <Link
          href={`/dashboard/sacraments/marriages/${marriage.id}`}
          className="flex-1 min-w-0 hover:opacity-80 transition-opacity cursor-pointer"
        >
          {content}
        </Link>
      ) : (
        <div className="flex-1 min-w-0">{content}</div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

interface Props {
  sacraments: SacramentEntry[];
  marriage: MarriageInfo | null;
}

export function SacramentalTimeline({ sacraments, marriage }: Props) {
  // Build map by type for O(1) lookup
  const sacramentMap = new Map<SacramentType, SacramentEntry>();
  for (const s of sacraments) {
    sacramentMap.set(s.type, s);
  }

  const items = [
    { type: 'BAPTISM', isMarriage: false },
    { type: 'EUCHARIST', isMarriage: false },
    { type: 'CONFIRMATION', isMarriage: false },
    { type: 'MARRIAGE', isMarriage: true },
  ];

  if (sacramentMap.has('HOLY_ORDERS')) {
    items.push({ type: 'HOLY_ORDERS', isMarriage: false });
  }

  return (
    <section className="bg-surface border border-outline rounded p-6 lg:sticky lg:top-8">
      <h2 className="font-display font-bold text-lg text-[#1C1917] mb-6 flex items-center gap-2">
        <span className="material-symbols-outlined text-primary text-xl">timeline</span>
        Tiến trình Bí tích
      </h2>

      <div className="space-y-0">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;

          if (item.isMarriage) {
            return <MarriageEntry key="MARRIAGE" marriage={marriage} isLast={isLast} />;
          }

          const sacrament = sacramentMap.get(item.type as SacramentType) || null;
          return (
            <TimelineEntry
              key={item.type}
              sacrament={sacrament}
              type={item.type as SacramentType}
              isLast={isLast}
            />
          );
        })}
      </div>
    </section>
  );
}


