import { MetadataRoute } from 'next'
import { SITE_URL } from '@/shared/seo/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Private or per-account pages: nothing for Google there.
      disallow: [
        '/admin/', '/api/', '/login', '/register', '/profile', '/teacher/', '/verify/',
        '/courses/*/checkout', '/courses/*/success', '/courses/*/classroom', '/courses/*/recording', '/courses/*/certificate',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}
