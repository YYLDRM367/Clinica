import type { L } from "@/lib/i18n/config";
import type { ApptStatus, ApptType } from "@/lib/demo/data";

export interface WeekDayInfo {
  key: string; // "mon".."sun"
  label: L;
  dateNum: number;
  iso: string; // midnight boundary, face-value UTC (matches how appt_at is stored/displayed)
  today: boolean;
}

export interface LiveEvent {
  id: string;
  day: string; // "mon".."sun"
  start: string; // "HH:mm"
  durationMin: number;
  patient: string;
  type: ApptType;
  status: ApptStatus;
  provider: string;
}

const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const DAY_LABELS: L[] = [
  { tr: "Pzt", en: "Mon" },
  { tr: "Sal", en: "Tue" },
  { tr: "Çar", en: "Wed" },
  { tr: "Per", en: "Thu" },
  { tr: "Cum", en: "Fri" },
  { tr: "Cmt", en: "Sat" },
  { tr: "Paz", en: "Sun" },
];

function mondayOf(date: Date) {
  const d = new Date(date);
  const dow = d.getDay(); // 0 Sun .. 6 Sat
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diff);
  return d;
}

/** Midnight for a local Y/M/D, stamped as UTC — the same "face value" convention appt_at uses. */
function faceValueUTC(y: number, m: number, d: number) {
  return new Date(Date.UTC(y, m, d)).toISOString();
}

/** Monday–Sunday for the week `weekOffset` weeks from the current one (0 = this week). */
export function getWeekDays(weekOffset: number): WeekDayInfo[] {
  const today = new Date();
  const monday = mondayOf(today);
  monday.setDate(monday.getDate() + weekOffset * 7);

  return DAY_KEYS.map((key, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const isToday =
      d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
    return {
      key,
      label: DAY_LABELS[i],
      dateNum: d.getDate(),
      iso: faceValueUTC(d.getFullYear(), d.getMonth(), d.getDate()),
      today: isToday,
    };
  });
}

/** The Monday-following-Sunday boundary — an exclusive upper bound for a week's query range. */
export function weekEndIso(days: WeekDayInfo[]): string {
  const last = new Date(days[days.length - 1].iso);
  last.setUTCDate(last.getUTCDate() + 1);
  return last.toISOString();
}

export function weekRangeLabel(days: WeekDayInfo[], lang: "tr" | "en"): string {
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", timeZone: "UTC" };
  const locale = lang === "tr" ? "tr-TR" : "en-US";
  const start = new Intl.DateTimeFormat(locale, opts).format(new Date(days[0].iso));
  const end = new Intl.DateTimeFormat(locale, opts).format(new Date(days[days.length - 1].iso));
  return `${start} – ${end}`;
}

/** Which weekday key (mon..sun) a face-value-UTC appt_at ISO string falls on. */
export function dayKeyOf(iso: string): string {
  const dow = new Date(iso).getUTCDay(); // 0 Sun .. 6 Sat
  return DAY_KEYS[dow === 0 ? 6 : dow - 1];
}

/** Today's weekday key, from the viewer's real local clock. */
export function todayKey(): string {
  const dow = new Date().getDay();
  return DAY_KEYS[dow === 0 ? 6 : dow - 1];
}
