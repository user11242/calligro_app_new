import { classStarts } from "@/features/courses/domain/courseSchedule";

/** The short facts a course card shows, in the visitor's own calendar (same rule as the course page). */
export function courseFacts(course: Record<string, any>, locale: string) {
  const loc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
  const starts = classStarts(course);
  const first = starts.length ? new Date(starts[0]) : null;
  const days = Array.from(new Set(starts.slice(0, 14).map((t) => new Date(t).getDay())))
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((d) => new Date(2024, 0, 7 + d).toLocaleDateString(loc, { weekday: "short" }));
  return {
    loc,
    first,
    days: days.join(locale === "ar" ? "، " : ", "),
    classes: starts.length,
    time: first ? first.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" }) : "",
  };
}
