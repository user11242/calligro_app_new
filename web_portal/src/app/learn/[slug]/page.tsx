import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, ChevronLeft } from "lucide-react";
import Navbar from "@/shared/ui/Navbar";
import Footer from "@/shared/ui/Footer";
import JsonLd from "@/shared/seo/JsonLd";
import { SCRIPTS, scriptBySlug } from "@/features/learn/domain/scripts";
import ScriptCourses from "@/features/learn/ui/ScriptCourses";
import LearnFaq from "@/features/learn/ui/LearnFaq";
import { learnJsonLd } from "@/features/learn/ui/learnJsonLd";
import SectionHeader from "@/features/home/ui/SectionHeader";
import IncludedSection from "@/features/home/ui/IncludedSection";
import FinalCta from "@/features/home/ui/FinalCta";
import { SURFACE } from "@/features/home/ui/surface";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return SCRIPTS.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const script = scriptBySlug((await params).slug);
  if (!script) return {};
  const path = `/learn/${script.slug}`;
  return {
    title: { absolute: `${script.title} | كاليغرو` },
    description: script.description,
    alternates: { canonical: path },
    openGraph: { title: script.title, description: script.description, url: path, images: [{ url: script.banner, alt: script.name }], type: "article" },
    twitter: { card: "summary_large_image", title: script.title, description: script.description, images: [script.banner] },
  };
}

/** A "learn this script" page: what it is, what you learn, the open courses, questions. */
export default async function LearnScriptPage({ params }: Props) {
  const script = scriptBySlug((await params).slug);
  if (!script) notFound();
  const path = `/learn/${script.slug}`;
  const others = SCRIPTS.filter((s) => s.slug !== script.slug);

  return (
    <main dir="rtl" lang="ar" className="min-h-screen overflow-x-clip bg-transparent text-[#FDFBF7]">
      <JsonLd
        data={learnJsonLd(
          path,
          [
            { name: "كاليغرو", path: "/" },
            { name: "تعلّم الخط العربي", path: "/learn" },
            { name: script.name, path },
          ],
          script.faq,
        )}
      />
      <Navbar />

      {/* Hero */}
      <section className="px-5 pt-32 md:px-8 md:pt-40">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <nav aria-label="مسار الصفحة" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-white/45">
              <Link href="/" className="hover:text-white">الرئيسية</Link>
              <ChevronLeft className="h-3.5 w-3.5" />
              <Link href="/learn" className="hover:text-white">تعلّم الخط العربي</Link>
              <ChevronLeft className="h-3.5 w-3.5" />
              <span className="text-white/70">{script.name}</span>
            </nav>
            <h1 className="text-[40px] font-black leading-[1.15] tracking-tight text-white md:text-6xl">{script.h1}</h1>
            <p className="mt-5 max-w-xl text-[17px] leading-8 text-white/65 md:text-lg md:leading-9">{script.intro}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {[script.level, ...script.facts].map((f, i) => (
                <li key={f} className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${i === 0 ? "bg-primary/15 text-primary" : "bg-white/[0.06] text-white/75"}`}>{f}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#courses" className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-base font-bold text-black transition hover:brightness-110">
                دورات {script.name} المتاحة
                <ArrowLeft className="h-4 w-4" />
              </a>
              <Link href="/register" className="inline-flex items-center justify-center rounded-full px-8 py-4 text-base font-bold text-white ring-1 ring-white/20 transition hover:bg-white/[0.06]">
                أنشئ حساباً مجاناً
              </Link>
            </div>
          </div>
          <div className={`overflow-hidden rounded-[28px] p-2 ${SURFACE}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={script.banner} alt={`نموذج من ${script.name}`} className="aspect-[4/3] w-full rounded-[22px] object-cover" />
          </div>
        </div>
      </section>

      {/* What it is */}
      <section className="px-5 pt-20 md:px-8 md:pt-28">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          {script.sections.map((s) => (
            <article key={s.heading} className={`rounded-[28px] p-7 md:p-9 ${SURFACE}`}>
              <h2 className="text-2xl font-black text-white md:text-3xl">{s.heading}</h2>
              <p className="mt-4 text-[16px] leading-8 text-white/65">{s.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* What you learn / who it's for */}
      <section className="px-5 pt-4 md:px-8 md:pt-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:gap-6">
          <div className={`rounded-[28px] p-7 md:p-9 ${SURFACE}`}>
            <h2 className="text-2xl font-black text-white md:text-3xl">ماذا ستتعلّم في دورة {script.name}؟</h2>
            <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {script.learn.map((l) => (
                <li key={l} className="flex items-start gap-3 text-[15px] leading-7 text-white/80">
                  <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"><Check className="h-3 w-3" /></span>
                  {l}
                </li>
              ))}
            </ul>
          </div>
          <div className={`rounded-[28px] p-7 md:p-9 ${SURFACE}`}>
            <h2 className="text-2xl font-black text-white md:text-3xl">لمن هذه الدورة؟</h2>
            <ul className="mt-6 space-y-3">
              {script.forWho.map((w) => (
                <li key={w} className="flex items-start gap-3 text-[15px] leading-7 text-white/80">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Open courses */}
      <section id="courses" className="scroll-mt-28 px-5 pt-20 md:px-8 md:pt-28">
        <div className="mx-auto max-w-6xl">
          <SectionHeader
            eyebrow="التسجيل مفتوح"
            title={`دورات ${script.name} أونلاين`}
            desc="حصص مباشرة مع خطاط محترف، بأوقات ثابتة تظهر بتوقيتك."
            link={{ href: "/courses", label: "كل الدورات" }}
            isRTL
          />
          <ScriptCourses styles={script.styles} scriptName={script.name} />
        </div>
      </section>

      <IncludedSection />

      {/* Questions */}
      <section className="px-5 pb-8 md:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] lg:gap-16">
          <SectionHeader eyebrow="أسئلة شائعة" title={`أسئلة عن تعلّم ${script.name}`} />
          <LearnFaq items={script.faq} />
        </div>
      </section>

      {/* Other scripts */}
      <section className="px-5 pt-16 md:px-8 md:pt-20">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-2xl font-black text-white md:text-3xl">خطوط أخرى يمكنك تعلّمها</h2>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {others.map((s) => (
              <Link key={s.slug} href={`/learn/${s.slug}`} className={`group rounded-[22px] p-5 transition hover:-translate-y-0.5 ${SURFACE}`}>
                <p className="text-lg font-black text-white group-hover:text-primary">{s.name}</p>
                <p className="mt-1 text-sm text-white/50">{s.level}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="pt-16 md:pt-20">
        <FinalCta />
      </div>
      <Footer />
    </main>
  );
}
