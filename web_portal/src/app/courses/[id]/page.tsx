"use client";
import { useEffect, useRef, useState } from "react";
import { db, auth } from "@/shared/firebase/client";
import { getCourse, watchTeacherCourses } from "@/features/courses/data/courses";
import { teacherRating, uniqueStudents } from "@/features/teachers/domain/teacherSummary";
import { getTeacher } from "@/features/teachers/data/teachers";
import { isEnrolled as isEnrolledIn } from "@/features/payments/domain/enrolment";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/shared/ui/Navbar";
import { motion } from "framer-motion";
import {
  Award, BadgeCheck, BookOpen, CalendarDays, CalendarCheck, CheckCircle2, ChevronLeft, ChevronRight, Clock,
  Layout, Loader2, Lock, MessageCircle, PenTool, Pencil, Ruler, Book, Laptop, Droplets, Sparkles, Star, Users, Video, PlayCircle, ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { formatImageUrl } from "@/shared/utils/utils";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { requestWhopCheckout } from "@/features/payments/application/whopCheckout";
import { translateText } from "@/shared/i18n/translateText";
import AutoTranslatedText from "@/shared/i18n/AutoTranslatedText";
import { FEE_MULTIPLIER, calculateWebPrice, formatPrice } from "@/features/payments/domain/pricing";
import MobileBuyBar from "@/features/courses/ui/MobileBuyBar";
import { classStarts } from "@/features/courses/domain/courseSchedule";
import TeacherAvatar from "@/features/teachers/ui/TeacherAvatar";
import { countText } from "@/shared/i18n/plural";

// --- ICON REGISTRY MATCHING APP ---
const ICON_REGISTRY: Record<string, any> = {
  pen: Pencil,
  brush: Sparkles,
  paper: Layout,
  ink: Droplets,
  ruler: Ruler,
  book: Book,
  laptop: Laptop,
  generic: Star,
  architecture: Layout,
  build: PenTool,
};

/** A plain page section: a title and its content. */
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="pt-10 border-t border-white/[0.07]">
      <h2 className="mb-5 flex items-center gap-3 text-xl md:text-2xl font-bold text-white">
        <span className="h-6 w-1 rounded-full bg-primary" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function CourseDetailsPage() {
  const { id } = useParams();
  const [course, setCourse] = useState<any>(null);
  const [teacher, setTeacher] = useState<any>(null);
  const [teacherCourses, setTeacherCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [title, setTitle] = useState("Untitled Course");
  const [desc, setDesc] = useState("No description available.");
  const router = useRouter();
  const { t, locale } = useTranslation();

  // Phones: the floating Buy bar hides while the full price card is on screen.
  const payCardRef = useRef<HTMLDivElement>(null);
  const [payCardOnScreen, setPayCardOnScreen] = useState(false);
  useEffect(() => {
    const el = payCardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setPayCardOnScreen(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [loading, course]);

  // Handle Translations explicitly like CourseCard
  useEffect(() => {
    if (!course) return;
    const rawTitle = course.courseName || course.courseTitle || "Untitled Course";
    const rawDesc = course.courseDescription || course.description || "No description available.";
    
    setTitle(rawTitle);
    setDesc(rawDesc);

    if (locale !== "ar") {
      if (rawTitle) translateText(rawTitle, locale, "ar").then(setTitle);
      if (rawDesc) translateText(rawDesc, locale, "ar").then(setDesc);
    }
  }, [course, locale]);

  useEffect(() => {
    if (!id) return;
    // THE LEAK: the live count listener used to be started inside the async function,
    // so its stop function never reached React and it ran forever. Now it is stopped.
    let stopCount: (() => void) | undefined;
    let cancelled = false;

    const fetchCourse = async () => {
      try {
        const data = await getCourse(db, id as string);
        if (data && !cancelled) {
          setCourse(data);
          if (isEnrolledIn(data, auth.currentUser?.uid)) setIsEnrolled(true);

          if (data.teacherId) {
            const teacherData = await getTeacher(db, data.teacherId);
            if (teacherData && !cancelled) setTeacher(teacherData);
            if (!cancelled) stopCount = watchTeacherCourses(db, data.teacherId, setTeacherCourses);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchCourse();
    return () => {
      cancelled = true;
      stopCount?.();
    };
  }, [id]);



  const handleBuyNow = async () => {
    const user = auth.currentUser;
    if (!user) {
      // New visitors sign up first and land straight on the payment.
      router.push(`/register?redirect=${encodeURIComponent(`/courses/${id}/checkout`)}`);
      return;
    }

    setJoining(true);
    setError(null);

    // The server checks the course and opens a Whop checkout (features/payments).
    const result = await requestWhopCheckout({ courseId: id as string, userId: user.uid });
    if (result.kind === "redirect") {
      window.location.href = result.url;
      return;
    }
    if (result.kind === "error") console.error("Whop Checkout Error:", result.message);
    setError(result.kind === "blocked" ? t(result.messageKey) : result.message);
    setJoining(false);
  };


  const mapLevel = (level: string) => {
    const l = level?.toLowerCase() || "";
    if (l.includes("begin")) return "categories.beginner";
    if (l.includes("inter")) return "categories.intermediate";
    if (l.includes("advanc")) return "categories.advanced";
    return l ? "categories." + l : "categories.all";
  };

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <Loader2 className="w-12 h-12 text-primary animate-spin" />
    </div>
  );

  if (!course) return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-6">
      <p className="text-white/40">{t("course.not_found")}</p>
      <Link href="/courses" className="btn-gold">{t("course.back")}</Link>
    </div>
  );

  const lessons = course.curriculumSteps || course.lessons || course.sections || [];
  const tools = course.requiredTools || [];
  // The teacher's real numbers (features/teachers/domain/teacherSummary): students, not followers; no reviews, no rating.
  const rating = teacherRating(teacher);
  const teacherStudents = uniqueStudents(teacherCourses);

  let isEnded = false;
  if (course.endDate) {
    const end = course.endDate.toDate ? course.endDate.toDate() : new Date(course.endDate);
    const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (today > endDay) {
      isEnded = true;
    }
  }

  const enrolledCount = course.enrolledStudents?.length || 0;
  const isFull = course.maxStudents > 0 && enrolledCount >= course.maxStudents;

  // ── What the page shows (display only; the buy flow above is unchanged) ──
  const loc = locale === "ar" ? "ar-EG" : locale === "tr" ? "tr-TR" : "en-US";
  const starts = classStarts(course);
  const firstClass = starts.length ? new Date(starts[0]) : null;
  const lastClass = starts.length ? new Date(starts[starts.length - 1]) : null;
  const weekdays = Array.from(new Set(starts.slice(0, 14).map((x) => new Date(x).getDay())))
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((d) => new Date(2024, 0, 7 + d).toLocaleDateString(loc, { weekday: "long" }))
    .join(locale === "ar" ? " و" : ", ");
  const clock = (v: any) => {
    const d = v?.toDate ? v.toDate() : v ? new Date(v) : null;
    return d && !isNaN(d.getTime()) ? d.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" }) : "";
  };
  const from = clock(course.startTime ?? course.selectedTime);
  const to = clock(course.endTime);
  const longDate = (d: Date | null) => (d ? d.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "—");
  const facts = [
    { icon: CalendarDays, label: t("course.facts.starts"), value: longDate(firstClass) },
    { icon: CalendarCheck, label: t("course.facts.ends"), value: longDate(lastClass) },
    { icon: Layout, label: t("course.facts.days"), value: weekdays || "—" },
    { icon: Clock, label: t("course.facts.time"), value: to ? `${from} – ${to}` : from || "—" },
    { icon: BookOpen, label: t("course.facts.classes"), value: starts.length ? countText(t, "course.classes", starts.length, locale) : "—" },
  ];
  const price = `$${formatPrice(calculateWebPrice(Number(course.price || 0)))}`;
  const oldPrice = `$${formatPrice(Number(course.price || 0) * FEE_MULTIPLIER)}`;
  const seatsLeft = course.maxStudents > 0 ? Math.max(0, course.maxStudents - enrolledCount) : null;
  const teacherName = teacher?.name || course.teacherName || "";
  const teacherPhoto = teacher?.photoUrl || course.teacherProfilePic || "";
  const levelKey = mapLevel(course.selectedCategory);
  const Back = locale === "ar" ? ChevronRight : ChevronLeft;
  // "Starts today / tomorrow / in N days", counted in calendar days in the visitor's time zone.
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysToStart = firstClass && firstClass.getTime() > Date.now() ? Math.round((midnight(firstClass) - midnight(new Date())) / 86_400_000) : null;
  const startChip =
    daysToStart === null ? "" : daysToStart <= 0 ? t("course.starts_today") : daysToStart === 1 ? t("course.starts_tomorrow") : countText(t, "course.starts_in_days", daysToStart, locale);
  const included = [
    { icon: Video, text: t("course.inc.live") },
    { icon: PlayCircle, text: t("course.inc.recordings") },
    { icon: MessageCircle, text: t("course.inc.chat") },
    { icon: Award, text: t("course.inc.certificate") },
  ];

  const priceCard = (
    <div className="rounded-[28px] bg-[#171717] ring-1 ring-white/[0.08] p-5 md:p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)]">
      {isEnrolled ? (
        <div className="flex items-center gap-3 mb-5">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </span>
          <div>
            <p className="font-bold text-white">{t("course.you_are_enrolled")}</p>
            <p className="text-xs text-white/50">{t("course.enrolled_hint")}</p>
          </div>
        </div>
      ) : (
        <div className="mb-5">
          <div className="flex items-baseline gap-3" dir="ltr">
            <span className="text-4xl font-black text-white">{price}</span>
            <span className="text-lg text-white/35 line-through">{oldPrice}</span>
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-bold text-primary">−50%</span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-primary">
            <Sparkles className="h-4 w-4" />
            {t("checkout.grant")}
          </p>
          {seatsLeft !== null && (
            <div className="mt-4">
              {enrolledCount > 0 && <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.round((enrolledCount / course.maxStudents) * 100))}%` }} />
              </div>}
              <p className={`text-xs ${seatsLeft <= 4 ? "font-bold text-red-400" : "text-white/45"}`}>
                {seatsLeft === 0 ? t("course.sold_out") : seatsLeft <= 4 ? t("course.seats_left").replace("{n}", String(seatsLeft)) : countText(t, "course.seats_open", seatsLeft, locale)}
              </p>
            </div>
          )}
        </div>
      )}

      {startChip && !isEnrolled && (
        <p className="mb-4 flex items-center gap-2 rounded-2xl bg-white/[0.04] px-3.5 py-3 text-sm text-white/80">
          <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
          <span>
            <span className="font-bold text-white">{startChip}</span>
            {from && <span className="text-white/50"> · {from}</span>}
          </span>
        </p>
      )}

      {/* The actions (same as before) */}
      <div className="flex flex-col gap-3">
        {isEnrolled ? (
          <>
            {!isEnded && (course.calligroMeetLink || course.googleMeetLink) && (
              <Link href={`/courses/${id}/classroom`} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 font-bold text-black hover:brightness-110 transition">
                <Video className="h-5 w-5" />
                {t("course.join_live")}
              </Link>
            )}
            {isEnded && (
              <Link href={`/courses/${id}/certificate`} className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 font-bold text-black hover:brightness-110 transition">
                <Award className="h-5 w-5" />
                {t("course.download_certificate")}
              </Link>
            )}
          </>
        ) : isFull ? (
          <button disabled className="flex w-full items-center justify-center gap-2 rounded-full bg-white/[0.06] py-3.5 font-bold text-white/40 cursor-not-allowed">
            <Lock className="h-5 w-5" />
            {t("course.sold_out")}
          </button>
        ) : (
          <button
            onClick={handleBuyNow}
            disabled={joining}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-primary py-4 text-base font-bold text-black shadow-[0_16px_40px_-16px_rgba(232,196,104,0.7)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60"
          >
            {joining ? <Loader2 className="h-5 w-5 animate-spin" /> : t("course.enroll")}
          </button>
        )}
        {error && <p className="rounded-xl bg-red-500/10 px-3 py-2 text-center text-xs font-bold text-red-400 ring-1 ring-red-500/20">{error}</p>}
      </div>

      {!isEnrolled && (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-white/40">
          <ShieldCheck className="h-3.5 w-3.5" />
          {t("course.secure_payment")}
        </p>
      )}

      <div className="mt-5 border-t border-white/[0.07] pt-5">
        <p className="mb-3 text-xs font-bold text-white/50">{t("course.inc.title")}</p>
        <ul className="space-y-2.5">
          {included.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2.5 text-sm text-white/75">
              <Icon className="h-4 w-4 shrink-0 text-primary" />
              {text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );

  return (
    <main className="min-h-screen pb-40 pt-24 md:pt-32 text-[#FDFBF7]">
      <Navbar />

      <div className="mx-auto max-w-6xl xl:max-w-7xl px-5 md:px-8">
        <Link href="/courses" className="mb-5 inline-flex items-center gap-1 text-sm text-white/50 hover:text-white transition-colors">
          <Back className="h-4 w-4" />
          {t("portal.title")}
        </Link>

        <div className="grid grid-cols-1 gap-8 xl:grid-cols-[minmax(0,1fr)_370px] xl:gap-12 items-start">
          {/* ── Main ── */}
          <div className="min-w-0">
            {/* Picture */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="relative aspect-video overflow-hidden rounded-[24px] md:rounded-[28px] bg-[#111] ring-1 ring-white/[0.06]"
            >
              {course.courseBanner && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={formatImageUrl(course.courseBanner)} alt={title} className="h-full w-full object-cover" />
              )}
            </motion.div>

            {/* Title + teacher */}
            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-white/[0.06] px-3 py-1.5 text-white/75 ring-1 ring-white/[0.08]">{t(levelKey)}</span>
              {startChip && !isEnrolled && <span className="rounded-full bg-primary/15 px-3 py-1.5 text-primary ring-1 ring-primary/25">{startChip}</span>}
            </div>
            <h1 className="mt-3 text-[28px] md:text-4xl font-black leading-tight text-white">{title}</h1>
            {teacherName && (
              <Link href={`/teachers/${course.teacherId}`} className="mt-4 inline-flex flex-wrap items-center gap-x-3 gap-y-1 group/t">
                <TeacherAvatar name={teacherName} photoUrl={teacherPhoto} className="h-10 w-10 rounded-full text-sm" />
                <span className="font-semibold text-white group-hover/t:text-primary transition-colors" dir="auto">{teacherName}</span>
                {rating && (
                  <span className="inline-flex items-center gap-1 text-sm">
                    <Star className="h-4 w-4 fill-primary text-primary" />
                    <span className="font-bold text-white">{rating.average.toFixed(1)}</span>
                    <span className="text-white/45">({countText(t, "teachers.reviews", rating.count, locale)})</span>
                  </span>
                )}
              </Link>
            )}

            {/* Key facts */}
            <div className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] bg-white/[0.07] ring-1 ring-white/[0.07] md:grid-cols-3">
              {facts.map(({ icon: Icon, label, value }, i) => (
                <div key={label} className={`bg-[#161616] p-4 ${i === facts.length - 1 && facts.length % 2 === 1 ? "col-span-2" : ""}`}>
                  <p className="flex items-center gap-1.5 text-[11px] text-white/45">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                    {label}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold leading-snug text-white">{value}</p>
                </div>
              ))}
            </div>

            {/* Price card: here on phones and tablets, beside the content on wide screens (where the floating bar is hidden) */}
            <div ref={payCardRef} className="mt-8 xl:hidden">{priceCard}</div>

            <div className="mt-10 space-y-10">
              {/* About */}
              <Section title={t("course.about")}>
                <p className="whitespace-pre-wrap text-[15px] md:text-base leading-8 text-white/70">{desc}</p>
              </Section>

              {/* What you will learn */}
              <Section title={t("course.curriculum")}>
                {lessons.length > 0 ? (
                  <ol className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {lessons.map((lesson: any, i: number) => (
                      <li key={i} className="flex items-center gap-3.5 rounded-2xl bg-[#161616] px-4 py-3.5 ring-1 ring-white/[0.06]">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary tabular-nums">
                          {i + 1}
                        </span>
                        <span className="text-[15px] text-white/85">
                          <AutoTranslatedText text={lesson.title || String(lesson)} />
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-white/45">{t("course.curriculum_coming")}</p>
                )}
              </Section>

              {/* Tools */}
              <Section title={t("course.tools")}>
                {tools.length > 0 ? (
                  <div className="flex flex-wrap gap-2.5">
                    {tools.map((tool: any, i: number) => {
                      const ToolIcon = ICON_REGISTRY[tool.icon] || PenTool;
                      return (
                        <span key={i} className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-4 py-2.5 text-sm text-white/85 ring-1 ring-white/[0.08]">
                          <ToolIcon className="h-4 w-4 text-primary" />
                          <AutoTranslatedText text={tool.name} />
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-white/45">{t("course.no_tools")}</p>
                )}
              </Section>

              {/* The teacher */}
              {teacherName && (
                <Section title={t("course.your_teacher")}>
                  <div className="rounded-[24px] bg-[#171717] p-5 md:p-6 ring-1 ring-white/[0.07]">
                    <div className="flex items-center gap-4">
                      <TeacherAvatar name={teacherName} photoUrl={teacherPhoto} className="h-16 w-16 rounded-2xl text-xl" />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-lg font-bold text-white">
                          <span className="truncate" dir="auto">{teacherName}</span>
                          <BadgeCheck className="h-5 w-5 shrink-0 text-primary" aria-label={t("teachers.approved")} />
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/55">
                          {rating && (
                            <span className="inline-flex items-center gap-1">
                              <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                              <span className="font-semibold text-white">{rating.average.toFixed(1)}</span>
                              <span>({rating.count})</span>
                            </span>
                          )}
                          {teacherStudents > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Users className="h-3.5 w-3.5" />
                              {countText(t, "teachers.students_n", teacherStudents, locale)}
                            </span>
                          )}
                          {teacherCourses.length > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5" />
                              {countText(t, "teachers.courses_n", teacherCourses.length, locale)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    {teacher?.bio && (
                      <div className="mt-4 whitespace-pre-line text-sm leading-7 text-white/60 line-clamp-4">
                        {locale === "ar" ? teacher.bio : <AutoTranslatedText text={teacher.bio} />}
                      </div>
                    )}
                    <Link href={`/teachers/${course.teacherId}`} className="mt-4 inline-block text-sm font-semibold text-primary hover:underline">
                      {t("teachers.view_profile")}
                    </Link>
                  </div>
                </Section>
              )}
            </div>
          </div>

          {/* ── Price card beside the content (wide screens) ── */}
          <aside className="hidden xl:block xl:sticky xl:top-28">{priceCard}</aside>
        </div>
      </div>

      <MobileBuyBar
        visible={!isEnrolled && !isFull && !payCardOnScreen}
        price={price}
        oldPrice={oldPrice}
        grantLabel={t("checkout.grant")}
        buyLabel={t("course.enroll")}
        seatsLeftLabel={seatsLeft !== null && seatsLeft <= 4 ? t("course.seats_left").replace("{n}", String(seatsLeft)) : undefined}
        busy={joining}
        onBuy={handleBuyNow}
      />
    </main>
  );
}
