import { brand, DEFAULT_SITE_URL } from '@/config/brand';
import type { BlogPost } from '@/data/blogs';
import { fullFaq, homeFaq } from '@/content/site';
import { getPlatformById, platformRegistry } from '@/data/platforms';
import { absoluteUrl, siteOrigin } from '@/lib/seo';

const ORGANIZATION_SAME_AS = [
  'https://www.saashub.com/bestdownloader-site-alternatives',
  'https://www.producthunt.com/products/reelfetch',
  'https://www.crunchbase.com/organization/reelfetch',
  'https://www.indiehackers.com/product/reelfetch',
  'https://www.directree.io/tool/reelfetch',
  'https://peerlist.io/futuregenai0/project/reelfetch',
] as const;

export function buildOrganizationNode(origin = siteOrigin()) {
  return {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: 'FutureSolutionAI',
    url: `${origin}/`,
    logo: `${origin}/icons/icon-512.png`,
    foundingDate: '2026',
    founder: {
      '@type': 'Person',
      name: 'Md. Sazidul islam',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Dhaka',
      addressCountry: 'BD',
    },
    sameAs: [...ORGANIZATION_SAME_AS],
  };
}

export const PARENT_ORGANIZATION = buildOrganizationNode(DEFAULT_SITE_URL);

export function getBlogPostJsonLd(post: BlogPost) {
  const postUrl = `${DEFAULT_SITE_URL}/blog/${post.slug}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${postUrl}#article`,
    isPartOf: {
      '@type': 'WebPage',
      '@id': postUrl,
    },
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: `${DEFAULT_SITE_URL}${post.image}`,
    url: postUrl,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt || post.publishedAt,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': postUrl,
    },
    author: post.authorName
      ? [
          { '@type': 'Organization', name: 'FutureSolutionAI', url: `${DEFAULT_SITE_URL}/` },
          { '@type': 'Person', name: post.authorName },
        ]
      : {
          '@type': 'Organization',
          name: 'FutureSolutionAI Editorial Team',
          url: 'https://futuresolutionai.com',
        },
    publisher: PARENT_ORGANIZATION,
    keywords: post.tags.join(', '),
    articleSection: post.category,
    inLanguage: 'en-US',
  };
}

export function getBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

type Crumb = { name: string; path: string };

function crumbList(crumbs: readonly Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

function faqPage(items: { question: string; answer: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

export function siteGraph() {
  const origin = siteOrigin();
  const org = buildOrganizationNode(origin);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        name: 'ReelFetch',
        url: `${origin}/`,
        description: 'Web tool for checking public video links and downloading available qualities.',
        publisher: { '@id': `${origin}/#organization` },
      },
    ],
  };
}

export function homeGraph() {
  const origin = siteOrigin();
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${origin}/#webapp`,
        name: 'ReelFetch',
        url: `${origin}/`,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Any (web browser)',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: 'Free online video downloader for public Facebook, YouTube, TikTok, Instagram, X (Twitter), and Pinterest videos, Reels, and Shorts. No account required.',
        featureList: [
          'Facebook video and Reel downloads',
          'YouTube video and Shorts downloads',
          'TikTok video downloads',
          'Instagram Reel and public video post downloads',
          'X (Twitter) public video post downloads',
          'Pinterest public video pin downloads',
        ],
        publisher: { '@id': `${origin}/#organization` },
      },
      faqPage(homeFaq),
    ],
  };
}

export function getFaqOnlyJsonLd(items: { question: string; answer: string }[]) {
  return { '@context': 'https://schema.org', ...faqPage(items) };
}

export function breadcrumbGraph(crumbs: readonly Crumb[]) {
  return { '@context': 'https://schema.org', ...crumbList(crumbs) };
}

export function faqGraph(crumbs: readonly Crumb[], items: { question: string; answer: string }[]) {
  return { '@context': 'https://schema.org', '@graph': [crumbList(crumbs), faqPage(items)] };
}

const howToTitleByPlatform: Record<string, string> = {
  facebook: 'How to download a public Facebook video or Reel with ReelFetch',
  youtube: 'How to download a public YouTube video or Short with ReelFetch',
  tiktok: 'How to download a public TikTok video with ReelFetch',
  instagram: 'How to download a public Instagram Reel or video with ReelFetch',
  x: 'How to download a public X (Twitter) video with ReelFetch',
  pinterest: 'How to download a public Pinterest video pin with ReelFetch',
};

const howToStepNames = ['Copy the link', 'Paste into ReelFetch', 'Choose quality and download'] as const;

export function platformGraph(slug: string) {
  const platform = getPlatformById(slug);
  if (!platform) return null;
  const graph: Record<string, unknown>[] = [
    crumbList([
      { name: 'Home', path: '/' },
      { name: platform.name, path: `/platform/${platform.id}` },
    ]),
    faqPage(platform.faqs),
  ];

  if (platform.status === 'Available' && platform.steps.length > 0) {
    graph.push({
      '@type': 'HowTo',
      name: howToTitleByPlatform[platform.id] ?? `How to download a public ${platform.name} video with ReelFetch`,
      totalTime: 'PT1M',
      step: platform.steps.map((text, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: howToStepNames[index] ?? `Step ${index + 1}`,
        text,
      })),
    });
  }

  return { '@context': 'https://schema.org', '@graph': graph };
}

export const infoCrumbs = {
  about: [{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }],
  faq: [{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq' }],
  contact: [{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }],
  privacy: [{ name: 'Home', path: '/' }, { name: 'Privacy Policy', path: '/privacy' }],
  terms: [{ name: 'Home', path: '/' }, { name: 'Terms of Service', path: '/terms' }],
  copyright: [{ name: 'Home', path: '/' }, { name: 'Copyright', path: '/copyright' }],
} as const;

export function relatedPlatforms(currentId: string) {
  return platformRegistry.filter((platform) => platform.id !== currentId);
}

export const faqItems = fullFaq;
