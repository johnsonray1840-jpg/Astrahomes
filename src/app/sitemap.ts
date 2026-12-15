import type { MetadataRoute } from 'next';
import { getPublicSiteContext, listPublishedProperties } from '@/lib/db/public-repository';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';
  const [ctx, published] = await Promise.all([
    getPublicSiteContext(),
    listPublishedProperties({ pageSize: 100 }),
  ]);

  const staticRoutes = [
    '',
    '/properties',
    '/locations',
    '/enquire',
    '/sell',
    '/about',
    '/founders',
    '/contact',
    '/privacy',
    '/terms',
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1 : 0.8,
  }));

  const locationRoutes = ctx.locations.map((loc) => ({
    url: `${siteUrl}/locations/${loc.slug}`,
    lastModified: new Date(),
    changeFrequency: 'weekly' as const,
    priority: 0.75,
  }));

  const propertyRoutes = published.items.map((prop) => ({
    url: `${siteUrl}/properties/${prop.slug}`,
    lastModified: new Date(prop.updated_at),
    changeFrequency: 'daily' as const,
    priority: 0.9,
  }));

  return [...staticRoutes, ...locationRoutes, ...propertyRoutes];
}
