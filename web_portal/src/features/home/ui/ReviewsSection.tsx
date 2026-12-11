"use client";
import { Quote, ThumbsUp, User } from "lucide-react";
import TeacherAvatar from "@/features/teachers/ui/TeacherAvatar";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { countText } from "@/shared/i18n/plural";
import AutoTranslatedText from "@/shared/i18n/AutoTranslatedText";
import { readableReviews, reviewScore, type PublicReview } from "@/features/reviews/domain/reviews";
import SectionHeader from "./SectionHeader";
import { RATING_BAR, RatingStar, RatingStars } from "./RatingStar";
import { SURFACE } from "./surface";

/**
 * The review card surface: a step lighter than the page (#1F1F1F), never darker, with a soft
 * edge and a thin light line along the top so it reads as a raised panel, not a hole.
 */
const CARD = `rounded-[24px] ${SURFACE}`;

function Who({ r, teacher }: { r: PublicReview; teacher?: string }) {
  const { t, locale } = useTranslation();
  return (
    <figcaption className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FACC15]/15 text-sm font-bold text-[#FACC15]">
        {r.firstName ? r.firstName.charAt(0) : <User className="h-4 w-4" />}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-bold text-white" dir="auto">{r.firstName || t("home.reviews.student")}</span>
        {r.courseName && (
          <span className="mt-1 inline-block max-w-full truncate rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-white/55" dir="auto">
            {locale === "ar" ? r.courseName : <AutoTranslatedText text={r.courseName} />}
            {teacher && <> · {teacher}</>}
          </span>
        )}
      </span>
    </figcaption>
  );
}

/**
 * The students' own words (features/reviews): the score and how it splits by stars, one review
 * large, and the others beside it. First names only. Hidden until there is a review.
 */
export default function ReviewsSection({
  reviews,
  teachers,
}: {
  reviews: PublicReview[];
  teachers: { uid: string; name: string; photoUrl: string }[];
}) {
  const { t, locale } = useTranslation();
  const score = reviewScore(reviews);
  const [featured, ...rest] = readableReviews(reviews, 7);
  if (!score) return null;
  const text = (s: string) => (locale === "ar" ? s : <AutoTranslatedText text={s} />);
  const byStars = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((r) => r.rating === n).length }));
  const teacherNames = Object.fromEntries(teachers.map((x) => [x.uid, x.name]));
  const pct = (n: number) => Math.round((n / score.count) * 100);
  const positive = pct(reviews.filter((r) => r.rating >= 4).length);
  // Each teacher's score from these same reviews, most reviewed first.
  const perTeacher = teachers
    .map((x) => {
      const mine = reviews.filter((r) => r.teacherId === x.uid);
      return { ...x, count: mine.length, average: mine.reduce((a, r) => a + r.rating, 0) / (mine.length || 1) };
    })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  return (
    <section className="relative px-5 md:px-8 py-20 md:py-28">
      <div className="relative mx-auto max-w-6xl">
        <SectionHeader eyebrow={t("home.eyebrow.reviews")} title={t("home.reviews.title")} desc={t("home.reviews.desc")} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-5">
          {/* The score: out of 5, how positive, how it splits, and per teacher */}
          <div className={`${CARD} p-6 lg:self-start`}>
            <p className="text-xs font-bold tracking-wide text-white/45">{t("home.reviews.panel_title")}</p>
            <div className="mt-3 flex items-end gap-4">
              <p className="leading-none text-white tabular-nums" dir="ltr">
                <span className="text-6xl font-black lg:text-7xl">{score.average.toFixed(1)}</span>
                <span className="ms-1 text-lg font-bold text-white/35">/5</span>
              </p>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <RatingStars value={score.average} className="h-5 w-5" />
              <span className="text-sm text-white/50">{countText(t, "home.reviews.count", score.count, locale)}</span>
            </div>

            <p className="mt-5 flex items-center gap-2.5 rounded-2xl bg-[#FACC15]/[0.08] px-3.5 py-3 text-sm font-medium text-white ring-1 ring-[#FACC15]/15">
              <ThumbsUp className="h-4 w-4 shrink-0 text-[#FACC15]" />
              {t("home.reviews.positive").replace("{p}", String(positive))}
            </p>

            <ul className="mt-5 space-y-2.5">
              {byStars.map(({ n, count }) => (
                <li key={n} className="flex items-center gap-3 text-xs text-white/50">
                  <span className="flex w-7 items-center gap-0.5 tabular-nums">
                    {n}
                    <RatingStar className="h-3 w-3" />
                  </span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <span className={`block h-full rounded-full ${RATING_BAR}`} style={{ width: `${pct(count)}%` }} />
                  </span>
                  <span className="w-9 text-end tabular-nums">{pct(count)}%</span>
                </li>
              ))}
            </ul>

            {perTeacher.length > 0 && (
              <div className="mt-6 border-t border-white/[0.06] pt-5">
                <p className="text-xs font-bold tracking-wide text-white/45">{t("home.reviews.by_teacher")}</p>
                <ul className="mt-3 space-y-3">
                  {perTeacher.map((x) => (
                    <li key={x.uid} className="flex items-center gap-3">
                      <TeacherAvatar name={x.name} photoUrl={x.photoUrl} className="h-8 w-8 shrink-0 rounded-full text-xs" />
                      <span className="min-w-0 flex-1 truncate text-sm text-white/80" dir="auto">{x.name}</span>
                      <span className="flex shrink-0 items-center gap-1 text-sm font-bold text-white tabular-nums">
                        <RatingStar className="h-3.5 w-3.5" />
                        {x.average.toFixed(1)}
                        <span className="text-xs font-normal text-white/40">({x.count})</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-4 lg:space-y-5">
            {/* One review, large */}
            {featured && (
              <figure className={`${CARD} relative overflow-hidden p-7 md:p-9`}>
                <div className="flex items-center justify-between">
                  <RatingStars value={featured.rating} className="h-5 w-5" />
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FACC15]/10 text-[#FACC15]">
                    <Quote className="h-5 w-5 fill-current" />
                  </span>
                </div>
                <blockquote className="mt-5 whitespace-pre-line text-xl font-medium leading-9 text-white md:text-2xl md:leading-[1.75]" dir="auto">
                  {text(featured.text)}
                </blockquote>
                <div className="mt-7 border-t border-white/[0.06] pt-5">
                  <Who r={featured} teacher={teacherNames[featured.teacherId]} />
                </div>
              </figure>
            )}

            {/* The others: a swipe row on phones, a grid from tablets */}
            {rest.length > 0 && (
              <div className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 hide-scrollbar md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0">
                {rest.map((r) => (
                  <figure
                    key={r.id}
                    className={`${CARD} flex w-[82%] shrink-0 snap-start flex-col justify-between p-6 transition duration-300 hover:-translate-y-1 hover:ring-white/[0.14] sm:w-[60%] md:w-auto`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <RatingStars value={r.rating} />
                        <Quote className="h-4 w-4 fill-current text-white/10" />
                      </div>
                      <blockquote className="mt-4 whitespace-pre-line text-[15px] leading-8 text-white/80" dir="auto">
                        {text(r.text)}
                      </blockquote>
                    </div>
                    <div className="mt-6 border-t border-white/[0.06] pt-4">
                      <Who r={r} teacher={teacherNames[r.teacherId]} />
                    </div>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
