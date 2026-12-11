"use client";
import Link from "next/link";
import { Mail, Plus } from "lucide-react";
import { useTranslation } from "@/shared/i18n/useTranslation";
import SectionHeader from "./SectionHeader";
import { SURFACE } from "./surface";

const QUESTIONS = [1, 2, 3, 4, 5, 6];

/** Short answers to what visitors ask before booking, with a way to ask anything else. */
export default function FaqSection() {
  const { t } = useTranslation();
  return (
    <section className="px-5 md:px-8 py-20 md:py-28">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeader eyebrow={t("home.eyebrow.faq")} title={t("home.faq.title")} />
          <div className={`-mt-4 hidden rounded-[24px] p-5 lg:block ${SURFACE}`}>
            <p className="font-bold text-white">{t("home.faq.more")}</p>
            <Link href="mailto:calligro.team@gmail.com" className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-primary hover:underline">
              <Mail className="h-4 w-4" />
              {t("home.faq.contact")}
            </Link>
          </div>
        </div>
        <div className="divide-y divide-white/[0.07] border-y border-white/[0.07]">
          {QUESTIONS.map((n) => (
            <details key={n} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-base font-bold text-white transition hover:text-primary md:py-6 md:text-lg [&::-webkit-details-marker]:hidden">
                {t(`home.faq.${n}.q`)}
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1 ring-white/15 transition group-open:rotate-45 group-open:bg-primary group-open:text-black group-open:ring-primary">
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <p className="-mt-1 pb-6 pe-12 text-[15px] leading-8 text-white/60">{t(`home.faq.${n}.a`)}</p>
            </details>
          ))}
        </div>
        <Link href="mailto:calligro.team@gmail.com" className="inline-flex items-center gap-2 text-sm font-bold text-primary lg:hidden">
          <Mail className="h-4 w-4" />
          {t("home.faq.more")} {t("home.faq.contact")}
        </Link>
      </div>
    </section>
  );
}
