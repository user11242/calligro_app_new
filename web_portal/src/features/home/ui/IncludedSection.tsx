"use client";
import Link from "next/link";
import { Award, MessageCircle, Mic, PlayCircle, Video, VideoIcon } from "lucide-react";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { formatImageUrl } from "@/shared/utils/utils";
import SectionHeader from "./SectionHeader";
import { SURFACE } from "./surface";

const tile = `relative overflow-hidden rounded-[28px] ${SURFACE}`;

function TileHead({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/[0.06] text-primary"><Icon className="h-5 w-5" /></span>
      <div>
        <h3 className="text-lg font-bold text-white">{title}</h3>
        <p className="mt-0.5 text-sm leading-6 text-white/50">{desc}</p>
      </div>
    </div>
  );
}

/**
 * What every course comes with (the same list as the course page), as a bento: each tile shows
 * the thing itself (a class on screen, the course chat, the 14 days, the certificate).
 */
export default function IncludedSection() {
  const { t, locale } = useTranslation();
  // A teacher's hands at work (the Diwani course picture).
  const photo = formatImageUrl("assets/courses_backgrounds/diwani.jpg");

  return (
    <section className="px-5 md:px-8 py-20 md:py-28">
      <div className="mx-auto max-w-6xl">
        <SectionHeader eyebrow={t("home.eyebrow.included")} title={t("home.included.title")} desc={t("home.included.desc")} />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
          {/* Live classes: a class on screen */}
          <div className={`${tile} p-6 md:col-span-4 md:p-7`}>
            <TileHead icon={Video} title={t("course.inc.live")} desc={t("home.included.live")} />
            <div className="relative mt-6 aspect-[16/8] overflow-hidden rounded-2xl bg-black ring-1 ring-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" loading="lazy" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
              <span className="absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-red-500 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-white">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                {t("home.mock.live")}
              </span>
              <div className="absolute end-3 top-3 flex flex-col gap-2">
                {[0, 1].map((i) => (
                  <span key={i} className="h-11 w-16 rounded-lg bg-gradient-to-br from-white/20 to-white/5 ring-1 ring-white/15 backdrop-blur md:h-14 md:w-20" />
                ))}
              </div>
              <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
                {[Mic, VideoIcon].map((Icon, i) => (
                  <span key={i} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur"><Icon className="h-4 w-4" /></span>
                ))}
              </div>
            </div>
          </div>

          {/* Recordings: the 14 days */}
          <div className={`${tile} flex flex-col justify-between gap-6 p-6 md:col-span-2 md:p-7`}>
            <TileHead icon={PlayCircle} title={t("course.inc.recordings")} desc={t("home.included.recordings")} />
            <div>
              <p className="bg-gradient-to-b from-white to-white/30 bg-clip-text text-[96px] font-black leading-none text-transparent tabular-nums md:text-[120px]">
                {(14).toLocaleString(locale === "ar" ? "ar-EG" : "en")}
              </p>
              <p className="mt-2 text-sm font-bold text-primary">{t("home.included.days_label")}</p>
            </div>
          </div>

          {/* Course chat */}
          <div className={`${tile} p-6 md:col-span-3 md:p-7`}>
            <TileHead icon={MessageCircle} title={t("course.inc.chat")} desc={t("home.included.chat")} />
            <div className="mt-6 space-y-3 text-sm">
              <div className="flex">
                <p className="max-w-[80%] rounded-2xl rounded-ss-md bg-white/[0.07] px-4 py-3 leading-6 text-white/85">{t("home.mock.student_msg")}</p>
              </div>
              <div className="flex justify-end">
                <p className="max-w-[80%] rounded-2xl rounded-se-md bg-primary px-4 py-3 font-medium leading-6 text-black">{t("home.mock.teacher_msg")}</p>
              </div>
            </div>
          </div>

          {/* Certificate */}
          <Link href="/verify" className={`${tile} group block p-6 md:col-span-3 md:p-7 transition hover:ring-white/15`}>
            <TileHead icon={Award} title={t("course.inc.certificate")} desc={t("home.included.certificate")} />
            <div className="relative mx-auto mt-6 max-w-[300px] rotate-[-3deg] transition-transform duration-500 group-hover:rotate-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/images/diploma_frame_vintage_gold.png" alt="" loading="lazy" className="w-full drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)]" />
              <div className="absolute inset-[16%] flex flex-col items-center justify-center gap-2 rounded bg-[#f6efdc] text-center">
                <p className="font-aref-ruqaa text-xl leading-none text-[#3a2c0e] md:text-2xl">{t("home.mock.cert")}</p>
                <span className="h-px w-2/3 bg-[#3a2c0e]/25" />
                <span className="h-1.5 w-1/2 rounded-full bg-[#3a2c0e]/15" />
                <span className="h-1.5 w-1/3 rounded-full bg-[#3a2c0e]/10" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/images/gold_seal.png" alt="" loading="lazy" className="absolute -bottom-3 end-2 h-12 w-12" />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
