/**
 * Arabic counted nouns: 1 يوم واحد, 2 يومان, 3–10 أيام, 11+ يومًا.
 * Forms: [one, two, few (3–10), many (11+)]. Digits stay Western (app convention).
 */
export function countLabel(n: number, forms: [string, string, string, string]): string {
  const [one, two, few, many] = forms;
  if (n === 1) return one;
  if (n === 2) return two;
  const mod = n % 100;
  if (mod >= 3 && mod <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

export const DAYS: [string, string, string, string] = ["يوم واحد", "يومان", "أيام", "يومًا"];
export const PAGES: [string, string, string, string] = ["صفحة واحدة", "صفحتان", "صفحات", "صفحة"];
export const TIMES: [string, string, string, string] = ["مرة واحدة", "مرتين", "مرات", "مرة"];
