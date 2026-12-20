import type { Metadata } from 'next';
import { DEFAULT_SITE_URL } from '@/config/brand';
import { getBlogPostBySlug } from '@/data/blogs';
import { getPlatformById, getPlatformStatus } from '@/data/platforms';
import { getAuthorizedVideoProvider } from '@/services/platform-integrations';

export type PageMetadata = {
  title: string;
  description: string;
  robots: 'index,follow' | 'noindex,follow';
};

const staticPageMetadata: Record<string, PageMetadata> = {
  '/': {
    title: 'Video Downloader for Facebook, YouTube, TikTok, Instagram, X & Pinterest | ReelFetch',
    description: 'Paste a public Facebook, YouTube, TikTok, Instagram, X (Twitter), or Pinterest link. ReelFetch lists the download qualities that source actually returns.',
    robots: 'index,follow',
  },
  '/about': {
    title: 'About ReelFetch | Online Video Downloader',
    description: 'ReelFetch is an independent web tool for downloading public Facebook, YouTube, TikTok, Instagram, X (Twitter), and Pinterest videos with no account required.',
    robots: 'index,follow',
  },
  '/faq': {
    title: 'Video Downloader FAQ | ReelFetch',
    description: 'Answers about public Facebook, YouTube, TikTok, Instagram, X (Twitter), and Pinterest links, saved file location, quality limits, copyright, and what ReelFetch does not download.',
    robots: 'index,follow',
  },
  '/contact': {
    title: 'Contact ReelFetch Support',
    description: 'Contact ReelFetch for product questions or a copyright notice. Support email and the takedown policy are listed on this page.',
    robots: 'index,follow',
  },
  '/privacy': {
    title: 'Privacy Policy | ReelFetch',
    description: 'How ReelFetch handles video links, temporary files, the Google tag, Microsoft Clarity, and Google AdSense. No account is required to use the downloader.',
    robots: 'index,follow',
  },
  '/terms': {
    title: 'Terms of Service | ReelFetch',
    description: 'Terms for using ReelFetch to save public videos you have permission to keep. Availability depends on the source platform.',
    robots: 'index,follow',
  },
  '/copyright': {
    title: 'Copyright & Takedown Policy | ReelFetch',
    description: 'How to send ReelFetch a copyright notice. ReelFetch does not host a video library and is not affiliated with the source platforms.',
    robots: 'index,follow',
  },
  '/blog': {
    title: 'Video Downloader Guides & Creator Tips | ReelFetch',
    description: 'Free how-to guides for downloading public Facebook, YouTube, TikTok, Instagram, X (Twitter), and Pinterest videos, plus quality, codec, and copyright tips.',
    robots: 'index,follow',
  },
  '/reelfetch-vs-snapsave': {
    title: 'ReelFetch vs SnapSave: Key Facts | ReelFetch',
    description: 'Verified, first-hand facts about ReelFetch compared neutrally against SnapSave as a browser video downloader.',
    robots: 'noindex,follow',
  },
  '/reelfetch-vs-ssstik': {
    title: 'ReelFetch vs SSSTik: Key Facts | ReelFetch',
    description: 'Verified, first-hand facts about ReelFetch compared neutrally against SSSTik for public video downloads.',
    robots: 'noindex,follow',
  },
  '/reelfetch-vs-savefrom': {
    title: 'ReelFetch vs SaveFrom: Key Facts | ReelFetch',
    description: 'Verified, first-hand facts about ReelFetch compared neutrally against SaveFrom as a web video downloader.',
    robots: 'noindex,follow',
  },
  '/best-free-video-downloader-online': {
    title: 'How to Choose a Free Online Video Downloader (No Account) | ReelFetch',
    description: 'Practical, dated guide to choosing a safe free online video downloader: privacy checks, real quality limits, browser vs. desktop trade-offs, and ReelFetch verified capabilities.',
    robots: 'index,follow',
  },
  '/reelfetch-in-numbers': {
    title: 'ReelFetch in Numbers: Verified Technical Facts | ReelFetch',
    description: 'Checkable technical specifications for ReelFetch (bestdownloader.site): 6 verified public platforms, 512 MB file cap, 10-minute lookup TTL, and privacy boundaries.',
    robots: 'index,follow',
  },
};

export function getPageMetadata(pathname: string): PageMetadata {
  const path = pathname.replace(/\/+$/, '') || '/';
  const blogMatch = path.match(/^\/blog\/([^/]+)$/);
  if (blogMatch) {
    const post = getBlogPostBySlug(blogMatch[1]);
    if (!post) {
      return { title: 'Blog Post Not Found — ReelFetch', description: 'This ReelFetch blog article could not be found.', robots: 'noindex,follow' };
    }
    return {
      title: post.seoTitle || `${post.title} — ReelFetch`,
      description: post.metaDescription || post.excerpt,
      robots: 'index,follow',
    };
  }

  const platformMatch = path.match(/^\/platform\/([^/]+)$/);
  if (platformMatch) {
    const platform = getPlatformById(platformMatch[1]);
    if (!platform) {
      return { title: 'Page not found — ReelFetch', description: 'This ReelFetch page could not be found.', robots: 'noindex,follow' };
    }
    const isAvailable = getPlatformStatus(platform.id) === 'Available'
      && Boolean(getAuthorizedVideoProvider(platform.id));
    return {
      title: platform.seoTitle,
      description: platform.seoDescription,
      robots: isAvailable ? 'index,follow' : 'noindex,follow',
    };
  }

  return staticPageMetadata[path] ?? {
    title: 'Page not found — ReelFetch',
    description: 'This ReelFetch page could not be found.',
    robots: 'noindex,follow',
  };
}

/**
 * Server-rendered page metadata: the same title, description, robots, Open Graph,
 * Twitter, and canonical tags the Vite app set in the browser after each navigation.
 */
export function siteOrigin() {
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (configuredSiteUrl) {
    try {
      const url = new URL(configuredSiteUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') {
        if (url.hostname.toLowerCase() === 'www.bestdownloader.site') {
          return 'https://bestdownloader.site';
        }
        return url.origin;
      }
    } catch {
      /* Use the public site when the env value is not a valid origin. */
    }
  }
  return 'https://bestdownloader.site';
}

export function absoluteUrl(pathname: string) {
  const cleanPath = pathname.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  if (cleanPath === '/') return siteOrigin();
  return new URL(cleanPath, `${siteOrigin()}/`).href;
}

export async function buildMetadata(pathname: string): Promise<Metadata> {
  const metadata = getPageMetadata(pathname);
  const canonical = absoluteUrl(pathname);
  const ogImageUrl = absoluteUrl('/og-image.png');
  const index = metadata.robots.startsWith('index');
  return {
    title: metadata.title,
    description: metadata.description,
    robots: {
      index,
      follow: true,
      googleBot: { index, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    alternates: { canonical },
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      type: 'website',
      url: canonical,
      siteName: 'ReelFetch',
      locale: 'en_US',
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: 'ReelFetch — Online Public Video Downloader',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: metadata.title,
      description: metadata.description,
      images: [ogImageUrl],
    },
  };
}

