"use client";
import { Video } from "lucide-react";
import { RatingStar } from "./RatingStar";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { countText } from "@/shared/i18n/plural";
import { SURFACE, SURFACE_BG } from "./surface";

/**
 * Under the hero: real numbers only (the reviews' score, students, listed teachers), as one
 * glass strip of big figures. A number that is not there yet is left out.
 */
export default function TrustBand({
  score,
  teachers,
  students,
}: {
  score: { average: number; count: number } | null;
  teachers: number;
  students: number;
}) {
  const { t, locale } = useTranslation();
  const items = [
    score && {
      big: (
        <span className="inline-flex items-center gap-2">
          {score.average.toFixed(1)}
          <RatingStar className="h-6 w-6 md:h-7 md:w-7" />
        </span>
      ),
      label: countText(t, "home.reviews.count", score.count, locale),
    },
    students >= 10 && { big: students.toLocaleString("en"), label: t("home.stats2.students") },
    teachers > 0 && { big: teachers.toLocaleString("en"), label: t("home.stats2.teachers") },
    {
      big: (
        <span className="inline-flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
          </span>
          <Video className="h-7 w-7 text-white md:h-8 md:w-8" />
        </span>
      ),
      label: t("home.band.live"),
    },
  ].filter(Boolean) as { big: React.ReactNode; label: string }[];

  return (
    <section className="relative z-20 px-5 md:px-8 -mt-6 md:-mt-12">
      <div className={`mx-auto max-w-5xl overflow-hidden rounded-[28px] ${SURFACE}`}>
        <ul className={`grid grid-cols-2 gap-px bg-white/[0.06] ${items.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          {items.map(({ big, label }) => (
            <li
              key={label}
              className={`flex flex-col items-center justify-center gap-1.5 ${SURFACE_BG} px-4 py-6 text-center odd:last:col-span-2 md:py-8 md:odd:last:col-span-1`}
            >
              <span className="text-3xl font-black leading-none text-white tabular-nums md:text-4xl">{big}</span>
              <span className="text-xs text-white/50 md:text-sm">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
