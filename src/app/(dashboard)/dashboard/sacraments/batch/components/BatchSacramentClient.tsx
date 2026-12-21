'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, ArrowLeft, Trash2, Plus, CheckCircle2 } from 'lucide-react';
import { ParishionerSearchCombobox } from '@/components/ui/ParishionerSearchCombobox';
import { PriestDropdown } from '@/components/ui/PriestDropdown';
import { HouseholdSearchCombobox } from '@/components/ui/HouseholdSearchCombobox';
import { SaintNameSelect } from '@/components/dashboard/shared/SaintNameSelect';
import { FieldLabel, SectionHeader, getInputCls, focusFirstInvalid } from '@/components/dashboard/shared/FormPrimitives';
import { useLeaveGuard } from '@/components/dashboard/shared/UnsavedChanges';
import { formatDate } from '@/lib/utils';
import { GenderSelect } from '@/components/dashboard/shared/GenderSelect';
import { useBatchCreateSacraments } from '../../queries/useSacramentMutations';
import { useAuth } from '@/components/providers/auth-provider';
import { DatePicker } from '@/components/dashboard/shared/DatePicker';

interface GeneralInfo {
  date: string;
  place: string;
  minister_id: string;
}

type SacramentType = 'BAPTISM' | 'EUCHARIST' | 'CONFIRMATION';

interface ParishionerPreview {
  id: string;
  christian_name: string | null;
  full_name: string;
  birth_date: string | null;
}

interface BaseTempParticipant {
  tempId: string;
  godparentBase: string; // just to share godparent display
}

interface TempBaptism extends BaseTempParticipant {
  christian_name: string;
  full_name: string;
  gender: 'MALE' | 'FEMALE';
  birth_date: string;
  father_id: string;
  mother_id: string;
  household_id: string;
  godparent_name: string;

  // for display
  father_name?: string;
  mother_name?: string;
}

interface TempStandard extends BaseTempParticipant {
  parishioner_id: string;
  godparent_name: string;

  // for display
  christian_name?: string;
  full_name?: string;
  birth_date?: string;
  father_name?: string;
  mother_name?: string;
}

export function BatchSacramentClient() {
  const router = useRouter();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<SacramentType>('BAPTISM');

  const [generalInfo, setGeneralInfo] = useState<GeneralInfo>({
    // Local calendar day: toISOString() is UTC, which is still yesterday before 07:00 in Vietnam.
    date: new Date().toLocaleDateString('en-CA'),
    place: user?.church_name 
      ? (user.church_name.toLowerCase().startsWith('giáo xứ') ? user.church_name : `Giáo xứ ${user.church_name}`) 
      : 'Tại Giáo xứ',
    minister_id: '',
  });

  // Array of mixed templates but we only use one type strictly depending on activeTab
  const [participants, setParticipants] = useState<(TempBaptism | TempStandard)[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // -- Forms states --
  // Baptism fields
  const [bHouseholdId, setBHouseholdId] = useState('');
  const [bFatherId, setBFatherId] = useState('');
  const [bFatherName, setBFatherName] = useState('');
  const [bMotherId, setBMotherId] = useState('');
  const [bMotherName, setBMotherName] = useState('');
  const [bChristianName, setBChristianName] = useState('');
  const [bFullName, setBFullName] = useState('');
  // No default: a skipped choice must not silently record a girl as Nam.
  const [bGender, setBGender] = useState<'MALE' | 'FEMALE' | ''>('');
  const [bBirthDate, setBBirthDate] = useState('');
  const [bGodparent, setBGodparent] = useState('');

  // Standard fields
  const [sParishionerId, setSParishionerId] = useState('');
  const [sParishionerData, setSParishionerData] = useState<ParishionerPreview | null>(null);
  const [sGodparent, setSGodparent] = useState('');

  // Anything typed or queued is lost on leaving: ask first.
  const [saved, setSaved] = useState(false);
  const hasInput = participants.length > 0 || !!(
    bHouseholdId || bFatherId || bMotherId || bChristianName || bFullName.trim() || bGender || bBirthDate || bGodparent.trim()
    || sParishionerId || sGodparent.trim()
  );
  const { requestLeave, dialog: leaveDialog } = useLeaveGuard(!saved && hasInput);

  // ── Handlers ──

  const clearBaptismForm = () => {
    setBHouseholdId('');
    setBFatherId('');
    setBFatherName('');
    setBMotherId('');
    setBMotherName('');
    setBChristianName('');
    setBFullName('');
    setBGender('');
    setBBirthDate('');
    setBGodparent('');
  };

  const clearStandardForm = () => {
    setSParishionerId('');
    setSParishionerData(null);
    setSGodparent('');
  };

  const handleTabChange = (type: SacramentType) => {
    if (participants.length > 0) {
      if (!window.confirm('Chuyển qua loại bí tích khác sẽ xóa danh sách đang nhập. Tiếp tục?')) return;
    }
    setActiveTab(type);
    setParticipants([]);
    clearBaptismForm();
    clearStandardForm();
  };

  const handleAddBaptism = () => {
    const missing: [boolean, string, string][] = [
      [!bGender, 'bs-gender', 'Giới tính'],
      [!bFullName.trim(), 'bs-full-name', 'Họ và tên khai sinh'],
      [!bBirthDate, 'bs-birth-date', 'Ngày sinh'],
    ];
    const invalid = missing.filter(([bad]) => bad);
    if (invalid.length > 0) {
      toast.error(`Vui lòng kiểm tra: ${invalid.map(([, , name]) => name).join(', ')}`);
      focusFirstInvalid(invalid.map(([, id]) => id));
      return;
    }

    const newRow: TempBaptism = {
      tempId: Date.now().toString(),
      christian_name: bChristianName,
      full_name: bFullName,
      gender: bGender as 'MALE' | 'FEMALE',
      birth_date: bBirthDate,
      father_id: bFatherId,
      mother_id: bMotherId,
      household_id: bHouseholdId,
      godparent_name: bGodparent,
      father_name: bFatherName,
      mother_name: bMotherName,
      godparentBase: bGodparent,
    };
    setParticipants([...participants, newRow]);
    // Optionally keep household, father, mother if same family. Let's clear just child fields for speed
    setBChristianName('');
    setBFullName('');
    setBBirthDate('');
    setBGender('');
    setBGodparent('');
    focusFirstInvalid(['bs-gender']);
  };

  const handleAddStandard = () => {
    if (!sParishionerId) {
      toast.error('Vui lòng chọn Người lãnh nhận.');
      focusFirstInvalid(['bs-parishioner']);
      return;
    }

    // Check duplicate
    if (participants.some((p) => (p as TempStandard).parishioner_id === sParishionerId)) {
      return toast.error('Giáo dân này đã có trong danh sách chờ.');
    }

    const newRow: TempStandard = {
      tempId: Date.now().toString(),
      parishioner_id: sParishionerId,
      godparent_name: sGodparent,
      christian_name: sParishionerData?.christian_name || '',
      full_name: sParishionerData?.full_name || '',
      birth_date: sParishionerData?.birth_date || '',
      godparentBase: sGodparent,
    };
    setParticipants([...participants, newRow]);
    clearStandardForm();
    focusFirstInvalid(['bs-parishioner']);
  };

  const removeRow = (tempId: string) => {
    setParticipants(p => p.filter(x => x.tempId !== tempId));
  };

  const batchMutation = useBatchCreateSacraments();

  const handleSubmitBatch = async () => {
    if (participants.length === 0) return toast.error('Danh sách trống!');
    if (!generalInfo.date) {
      toast.error('Vui lòng chọn Ngày cử hành.');
      focusFirstInvalid(['bs-date']);
      return;
    }
    if (!generalInfo.minister_id) {
      toast.error('Vui lòng chọn Linh mục cử hành.');
      focusFirstInvalid(['bs-minister']);
      return;
    }
    
    setIsSubmitting(true);
    try {
      let endpoint = '';
      let payload: Record<string, unknown> = {};

      if (activeTab === 'BAPTISM') {
        endpoint = '/api/v1/sacraments/batch-baptism';
        payload = {
          date: generalInfo.date,
          place: generalInfo.place,
          minister_id: generalInfo.minister_id,
          participants: participants.map((p) => {
            const item = p as TempBaptism;
            return {
              christian_name: item.christian_name || null,
              full_name: item.full_name,
              gender: item.gender,
              birth_date: item.birth_date,
              father_id: item.father_id || null,
              mother_id: item.mother_id || null,
              household_id: item.household_id || null,
              godparent_name: item.godparent_name || null,
            };
          })
        };
      } else {
        endpoint = '/api/v1/sacraments/batch-eucharist';
        payload = {
          type: activeTab,
          date: generalInfo.date,
          place: generalInfo.place,
          minister_id: generalInfo.minister_id,
          participants: participants.map((p) => {
            const item = p as TempStandard;
            return {
              parishioner_id: item.parishioner_id,
              godparent_name: item.godparent_name || null,
            };
          })
        };
      }

      await batchMutation.mutateAsync({ endpoint, payload });

      setSaved(true);
      toast.success(`Đã ghi nhận ${participants.length} hồ sơ thành công!`);
      router.push(`/dashboard/sacraments?type=${activeTab}`);
    } catch (errValue: unknown) {
      const err = errValue as Error;
      toast.error(err.message || 'Lỗi hệ thống');
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Render ──

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {leaveDialog}
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => requestLeave(() => router.push('/dashboard/sacraments'))}
            aria-label="Quay lại danh sách bí tích"
            className="text-primary hover:bg-primary/10 h-11 w-11 rounded-full transition-colors flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft className="w-6 h-6" aria-hidden="true" />
          </button>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold text-on-surface mb-1">
              Nhập theo đợt
            </h1>
            <p className="text-on-surface-variant font-body text-sm">Ghi nhận nhanh nhiều hồ sơ bí tích trong cùng một nghi lễ.</p>
          </div>
        </div>
        
        {/* TABS */}
        <div role="group" aria-label="Loại bí tích" className="bg-surface border border-outline p-1 rounded inline-flex">
          {(['BAPTISM', 'EUCHARIST', 'CONFIRMATION'] as SacramentType[]).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={activeTab === t}
              onClick={() => handleTabChange(t)}
              className={`min-h-11 px-4 py-2 rounded text-sm font-bold font-body transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${activeTab === t ? 'bg-primary text-white shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}`}
            >
              {t === 'BAPTISM' ? 'Rửa Tội' : (t === 'EUCHARIST' ? 'Rước Lễ' : 'Thêm Sức')}
            </button>
          ))}
        </div>
      </div>

      {/* TOP CARD: GENERAL INFO */}
      <div className="bg-surface border border-outline p-4 sm:p-6 rounded shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 pt-4 pr-4 sm:pt-6 sm:pr-6">
          <span className="bg-secondary-container text-secondary text-[11px] font-bold px-2 py-1 uppercase tracking-wider rounded">
            BẢN NHÁP
          </span>
        </div>
        <h2 className="text-xl font-display font-bold text-on-surface mb-6 border-b border-outline pb-4 pr-24">
          {activeTab === 'BAPTISM' ? 'Khóa Rửa Tội Trẻ Sơ Sinh' : (activeTab === 'EUCHARIST' ? 'Khóa Rước Lễ Lần Đầu' : 'Khóa Thêm Sức')}
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <DatePicker
              id="bs-date"
              label="Ngày cử hành"
              required
              value={generalInfo.date}
              onChange={(val) => setGeneralInfo({ ...generalInfo, date: val })}
              max={new Date().toLocaleDateString('en-CA')}
            />
          </div>
          <div>
            <FieldLabel htmlFor="bs-place">Địa điểm cử hành</FieldLabel>
            <div className="relative">
              <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-on-surface-variant text-[18px]">location_on</span>
              <input id="bs-place" type="text" value={generalInfo.place} onChange={e => setGeneralInfo({...generalInfo, place: e.target.value})} className={`${getInputCls(isSubmitting)} pl-10`} placeholder="Ví dụ: Tại Giáo xứ" />
            </div>
          </div>
          <div>
             <PriestDropdown id="bs-minister" required value={generalInfo.minister_id} onChange={val => setGeneralInfo({...generalInfo, minister_id: val || ''})} />
          </div>
        </div>
      </div>

      {/* TWO COLUMNS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COMPONENT */}
        <div className="lg:col-span-4 bg-surface rounded border border-outline shadow-sm">
          <div className="p-4 border-b border-outline">
             <SectionHeader icon="person_add" title="Thêm Thụ nhân mới" className="mb-0 border-b-0 pb-0" />
          </div>
          <div className="p-5 space-y-5">
            {activeTab === 'BAPTISM' ? (
               <>
                 {/* Household */}
                 <div>
                   <HouseholdSearchCombobox id="bs-household" label="Hộ giáo" value={bHouseholdId} onChange={(id) => setBHouseholdId(id || '')} placeholder="Nhập mã hộ giáo (nếu có)" />
                   {bHouseholdId && (
                     <p className="mt-1.5 text-sm text-on-surface-variant">
                       Em được ghi là Con của hộ (cha mẹ để trống thì lấy theo chủ hộ và vợ/chồng). Nếu cha mẹ là người khác, em được ghi là Cháu.
                     </p>
                   )}
                 </div>

                 {/* Father & Mother */}
                 <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3">
                   <div>
                     <ParishionerSearchCombobox id="bs-father" label="Cha (Thân phụ)" gender="MALE" value={bFatherId} onChange={(id, p) => { setBFatherId(id || ''); setBFatherName(p ? `${p.christian_name || ''} ${p.full_name}`.trim() : ''); }} placeholder="Tên cha..." />
                   </div>
                   <div>
                      <ParishionerSearchCombobox id="bs-mother" label="Mẹ (Thân mẫu)" gender="FEMALE" value={bMotherId} onChange={(id, p) => { setBMotherId(id || ''); setBMotherName(p ? `${p.christian_name || ''} ${p.full_name}`.trim() : ''); }} placeholder="Tên mẹ..." />
                   </div>
                 </div>

                 {/* Gender first: it decides which saints' names are offered. */}
                 <GenderSelect
                   id="bs-gender"
                   value={bGender}
                   onChange={(g) => setBGender(g)}
                   disabled={isSubmitting}
                   variant="toggle"
                   label="Giới tính"
                   required
                 />

                 <SaintNameSelect
                   id="bs-christian-name"
                   value={bChristianName}
                   onChange={setBChristianName}
                   gender={bGender}
                   disabled={isSubmitting}
                   className="mb-1"
                 />
                 
                 {/* Full Name */}
                 <div className="space-y-1.5">
                    <FieldLabel htmlFor="bs-full-name" required>Họ và tên khai sinh</FieldLabel>
                    <input id="bs-full-name" aria-required="true" autoComplete="off" type="text" value={bFullName} onChange={e => setBFullName(e.target.value)} placeholder="Nhập họ và tên..." className={getInputCls(isSubmitting)} />
                  </div>

                  <DatePicker
                    id="bs-birth-date"
                    label="Ngày sinh"
                    required
                    value={bBirthDate}
                    onChange={(val) => setBBirthDate(val)}
                    max={new Date().toLocaleDateString('en-CA')}
                  />

                  {/* Godparent */}
                  <div className="space-y-1.5">
                    <FieldLabel htmlFor="bs-godparent">Người đỡ đầu</FieldLabel>
                    <input id="bs-godparent" autoComplete="off" type="text" value={bGodparent} onChange={e => setBGodparent(e.target.value)} placeholder="VD: Giuse Nguyễn Văn A" className={getInputCls(isSubmitting)} />
                  </div>

                 {/* Add button */}
                 <button type="button" onClick={handleAddBaptism} className="w-full flex items-center justify-center gap-2 bg-primary text-white h-11 rounded font-bold hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                    <Plus className="w-5 h-5" aria-hidden="true" /> Thêm vào danh sách
                 </button>
               </>
            ) : (
               <>
                  <div className="mb-4">
                     <p className="text-sm text-on-surface-variant font-body mb-4">
                       Tìm kiếm giáo dân đã có hồ sơ để ghi nhận vào khóa bí tích này.
                     </p>
 <ParishionerSearchCombobox 
                      id="bs-parishioner"
                      required
                      value={sParishionerId} 
                      onChange={(id, p) => { 
                        setSParishionerId(id || ''); 
                        setSParishionerData(p as ParishionerPreview | null); 
                      }} 
                    />
                  </div>

                  <div className="mb-6 space-y-1.5">
                    <FieldLabel htmlFor="bs-godparent">Người đỡ đầu (nếu có)</FieldLabel>
                    <input id="bs-godparent" autoComplete="off" type="text" value={sGodparent} onChange={e => setSGodparent(e.target.value)} placeholder="VD: Giuse Nguyễn Văn A" className={getInputCls(isSubmitting)} />
                  </div>

                  <button type="button" onClick={handleAddStandard} className="w-full flex items-center justify-center gap-2 bg-primary text-white h-11 rounded font-bold hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                    <Plus className="w-5 h-5" aria-hidden="true" /> Thêm vào danh sách
                  </button>
               </>
            )}
          </div>
        </div>

        {/* RIGHT COMPONENT */}
        <div className="lg:col-span-8 flex flex-col h-full space-y-4">
          <div className="flex items-center justify-between gap-3 pb-2 border-b border-outline">
             <h2 className="font-display font-bold text-lg text-on-surface">Danh sách chờ ghi sổ ({participants.length.toString().padStart(2, '0')})</h2>
             {participants.length > 0 && (
               <button type="button" onClick={() => { if(window.confirm('Xóa toàn bộ danh sách?')) setParticipants([]); }} className="flex min-h-11 items-center gap-2 px-3 py-1.5 text-xs font-bold border border-error/30 bg-error-bg text-error rounded hover:opacity-90 transition-colors"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /> XÓA HẾT</button>
             )}
          </div>

          <div className="flex-1 min-h-[400px] border border-outline bg-surface rounded shadow-sm overflow-hidden flex flex-col">
             {participants.length === 0 ? (
               <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant p-8">
                  <span className="material-symbols-outlined text-5xl opacity-20 mb-3" aria-hidden="true">group_add</span>
                  <p className="font-body text-sm text-center max-w-sm">Danh sách hiện đang trống.<br/>Vui lòng sử dụng form bên trái để thêm thủ nhân vào khóa cử hành bí tích.</p>
               </div>
             ) : (
               <div className="overflow-x-auto h-full">
                 <table className="w-full text-left font-body text-sm whitespace-nowrap">
                   <thead className="bg-surface-container text-on-surface-variant text-[11px] uppercase tracking-widest border-b border-outline">
                     <tr>
                       <th className="px-4 py-3 w-16 text-center text-xs">STT</th>
                       <th className="px-4 py-3 font-bold">Tên Thánh & Họ Tên</th>
                       <th className="px-4 py-3 font-bold">Ngày Sinh</th>
                       {activeTab === 'BAPTISM' && <th className="px-4 py-3 font-bold">Phụ Huynh</th>}
                       <th className="px-4 py-3 font-bold">Người Đỡ Đầu</th>
                       <th className="px-4 py-3 w-16"><span className="sr-only">Thao tác</span></th>
                     </tr>
                   </thead>
                   <tbody>
                     {participants.map((p, idx) => (
                       <tr key={p.tempId} className="border-b border-outline last:border-0 hover:bg-hover-bg">
                         <td className="px-4 py-4 text-center text-on-surface-variant font-medium">
                           {(idx + 1).toString().padStart(2, '0')}
                         </td>
                         <td className="px-4 py-4">
                           <div className="font-display font-medium text-on-surface text-[15px]">
                             {activeTab === 'BAPTISM' ? (
                               <>
                                  <span className="text-primary">{p.christian_name || ''}</span>
                                  <div className="font-bold">{p.full_name}</div>
                               </>
                             ) : (
                               <>
                                  <span className="text-primary">{(p as TempStandard).christian_name || ''}</span>
                                  <div className="font-bold">{(p as TempStandard).full_name}</div>
                               </>
                             )}
                           </div>
                           {activeTab === 'BAPTISM' && (p as TempBaptism).gender && (
                             <span className="text-xs text-on-surface-variant">
                               {(p as TempBaptism).gender === 'MALE' ? 'Nam' : 'Nữ'}
                             </span>
                           )}
                         </td>
                         <td className="px-4 py-4 text-on-surface-variant">
                             {activeTab === 'BAPTISM' 
                               ? ((p as TempBaptism).birth_date ? formatDate((p as TempBaptism).birth_date) : '')
                               : ((p as TempStandard).birth_date ? formatDate((p as TempStandard).birth_date!) : '')}
                         </td>
                         {activeTab === 'BAPTISM' && (
                           <td className="px-4 py-4">
                             <div className="text-xs space-y-1">
                               <div className="text-on-surface">C: {(p as TempBaptism).father_name || '...'}</div>
                               <div className="text-on-surface-variant">M: {(p as TempBaptism).mother_name || '...'}</div>
                             </div>
                           </td>
                         )}
                         <td className="px-4 py-4 text-on-surface">
                           {p.godparentBase || ''}
                         </td>
                         <td className="px-4 py-4 text-center">
                           <button
                             type="button"
                             onClick={() => removeRow(p.tempId)}
                             aria-label={`Bỏ ${p.full_name || 'người này'} khỏi danh sách`}
                             className="text-on-surface-variant hover:text-error transition-colors h-11 w-11 inline-flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                           >
                             <Trash2 className="w-4 h-4" aria-hidden="true" />
                           </button>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                 </table>
               </div>
             )}
          </div>
          <div className="text-right text-[11px] italic text-on-surface-variant font-body mt-2">
            * Dữ liệu hiện tại đang lưu ở trạng thái bản nháp. Vui lòng kiểm tra kỹ trước khi hoàn tất ghi vào Sổ Cái Giáo xứ.
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              onClick={handleSubmitBatch}
              disabled={isSubmitting || participants.length === 0}
              className="bg-primary text-white h-12 px-8 rounded font-bold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-[15px]"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> : <CheckCircle2 className="w-5 h-5" aria-hidden="true" />}
              Hoàn tất & Ghi Sổ
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
