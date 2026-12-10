/**
 * What the site shows from the students' reviews (reviews/{courseId_uid}, written by the app
 * after a course ends; see firestore.rules). Real reviews only, never edited.
 *
 * - The score counts every public review, low ones included.
 * - The cards show the reviews that have something to read, newest first.
 * - A student is shown by first name only.
 */
import { toDate } from "@/features/courses/domain/coursePolicy";

type Doc = Record<string, any>;

export type PublicReview = {
  id: string;
  rating: number;
  text: string;
  firstName: string;
  courseName: string;
  teacherId: string;
  at: Date | null;
};

/** Shorter than this says nothing a visitor can use ("ممتاز", "ما شاء الله"). */
export const MIN_REVIEW_TEXT = 20;

/** Names the app fills in when a student has none: shown as no name. */
const PLACEHOLDER_NAMES = new Set(["student", "user", "طالب", "مستخدم"]);

export function firstName(name: unknown): string {
  const first = String(name ?? "").trim().split(/\s+/)[0] ?? "";
  if (PLACEHOLDER_NAMES.has(first.toLowerCase())) return "";
  return first.charAt(0).toLocaleUpperCase() + first.slice(1);
}

/** A review the site may show, or null (hidden by an admin, or not a real 1–5 rating). */
export function toPublicReview(id: string, d: Doc): PublicReview | null {
  const rating = Number(d.rating);
  if (d.isPublic === false || !Number.isInteger(rating) || rating < 1 || rating > 5) return null;
  return {
    id,
    rating,
    text: String(d.reviewText ?? "").trim(),
    firstName: firstName(d.studentName),
    courseName: String(d.courseName ?? "").trim(),
    teacherId: String(d.teacherId ?? ""),
    at: toDate(d.timestamp),
  };
}

/** The average (one decimal) and how many reviews it is from; null with no reviews. */
export function reviewScore(reviews: PublicReview[]): { average: number; count: number } | null {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((s, r) => s + r.rating, 0);
  return { average: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}

/** The reviews worth reading, newest first. */
export function readableReviews(reviews: PublicReview[], max = 9): PublicReview[] {
  return reviews
    .filter((r) => r.text.length >= MIN_REVIEW_TEXT)
    .sort((a, b) => (b.at?.getTime() ?? 0) - (a.at?.getTime() ?? 0))
    .slice(0, max);
}
