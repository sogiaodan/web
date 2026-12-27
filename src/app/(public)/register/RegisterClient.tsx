'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm, useWatch, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';
import { CheckCircle2, Plus, Send, Trash2 } from 'lucide-react';
import { errorId, fieldA11y, FieldError, FieldLabel, focusFirstInvalid, getInputCls } from '@/components/dashboard/shared/FormPrimitives';
import { ApiError, apiFetch } from '@/lib/api-client';
import { CONTACT_INFO } from '@/lib/configs';
import { DIOCESES_DEANERIES_MAP, DIOCESES_LIST } from '@/lib/constants/dioceses';
import {
  CURRENT_TOOLS,
  MAX_ZONES,
  PARISHIONER_RANGES,
  REGISTRANT_ROLES,
  type CurrentTool,
  type ParishionerRange,
  type RegistrantRole,
} from '@/lib/constants/registration';
import { cn } from '@/lib/utils';

const OTHER_DIOCESE = 'Khác / Nước ngoài';

/** Same rule as the API: 8 to 15 digits with the usual separators. */
const isPhone = (v: string) => /^\+?[\d .()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, ''));

const schema = z.object({
  diocese: z.string().min(1, 'Vui lòng chọn giáo phận'),
  deanery: z.string(),
  parish_name: z.string().trim().min(1, 'Vui lòng nhập tên giáo xứ').max(200, 'Tên giáo xứ tối đa 200 ký tự'),
  address: z.string().trim().max(300, 'Địa chỉ tối đa 300 ký tự'),
  parishioner_range: z.string(),
  current_tools: z.array(z.string()),
  pastor_name: z.string().trim().min(1, 'Vui lòng nhập tên cha xứ').max(200, 'Tên cha xứ tối đa 200 ký tự'),
  pastor_phone: z.string().trim().max(30, 'Số điện thoại quá dài').refine((v) => v === '' || isPhone(v), 'Số điện thoại không hợp lệ'),
  full_name: z.string().trim().min(1, 'Vui lòng nhập họ tên người đăng ký').max(200, 'Họ tên tối đa 200 ký tự'),
  registrant_role: z.string().min(1, 'Vui lòng chọn vai trò'),
  phone: z.string().trim().min(1, 'Vui lòng nhập số điện thoại').max(30, 'Số điện thoại quá dài').refine((v) => v === '' || isPhone(v), 'Số điện thoại không hợp lệ'),
  email: z.string().trim().min(1, 'Vui lòng nhập email').max(200, 'Email tối đa 200 ký tự').refine((v) => v === '' || z.email().safeParse(v).success, 'Email không hợp lệ'),
  zones: z.array(
    z.object({
      name: z.string().trim().min(1, 'Nhập tên giáo khu hoặc xóa dòng này').max(100, 'Tối đa 100 ký tự'),
      patron_saint: z.string().trim().max(100, 'Tối đa 100 ký tự'),
    }),
  ).max(MAX_ZONES),
  message: z.string().trim().max(2000, 'Ghi chú tối đa 2000 ký tự'),
  consent: z.boolean().refine((v) => v, 'Cần đồng ý để chúng tôi có thể liên hệ'),
});

type FormValues = z.infer<typeof schema>;

const EMPTY: FormValues = {
  diocese: '', deanery: '', parish_name: '', address: '', parishioner_range: '', current_tools: [],
  pastor_name: '', pastor_phone: '', full_name: '', registrant_role: '', phone: '', email: '',
  zones: [], message: '', consent: false,
};

/** On-screen order, for the caret after a failed submit. */
const FIELD_ORDER = [
  'diocese', 'deanery', 'parish_name', 'address', 'pastor_name', 'pastor_phone',
  'full_name', 'registrant_role', 'phone', 'email', 'zones', 'message', 'consent',
] as const satisfies readonly (keyof FormValues)[];

const fid = (name: string) => `reg-${name}`;

function toBody(v: FormValues) {
  return {
    diocese: v.diocese,
    deanery: v.deanery || undefined,
    parish_name: v.parish_name,
    address: v.address || undefined,
    parishioner_range: (v.parishioner_range || undefined) as ParishionerRange | undefined,
    current_tools: v.current_tools as CurrentTool[],
    pastor_name: v.pastor_name,
    pastor_phone: v.pastor_phone || undefined,
    full_name: v.full_name,
    registrant_role: v.registrant_role as RegistrantRole,
    phone: v.phone,
    email: v.email,
    zones: v.zones.map((zone) => ({ name: zone.name, patron_saint: zone.patron_saint || undefined })),
    message: v.message || undefined,
    consent: v.consent,
  };
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-outline px-4 py-8 sm:px-8">
      <h2 className="font-serif text-xl font-bold text-foreground">{title}</h2>
      {hint && <p className="mt-1 max-w-[65ch] text-[15px] leading-relaxed text-on-surface-variant">{hint}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function RegisterClient() {
  const [sentParish, setSentParish] = useState<string | null>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  const { register, control, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY,
    shouldFocusError: false,
  });
  const zones = useFieldArray({ control, name: 'zones' });
  const diocese = useWatch({ control, name: 'diocese' });
  const deaneries = DIOCESES_DEANERIES_MAP[diocese] ?? [];

  useEffect(() => {
    if (!sentParish) return;
    window.scrollTo({ top: 0 });
    doneRef.current?.focus({ preventScroll: true });
  }, [sentParish]);

  const onSubmit = async (values: FormValues) => {
    try {
      await apiFetch('/api/v1/landing/registration', { method: 'POST', body: JSON.stringify(toBody(values)) });
      setSentParish(values.parish_name);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.status === 429
            ? `Đã có quá nhiều lần gửi từ mạng này. Vui lòng thử lại sau một giờ hoặc gọi ${CONTACT_INFO.phone}.`
            : err.message
          : 'Không kết nối được máy chủ. Thông tin vẫn còn trên trang, vui lòng gửi lại.',
      );
    }
  };

  const onInvalid = (errs: FieldErrors<FormValues>) => {
    const zoneErrors = Array.isArray(errs.zones) ? errs.zones : [];
    const badZone = zoneErrors.findIndex(Boolean);
    focusFirstInvalid(
      FIELD_ORDER.filter((name) => errs[name]).map((name) =>
        name === 'zones' && badZone >= 0
          ? fid(`zone-${badZone}-${zoneErrors[badZone]?.name ? 'name' : 'patron'}`)
          : fid(name),
      ),
    );
    toast.error('Còn ô chưa điền đúng. Vui lòng xem các dòng báo đỏ.');
  };

  const text = (name: Exclude<keyof FormValues, 'zones' | 'consent' | 'current_tools'>) => ({
    ...fieldA11y(fid(name), errors[name]?.message),
    ...register(name),
    className: getInputCls(false, !!errors[name]),
  });
  const err = (name: keyof FormValues) => <FieldError id={errorId(fid(name))} message={errors[name]?.message as string | undefined} />;

  if (sentParish) {
    return (
      <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-16 md:py-24">
        <div role="status" className="rounded-md border border-outline bg-surface p-6 sm:p-10">
          <CheckCircle2 aria-hidden="true" className="h-10 w-10 text-success" />
          <h1 ref={doneRef} tabIndex={-1} className="mt-4 font-serif text-[28px] font-bold leading-tight text-foreground outline-none">
            Đã nhận đăng ký của {sentParish}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-foreground/85">
            Chúng tôi sẽ liên hệ qua số điện thoại hoặc email đã đăng ký để xác nhận. Sau đó, tài khoản quản trị của
            giáo xứ được gửi qua email.
          </p>
          <p className="mt-3 text-base leading-relaxed text-foreground/85">
            Cần gấp, xin gọi {CONTACT_INFO.phone} hoặc viết cho {CONTACT_INFO.email}.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex min-h-[48px] items-center justify-center rounded-sm bg-primary px-6 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 md:py-16">
      <h1 className="text-balance font-serif text-[30px] font-bold leading-tight text-foreground md:text-[40px]">
        Đăng ký sử dụng cho giáo xứ
      </h1>
      <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-foreground/85">
        Sổ Giáo Dân dành cho các giáo xứ, không cấp cho cá nhân. Mỗi giáo xứ chỉ cần đăng ký một lần. Ô có dấu{' '}
        <span className="font-bold text-primary">*</span> là bắt buộc.
      </p>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit, onInvalid)}
        className="mt-8 overflow-hidden rounded-md border border-outline bg-surface shadow-sm [&>section:first-child]:border-t-0"
      >
        <Section title="Thông tin giáo xứ">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <FieldLabel htmlFor={fid('diocese')} required>Giáo phận</FieldLabel>
              <select {...text('diocese')} {...register('diocese', { onChange: () => setValue('deanery', '') })}>
                <option value="">Chọn giáo phận</option>
                {[...DIOCESES_LIST, OTHER_DIOCESE].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              {err('diocese')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('deanery')}>Giáo hạt</FieldLabel>
              <select {...text('deanery')} disabled={deaneries.length === 0} className={getInputCls(deaneries.length === 0)}>
                <option value="">{diocese ? 'Chọn giáo hạt (nếu có trong danh sách)' : 'Chọn giáo phận trước'}</option>
                {deaneries.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel htmlFor={fid('parish_name')} required>Tên giáo xứ</FieldLabel>
              <input type="text" placeholder="Vd: Giáo xứ Thánh Gia" {...text('parish_name')} />
              {err('parish_name')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('address')}>Địa chỉ nhà thờ</FieldLabel>
              <input type="text" placeholder="Số nhà, đường, phường/xã, tỉnh/thành" {...text('address')} />
              {err('address')}
            </div>
          </div>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-on-surface-variant">Số giáo dân (ước chừng)</legend>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(PARISHIONER_RANGES).map(([code, label]) => (
                  <Choice key={code} type="radio" value={code} label={label} {...register('parishioner_range')} />
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-on-surface-variant">Hiện đang quản lý bằng</legend>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(CURRENT_TOOLS).map(([code, label]) => (
                  <Choice key={code} type="checkbox" value={code} label={label} {...register('current_tools')} />
                ))}
              </div>
            </fieldset>
          </div>
        </Section>

        <Section title="Thông tin liên hệ">
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <FieldLabel htmlFor={fid('pastor_name')} required>Tên cha xứ</FieldLabel>
              <input type="text" placeholder="Vd: Cha Phêrô Nguyễn Văn A" {...text('pastor_name')} />
              {err('pastor_name')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('pastor_phone')}>Điện thoại cha xứ</FieldLabel>
              <input type="tel" inputMode="tel" placeholder="Không bắt buộc" {...text('pastor_phone')} />
              {err('pastor_phone')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('full_name')} required>Họ tên người đăng ký</FieldLabel>
              <input type="text" autoComplete="name" {...text('full_name')} />
              {err('full_name')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('registrant_role')} required>Vai trò trong giáo xứ</FieldLabel>
              <select {...text('registrant_role')}>
                <option value="">Chọn vai trò</option>
                {Object.entries(REGISTRANT_ROLES).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
              </select>
              {err('registrant_role')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('phone')} required>Điện thoại người đăng ký</FieldLabel>
              <input type="tel" inputMode="tel" autoComplete="tel" placeholder="090…" {...text('phone')} />
              {err('phone')}
            </div>
            <div>
              <FieldLabel htmlFor={fid('email')} required>Email nhận tài khoản</FieldLabel>
              <input type="email" autoComplete="email" placeholder="email@example.com" {...text('email')} />
              {err('email')}
            </div>
          </div>
        </Section>

        <Section
          title="Danh sách giáo khu"
          hint="Giáo khu, giáo họ hoặc khu xóm thuộc giáo xứ. Không bắt buộc: có thể gửi trước và bổ sung sau trong ứng dụng."
        >
          {zones.fields.length > 0 && (
            <ul className="mb-4 space-y-4 md:space-y-3">
              {zones.fields.map((field, i) => {
                const rowErrors = errors.zones?.[i];
                const nameId = fid(`zone-${i}-name`);
                const patronId = fid(`zone-${i}-patron`);
                return (
                  <li key={field.id} className="grid grid-cols-[1fr_44px] items-start gap-x-2 gap-y-2 border-b border-outline pb-4 md:grid-cols-[1fr_1fr_44px] md:border-0 md:pb-0">
                    <div>
                      <input
                        type="text"
                        aria-label={`Tên giáo khu ${i + 1}`}
                        placeholder="Tên giáo khu"
                        {...fieldA11y(nameId, rowErrors?.name?.message)}
                        {...register(`zones.${i}.name`)}
                        className={getInputCls(false, !!rowErrors?.name)}
                      />
                      <FieldError id={errorId(nameId)} message={rowErrors?.name?.message} />
                    </div>
                    <div className="col-start-1 md:col-start-2">
                      <input
                        type="text"
                        aria-label={`Bổn mạng giáo khu ${i + 1}`}
                        placeholder="Thánh bổn mạng (nếu có)"
                        {...fieldA11y(patronId, rowErrors?.patron_saint?.message)}
                        {...register(`zones.${i}.patron_saint`)}
                        className={getInputCls(false, !!rowErrors?.patron_saint)}
                      />
                      <FieldError id={errorId(patronId)} message={rowErrors?.patron_saint?.message} />
                    </div>
                    <button
                      type="button"
                      onClick={() => zones.remove(i)}
                      aria-label={`Xóa giáo khu ${i + 1}`}
                      className="col-start-2 row-start-1 flex h-[46px] w-11 items-center justify-center rounded-sm text-on-surface-variant transition-colors duration-200 hover:bg-error-bg hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:col-start-3"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <button
            type="button"
            id={fid('add-zone')}
            onClick={() => zones.append({ name: '', patron_saint: '' }, { focusName: `zones.${zones.fields.length}.name` })}
            disabled={zones.fields.length >= MAX_ZONES}
            className="flex min-h-[44px] items-center gap-2 rounded-sm border border-outline-variant px-4 text-[15px] font-bold text-primary transition-colors duration-200 hover:bg-hover-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Thêm giáo khu
          </button>
        </Section>

        <Section title="Ghi chú">
          <FieldLabel htmlFor={fid('message')}>Điều giáo xứ muốn hỏi hoặc cần hỗ trợ</FieldLabel>
          <textarea
            rows={4}
            placeholder="Vd: giáo xứ đang có dữ liệu trong Excel, muốn được hướng dẫn cách nhập…"
            {...text('message')}
          />
          {err('message')}

          <label htmlFor={fid('consent')} className="mt-6 flex min-h-[44px] cursor-pointer items-start gap-3 text-[15px] leading-relaxed text-foreground">
            <input type="checkbox" {...fieldA11y(fid('consent'), errors.consent?.message)} {...register('consent')} className="mt-1 h-5 w-5 shrink-0 accent-primary" />
            <span>
              Tôi đăng ký thay mặt giáo xứ và đồng ý để Sổ Giáo Dân lưu và dùng thông tin trên cho việc liên hệ và lập
              tài khoản cho giáo xứ. <span className="font-bold text-primary" aria-hidden="true">*</span>
            </span>
          </label>
          {err('consent')}
          <p className="mt-2 text-[13px] text-on-surface-variant">Xin đừng gửi thông tin của giáo dân trong mẫu này.</p>
        </Section>

        <div className="flex flex-col gap-4 border-t border-outline bg-surface-container-low px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-[15px] text-on-surface-variant">Cần hỏi trước? Gọi {CONTACT_INFO.phone}.</p>
          <button
            type="submit"
            id="register-submit-btn"
            disabled={isSubmitting}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-sm bg-primary px-6 text-[15px] font-bold text-white transition-colors duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <Send aria-hidden="true" className="h-4 w-4" />
            {isSubmitting ? 'Đang gửi…' : 'Gửi đăng ký'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Choice({ label, className, ...input }: { label: string } & React.ComponentProps<'input'>) {
  return (
    <label
      className={cn(
        'flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded border border-outline px-3 text-[15px] text-foreground transition-colors duration-200 hover:border-outline-variant hover:bg-hover-bg has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-primary',
        className,
      )}
    >
      <input {...input} className="h-4 w-4 shrink-0 accent-primary outline-none" />
      {label}
    </label>
  );
}
