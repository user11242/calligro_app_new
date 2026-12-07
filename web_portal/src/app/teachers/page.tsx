"use client";
import { useEffect, useMemo, useState } from "react";
import { db } from "@/shared/firebase/client";
import { getTeacherDirectory } from "@/features/teachers/data/teachers";
import { matchesTeacher, type TeacherSummary } from "@/features/teachers/domain/teacherSummary";
import Navbar from "@/shared/ui/Navbar";
import TeacherCard from "@/features/teachers/ui/TeacherCard";
import { Search, Users, X } from "lucide-react";
import { motion } from "framer-motion";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { countText } from "@/shared/i18n/plural";

function CardSkeleton() {
  return (
    <div className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-2 animate-pulse">
      <div className="aspect-square rounded-[20px] bg-white/[0.06]" />
      <div className="px-2 pt-3 pb-2 space-y-2">
        <div className="h-3.5 w-3/4 rounded bg-white/[0.06]" />
        <div className="h-3 w-1/2 rounded bg-white/[0.04]" />
      </div>
    </div>
  );
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const { t, locale } = useTranslation();

  useEffect(() => {
    let cancelled = false;
    getTeacherDirectory(db)
      .then((list) => !cancelled && setTeachers(list))
      .catch((e) => {
        console.error("Teachers:", e);
        if (!cancelled) {
          setFailed(true);
          setTeachers([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const shown = useMemo(() => (teachers ?? []).filter((x) => matchesTeacher(x, query)), [teachers, query]);

  return (
    <main className="min-h-screen bg-transparent pt-28 md:pt-32 pb-24">
      <Navbar />

      {/* Header */}
      <section className="px-5 md:px-6 mb-8 md:mb-10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-end md:justify-between gap-5">
          <div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">{t("teachers.title")}</h1>
            <p className="mt-1.5 text-sm text-white/45">
              {teachers ? countText(t, "teachers.count", teachers.length, locale) : "…"}
            </p>
          </div>
          <label className="relative block w-full md:w-80">
            <span className="sr-only">{t("teachers.search_placeholder")}</span>
            <Search className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("teachers.search_placeholder")}
              className="w-full rounded-full border border-white/10 bg-white/[0.04] py-3 ps-11 pe-11 text-sm text-white placeholder-white/35 outline-none transition-all focus:border-primary/50 focus:bg-white/[0.07] [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t("teachers.clear_search")}
                className="absolute end-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </label>
        </div>
      </section>

      {/* Teachers */}
      <section className="px-5 md:px-6">
        <div className="max-w-6xl mx-auto">
          {teachers === null ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
              {[0, 1, 2, 3].map((i) => <CardSkeleton key={i} />)}
            </div>
          ) : shown.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
              {shown.map((teacher, index) => (
                <motion.div
                  key={teacher.uid}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: Math.min(index, 6) * 0.07, ease: [0.23, 1, 0.32, 1] }}
                >
                  <TeacherCard teacher={teacher} />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center gap-5">
              <div className="w-20 h-20 rounded-3xl bg-white/[0.04] border border-white/10 flex items-center justify-center">
                <Users className="w-8 h-8 text-white/25" />
              </div>
              <p className="text-white/50">
                {query && !failed ? t("teachers.no_match").replace("{q}", query.trim()) : t("teachers.no_results")}
              </p>
              {query && (
                <button onClick={() => setQuery("")} className="text-sm font-bold text-primary hover:underline">
                  {t("teachers.clear_search")}
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
