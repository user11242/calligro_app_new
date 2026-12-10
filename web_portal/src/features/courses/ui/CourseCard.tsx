"use client";
import Link from "next/link";
import { CalendarDays, CheckCircle2, Clock, Star } from "lucide-react";
import { formatImageUrl } from "@/shared/utils/utils";
import TeacherAvatar from "@/features/teachers/ui/TeacherAvatar";
import type { TeacherRating } from "@/features/teachers/domain/teacherSummary";
import { useCourseInfo } from "./useCourseInfo";
import { countText } from "@/shared/i18n/plural";

const LEVEL_DOT: Record<string, string> = {
  Beginner: "bg-teal-400",
  Intermediate: "bg-orange-400",
  Advanced: "bg-purple-400",
};

/**
 * A course in the catalog grid. It answers the buying questions in order (the pattern
 * Domestika and MasterClass use): what it is, who teaches it and how they are rated,
 * when it runs, and what it costs, with one clear button.
 */
export default function CourseCard({ course, teacherRating, surface }: { course: any; teacherRating?: TeacherRating; surface?: string }) {
  const c = useCourseInfo(course);
  const { t } = c;
  const fewSeats = c.seatsLeft !== null && c.seatsLeft <= 4 && !c.started;
  // Calendar days in the visitor's own time zone (tonight's class is "today", not "tomorrow").
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysToStart = c.firstClass && !c.started ? Math.round((midnight(c.firstClass) - midnight(new Date())) / 86_400_000) : null;

  return (
    <Link
      href={`/courses/${course.id}`}
      className={`group flex h-full flex-col rounded-[24px] transition-all duration-300 hover:-translate-y-1 hover:ring-white/15 ${surface ?? "bg-[#171717] ring-1 ring-white/[0.06] hover:bg-[#1b1b1b] hover:shadow-[0_28px_60px_-30px_rgba(0,0,0,0.9)]"}`}
    >
      {/* What */}
      <div className="relative m-2 mb-0 aspect-video overflow-hidden rounded-[18px] bg-[#111]">
        {course.courseBanner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={formatImageUrl(course.courseBanner)}
            alt={c.title}
            loading="lazy"
            className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.05] ${c.ended ? "grayscale opacity-50" : ""}`}
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent" />

        <span className="absolute bottom-2.5 start-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <span className={`h-1.5 w-1.5 rounded-full ${LEVEL_DOT[c.level] ?? LEVEL_DOT.Beginner}`} />
          {t(`categories.${c.level.toLowerCase()}`)}
        </span>

        {c.isEnrolled ? (
          <span className="absolute top-2.5 end-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-white">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {t("course.owned")}
          </span>
        ) : daysToStart !== null && daysToStart <= 7 ? (
          <span className="absolute top-2.5 end-2.5 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-black">
            {daysToStart <= 0 ? t("course.starts_today") : daysToStart === 1 ? t("course.starts_tomorrow") : countText(t, "course.starts_in_days", daysToStart, c.locale)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4 pt-3.5 md:p-5 md:pt-4">
        <h3 className="text-[17px] md:text-lg font-bold leading-7 text-white line-clamp-2">{c.title}</h3>

        {/* Who */}
        {course.teacherName && (
          <div className="mt-2 flex items-center gap-2 text-[13px]">
            <TeacherAvatar name={course.teacherName} photoUrl={course.teacherProfilePic} className="h-6 w-6 shrink-0 rounded-full text-[10px]" />
            <span className="truncate text-white/65" dir="auto">{course.teacherName}</span>
            {teacherRating && (
              <span className="ms-auto inline-flex shrink-0 items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-primary text-primary" />
                <span className="font-bold text-white">{teacherRating.average.toFixed(1)}</span>
                <span className="text-white/40">({teacherRating.count})</span>
              </span>
            )}
          </div>
        )}

        {/* When */}
        <div className="mt-4 space-y-2 rounded-2xl bg-white/[0.03] p-3 text-[13px] text-white/70">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">
              {c.started ? t(c.ended ? "course.closed" : "course.live_now") : c.startsLine}
              {c.classesLine && <span className="text-white/40"> · {c.classesLine}</span>}
            </span>
          </p>
          {c.daysLine && (
            <p className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate">
                {c.daysLine}
                {c.timeLine && <span className="text-white/40"> · {c.timeLine}</span>}
              </span>
            </p>
          )}
        </div>

        {/* What it costs */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          {c.isEnrolled ? (
            <span className="text-sm font-semibold text-emerald-300">{t("course.owned")}</span>
          ) : (
            <div>
              <div className="flex items-baseline gap-2" dir="ltr">
                <span className="text-[26px] font-black leading-none text-white">{c.price}</span>
                {c.oldPrice && <span className="text-sm text-white/35 line-through">{c.oldPrice}</span>}
              </div>
              <p className={`mt-1.5 text-[11px] font-semibold ${fewSeats ? "text-red-400" : "text-primary/90"}`}>
                {fewSeats
                  ? c.seatsLeft === 0
                    ? t("course.full")
                    : t("course.seats_left").replace("{n}", String(c.seatsLeft))
                  : c.studentsLine || t("course.grant_line")}
              </p>
            </div>
          )}
          <span className="shrink-0 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-black transition-transform duration-300 group-hover:scale-105">
            {c.isEnrolled ? t("course.open") : t("course.book")}
          </span>
        </div>
      </div>
    </Link>
  );
}
