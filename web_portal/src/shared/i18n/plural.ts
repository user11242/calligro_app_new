/**
 * "{n} reviews" with the right plural form. Keys: `${base}.one|two|few|other` (Arabic needs all
 * four: تقييم واحد، تقييمان، 3 تقييمات، 11 تقييماً); a missing form falls back to `.other`.
 */
export function countText(t: (key: string) => string, base: string, n: number, locale: string): string {
  const form = new Intl.PluralRules(locale).select(n);
  const key = `${base}.${form === "one" || form === "two" || form === "few" ? form : "other"}`;
  const text = t(key) === key ? t(`${base}.other`) : t(key);
  return text.replace("{n}", String(n));
}

/** "Arabic, English" in the page's language, from codes like ["ar", "en"]. */
export function languageNames(codes: string[], locale: string): string {
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([locale], { type: "language" });
  } catch {
    names = null;
  }
  const list = codes.map((c) => names?.of(c) ?? c);
  try {
    return new Intl.ListFormat(locale, { style: "short", type: "conjunction" }).format(list);
  } catch {
    return list.join(locale === "ar" ? "، " : ", ");
  }
}
