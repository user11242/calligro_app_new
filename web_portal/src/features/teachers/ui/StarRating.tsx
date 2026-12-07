"use client";
import { Star } from "lucide-react";
import type { TeacherRating } from "@/features/teachers/domain/teacherSummary";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { countText } from "@/shared/i18n/plural";

/** The real rating (stars filled to the average) with how many reviews; "New teacher" when none. */
export default function StarRating({ rating, size = "sm" }: { rating: TeacherRating; size?: "sm" | "lg" }) {
  const { t, locale } = useTranslation();
  if (!rating) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-white/60">
        <Star className="w-3 h-3" />
        {t("teachers.new_teacher")}
      </span>
    );
  }
  const star = size === "lg" ? "w-5 h-5" : "w-3.5 h-3.5";
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1" aria-label={`${rating.average.toFixed(1)} / 5`}>
      <span className="flex items-center gap-0.5" dir="ltr">
        {[0, 1, 2, 3, 4].map((i) => {
          const fill = Math.max(0, Math.min(1, rating.average - i));
          return (
            <span key={i} className={`relative ${star}`}>
              <Star className={`absolute inset-0 ${star} text-white/15 fill-white/15`} />
              <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className={`${star} text-primary fill-primary`} />
              </span>
            </span>
          );
        })}
      </span>
      <span className={`font-black text-white ${size === "lg" ? "text-lg" : "text-sm"}`}>{rating.average.toFixed(1)}</span>
      <span className={`whitespace-nowrap text-white/45 ${size === "lg" ? "text-sm" : "text-xs"}`}>({countText(t, "teachers.reviews", rating.count, locale)})</span>
    </span>
  );
}
