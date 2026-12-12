"use client";
import Link from "next/link";
import { useTranslation } from "@/shared/i18n/useTranslation";
import { BRAND_PROFILES } from "@/shared/seo/site";

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { t } = useTranslation();

  return (
    <footer className="bg-primary py-10 px-6 border-t border-white/10 relative overflow-hidden">
      <div className="max-w-[1400px] mx-auto relative z-10">
        <div className="flex flex-col md:flex-row items-start justify-between gap-12 mb-10">
          {/* Left: Brand Identity */}
          <div className="space-y-4">
            <Link href="/" className="text-3xl font-black font-outfit uppercase tracking-tighter text-white hover:opacity-80 transition-opacity">
              Calligro
            </Link>
            <p className="text-sm font-bold text-white/60">{t("footer.brand_line")}</p>
            <p className="text-[9px] font-black uppercase tracking-[4px] text-white/30">
               {t("footer.academy_portal")} &copy; {currentYear}
            </p>
          </div>

          {/* Right: Categorized Links */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-12 gap-y-6">
            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-[2px] text-white/40">{t("footer.academic")}</h3>
              <ul className="space-y-1.5 flex flex-col">
                <Link href="/courses" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("nav.courses")}</Link>
                <Link href="/teachers" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("nav.teachers")}</Link>
                <Link href="/learn" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("footer.learn")}</Link>
              </ul>
            </div>
            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-[2px] text-white/40">{t("footer.support")}</h3>
              <ul className="space-y-1.5 flex flex-col">
                <Link href="/login" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("footer.portal")}</Link>
                <Link href="mailto:calligro.team@gmail.com" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("footer.contact")}</Link>
              </ul>
            </div>
            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-[2px] text-white/40">{t("footer.follow")}</h3>
              <ul className="space-y-1.5 flex flex-col">
                <a href={BRAND_PROFILES.instagram} target="_blank" rel="noopener" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">Instagram</a>
                <a href={BRAND_PROFILES.facebook} target="_blank" rel="noopener" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">Facebook</a>
                <a href={BRAND_PROFILES.appStore} target="_blank" rel="noopener" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">App Store</a>
                <a href={BRAND_PROFILES.googlePlay} target="_blank" rel="noopener" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">Google Play</a>
              </ul>
            </div>
            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-[2px] text-white/40">{t("footer.legal_title")}</h3>
              <ul className="space-y-1.5 flex flex-col">
                <Link href="/terms" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("footer.terms")}</Link>
                <Link href="/privacy" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("footer.privacy")}</Link>
                <Link href="/refund" className="text-xs font-bold text-white hover:text-white/70 transition-colors uppercase tracking-widest">{t("footer.refund")}</Link>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Tagline */}
        <div className="pt-8 border-t border-white/5 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-[10px] font-medium text-white/20 italic font-serif">
            {t("footer.tagline")}
          </p>
          <div className="flex items-center gap-4 text-[9px] font-black text-white/10 tracking-[5px] uppercase">
             {t("footer.values")}
          </div>
        </div>
      </div>
    </footer>
  );
}
