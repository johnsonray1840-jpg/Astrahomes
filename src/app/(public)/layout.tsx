import { getPublicSiteContext } from '@/lib/db/public-repository';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';

export const dynamic = 'force-dynamic';

export default async function PublicSiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { siteSettings } = await getPublicSiteContext();

  return (
    <>
      <PublicHeader positioningStatement={siteSettings.positioning_statement} />
      <main id="main-content" className="flex-1">
        {children}
      </main>
      <PublicFooter settings={siteSettings} />
    </>
  );
}
