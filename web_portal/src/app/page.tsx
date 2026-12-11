"use client";
import { useEffect, useMemo, useState } from "react";
import Navbar from "@/shared/ui/Navbar";
import Footer from "@/shared/ui/Footer";
import { motion } from "framer-motion";
import { db } from "@/shared/firebase/client";
import { getCatalog } from "@/features/courses/data/courses";
import { homeCourses } from "@/features/courses/domain/coursePolicy";
import CourseCard from "@/features/courses/ui/CourseCard";
import { isListedTeacher } from "@/features/teachers/domain/listedTeachers";
import { getTeacherDirectory } from "@/features/teachers/data/teachers";
import { uniqueStudents, type TeacherSummary } from "@/features/teachers/domain/teacherSummary";
import TeacherCard from "@/features/teachers/ui/TeacherCard";
import { watchReviews } from "@/features/reviews/data/reviews";
import { reviewScore, type PublicReview } from "@/features/reviews/domain/reviews";
import HomeHero from "@/features/home/ui/HomeHero";
import TrustBand from "@/features/home/ui/TrustBand";
import SectionHeader from "@/features/home/ui/SectionHeader";
import HowItWorks from "@/features/home/ui/HowItWorks";
import ReviewsSection from "@/features/home/ui/ReviewsSection";
import IncludedSection from "@/features/home/ui/IncludedSection";
import FaqSection from "@/features/home/ui/FaqSection";
import FinalCta from "@/features/home/ui/FinalCta";
import { SURFACE } from "@/features/home/ui/surface";
import { useTranslation } from "@/shared/i18n/useTranslation";

/** Fades a section in the first time it scrolls into view. */
function Reveal({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * The home page, top to bottom: the offer, real numbers, the next courses, the teachers,
 * what every course includes, how it works, the students' reviews, questions, and a last call. Every number comes from the database; nothing is made up.
 */
export default function Home() {
  const { t, locale } = useTranslation();
  const isRTL = locale === "ar";
  const [catalog, setCatalog] = useState<any[] | null>(null);
  const [directory, setDirectory] = useState<TeacherSummary[] | null>(null);
  const [reviews, setReviews] = useState<PublicReview[]>([]);

  useEffect(() => {
    getCatalog(db).then(setCatalog).catch(() => setCatalog([]));
    getTeacherDirectory(db).then(setDirectory).catch(() => setDirectory([]));
    return watchReviews(db, setReviews);
  }, []);

  const listedReviews = useMemo(() => reviews.filter((r) => isListedTeacher(r.teacherId)), [reviews]);
  const upcoming = useMemo(() => (catalog ? homeCourses(catalog, isListedTeacher, 3) : []), [catalog]);
  const ratings = useMemo(() => Object.fromEntries((directory ?? []).map((x) => [x.uid, x.rating ?? undefined])), [directory]);
  const featured = useMemo(() => [...(directory ?? [])].sort((a, b) => b.students - a.students).slice(0, 4), [directory]);
  const students = useMemo(() => (catalog ? uniqueStudents(catalog.filter((c) => isListedTeacher(c.teacherId))) : 0), [catalog]);

  return (
    <main className="min-h-screen bg-transparent text-[#FDFBF7]">
      <Navbar />
      <HomeHero />

      <TrustBand score={reviewScore(listedReviews)} teachers={directory?.length ?? 0} students={students} />

      {/* The next courses (the same cards as the catalog) */}
      <section className="px-5 md:px-8 pt-20 md:pt-28">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            eyebrow={t("home.eyebrow.upcoming")}
            title={t("home.upcoming.title")}
            desc={t("home.upcoming.desc")}
            link={{ href: "/courses", label: t("home.courses.view_all") }}
            isRTL={isRTL}
          />
          {catalog === null ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className={`h-[420px] animate-pulse rounded-[24px] ${SURFACE}`} />
              ))}
            </div>
          ) : upcoming.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
              {upcoming.map((course) => (
                <CourseCard key={course.id} course={course} teacherRating={ratings[course.teacherId]} surface={SURFACE} />
              ))}
            </div>
          ) : (
            <p className={`rounded-[24px] p-8 text-center text-white/55 ${SURFACE}`}>{t("portal.no_courses_now")}</p>
          )}
        </div>
      </section>

      {featured.length > 0 && (
        <Reveal>
          <section className="px-5 md:px-8 pt-20 md:pt-28">
            <div className="mx-auto max-w-6xl">
              <SectionHeader
                eyebrow={t("home.eyebrow.teachers")}
                title={t("home.teachers.title")}
                desc={t("home.teachers.desc")}
                link={{ href: "/teachers", label: t("home.teachers.view_all") }}
                isRTL={isRTL}
              />
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
                {featured.map((teacher) => (
                  <TeacherCard key={teacher.uid} teacher={teacher} surface={SURFACE} />
                ))}
              </div>
            </div>
          </section>
        </Reveal>
      )}

      <Reveal>
        <IncludedSection />
      </Reveal>

      <Reveal>
        <HowItWorks />
      </Reveal>

      <Reveal>
        <ReviewsSection reviews={listedReviews} teachers={directory ?? []} />
      </Reveal>

      <Reveal>
        <FaqSection />
      </Reveal>

      <Reveal>
        <FinalCta />
      </Reveal>

      <Footer />
    </main>
  );
}
