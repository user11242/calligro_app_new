"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { db, auth } from "@/shared/firebase/client";
import { watchTeacherCourses } from "@/features/courses/data/courses";
import { getTeacher } from "@/features/teachers/data/teachers";
import { isVisibleInCatalog } from "@/features/courses/domain/coursePolicy";
import { onAuthStateChanged, User } from "firebase/auth";
import Navbar from "@/shared/ui/Navbar";
import CourseCard from "@/features/courses/ui/CourseCard";
import { Loader2, ArrowLeft, BadgeCheck, BookOpen, Languages, Users } from "lucide-react";
import Link from "next/link";
import { summarizeTeacher } from "@/features/teachers/domain/teacherSummary";
import TeacherAvatar from "@/features/teachers/ui/TeacherAvatar";
import StarRating from "@/features/teachers/ui/StarRating";
import { languageNames } from "@/shared/i18n/plural";
import AutoTranslatedText from "@/shared/i18n/AutoTranslatedText";
import { useTranslation } from "@/shared/i18n/useTranslation";

export default function TeacherProfilePage() {
  const params = useParams();
  const router = useRouter();
  const teacherId = params.id as string;

  const [teacher, setTeacher] = useState<any>(null);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const { t, locale } = useTranslation();
  const isRTL = locale === "ar";

  // Handle Authentication for Course Filtering logic
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Teacher & Courses
  useEffect(() => {
    if (!teacherId) return;

    // THE LEAK: the courses listener used to be started inside the async function, so
    // its stop function never reached React and it ran forever. Now it is stopped.
    let stopCourses: (() => void) | undefined;
    let cancelled = false;

    const fetchTeacherData = async () => {
      try {
        const teacherData = await getTeacher(db, teacherId);
        if (cancelled) return;
        if (!teacherData) {
          router.push("/teachers"); // Redirect if not found
          return;
        }
        setTeacher(teacherData);

        // This teacher's courses, newest first, live (features/courses).
        stopCourses = watchTeacherCourses(db, teacherId, (courseList) => {
          setCourses(courseList);
          setLoading(false);
        });
      } catch (error) {
        console.error("Error fetching teacher:", error);
        if (!cancelled) setLoading(false);
      }
    };

    fetchTeacherData();
    return () => {
      cancelled = true;
      stopCourses?.();
    };
  }, [teacherId, router]);

  // Started courses are hidden unless you are in them (the shared course rule).
  const filteredCourses = courses.filter((c) => isVisibleInCatalog(c, currentUser?.uid));

  const summary = teacher ? summarizeTeacher({ ...teacher, uid: teacherId }, courses) : null;
  const loc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";

  if (loading) {
    return (
      <main className="min-h-screen bg-transparent pt-32 pb-24">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-40 gap-6">
          <Loader2 className="w-12 h-12 text-[#E8C468] animate-spin" />
          <p className="text-sm font-black uppercase tracking-[0.3em] text-white/20 animate-pulse">
            {t("teachers.syncing") || "Loading Profile..."}
          </p>
        </div>
      </main>
    );
  }

  if (!teacher || !summary) return null;

  const stats = [
    { icon: Users, label: t("teachers.stat.students"), value: String(summary.students) },
    { icon: BookOpen, label: t("teachers.stat.courses"), value: String(summary.courseCount) },
    { icon: Languages, label: t("teachers.stat.languages"), value: summary.languages.length ? languageNames(summary.languages, loc) : "—" },
  ];

  return (
    <main className="min-h-screen bg-transparent pt-28 md:pt-36 pb-24 text-[#FDFBF7]">
      <Navbar />

      <div className="max-w-6xl mx-auto px-5 md:px-6">
        <Link href="/teachers" className="inline-flex items-center gap-2 text-sm font-bold text-white/50 hover:text-white transition-colors mb-6 md:mb-8">
          <ArrowLeft className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
          {t("teachers.back")}
        </Link>

        {/* Who */}
        <section className="relative overflow-hidden rounded-[32px] border border-white/[0.07] bg-gradient-to-br from-[#1d1d1d] via-[#171717] to-[#121212] p-6 md:p-10 mb-10 md:mb-14">
          <div className="pointer-events-none absolute -top-24 -end-24 h-72 w-72 rounded-full bg-primary/10 blur-[100px]" />
          <div className="relative flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10">
            <div className="relative shrink-0">
              <TeacherAvatar name={summary.name} photoUrl={summary.photoUrl} className="w-32 h-32 md:w-44 md:h-44 rounded-[28px] ring-1 ring-white/10" />
              <span title={t("teachers.approved")} className="absolute -bottom-2 -end-2 rounded-full bg-[#171717] p-1">
                <BadgeCheck className="w-7 h-7 text-primary fill-primary/15" />
              </span>
            </div>

            <div className="flex-1 w-full text-center md:text-start">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary mb-3">
                <BadgeCheck className="w-3.5 h-3.5" />
                {t("teachers.approved")}
              </span>
              <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">{summary.name}</h1>
              <div className="mt-3 flex justify-center md:justify-start">
                <StarRating rating={summary.rating} size="lg" />
              </div>

              <dl className="mt-6 grid grid-cols-3 gap-2 md:gap-3 max-w-xl mx-auto md:mx-0">
                {stats.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="rounded-2xl bg-white/[0.03] border border-white/[0.06] px-2 py-3 md:py-4 text-center">
                    <Icon className="w-4 h-4 mx-auto text-primary/70 mb-1.5" />
                    <dd className="text-base md:text-lg font-black text-white truncate" title={value}>{value}</dd>
                    <dt className="text-[10px] md:text-[11px] text-white/40 mt-0.5">{label}</dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {summary.bio && (
            <div className="relative mt-8 pt-8 border-t border-white/[0.06]">
              <h2 className="text-xs font-bold text-white/40 mb-3">{t("teachers.about")}</h2>
              <div className="text-[15px] md:text-base leading-8 text-white/70 whitespace-pre-line">
                {locale === "ar" ? summary.bio : <AutoTranslatedText text={summary.bio} />}
              </div>
            </div>
          )}
        </section>

        {/* Courses open for sign-up (and the visitor's own, if they are in one that started) */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-xl md:text-3xl font-black text-white">{t("teachers.available_courses")}</h2>
            <span className="shrink-0 rounded-full bg-white/[0.05] border border-white/10 px-3 py-1 text-sm font-bold text-white/60">
              {filteredCourses.length}
            </span>
          </div>

          {filteredCourses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} teacherRating={summary.rating} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-white/10 p-10 md:p-14 text-center space-y-4">
              <p className="text-white/50">{t("teachers.no_open")}</p>
              <Link href="/courses" className="inline-block text-sm font-bold text-primary hover:underline">{t("home.courses.view_all")}</Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
