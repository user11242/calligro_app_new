/**
 * What the site says about a teacher, from real data only (one copy for the teachers page,
 * the teacher's profile, the home page and the course page).
 *
 * - Rating: totalStars / reviewCount on users/{uid}, which the server keeps from the reviews
 *   (functions/ratings.js); the app shows the same number. No reviews: no rating (never "5.0").
 * - Students: each person once, from the courses' enrolledStudents (+ the old studentsEnrolled
 *   number on courses that have no list). Not followers.
 * - Open courses: the ones still open for sign-up (the catalog rule), soonest first.
 */
import { isVisibleInCatalog, toDate } from "@/features/courses/domain/coursePolicy";

type Doc = Record<string, any>;

export type TeacherRating = { average: number; count: number } | null;

export type TeacherSummary = {
  uid: string;
  name: string;
  photoUrl: string;
  bio: string;
  /** Language codes ("ar", "en", "tr"…) for Intl.DisplayNames. */
  languages: string[];
  rating: TeacherRating;
  students: number;
  courseCount: number;
  /** Open for sign-up now, soonest start first. */
  openCourses: Doc[];
};

const LANGUAGE_CODES: Record<string, string> = {
  arabic: "ar",
  english: "en",
  turkish: "tr",
  french: "fr",
  urdu: "ur",
  persian: "fa",
  german: "de",
  spanish: "es",
  indonesian: "id",
  malay: "ms",
};

export function teacherRating(teacher: Doc | null | undefined): TeacherRating {
  const stars = Number(teacher?.totalStars);
  const count = Number(teacher?.reviewCount);
  if (!Number.isFinite(stars) || !Number.isFinite(count) || count <= 0 || stars <= 0) return null;
  const average = Math.min(5, Math.max(1, stars / count));
  return { average: Math.round(average * 10) / 10, count };
}

export function uniqueStudents(courses: Doc[]): number {
  const people = new Set<string>();
  let older = 0;
  for (const c of courses) {
    if (Array.isArray(c.enrolledStudents)) {
      for (const s of c.enrolledStudents) if (typeof s === "string" && s) people.add(s);
    } else if (Number(c.studentsEnrolled) > 0) {
      older += Number(c.studentsEnrolled);
    }
  }
  return people.size + older;
}

export function teacherLanguages(teacher: Doc | null | undefined): string[] {
  const list = Array.isArray(teacher?.spokenLanguages) ? teacher!.spokenLanguages : [];
  const codes = list
    .map((l: unknown) => LANGUAGE_CODES[String(l).trim().toLowerCase()] ?? (String(l).length === 2 ? String(l).toLowerCase() : null))
    .filter((c: string | null): c is string => !!c);
  return Array.from(new Set(codes));
}

export function openCoursesOf(courses: Doc[], now: Date = new Date()): Doc[] {
  return courses
    .filter((c) => isVisibleInCatalog(c, null, now))
    .sort((a, b) => (toDate(a.startDate)?.getTime() ?? Infinity) - (toDate(b.startDate)?.getTime() ?? Infinity));
}

export function summarizeTeacher(teacher: Doc & { uid: string }, courses: Doc[], now: Date = new Date()): TeacherSummary {
  const mine = courses.filter((c) => c.teacherId === teacher.uid);
  return {
    uid: teacher.uid,
    name: String(teacher.fullName || teacher.name || teacher.displayName || "").trim(),
    photoUrl: typeof teacher.photoUrl === "string" ? teacher.photoUrl : "",
    bio: typeof teacher.bio === "string" ? teacher.bio.trim() : "",
    languages: teacherLanguages(teacher),
    rating: teacherRating(teacher),
    students: uniqueStudents(mine),
    courseCount: mine.length,
    openCourses: openCoursesOf(mine, now),
  };
}

/** The directory order: teachers you can sign up with now first, then the most students. */
export function directoryOrder(a: TeacherSummary, b: TeacherSummary): number {
  const open = Number(b.openCourses.length > 0) - Number(a.openCourses.length > 0);
  return open || b.students - a.students || a.name.localeCompare(b.name);
}

/** Search by name or bio, ignoring case and Arabic letter variants (أ/إ/آ → ا, ة → ه, ى → ي). */
export function matchesTeacher(t: TeacherSummary, term: string): boolean {
  const norm = (s: string) =>
    s.toLowerCase().replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
  const q = norm(term);
  return !q || norm(t.name).includes(q) || norm(t.bio).includes(q);
}
