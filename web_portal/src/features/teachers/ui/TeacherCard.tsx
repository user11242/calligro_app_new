"use client";
import Link from "next/link";
import { BadgeCheck, Star } from "lucide-react";
import type { TeacherSummary } from "@/features/teachers/domain/teacherSummary";
import { useTranslation } from "@/shared/i18n/useTranslation";
import TeacherAvatar from "./TeacherAvatar";

/** A teacher in the directory: photo, name, real rating and students. The rest is on their profile. */
export default function TeacherCard({ teacher, surface }: { teacher: TeacherSummary; surface?: string }) {
  const { t } = useTranslation();

  return (
    <Link
      href={`/teachers/${teacher.uid}`}
      className={`group block rounded-3xl p-2 transition-all duration-300 hover:-translate-y-0.5 ${surface ?? "bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] hover:border-white/15"}`}
    >
      <TeacherAvatar name={teacher.name} photoUrl={teacher.photoUrl} className="aspect-square w-full rounded-[20px]" />

      <div className="px-2 pt-3 pb-2">
        <h3 className="flex items-center gap-1 text-[15px] font-bold text-white truncate">
          <span className="truncate" dir="auto">{teacher.name}</span>
          <BadgeCheck className="w-4 h-4 shrink-0 text-primary" aria-label={t("teachers.approved")} />
        </h3>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-white/50">
          {teacher.rating && (
            <>
              <Star className="w-3.5 h-3.5 text-primary fill-primary" />
              <span className="font-semibold text-white">{teacher.rating.average.toFixed(1)}</span>
              <span>({teacher.rating.count})</span>
              <span className="text-white/20">·</span>
            </>
          )}
          <span className="truncate">
            {teacher.students} {t("teachers.stat.students")}
          </span>
        </div>
      </div>
    </Link>
  );
}
