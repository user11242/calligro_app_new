"use client";
import { useEffect, useRef, useState, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import Navbar from "@/shared/ui/Navbar";
import {
  Loader2,
  ShieldCheck,
  ArrowLeft,
  LogIn,
  UserPlus,
  AlertCircle,
  Award,
  BadgePercent,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  PlayCircle,
  RotateCcw,
  Users,
  Video,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { requestWhopCheckout } from "@/features/payments/application/whopCheckout";
import { getCourse } from "@/features/courses/data/courses";
import { isEnrolled as isEnrolledIn } from "@/features/payments/domain/enrolment";
import { db as libDb, auth as libAuth } from "@/shared/firebase/client";
import { ENABLE_8_PERCENT_FEE, FEE_RATE, calculateWebPrice, formatPrice } from "@/features/payments/domain/pricing";
import { useCourseInfo } from "@/features/courses/ui/useCourseInfo";
import TeacherAvatar from "@/features/teachers/ui/TeacherAvatar";
import { formatImageUrl } from "@/shared/utils/utils";
import { SURFACE } from "@/features/home/ui/surface";

function CheckoutContent() {
  const { id } = useParams();
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const router = useRouter();
  const { t, locale } = useTranslation();

  // Listen to auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(libAuth, (user) => {
      setCurrentUser(user);
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  // Fetch course details
  useEffect(() => {
    if (!id) return;

    const initCheckout = async () => {
      try {
        const courseData = await getCourse(libDb, id as string);
        if (!courseData) {
          setError("Course not found");
          return;
        }
        setCourse(courseData);

        if (isEnrolledIn(courseData, currentUser?.uid)) {
          setIsEnrolled(true);
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load course details. Please try refreshing.");
      } finally {
        setLoading(false);
      }
    };

    initCheckout();
  }, [id, currentUser]);

  // Whop Dynamic Checkout (Apple Pay, Google Pay, Credit/Debit Cards)
  const handleWhopCheckout = async () => {
    const user = currentUser || libAuth.currentUser;
    if (!user) {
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
    // Refused before payment (full, already enrolled, not open yet): say so plainly.
    setError(result.kind === "blocked" ? t(result.messageKey) : result.message);
    setJoining(false);
  };


  if (loading || authChecking) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-6">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-white/40 font-black uppercase tracking-[0.3em] text-xs">
          {t("checkout.loading")}
        </p>
      </div>
    );
  }

  if (error && !course) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-6 p-6 text-center">
        <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20">
          <ShieldCheck className="w-10 h-10 text-red-500" />
        </div>
        <p className="text-red-400 font-bold max-w-xl text-lg">{error || "Something went wrong"}</p>
        <Link
          href={`/courses/${id}`}
          className="btn-gold mt-4 py-4 px-10 border border-white/10 hover:bg-white/5 transition-all text-sm font-black tracking-widest text-[#050505] uppercase"
        >
          {t("checkout.cancel")}
        </Link>
      </div>
    );
  }

  const baseTuition = Number(course?.price || 0) / 2;
  const serviceFee = baseTuition * FEE_RATE;
  const finalPrice = calculateWebPrice(Number(course?.price || 0)); // exactly what Whop charges

  return (
    <main className="min-h-screen academy-bg pb-32 lg:pb-20">
      <Navbar />
      <CheckoutView
        id={id as string}
        course={course}
        currentUser={currentUser}
        isEnrolled={isEnrolled}
        joining={joining}
        error={error}
        serviceFee={serviceFee}
        finalPrice={finalPrice}
        onPay={handleWhopCheckout}
      />
    </main>
  );
}

const STEP_KEYS = ["checkout.steps.account", "checkout.steps.pay", "checkout.steps.learn"];

/**
 * The checkout, laid out the way buying pages convert best: what you are buying (photo, teacher,
 * dates, what is included) beside ONE order summary whose button sits right under the total, with
 * the reassurances next to it (secure, instant enrolment, refund before the first class). Phones
 * get a pay bar at the bottom while the button is off screen. Display only: the price is the one
 * the server charges, and paying runs the same onPay as before.
 */
function CheckoutView({
  id,
  course,
  currentUser,
  isEnrolled,
  joining,
  error,
  serviceFee,
  finalPrice,
  onPay,
}: {
  id: string;
  course: any;
  currentUser: User | null;
  isEnrolled: boolean;
  joining: boolean;
  error: string | null;
  serviceFee: number;
  finalPrice: number;
  onPay: () => void;
}) {
  const c = useCourseInfo(course);
  const { t, locale } = c;
  const price = Number(course?.price || 0);
  const saving = Math.max(0, price + (ENABLE_8_PERCENT_FEE ? serviceFee : 0) - finalPrice);
  const total = `$${formatPrice(finalPrice)}`;
  const redirect = encodeURIComponent(`/courses/${id}/checkout`);
  const fewSeats = c.seatsLeft !== null && c.seatsLeft <= 4;
  const step = isEnrolled ? 3 : currentUser ? 2 : 1;

  // The phone pay bar shows only while the summary's own button is out of view.
  const buttonRef = useRef<HTMLDivElement>(null);
  const [buttonVisible, setButtonVisible] = useState(true);
  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setButtonVisible(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, [isEnrolled, currentUser]);

  const included = [
    { icon: Video, text: t("course.inc.live") },
    { icon: PlayCircle, text: t("course.inc.recordings") },
    { icon: MessageCircle, text: t("course.inc.chat") },
    { icon: Award, text: t("course.inc.certificate") },
  ];

  const payButton = (big: boolean) => (
    <button
      onClick={onPay}
      disabled={joining}
      className={`flex w-full items-center justify-center gap-2.5 rounded-2xl bg-primary font-black text-black shadow-[0_14px_34px_-12px_rgba(232,196,104,0.6)] transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 ${big ? "py-4 text-base" : "py-3.5 text-[15px]"}`}
    >
      {joining ? (
        <>
          <Loader2 className="h-5 w-5 animate-spin" />
          {t("checkout.loading")}
        </>
      ) : (
        <>
          <Lock className="h-4 w-4" />
          {t("checkout.pay_cta").replace("{price}", total)}
        </>
      )}
    </button>
  );

  return (
    <div className="mx-auto max-w-6xl px-5 pt-28 md:px-8 md:pt-32">
      {/* Back + where you are */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href={`/courses/${id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-white/55 transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t("checkout.back_to_course")}
        </Link>
        <ol className="flex items-center gap-2 text-xs font-semibold">
          {STEP_KEYS.map((key, i) => {
            const n = i + 1;
            const done = n < step || (n === 3 && isEnrolled);
            const current = n === step && !done;
            return (
              <li key={key} className="flex items-center gap-2">
                {i > 0 && <span className={`h-px w-5 ${n <= step ? "bg-primary/60" : "bg-white/15"}`} />}
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                    done ? "bg-primary text-black" : current ? "bg-white text-black" : "bg-white/[0.08] text-white/45"
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : n}
                </span>
                <span className={current || done ? "text-white" : "text-white/40"}>{t(key)}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {error && (
        <div className="mt-6 flex items-center gap-3 rounded-2xl bg-red-500/10 p-4 text-sm font-semibold text-red-300 ring-1 ring-red-500/25">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        {/* What you are buying */}
        <section className="order-2 space-y-5 lg:order-1">
          <div className={`overflow-hidden rounded-[28px] ${SURFACE}`}>
            <div className="relative aspect-[16/7] bg-[#111]">
              {course.courseBanner && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={formatImageUrl(course.courseBanner)} alt={c.title} className="h-full w-full object-cover" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#262626] via-[#262626]/20 to-transparent" />
              <span className="absolute top-4 start-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-md">
                {t(`categories.${c.level.toLowerCase()}`)}
              </span>
            </div>
            <div className="-mt-10 relative p-6 pt-0 md:p-8 md:pt-0">
              <h1 className="text-2xl font-black leading-tight text-white md:text-[32px]" dir="auto">{c.title}</h1>
              {course.teacherName && (
                <div className="mt-4 flex items-center gap-3">
                  <TeacherAvatar name={course.teacherName} photoUrl={course.teacherProfilePic} className="h-10 w-10 shrink-0 rounded-full text-sm" />
                  <div className="min-w-0">
                    <p className="text-xs text-white/45">{t("checkout.taught_by")}</p>
                    <p className="truncate font-bold text-white" dir="auto">{course.teacherName}</p>
                  </div>
                </div>
              )}

              {/* When */}
              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(c.startsLine || c.started) && (
                  <div className="flex items-start gap-3 rounded-2xl bg-white/[0.04] p-4">
                    <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-bold text-white">{c.started ? t(c.ended ? "course.closed" : "course.live_now") : c.startsLine}</p>
                      {c.classesLine && <p className="mt-0.5 text-xs text-white/50">{c.classesLine}</p>}
                    </div>
                  </div>
                )}
                {c.daysLine && (
                  <div className="flex items-start gap-3 rounded-2xl bg-white/[0.04] p-4">
                    <Clock className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-sm font-bold text-white">{c.daysLine}</p>
                      {c.timeLine && <p className="mt-0.5 text-xs text-white/50">{c.timeLine}</p>}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* What is included */}
          <div className={`rounded-[28px] p-6 md:p-8 ${SURFACE}`}>
            <h2 className="text-lg font-bold text-white">{t("checkout.included_title")}</h2>
            <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {included.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-primary">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="pt-1.5 text-sm leading-6 text-white/75">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* The order: one summary, one button */}
        <aside className="order-1 lg:order-2 lg:sticky lg:top-28">
          {/* Phones: which course this is, before the price */}
          <div className={`mb-3 flex items-center gap-3 rounded-[22px] p-2.5 lg:hidden ${SURFACE}`}>
            <div className="h-14 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#111]">
              {course.courseBanner && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={formatImageUrl(course.courseBanner)} alt="" className="h-full w-full object-cover" />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate font-bold text-white" dir="auto">{c.title}</p>
              <p className="mt-0.5 truncate text-xs text-white/50">
                {course.teacherName}
                {c.startsLine && !c.started && <> · {c.startsLine}</>}
              </p>
            </div>
          </div>
          {isEnrolled ? (
            <div className={`rounded-[28px] p-7 text-center ${SURFACE}`}>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-xl font-black text-white">{t("checkout.enrolled")}</h2>
              <p className="mt-2 text-sm leading-6 text-white/55">{t("checkout.enrolled_desc")}</p>
              <Link href={`/courses/${id}`} className="mt-6 flex w-full items-center justify-center rounded-2xl bg-primary py-4 font-black text-black">
                {t("checkout.enter_classroom")}
              </Link>
            </div>
          ) : (
            <div className={`rounded-[28px] p-6 md:p-7 ${SURFACE}`}>
              <h2 className="text-sm font-bold text-white/50">{t("checkout.summary")}</h2>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-white/60">{t("course.tuition_fee")}</dt>
                  {/* Display only: the full price before the grant (Whop charges finalPrice, set on the server). */}
                  <dd className="text-white/45 line-through tabular-nums" dir="ltr">${formatPrice(price)}</dd>
                </div>
                {ENABLE_8_PERCENT_FEE && serviceFee > 0 && (
                  <div className="flex items-center justify-between">
                    <dt className="text-white/60">{t("checkout.service_fee")}</dt>
                    <dd className="text-white/80 tabular-nums" dir="ltr">${formatPrice(serviceFee)}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between rounded-xl bg-primary/10 px-3 py-2.5 ring-1 ring-primary/20">
                  <dt className="flex items-center gap-2 font-semibold text-primary">
                    <BadgePercent className="h-4 w-4" />
                    {t("checkout.grant")}
                  </dt>
                  <dd className="font-bold text-primary tabular-nums" dir="ltr">-50%</dd>
                </div>
              </dl>

              <div className="mt-5 flex items-end justify-between border-t border-white/[0.08] pt-5">
                <div>
                  <p className="font-bold text-white">{t("checkout.total_due")}</p>
                  <p className="mt-0.5 text-xs text-white/45">{t("checkout.one_time_payment")}</p>
                </div>
                <div className="text-end">
                  <p className="text-4xl font-black leading-none text-white tabular-nums" dir="ltr">{total}</p>
                  {saving > 0 && (
                    <p className="mt-1.5 text-xs font-semibold text-emerald-400">
                      {t("checkout.you_save").replace("{amount}", `$${formatPrice(saving)}`)}
                    </p>
                  )}
                </div>
              </div>

              {fewSeats && (
                <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-500/10 px-3 py-2.5 text-xs font-semibold text-red-300">
                  <Users className="h-4 w-4 shrink-0" />
                  {c.seatsLeft === 0 ? t("course.full") : t("course.seats_left").replace("{n}", String(c.seatsLeft))}
                </p>
              )}

              <div ref={buttonRef} className="mt-5">
                {currentUser ? (
                  payButton(true)
                ) : (
                  <div className="space-y-2.5">
                    <Link
                      href={`/register?redirect=${redirect}`}
                      className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-primary py-4 text-base font-black text-black shadow-[0_14px_34px_-12px_rgba(232,196,104,0.6)]"
                    >
                      <UserPlus className="h-5 w-5" />
                      {t("login.create_account")}
                    </Link>
                    <Link
                      href={`/login?redirect=${redirect}`}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white/80 ring-1 ring-white/15 hover:bg-white/[0.04]"
                    >
                      <LogIn className="h-4 w-4" />
                      {t("register.tab_login")}
                    </Link>
                    <p className="pt-1 text-center text-xs leading-5 text-white/45">{t("checkout.signin_note")}</p>
                  </div>
                )}
              </div>

              {/* Reassurance, next to the button */}
              <ul className="mt-6 space-y-3 text-[13px] text-white/65">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {t("checkout.trust_secure")}
                </li>
                <li className="flex items-start gap-2.5">
                  <Zap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {t("checkout.trust_instant")}
                </li>
                <li className="flex items-start gap-2.5">
                  <RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    {t("checkout.trust_refund")}{" "}
                    <Link href="/refund" className="text-white/80 underline underline-offset-2 hover:text-white">
                      {t("checkout.refund_link")}
                    </Link>
                  </span>
                </li>
              </ul>

              {/* Card & wallet badges (plain text: the hot-linked logo images failed to load) */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 border-t border-white/[0.06] pt-5" dir="ltr">
                {["Visa", "Mastercard", "Apple Pay", "Google Pay"].map((name) => (
                  <span key={name} className="rounded-md bg-white/[0.05] px-2.5 py-1 text-[11px] font-bold text-white/60 ring-1 ring-white/10">
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Phones: the total and the button stay at hand */}
      {!isEnrolled && !buttonVisible && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#1F1F1F]/95 px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-4">
            <div className="shrink-0">
              <p className="text-[11px] text-white/45">{t("checkout.total_due")}</p>
              <p className="text-xl font-black text-white tabular-nums" dir="ltr">{total}</p>
            </div>
            <div className="flex-1">
              {currentUser ? (
                payButton(false)
              ) : (
                <Link href={`/register?redirect=${redirect}`} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 text-[15px] font-black text-black">
                  <UserPlus className="h-4 w-4" />
                  {t("login.create_account")}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center gap-6">
          <Loader2 className="w-12 h-12 text-primary animate-spin" />
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
