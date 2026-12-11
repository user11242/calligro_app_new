import { unstable_cache } from "next/cache";
import { adminDb } from "@/shared/firebase/admin.server";
import { isListedTeacher } from "@/features/teachers/domain/listedTeachers";
import { isVisibleInCatalog, toDate } from "@/features/courses/domain/coursePolicy";

/** What search engines need about a course: public fields only. */
export type SeoCourse = {
  id: string;
  name: string;
  description: string;
  teacherId: string;
  teacherName: string;
  style: string;
  level: string;
  banner: string;
  updatedAt: Date | null;
  open: boolean;
};
export type SeoTeacher = { uid: string; name: string; bio: string; photoUrl: string };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function toSeoCourse(id: string, d: Record<string, any>): SeoCourse {
  return {
    id,
    name: str(d.courseName) || str(d.courseTitle),
    description: str(d.courseDescription),
    teacherId: str(d.teacherId),
    teacherName: str(d.teacherName),
    style: str(d.calligraphyStyle),
    level: str(d.selectedCategory),
    banner: str(d.courseBanner),
    updatedAt: toDate(d.syncedAt) ?? toDate(d.createdAt),
    open: isVisibleInCatalog(d, null),
  };
}

/** One course, or null if it does not exist or Firestore cannot be reached. */
export const getSeoCourse = unstable_cache(
  async (id: string): Promise<SeoCourse | null> => {
    try {
      const snap = await adminDb.collection("courses").doc(id).get();
      return snap.exists ? toSeoCourse(snap.id, snap.data()!) : null;
    } catch {
      return null;
    }
  },
  ["seo-course"],
  { revalidate: 3600 },
);

/** One listed teacher, or null. */
export const getSeoTeacher = unstable_cache(
  async (uid: string): Promise<SeoTeacher | null> => {
    if (!isListedTeacher(uid)) return null;
    try {
      const snap = await adminDb.collection("users").doc(uid).get();
      const d = snap.data();
      if (!d || d.role !== "teacher") return null;
      return { uid, name: str(d.fullName) || str(d.name), bio: str(d.bio), photoUrl: str(d.photoUrl) };
    } catch {
      return null;
    }
  },
  ["seo-teacher"],
  { revalidate: 3600 },
);

/** Every public course and teacher page for the sitemap (empty if Firestore cannot be reached). */
export const getSeoIndex = unstable_cache(
  async (): Promise<{ courses: SeoCourse[]; teachers: { uid: string; updatedAt: Date | null }[] }> => {
    try {
      const [courses, teachers] = await Promise.all([
        adminDb.collection("courses").get(),
        adminDb.collection("users").where("role", "==", "teacher").get(),
      ]);
      const listedCourses = courses.docs
        .map((d) => toSeoCourse(d.id, d.data()))
        .filter((c) => c.name && isListedTeacher(c.teacherId));
      const teachersWithCourses = new Set(listedCourses.map((c) => c.teacherId));
      return {
        courses: listedCourses,
        teachers: teachers.docs
          .filter((d) => isListedTeacher(d.id) && teachersWithCourses.has(d.id))
          .map((d) => ({ uid: d.id, updatedAt: toDate(d.data().updatedAt) })),
      };
    } catch {
      return { courses: [], teachers: [] };
    }
  },
  ["seo-index"],
  { revalidate: 3600 },
);
