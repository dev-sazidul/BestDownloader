import type { CSSProperties, ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { JsonLd } from '@/components/json-ld';
import { Providers } from '@/app/providers';
import { brand } from '@/config/brand';
import appleSplash from '@/config/apple-splash.json';
import pwaConfig from '../../pwa.config.json';
import { siteGraph } from '@/lib/structured-data';
import { siteOrigin } from '@/lib/seo';
import '@/index.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  applicationName: 'ReelFetch',
  appleWebApp: {
    capable: true,
    title: pwaConfig.shortName,
    statusBarStyle: 'default',
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: pwaConfig.themeColor,
};

const brandColors = {
  '--rf-accent': brand.accent,
  '--rf-accent-hover': brand.accentHover,
  '--rf-navy': brand.navy,
} as CSSProperties;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.className} style={brandColors}>
      <head>
        <script
          id="rf-consent-default"
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var raw=localStorage.getItem('rf-cookie-consent');var granted=raw==='accepted';if(!granted&&raw&&raw.charAt(0)==='{'){var p=JSON.parse(raw);granted=!!(p&&p.version===1&&p.choice==='accepted');}window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag('consent','default',{ad_storage:granted?'granted':'denied',ad_user_data:granted?'granted':'denied',ad_personalization:granted?'granted':'denied',analytics_storage:granted?'granted':'denied',wait_for_update:500});window['ga-disable-G-V30LSQ672C']=!granted;window.adsbygoogle=window.adsbygoogle||[];window.adsbygoogle.requestNonPersonalizedAds=granted?0:1;}catch(e){window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});window['ga-disable-G-V30LSQ672C']=true;window.adsbygoogle=window.adsbygoogle||[];window.adsbygoogle.requestNonPersonalizedAds=1;}})();`,
          }}
        />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        {appleSplash.map((splash) => (
          <link key={`${splash.href}-${splash.media}`} rel="apple-touch-startup-image" href={splash.href} media={splash.media} />
        ))}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5871594289590523"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <JsonLd data={siteGraph()} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
