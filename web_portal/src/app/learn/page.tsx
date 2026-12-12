import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronLeft } from "lucide-react";
import Navbar from "@/shared/ui/Navbar";
import Footer from "@/shared/ui/Footer";
import JsonLd from "@/shared/seo/JsonLd";
import { SCRIPTS, LEARN_HUB } from "@/features/learn/domain/scripts";
import LearnFaq from "@/features/learn/ui/LearnFaq";
import { learnJsonLd } from "@/features/learn/ui/learnJsonLd";
import SectionHeader from "@/features/home/ui/SectionHeader";
import HowItWorks from "@/features/home/ui/HowItWorks";
import FinalCta from "@/features/home/ui/FinalCta";
import { SURFACE } from "@/features/home/ui/surface";

export const metadata: Metadata = {
  title: { absolute: `${LEARN_HUB.title} | كاليغرو` },
  description: LEARN_HUB.description,
  alternates: { canonical: "/learn" },
  openGraph: { title: LEARN_HUB.title, description: LEARN_HUB.description, url: "/learn", type: "website" },
};

/** The hub: every script Calligro teaches, each linking to its own page. */
export default function LearnHubPage() {
  return (
    <main dir="rtl" lang="ar" className="min-h-screen overflow-x-clip bg-transparent text-[#FDFBF7]">
      <JsonLd data={learnJsonLd("/learn", [{ name: "كاليغرو", path: "/" }, { name: "تعلّم الخط العربي", path: "/learn" }], LEARN_HUB.faq)} />
      <Navbar />

      <section className="px-5 pt-32 md:px-8 md:pt-40">
        <div className="mx-auto max-w-6xl">
          <nav aria-label="مسار الصفحة" className="mb-6 flex items-center gap-1.5 text-sm text-white/45">
            <Link href="/" className="hover:text-white">الرئيسية</Link>
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="text-white/70">تعلّم الخط العربي</span>
          </nav>
          <h1 className="max-w-3xl text-[40px] font-black leading-[1.15] tracking-tight text-white md:text-6xl">{LEARN_HUB.h1}</h1>
          <p className="mt-5 max-w-2xl text-[17px] leading-8 text-white/65 md:text-lg md:leading-9">{LEARN_HUB.intro}</p>
        </div>
      </section>

      <section className="px-5 pt-14 md:px-8 md:pt-20">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 md:gap-6">
          {SCRIPTS.map((s) => (
            <Link key={s.slug} href={`/learn/${s.slug}`} className={`group flex flex-col overflow-hidden rounded-[24px] transition duration-300 hover:-translate-y-1 ${SURFACE}`}>
              <div className="m-2 mb-0 overflow-hidden rounded-[18px] bg-[#111]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.banner} alt={s.name} className="aspect-video w-full object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <div className="flex flex-1 flex-col p-5 md:p-6">
                <p className="text-sm font-bold text-primary">{s.level}</p>
                <h2 className="mt-1.5 text-2xl font-black text-white">{s.name}</h2>
                <p className="mt-2 flex-1 text-[15px] leading-7 text-white/55">{s.intro}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-white group-hover:text-primary">
                  تعلّم {s.name}
                  <ArrowLeft className="h-4 w-4 text-primary" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <HowItWorks />

      <section className="px-5 pb-8 md:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
          <SectionHeader eyebrow="أسئلة شائعة" title="قبل أن تبدأ" />
          <LearnFaq items={LEARN_HUB.faq} />
        </div>
      </section>

      <div className="pt-16 md:pt-20">
        <FinalCta />
      </div>
      <Footer />
    </main>
  );
}
