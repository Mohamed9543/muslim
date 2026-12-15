export interface HadithCategory {
  id: string;
  name: string;
  description?: string;
  hadithCount?: number;
}

export interface Hadith {
  id: string;
  categoryId?: string;
  text: string; // as returned by backend — rendered as-is
  narrator?: string;
  source?: string; // e.g. "صحيح البخاري" — may be a placeholder
  grade?: string; // e.g. "صحيح" — may be a placeholder
  isSourcePlaceholder?: boolean; // when true, UI must show "المصدر غير متوفر"
  number?: number;
}
