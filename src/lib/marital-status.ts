/**
 * Marital status labels and choices. Business rules: platform docs/domain.md,
 * "Marital status".
 *
 * "Góa" has two sources: the status WIDOWED (the late spouse is not in the
 * records), or MARRIED with a late spouse who is recorded. The API sends the
 * second as `widowed: true`; show it with `maritalLabel(status, widowed)`.
 */
export const MARITAL_LABELS: Record<string, string> = {
  SINGLE: 'Độc thân',
  MARRIED: 'Đã kết hôn',
  WIDOWED: 'Góa',
  SEPARATED: 'Ly thân / ly dị',
  RELIGIOUS: 'Tu sĩ',
  PRIEST: 'Linh mục',
};

/** Every value, in the order the forms and filters list them. */
export const MARITAL_STATUSES = ['SINGLE', 'MARRIED', 'WIDOWED', 'SEPARATED', 'RELIGIOUS', 'PRIEST'] as const;

export function maritalLabel(status: string | null | undefined, widowed?: boolean): string {
  if (widowed) return MARITAL_LABELS.WIDOWED;
  if (!status) return '—';
  return MARITAL_LABELS[status] ?? status;
}

/**
 * The choices for a person's own status. A CHILD living with their parents is
 * never MARRIED (a married person gets their own household), but may be
 * widowed or separated.
 */
export function maritalOptions({ allowMarried = true }: { allowMarried?: boolean } = {}) {
  return MARITAL_STATUSES.filter((v) => allowMarried || v !== 'MARRIED').map((value) => ({ value, label: MARITAL_LABELS[value] }));
}

/**
 * The choices for a household (head and spouse together): a household with a
 * spouse is MARRIED; WIDOWED and SEPARATED are for a head on their own.
 */
export function householdMaritalOptions(hasSpouse: boolean) {
  return hasSpouse ? [{ value: 'MARRIED', label: MARITAL_LABELS.MARRIED }] : maritalOptions();
}
