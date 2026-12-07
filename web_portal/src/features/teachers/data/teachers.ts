import { collection, doc, getDoc, getDocs, onSnapshot, query, where, type Firestore } from "firebase/firestore";
import { getCatalog } from "@/features/courses/data/courses";
import { isListedTeacher } from "../domain/listedTeachers";
import { directoryOrder, summarizeTeacher, type TeacherSummary } from "../domain/teacherSummary";

/** A teacher's public profile with its uid. */
export type TeacherDoc = { uid: string; [field: string]: any };

/** Teacher reads in the browser (profiles are public). */
export async function getTeacher(db: Firestore, teacherId: string): Promise<TeacherDoc | null> {
  if (!teacherId) return null;
  const snap = await getDoc(doc(db, "users", teacherId));
  return snap.exists() ? { uid: snap.id, ...snap.data() } : null;
}

/** Everyone with the teacher role, live. */
export function watchTeachers(db: Firestore, onChange: (teachers: TeacherDoc[]) => void): () => void {
  return onSnapshot(query(collection(db, "users"), where("role", "==", "teacher")), (snap) =>
    onChange(snap.docs.map((d) => ({ uid: d.id, ...d.data() }))),
  );
}

/** Every listed teacher with real numbers (rating, students, open courses), directory order. */
export async function getTeacherDirectory(db: Firestore, now: Date = new Date()): Promise<TeacherSummary[]> {
  const [teachers, courses] = await Promise.all([
    getDocs(query(collection(db, "users"), where("role", "==", "teacher"))),
    getCatalog(db),
  ]);
  return teachers.docs
    .filter((d) => isListedTeacher(d.id))
    .map((d) => summarizeTeacher({ uid: d.id, ...d.data() }, courses, now))
    .sort(directoryOrder);
}

/** A few teachers for the home page: the most students first. */
export async function getFeaturedTeachers(db: Firestore, count = 3): Promise<TeacherSummary[]> {
  return (await getTeacherDirectory(db)).sort((a, b) => b.students - a.students).slice(0, count);
}
