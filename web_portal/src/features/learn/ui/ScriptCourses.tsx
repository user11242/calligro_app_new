"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { db } from "@/shared/firebase/client";
import { getCatalog } from "@/features/courses/data/courses";
import { isVisibleInCatalog, toDate } from "@/features/courses/domain/coursePolicy";
import { isListedTeacher } from "@/features/teachers/domain/listedTeachers";
import CourseCard from "@/features/courses/ui/CourseCard";
import { SURFACE } from "@/features/home/ui/surface";

/**
 * The open courses for one script (matched on calligraphyStyle; "" = courses with none),
 * soonest first, from listed teachers. With none open, points to the full catalog.
 */
export default function ScriptCourses({ styles, scriptName }: { styles: string[]; scriptName: string }) {
  const [catalog, setCatalog] = useState<any[] | null>(null);
  useEffect(() => {
    getCatalog(db).then(setCatalog).catch(() => setCatalog([]));
  }, []);

  const courses = useMemo(() => {
    if (!catalog) return null;
    const wanted = new Set(styles.map((s) => s.toLowerCase()));
    const start = (c: any) => toDate(c.startDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
    return catalog
      .filter((c) => wanted.has(String(c.calligraphyStyle ?? "").trim().toLowerCase()))
      .filter((c) => isListedTeacher(c.teacherId) && isVisibleInCatalog(c, null))
      .sort((a, b) => start(a) - start(b));
  }, [catalog, styles]);

  if (courses === null) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`h-[420px] animate-pulse rounded-[24px] ${SURFACE}`} />
        ))}
      </div>
    );
  }
  if (courses.length === 0) {
    return (
      <div className={`rounded-[24px] p-8 text-center ${SURFACE}`}>
        <p className="text-white/70">لا توجد دورة {scriptName} مفتوحة للتسجيل الآن، وتُفتح دورات جديدة باستمرار.</p>
        <Link href="/courses" className="mt-5 inline-flex rounded-full bg-primary px-7 py-3 text-sm font-bold text-black transition hover:brightness-110">
          تصفّح كل الدورات المتاحة
        </Link>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
      {courses.map((course) => (
        <CourseCard key={course.id} course={course} surface={SURFACE} />
      ))}
    </div>
  );
}
