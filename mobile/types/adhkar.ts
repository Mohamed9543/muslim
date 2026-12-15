export interface DhikrCategory {
  id: string;
  name: string; // e.g. "أذكار الصباح"
  icon?: string;
}

export interface Dhikr {
  id: string;
  categoryId: string;
  text: string; // fetched from backend, never hardcoded
  repeatCount: number;
  virtue?: string; // fadl / benefit text, from backend
  source?: string;
}

export interface DuaCategory {
  id: string;
  name: string;
}

export interface Dua {
  id: string;
  categoryId: string;
  title?: string;
  text: string; // fetched from backend, never hardcoded
  source?: string;
}

export interface TasbeehSession {
  count: number;
  target: number;
  dhikrId?: string;
  updatedAt: string;
}
