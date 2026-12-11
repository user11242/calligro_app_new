/** The one address Google should see (calligroacademy.com redirects here). */
export const SITE_URL = "https://www.calligroacademy.com";
export const SITE_NAME = "كاليغرو | Calligro Academy";

export const HOME_TITLE = "كاليغرو – تعلّم الخط العربي أونلاين مع أمهر الخطاطين";
export const HOME_DESCRIPTION =
  "أكاديمية كاليغرو لتعليم الخط العربي أونلاين: دورات مباشرة في خط الرقعة والنسخ والديواني والثلث مع خطاطين محترفين، تسجيلات للحصص، وشهادة إتمام. خصم 50% على جميع الدورات.";
export const OG_IMAGE = "/assets/images/Logo.png";

/** Keep a description short enough for Google's snippet. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : t.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

/** A course banner is either a full URL or a path under /public. */
export function absoluteImage(src: unknown): string {
  if (typeof src !== "string" || !src) return `${SITE_URL}${OG_IMAGE}`;
  if (/^https?:\/\//.test(src)) return src;
  return `${SITE_URL}/${src.replace(/^\/+/, "")}`;
}

/** Calligro's official pages elsewhere: shown in the footer and told to Google as the same brand. */
export const BRAND_PROFILES = {
  instagram: "https://www.instagram.com/calligro.official/",
  facebook: "https://www.facebook.com/p/Calligro-61595460302148/",
  appStore: "https://apps.apple.com/app/calligro-learn-calligraphy/id6761537808",
  googlePlay: "https://play.google.com/store/apps/details?id=com.yazan.calligro_app",
} as const;
