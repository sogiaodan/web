import { formatDate } from '@/lib/utils';

/**
 * How a person or household is shown in search results and pickers, so that
 * people with the same name can be told apart: honorific, saint name, birth
 * date, household and role. One place for every picker.
 */

export interface PersonLike {
  christian_name?: string | null;
  full_name: string;
  nick_name?: string | null;
  gender?: string | null;
  birth_date?: string | null;
  status?: string | null;
  relationship_to_head?: string | null;
  household?: { household_code?: string | null } | null;
}

const ADULT_AGE = 18;

function ageOf(birthDate: string | null | undefined): number | null {
  if (!birthDate) return null;
  const born = new Date(birthDate);
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - born.getFullYear();
  if (now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())) age--;
  return age;
}

/** "Ông" / "Bà" for adults (or when the age is unknown), "Em" for minors, '' without a gender. */
export function honorific(p: Pick<PersonLike, 'gender' | 'birth_date'>): string {
  const age = ageOf(p.birth_date);
  if (age !== null && age < ADULT_AGE) return 'Em';
  if (p.gender === 'MALE') return 'Ông';
  if (p.gender === 'FEMALE') return 'Bà';
  return '';
}

/** "Ông Giuse Nguyễn Văn An (An Lớn)"; the nickname can be left out. */
export function personName(p: PersonLike, { nickName = true }: { nickName?: boolean } = {}): string {
  const name = [honorific(p), p.christian_name, p.full_name].filter(Boolean).join(' ');
  return nickName && p.nick_name ? `${name} (${p.nick_name})` : name;
}

const ROLE: Record<string, [string, string]> = {
  HEAD: ['Chủ hộ', 'Chủ hộ'],
  SPOUSE: ['Chồng', 'Vợ'],
  CHILD: ['Con', 'Con'],
  GRANDCHILD: ['Cháu', 'Cháu'],
  PARENT: ['Cha', 'Mẹ'],
};

/** "Chủ hộ TT-26-018", "Con TT-26-018", "Thuộc hộ TT-26-018", "Chưa thuộc hộ nào", or '' when unknown. */
export function householdRole(p: PersonLike): string {
  const code = p.household?.household_code;
  if (p.household === undefined) return '';
  if (!code) return 'Chưa thuộc hộ nào';
  const role = ROLE[p.relationship_to_head ?? ''];
  const label = role ? role[p.gender === 'FEMALE' ? 1 : 0] : 'Thuộc hộ';
  return `${label} ${code}`;
}

/** "Sinh 12/03/1965 · Chủ hộ TT-26-018 · Đã qua đời". */
export function personDetails(p: PersonLike): string {
  return [
    p.birth_date ? `Sinh ${formatDate(p.birth_date)}` : 'Chưa rõ ngày sinh',
    householdRole(p),
    p.status === 'DECEASED' ? 'Đã qua đời' : '',
  ].filter(Boolean).join(' · ');
}

export interface HouseholdLike {
  household_code: string;
  head?: PersonLike | null;
  spouse?: PersonLike | null;
  zone?: { name?: string | null } | null;
  address?: string | null;
}

const year = (p: PersonLike) => (p.birth_date ? ` (${new Date(p.birth_date).getFullYear()})` : '');

/** "Chủ hộ: Ông Giuse Đỗ Thành Sơn (1965) · Vợ: Bà Maria Lê Thị Hoa (1968) · Giáo khu Phêrô". */
export function householdDetails(h: HouseholdLike): string {
  const parts: string[] = [];
  parts.push(h.head ? `Chủ hộ: ${personName(h.head, { nickName: false })}${year(h.head)}` : 'Chưa có chủ hộ');
  if (h.spouse) parts.push(`${h.spouse.gender === 'FEMALE' ? 'Vợ' : 'Chồng'}: ${personName(h.spouse, { nickName: false })}${year(h.spouse)}`);
  if (h.zone?.name) parts.push(h.zone.name);
  else if (h.address) parts.push(h.address);
  return parts.join(' · ');
}
