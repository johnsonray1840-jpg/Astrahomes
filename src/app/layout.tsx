import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#151515',
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Astra Homes — Exceptional Properties. Thoughtfully Represented.',
    template: '%s | Astra Homes Lagos',
  },
  description:
    'Astra Homes is a private luxury real estate brokerage and property advisory platform in Lagos, Nigeria, representing residential, land, and commercial properties exclusively for sale.',
  openGraph: {
    type: 'website',
    locale: 'en_NG',
    url: siteUrl,
    siteName: 'Astra Homes',
    title: 'Astra Homes — Exceptional Properties. Thoughtfully Represented.',
    description:
      'A considered collection of exceptional properties across Lagos, thoughtfully represented for those who value distinction, location and lasting value.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Astra Homes — Exceptional Properties. Thoughtfully Represented.',
    description:
      'Private property representation and acquisition advisory across Lagos’s premier residential and commercial enclaves.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
      <body className="min-h-dvh flex flex-col bg-ivory text-charcoal antialiased">
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
