import { MetadataRoute } from 'next'
import { SITE_URL } from '@/shared/seo/site'
import { getSeoIndex } from '@/shared/seo/catalog.server'
import { SCRIPTS } from '@/features/learn/domain/scripts'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const page = (path: string, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'], priority: number) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency,
    priority,
  })
  const { courses, teachers } = await getSeoIndex()

  return [
    page('', 'daily', 1),
    page('/courses', 'daily', 0.9),
    page('/learn', 'weekly', 0.9),
    ...SCRIPTS.map((s) => page(`/learn/${s.slug}`, 'weekly', 0.85)),
    page('/teachers', 'weekly', 0.8),
    page('/about', 'monthly', 0.7),
    page('/download', 'monthly', 0.6),
    ...courses.map((c) => ({
      url: `${SITE_URL}/courses/${c.id}`,
      lastModified: c.updatedAt ?? now,
      changeFrequency: 'weekly' as const,
      priority: c.open ? 0.8 : 0.5,
    })),
    ...teachers.map((t) => ({
      url: `${SITE_URL}/teachers/${t.uid}`,
      lastModified: t.updatedAt ?? now,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    page('/terms', 'yearly', 0.3),
    page('/privacy', 'yearly', 0.3),
    page('/refund', 'yearly', 0.3),
  ]
}
