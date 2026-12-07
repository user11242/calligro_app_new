/**
 * A course's regular classes, for showing "18 classes, Mon & Tue, 4:30 pm" on the course page.
 * Same rule as the server (functions/schedule.js) and the app (course_schedule.dart): every
 * selected weekday between the start and end dates (counted in the course's own time zone),
 * at the start time's time of day. Both share test/fixtures/schedule_cases.json, and so does this.
 * Moved classes do not change how many there are, so they are not needed here.
 */
type Course = Record<string, any>;

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const MAX_DAYS = 800;
const MAX_CLASS = 6 * 60 * MIN;
const DEFAULT_LENGTH = 90 * MIN;
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function ms(v: any): number | null {
  if (v == null) return null;
  if (typeof v.toMillis === "function") return v.toMillis();
  if (typeof v.toDate === "function") return v.toDate().getTime();
  if (v instanceof Date) return v.getTime();
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const t = Date.parse(v);
    return Number.isNaN(t) ? null : t;
  }
  if (typeof v.seconds === "number") return v.seconds * 1000;
  return null;
}

/** The time zone the start date was midnight in (the teacher's), in minutes; null if not a midnight. */
export function offsetFromStartDate(startDate: unknown): number | null {
  const t = ms(startDate);
  if (t == null) return null;
  const d = new Date(t);
  if (d.getUTCSeconds() !== 0 || d.getUTCMilliseconds() !== 0 || d.getUTCMinutes() % 15 !== 0) return null;
  let minutes = (24 * 60 - (d.getUTCHours() * 60 + d.getUTCMinutes())) % (24 * 60);
  if (minutes > 14 * 60) minutes -= 24 * 60;
  return minutes;
}

function offsetOf(course: Course): number {
  if (typeof course.scheduleUtcOffsetMinutes === "number") return course.scheduleUtcOffsetMinutes;
  return offsetFromStartDate(course.scheduleStartDate ?? course.startDate) ?? 0;
}

/** Minutes per class (1.5 hours when the times are missing or odd, like the server). */
export function classLengthMinutes(course: Course): number {
  const off = offsetOf(course) * MIN;
  const a = ms(course.startTime ?? course.selectedTime);
  const b = ms(course.endTime);
  if (a == null || b == null) return DEFAULT_LENGTH / MIN;
  const x = new Date(a + off), y = new Date(b + off);
  let d = (y.getUTCHours() - x.getUTCHours()) * 60 * MIN + (y.getUTCMinutes() - x.getUTCMinutes()) * MIN;
  if (d < 0) d += DAY;
  return (d <= 0 || d > MAX_CLASS ? DEFAULT_LENGTH : d) / MIN;
}

/** Start time (UTC ms) of every regular class, oldest first. */
export function classStarts(course: Course): number[] {
  const off = offsetOf(course) * MIN;
  const startTime = ms(course.startTime ?? course.selectedTime);
  const rangeStart = ms(course.scheduleStartDate) ?? ms(course.startDate);
  const rangeEnd = ms(course.scheduleEndDate) ?? ms(course.endDate);
  const weekdays = new Set(
    (Array.isArray(course.selectedDays) ? course.selectedDays : []).map((n: string) => DAY_NAMES.indexOf(String(n)) + 1).filter((d: number) => d > 0),
  );
  if (startTime == null || rangeStart == null || weekdays.size === 0) return [];

  const t = new Date(startTime + off);
  const timeOfDay = (t.getUTCHours() * 60 + t.getUTCMinutes()) * MIN;
  const dayOf = (local: number) => Math.floor(local / DAY) * DAY;
  const first = dayOf(rangeStart + off);
  const last = rangeEnd == null ? first + MAX_DAYS * DAY : dayOf(rangeEnd + off);
  const out: number[] = [];
  for (let day = first, i = 0; day <= last && i < MAX_DAYS; day += DAY, i++) {
    const weekday = ((new Date(day).getUTCDay() + 6) % 7) + 1; // 1 = Monday
    if (weekdays.has(weekday)) out.push(day + timeOfDay - off);
  }
  return out;
}
