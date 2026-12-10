"use client";
import Link from "next/link";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { SURFACE } from "./surface";

/** The last push: create an account, or look at the courses first. */
export default function FinalCta() {
  const { t } = useTranslation();
  return (
    <section className="px-5 md:px-8 pt-4 pb-24 md:pb-32">
      <div className={`relative mx-auto max-w-6xl overflow-hidden rounded-[36px] px-6 py-16 text-center md:py-24 ${SURFACE}`}>
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
        </div>
        <h2 className="relative text-4xl font-black tracking-tight text-white md:text-6xl">{t("home.cta.title")}</h2>
        <p className="relative mx-auto mt-5 max-w-xl text-base leading-8 text-white/65 md:text-lg">{t("home.cta.desc")}</p>
        <div className="relative mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/register"
            className="w-full rounded-full bg-primary px-9 py-4 text-base font-bold text-black transition hover:brightness-110 sm:w-auto"
          >
            {t("home.cta.btn")}
          </Link>
          <Link href="/courses" className="w-full rounded-full px-9 py-4 text-base font-bold text-white ring-1 ring-white/20 transition hover:bg-white/[0.06] sm:w-auto">
            {t("home.cta.browse")}
          </Link>
        </div>
      </div>
    </section>
  );
}
