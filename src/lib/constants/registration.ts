/**
 * Answers of the parish registration form (/register), shared by the form and
 * the portal's CRM. Keep the codes in sync with api/src/landing/registration.ts.
 */
export const REGISTRANT_ROLES = {
  PARISH_PRIEST: 'Cha xứ',
  ASSISTANT_PRIEST: 'Cha phó',
  SECRETARY: 'Thư ký / Văn phòng giáo xứ',
  COUNCIL: 'Ban Hành giáo / Hội đồng Mục vụ',
  OTHER: 'Khác',
} as const;

export const PARISHIONER_RANGES = {
  UNDER_500: 'Dưới 500',
  FROM_500_TO_2000: '500 – 2.000',
  FROM_2000_TO_5000: '2.000 – 5.000',
  OVER_5000: 'Trên 5.000',
} as const;

export const CURRENT_TOOLS = {
  PAPER: 'Sổ giấy',
  EXCEL: 'Excel / Word',
  OTHER_SOFTWARE: 'Phần mềm khác',
} as const;

export type RegistrantRole = keyof typeof REGISTRANT_ROLES;
export type ParishionerRange = keyof typeof PARISHIONER_RANGES;
export type CurrentTool = keyof typeof CURRENT_TOOLS;

export const MAX_ZONES = 60;
