"use client";
import { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { motion } from "framer-motion";
import { BadgeCheck, Loader2, Search, SearchX, X } from "lucide-react";
import { db, auth } from "@/shared/firebase/client";
import { watchCatalog } from "@/features/courses/data/courses";
import { isVisibleInCatalog, matchesCategory, matchesSearch, toDate } from "@/features/courses/domain/coursePolicy";
import { isListedTeacher } from "@/features/teachers/domain/listedTeachers";
import Navbar from "@/shared/ui/Navbar";
import CourseCard from "@/features/courses/ui/CourseCard";
import { watchTeachers } from "@/features/teachers/data/teachers";
import { teacherRating, type TeacherRating } from "@/features/teachers/domain/teacherSummary";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { countText } from "@/shared/i18n/plural";

const PAGE = 9;

function CoursesPageContent() {
  const searchParams = useSearchParams();
  const [courses, setCourses] = useState<any[] | null>(null);
  const [search, setSearch] = useState(searchParams?.get("q") || "");
  const [category, setCategory] = useState("All");
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [shownCount, setShownCount] = useState(PAGE);
  const [ratings, setRatings] = useState<Record<string, TeacherRating>>({});
  const { t, locale } = useTranslation();

  const categories = ["All", ...(currentUser ? ["MyCourses"] : []), "Beginner", "Intermediate", "Advanced"];

  useEffect(() => setShownCount(PAGE), [search, category]);

  useEffect(() => {
    const q = searchParams?.get("q");
    if (q !== null && q !== undefined) setSearch(q);
  }, [searchParams]);

  useEffect(() => onAuthStateChanged(auth, setCurrentUser), []);

  // Every course, live (features/courses).
  useEffect(() => watchCatalog(db, setCourses), []);

  // Each teacher's real rating (totalStars / reviewCount, as the app shows it).
  useEffect(
    () => watchTeachers(db, (list) => setRatings(Object.fromEntries(list.map((x) => [x.uid, teacherRating(x)])))),
    [],
  );

  // The shared course rules (features/courses/domain): started courses hidden unless you are in
  // them; test teachers hidden; search; category. Then: the ones you can still join, soonest
  // start first; your started courses after them.
  const filtered = useMemo(() => {
    const uid = currentUser?.uid;
    const startOf = (c: any) => toDate(c.startDate)?.getTime() ?? Infinity;
    const now = Date.now();
    return (courses ?? [])
      .filter(
        (c) =>
          isVisibleInCatalog(c, uid) &&
          (isListedTeacher(c.teacherId) || c.enrolledStudents?.includes(uid)) &&
          matchesSearch(c, search) &&
          matchesCategory(c, category, uid),
      )
      .sort((a, b) => {
        const sa = startOf(a) <= now, sb = startOf(b) <= now;
        return Number(sa) - Number(sb) || startOf(a) - startOf(b);
      });
  }, [courses, currentUser, search, category]);

  const filtering = search.trim() !== "" || category !== "All";
  return (
    <main className="min-h-screen bg-transparent text-[#FDFBF7] pt-28 md:pt-32 pb-28">
      <Navbar />

      {/* Header */}
      <section className="px-5 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div>
              <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">{t("portal.title")}</h1>
              <p className="mt-2 max-w-xl text-sm md:text-base leading-7 text-white/50">{t("portal.subtitle")}</p>
            </div>
            <Link href="/verify" className="inline-flex items-center gap-1.5 text-xs md:text-sm text-white/45 hover:text-primary transition-colors">
              <BadgeCheck className="h-4 w-4" />
              {t("portal.verify_link")}
            </Link>
          </div>

          {/* Search + levels */}
          <div className="mt-6 md:mt-8 flex flex-col md:flex-row md:items-center gap-3">
            <label className="relative block md:w-80 shrink-0">
              <span className="sr-only">{t("portal.search_placeholder")}</span>
              <Search className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 h-4 w-4 text-white/40" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("portal.search_placeholder")}
                className="w-full rounded-full bg-white/[0.05] ring-1 ring-white/10 py-3 ps-11 pe-11 text-sm text-white placeholder-white/35 outline-none transition-all focus:ring-primary/50 focus:bg-white/[0.08] [&::-webkit-search-cancel-button]:hidden"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label={t("portal.clear_filters")}
                  className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </label>

            <div className="flex gap-2 overflow-x-auto hide-scrollbar -mx-5 px-5 md:mx-0 md:px-0" role="tablist">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategory(cat)}
                    className={`relative shrink-0 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                      active ? "text-black" : "text-white/60 hover:text-white bg-white/[0.04] ring-1 ring-white/[0.07]"
                    }`}
                  >
                    {active && <motion.span layoutId="course-cat" className="absolute inset-0 rounded-full bg-primary" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                    <span className="relative">{t(`categories.${cat.toLowerCase()}`)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-4 mb-5 text-xs text-white/40">{courses ? countText(t, "portal.count", filtered.length, locale) : " "}</p>

          {/* Courses */}
          {courses === null ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-[24px] bg-[#171717] ring-1 ring-white/[0.06] p-2 animate-pulse">
                  <div className="aspect-video rounded-[18px] bg-white/[0.05]" />
                  <div className="space-y-3 p-3">
                    <div className="h-5 w-3/4 rounded bg-white/[0.06]" />
                    <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
                    <div className="h-16 rounded-2xl bg-white/[0.03]" />
                  </div>
                </div>
              ))}
            </div>
          ) : filtered.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {filtered.slice(0, shownCount).map((course, i) => (
                  <motion.div
                    key={course.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, delay: Math.min(i % PAGE, 5) * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <CourseCard course={course} teacherRating={ratings[course.teacherId]} />
                  </motion.div>
                ))}
              </div>
              {filtered.length > shownCount && (
                <div className="mt-10 flex justify-center">
                  <button
                    onClick={() => setShownCount((n) => n + PAGE)}
                    className="rounded-full ring-1 ring-white/15 px-8 py-3 text-sm font-bold text-white hover:bg-white/[0.06] transition-colors"
                  >
                    {t("portal.show_more")}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center py-24 text-center gap-4">
              <SearchX className="h-8 w-8 text-white/25" />
              <p className="max-w-sm text-white/55">{filtering ? t("portal.no_results") : t("portal.no_courses_now")}</p>
              {filtering && (
                <button
                  onClick={() => {
                    setSearch("");
                    setCategory("All");
                  }}
                  className="text-sm font-bold text-primary hover:underline"
                >
                  {t("portal.clear_filters")}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-10 h-10 text-primary animate-spin" /></div>}>
      <CoursesPageContent />
    </Suspense>
  );
}
