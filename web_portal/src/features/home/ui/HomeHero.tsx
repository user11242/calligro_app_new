"use client";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useTranslation } from "@/shared/i18n/useTranslation";

/** The home page's first screen: the 50% offer artwork, one layout per screen size. */
export default function HomeHero() {
  const { t, locale } = useTranslation();
  const isRTL = locale === "ar";

  return (
    <section className="relative w-full overflow-hidden bg-transparent">
      {/* Match the container's aspect ratio exactly to the generated images to completely eliminate zooming/cropping */}
      <div className="relative w-full aspect-[9/16] md:aspect-[11/10] lg:aspect-auto lg:h-[100dvh]">
        {/* Desktop Image */}
        <Image
          src="/assets/images/web-hero.png"
          alt="Calligro Hero"
          fill
          className="hidden lg:block object-cover object-center"
          priority
        />
        {/* Tablet Image */}
        <Image
          src="/web_hero_tablet.png"
          alt="Calligro Hero"
          fill
          className="hidden md:block lg:hidden object-cover object-center"
          priority
        />
        {/* Mobile Image */}
        <Image
          src="/mobile_version_vertical.png"
          alt="Calligro Hero"
          fill
          className="block md:hidden object-cover object-center"
          priority
        />
      </div>




      {/* ════ Mobile Hero — Clean Stacked Layout ════ */}
      <div className="flex md:hidden absolute inset-0 z-10 flex-col justify-center items-center px-6 text-center" dir="rtl">
        {/* Dark overlay for contrast */}
        <div className="absolute inset-0 bg-black/50 z-[1] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 flex flex-col items-center gap-3 mt-10"
        >
          {/* The 50% خصم block */}
          <div className="flex flex-col items-center ml-10">
            <div 
              className="text-[#E8C468] font-bold" 
              style={{ 
                fontFamily: locale === 'ar' ? '"Aref Ruqaa", serif' : 'var(--font-outfit), sans-serif', 
                fontSize: 'clamp(55px, 16vw, 110px)', 
                lineHeight: 1, 
                textShadow: '0 4px 20px rgba(0,0,0,0.5)' 
              }}
            >
              {t("hero.promo.get")}
            </div>
            <div className="relative flex items-center justify-center -mt-3" dir="ltr">
              <div className="relative flex items-center justify-center">
                {/* Watermark ghosted 50 */}
                <div
                  className="absolute text-transparent pointer-events-none select-none"
                  style={{
                    fontFamily: 'var(--font-outfit), sans-serif',
                    fontSize: 'clamp(200px, 52vw, 360px)',
                    fontWeight: '900',
                    WebkitTextStroke: '2px rgba(255,255,255,0.07)',
                    lineHeight: 1,
                    letterSpacing: '-0.05em',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  50
                </div>
                {/* Solid white 50 with shine effect */}
                <div className="relative overflow-hidden">
                  <span 
                    className="text-white font-black drop-shadow-2xl relative z-10 block" 
                    style={{ fontFamily: 'var(--font-outfit), sans-serif', fontSize: 'clamp(130px, 38vw, 220px)', lineHeight: 1 }}
                  >
                    50
                  </span>
                  <div
                    className="absolute inset-0 z-20 shine-sweep pointer-events-none"
                    style={{
                      background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
                      width: '60%',
                      height: '100%',
                    }}
                  />
                </div>
              </div>

              {/* % badge absolutely positioned so it doesn't shift the centering of the 50 */}
              <div className="absolute right-full mr-2 top-1/2 -translate-y-1/2 flex items-center justify-center w-20 h-20 drop-shadow-xl seal-float z-20">
                <div className="absolute inset-0 bg-[#E8C468] rounded-[6px]" />
                <div className="absolute inset-0 bg-[#E8C468] rounded-[6px] rotate-45" />
                <span className="absolute text-[#14100D] font-black text-4xl -mt-1" style={{ transform: 'rotate(-10deg)' }}>٪</span>
              </div>
            </div>
          </div>

          {/* Subtext */}
          <div 
            className="text-white drop-shadow-lg mt-1"
            style={{ 
              fontFamily: locale === 'ar' ? '"Aref Ruqaa", serif' : 'var(--font-outfit), sans-serif', 
              fontSize: locale === 'ar' ? 'clamp(24px, 7vw, 42px)' : 'clamp(18px, 5vw, 28px)', 
              lineHeight: 1.4 
            }}
          >
            {t("hero.promo.on_all_courses_limited")}
            <br />
            <span 
              className="relative inline-block mt-5 px-8 py-4 text-[#14100D] font-bold shadow-lg" 
              style={{ 
                fontFamily: locale === 'ar' ? '"Aref Ruqaa", serif' : 'var(--font-outfit), sans-serif', 
                fontSize: locale === 'ar' ? '30px' : '22px' 
              }}
            >
              <svg className="absolute inset-0 w-full h-full text-[#E8C468] -z-10 drop-shadow-md" preserveAspectRatio="none" viewBox="0 0 100 100" fill="currentColor">
                <path d="M2,4 L12,1 L25,5 L40,2 L60,4 L75,1 L88,5 L97,2 L99,20 L96,40 L100,60 L97,80 L96,96 L85,99 L70,95 L50,98 L30,94 L15,98 L4,95 L1,80 L4,60 L0,40 L3,20 Z" />
              </svg>
              {t("hero.promo.dont_miss")}
            </span>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col w-full max-w-sm gap-3 mt-6" dir={isRTL ? 'rtl' : 'ltr'}>
            <Link href="/courses">
              <button
                className="flex items-center justify-center gap-3 w-full px-6 py-5 rounded-2xl font-bold bg-[#E8C468] text-[#211A08] shadow-[0_8px_25px_rgba(232,196,104,0.25)]"
                style={{ fontFamily: 'var(--font-amiri), serif', fontSize: '20px' }}
              >
                {t("hero.cta.join")}
                <ArrowRight className={`w-6 h-6 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            </Link>
            <Link href="/download">
              <button
                className="w-full px-6 py-5 rounded-2xl font-medium text-white/90 border-2 border-white/30 bg-black/20 backdrop-blur-md"
                style={{ fontFamily: 'var(--font-amiri), serif', fontSize: '20px' }}
              >
                {t("hero.cta.app")}
              </button>
            </Link>
          </div>
        </motion.div>
      </div>

      {/* ════ Tablet Hero — Diagonal Composition ════ */}
      <div className="hidden md:flex lg:hidden absolute inset-0 z-10 flex-col justify-center items-center overflow-hidden" dir="rtl">

        {/* Dark overlay for better contrast */}
        <div className="absolute inset-0 bg-black/40 z-[1] pointer-events-none" />

        {/* Subtle ornamental background pattern */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" xmlns="http://www.w3.org/2000/svg">
          {/* Diagonal lines pattern */}
          <defs>
            <pattern id="diagLines" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line x1="0" y1="0" x2="0" y2="40" stroke="rgba(232,196,104,0.04)" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#diagLines)" />
          {/* Concentric circles — top right */}
          <circle cx="85%" cy="20%" r="80" fill="none" stroke="rgba(232,196,104,0.06)" strokeWidth="0.5" />
          <circle cx="85%" cy="20%" r="120" fill="none" stroke="rgba(232,196,104,0.04)" strokeWidth="0.5" />
          <circle cx="85%" cy="20%" r="160" fill="none" stroke="rgba(232,196,104,0.03)" strokeWidth="0.5" />
          {/* Concentric circles — bottom left */}
          <circle cx="15%" cy="75%" r="60" fill="none" stroke="rgba(232,196,104,0.05)" strokeWidth="0.5" />
          <circle cx="15%" cy="75%" r="100" fill="none" stroke="rgba(232,196,104,0.035)" strokeWidth="0.5" />
        </svg>



        {/* ── Diagonal Composition Container (600×400) ── */}
        {/* The scale sits on a plain wrapper: the entry animation writes its own transform. */}
        <div className="relative z-10 origin-center scale-[0.82] min-[920px]:scale-95">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          className="relative z-10"
          style={{ width: '620px', height: '380px' }}
        >


          {/* ── "خصم" — top right, largest element ── */}
          <div
            className="absolute z-20 text-[#E8C468] font-bold"
            style={{
              fontFamily: '"Aref Ruqaa", serif',
              fontSize: '150px',
              fontWeight: 700,
              transform: 'rotate(-5deg)',
              textShadow: '0 8px 30px rgba(0,0,0,0.5)',
              whiteSpace: 'nowrap',
              lineHeight: 0.7,
              fontFeatureSettings: '"liga" 1, "calt" 1, "rlig" 1',
              top: '-30px',
              right: '120px',
            }}
          >
            {t("hero.title_top")}
          </div>

          {/* ── "50" — center, with watermark + shine sweep ── */}
          <div
            className="absolute z-10"
            style={{ top: '110px', left: '100px' }}
          >
            {/* Watermark ghosted 50 */}
            <div
              className="absolute text-transparent pointer-events-none select-none"
              style={{
                fontFamily: 'var(--font-outfit), sans-serif',
                fontSize: '280px',
                fontWeight: '900',
                WebkitTextStroke: '1.5px rgba(255,255,255,0.07)',
                lineHeight: 1,
                letterSpacing: '-0.05em',
                top: '-55%',
                left: '-30%',
              }}
              dir="ltr"
            >
              50
            </div>

            {/* Solid white 50 with shine effect */}
            <div className="relative overflow-hidden" dir="ltr">
              <span
                className="text-white relative z-10 block"
                style={{
                  fontFamily: 'var(--font-outfit), sans-serif',
                  fontSize: '150px',
                  fontWeight: '900',
                  lineHeight: 0.9,
                  letterSpacing: '-0.04em',
                  textShadow: '0 6px 20px rgba(0,0,0,0.4)',
                }}
              >
                50
              </span>
              {/* Shine sweep bar */}
              <div
                className="absolute inset-0 z-20 shine-sweep pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
                  width: '60%',
                  height: '100%',
                }}
              />
            </div>
          </div>

          {/* ── Percent Seal — bottom left, smallest, floating ── */}
          <div
            className="absolute z-10 seal-float"
            style={{ bottom: '20px', left: '-50px' }}
          >
            <div
              className="relative flex items-center justify-center"
              style={{ width: '125px', height: '125px' }}
            >
              {/* 8-point star: two rotated squares */}
              <div className="absolute inset-0 bg-[#E8C468] rounded-[4px]" />
              <div className="absolute inset-0 bg-[#E8C468] rounded-[4px] rotate-45" />
              {/* ٪ stamp */}
              <span
                className="absolute text-[#14100D] font-black select-none"
                style={{ fontSize: '42px', transform: 'rotate(-12deg)', marginTop: '2px' }}
              >
                ٪
              </span>
            </div>
          </div>

          {/* ── Subtext — Ruqaa style, in the space below خصم on the right ── */}
          <div
            className="absolute z-20 text-center"
            dir="rtl"
            style={{
              fontFamily: '"Aref Ruqaa", serif',
              fontSize: '54px',
              fontWeight: 'normal',
              WebkitTextStroke: '0.8px #FFFFFF',
              color: '#FFFFFF',
              lineHeight: 1.3,
              fontFeatureSettings: '"liga" 1, "calt" 1, "rlig" 1',
              top: '90px',
              right: '-140px',
              width: '450px',
              textShadow: '0 4px 15px rgba(0,0,0,0.6)',
            }}
          >
            {t("hero.promo.on_all_courses_limited")}
            <br />
            <span className="relative inline-block mt-3 px-6 py-1 text-[#14100D]" style={{ WebkitTextStroke: '0px', textShadow: 'none' }}>
              {/* Yellow background with rough/scratchy edges */}
              <svg className="absolute inset-0 w-full h-full text-[#E8C468] -z-10 drop-shadow-md" preserveAspectRatio="none" viewBox="0 0 100 100" fill="currentColor">
                <path d="M2,4 L12,1 L25,5 L40,2 L60,4 L75,1 L88,5 L97,2 L99,20 L96,40 L100,60 L97,80 L96,96 L85,99 L70,95 L50,98 L30,94 L15,98 L4,95 L1,80 L4,60 L0,40 L3,20 Z" />
              </svg>
              {t("hero.promo.dont_miss")}
            </span>
          </div>
        </motion.div>
        </div>



        {/* ── CTA Buttons ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.55, ease: "easeOut" }}
          className="flex flex-row gap-5 relative z-20 mt-24 translate-y-40"
          dir={isRTL ? 'rtl' : 'ltr'}
        >
          <Link href="/courses">
            <button
              className="flex items-center justify-center gap-3 px-10 py-4 rounded-xl font-bold bg-[#E8C468] text-[#211A08] hover:bg-[#F4DE90] transition-all duration-300 shadow-[0_8px_25px_rgba(232,196,104,0.25)] hover:shadow-[0_12px_35px_rgba(232,196,104,0.35)] hover:-translate-y-0.5"
              style={{ fontFamily: 'var(--font-amiri), serif', fontSize: '17px' }}
            >
              {t("hero.cta.join")}
              <ArrowRight className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
            </button>
          </Link>
          <Link href="/download">
            <button
              className="px-10 py-4 rounded-xl font-medium text-white/90 border border-white/[0.35] bg-transparent hover:bg-white/10 hover:border-white/50 transition-all duration-300 backdrop-blur-sm"
              style={{ fontFamily: 'var(--font-amiri), serif', fontSize: '17px' }}
            >
              {t("hero.cta.app")}
            </button>
          </Link>
        </motion.div>

        {/* Scroll indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5, y: [0, 6, 0] }}
          transition={{ opacity: { delay: 1.5, duration: 0.5 }, y: { delay: 1.5, duration: 2, repeat: Infinity } }}
          className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20"
        >
          <svg width="20" height="28" viewBox="0 0 20 28" fill="none"><path d="M10 2v16m0 0l-5-5m5 5l5-5" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.6"/></svg>
        </motion.div>
      </div>


      {/* ════ Desktop Hero Content — Diagonal Composition (same as tablet, scaled up) ════ */}
      <div className="hidden lg:flex absolute inset-0 z-10 flex-col justify-center items-start pr-24 xl:pr-32 overflow-hidden" dir="rtl">

        {/* Dark overlay for better contrast on the desktop background */}
        <div className="absolute inset-0 bg-black/20 z-[1] pointer-events-none" />

        {/* Subtle ornamental background pattern */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-[2]" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="diagLinesDesktop" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
              <line x1="0" y1="0" x2="0" y2="40" stroke="rgba(232,196,104,0.04)" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#diagLinesDesktop)" />
          <circle cx="85%" cy="20%" r="100" fill="none" stroke="rgba(232,196,104,0.06)" strokeWidth="0.5" />
          <circle cx="85%" cy="20%" r="150" fill="none" stroke="rgba(232,196,104,0.04)" strokeWidth="0.5" />
          <circle cx="85%" cy="20%" r="200" fill="none" stroke="rgba(232,196,104,0.03)" strokeWidth="0.5" />
          <circle cx="15%" cy="75%" r="80" fill="none" stroke="rgba(232,196,104,0.05)" strokeWidth="0.5" />
          <circle cx="15%" cy="75%" r="120" fill="none" stroke="rgba(232,196,104,0.035)" strokeWidth="0.5" />
        </svg>

        {/* ── Desktop Composition — Horizontal Layout ── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
          className="relative z-10 flex flex-col items-start gap-10"
        >

          {/* ── Row 1: خصم + 50 + ٪ on the same line ── */}
          <div className="flex items-center gap-6" dir={locale === 'ar' ? 'rtl' : 'ltr'}>
            {/* GET / خصم / İNDİRİM */}
            <div
              className="text-[#E8C468] font-bold tracking-widest"
              style={{
                fontFamily: locale === 'ar' ? '"Aref Ruqaa", serif' : 'var(--font-outfit), sans-serif',
                fontSize: locale === 'ar' ? '140px' : locale === 'tr' ? 'clamp(40px, 6vw, 75px)' : 'clamp(60px, 9vw, 110px)',
                fontWeight: 900,
                textShadow: '0 8px 30px rgba(0,0,0,0.5)',
                whiteSpace: 'nowrap',
                lineHeight: 0.9,
                fontFeatureSettings: '"liga" 1, "calt" 1, "rlig" 1',
                paddingTop: locale === 'ar' ? '0' : '1rem',
              }}
            >
              {t("hero.promo.get")}
            </div>

            {/* 50 */}
            <div className="relative" dir="ltr">
              {/* Watermark ghosted 50 */}
              <div
                className="absolute text-transparent pointer-events-none select-none"
                style={{
                  fontFamily: 'var(--font-outfit), sans-serif',
                  fontSize: '300px',
                  fontWeight: '900',
                  WebkitTextStroke: '1.5px rgba(255,255,255,0.07)',
                  lineHeight: 1,
                  letterSpacing: '-0.05em',
                  top: '-50%',
                  left: '-25%',
                }}
              >
                50
              </div>
              <div className="relative overflow-hidden">
                <span
                  className="text-white relative z-10 block"
                  style={{
                    fontFamily: 'var(--font-outfit), sans-serif',
                    fontSize: '160px',
                    fontWeight: '900',
                    lineHeight: 0.9,
                    letterSpacing: '-0.04em',
                    textShadow: '0 6px 20px rgba(0,0,0,0.4)',
                  }}
                >
                  50
                </span>
                {/* Shine sweep bar */}
                <div
                  className="absolute inset-0 z-20 shine-sweep pointer-events-none"
                  style={{
                    background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
                    width: '60%',
                    height: '100%',
                  }}
                />
              </div>
            </div>

            {/* Percent Seal */}
            <div className="seal-float">
              <div
                className="relative flex items-center justify-center"
                style={{ width: '120px', height: '120px' }}
              >
                <div className="absolute inset-0 bg-[#E8C468] rounded-[4px]" />
                <div className="absolute inset-0 bg-[#E8C468] rounded-[4px] rotate-45" />
                <span
                  className="absolute text-[#14100D] font-black select-none"
                  style={{ fontSize: '42px', transform: 'rotate(-12deg)', marginTop: '2px' }}
                >
                  ٪
                </span>
              </div>
            </div>
          </div>

          {/* ── Row 2: Subtext in 2 lines ── */}
          <div
            className="text-white drop-shadow-lg mt-2 mb-8 max-w-[800px]"
            style={{
              fontFamily: locale === 'ar' ? '"Aref Ruqaa", serif' : 'var(--font-outfit), sans-serif',
              fontSize: locale === 'ar' ? '52px' : 'clamp(24px, 4vw, 36px)',
              fontWeight: locale === 'ar' ? 'normal' : '500',
              WebkitTextStroke: locale === 'ar' ? '0.8px #FFFFFF' : '0px',
              color: '#FFFFFF',
              lineHeight: 1.4,
              fontFeatureSettings: '"liga" 1, "calt" 1, "rlig" 1',
              textShadow: '0 4px 15px rgba(0,0,0,0.6)',
            }}
          >
            {t("hero.promo.on_all_courses_limited")}
            <br />
            <span className="relative inline-block mt-3 px-6 py-1 text-[#14100D]" style={{ WebkitTextStroke: '0px', textShadow: 'none' }}>
              {/* Yellow background with rough/scratchy edges */}
              <svg className="absolute inset-0 w-full h-full text-[#E8C468] -z-10 drop-shadow-md" preserveAspectRatio="none" viewBox="0 0 100 100" fill="currentColor">
                <path d="M2,4 L12,1 L25,5 L40,2 L60,4 L75,1 L88,5 L97,2 L99,20 L96,40 L100,60 L97,80 L96,96 L85,99 L70,95 L50,98 L30,94 L15,98 L4,95 L1,80 L4,60 L0,40 L3,20 Z" />
              </svg>
              {t("hero.promo.dont_miss")}
            </span>
          </div>

          {/* ── Row 3: CTA Buttons (centered with content above) ── */}
          <div
            className="flex flex-row gap-5"
            dir={isRTL ? 'rtl' : 'ltr'}
          >
            <Link href="/courses">
              <button
                className="flex items-center justify-center gap-3 px-10 py-4 rounded-xl font-bold bg-[#E8C468] text-[#211A08] hover:bg-[#F4DE90] transition-all duration-300 shadow-[0_8px_25px_rgba(232,196,104,0.25)] hover:shadow-[0_12px_35px_rgba(232,196,104,0.35)] hover:-translate-y-0.5"
                style={{ fontFamily: 'var(--font-amiri), serif', fontSize: '17px' }}
              >
                {t("hero.cta.join")}
                <ArrowRight className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            </Link>
            <Link href="/download">
              <button
                className="px-10 py-4 rounded-xl font-medium text-white/90 border border-white/[0.35] bg-transparent hover:bg-white/10 hover:border-white/50 transition-all duration-300 backdrop-blur-sm"
                style={{ fontFamily: 'var(--font-amiri), serif', fontSize: '17px' }}
              >
                {t("hero.cta.app")}
              </button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
