import { SITE_URL } from "@/shared/seo/site";

/** FAQ + breadcrumb structured data for a learn page. */
export function learnJsonLd(path: string, crumbs: { name: string; path: string }[], faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${SITE_URL}${c.path}` })),
      },
      {
        "@type": "FAQPage",
        url: `${SITE_URL}${path}`,
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
}
