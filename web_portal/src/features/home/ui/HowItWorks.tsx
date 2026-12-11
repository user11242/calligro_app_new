"use client";
import { CalendarCheck, Search, Video } from "lucide-react";
import { useTranslation } from "@/shared/i18n/useTranslation";
import SectionHeader from "./SectionHeader";
import { SURFACE } from "./surface";

const STEPS = [
  { n: 1, icon: Search },
  { n: 2, icon: CalendarCheck },
  { n: 3, icon: Video },
];

/** Three steps from visitor to student, joined by one line. */
export default function HowItWorks() {
  const { t, locale } = useTranslation();
  const numeral = (n: number) => n.toLocaleString(locale === "ar" ? "ar-EG" : "en");
  return (
    <section className="px-5 md:px-8 py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader eyebrow={t("home.eyebrow.how")} title={t("home.how.title")} desc={t("home.how.desc")} center />
        <ol className="relative grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          <div className="pointer-events-none absolute inset-x-[16%] top-[52px] hidden h-px bg-gradient-to-r from-transparent via-white/15 to-transparent md:block" aria-hidden />
          {STEPS.map(({ n, icon: Icon }) => (
            <li key={n} className="relative flex items-start gap-5 rounded-[24px] p-5 md:flex-col md:items-center md:p-6 md:text-center">
              <span className={`relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full ${SURFACE}`}>
                <Icon className="h-7 w-7 text-primary" />
                <span className="absolute -top-1 -end-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-black text-black">
                  {numeral(n)}
                </span>
              </span>
              <div className="md:mt-2">
                <h3 className="text-xl font-bold text-white">{t(`home.how.${n}.title`)}</h3>
                <p className="mt-2 text-[15px] leading-7 text-white/55 md:mx-auto md:max-w-xs">{t(`home.how.${n}.desc`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
