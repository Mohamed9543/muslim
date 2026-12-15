declare module "hijri-date/lib/safe" {
  export class HijriDate {
    constructor(year?: number, month?: number, date?: number);
    getFullYear(): number;
    getMonth(): number; // 1-indexed
    getMonthIndex(): number; // 0-indexed
    getDate(): number;
    getDay(): number;
    toGregorian(): Date;
  }

  export function toHijri(date: Date): HijriDate;
}
