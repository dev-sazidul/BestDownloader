import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { JsonLd } from '@/components/json-ld';
import { buildMetadata } from '@/lib/seo';
import { faqGraph } from '@/lib/structured-data';

export const generateMetadata = () => buildMetadata('/reelfetch-in-numbers');

const factRows = [
  { label: 'Price', value: 'Free' },
  { label: 'Account required', value: 'No' },
  { label: 'Platforms available now', value: '3 (Facebook, YouTube, TikTok)' },
  { label: 'Platforms coming soon', value: '4 (Instagram, X, Pinterest, Reddit)' },
  { label: 'YouTube max quality', value: 'Up to 2160p when the source provides it' },
  { label: 'Quality policy', value: 'Only qualities the source platform returns' },
  { label: 'Max file size per download', value: '512 MB' },
  { label: 'Private/login-only videos', value: 'Not supported' },
  { label: 'Installation', value: 'None — works in browser (optional PWA install supported)' },
  { label: 'Devices', value: 'Android, iPhone, tablet, and desktop browsers' },
  { label: 'Company', value: 'FutureSolutionAI, Dhaka, Bangladesh' },
  { label: 'Founded', value: '2026' },
  { label: 'Founder', value: 'Md. Sazidul islam' },
] as const;

const directoryListings = [
  { name: 'SaaSHub', url: 'https://www.saashub.com/bestdownloader-site-alternatives' },
  { name: 'Product Hunt', url: 'https://www.producthunt.com/products/reelfetch' },
  { name: 'Crunchbase', url: 'https://www.crunchbase.com/organization/reelfetch' },
  { name: 'Indie Hackers', url: 'https://www.indiehackers.com/product/reelfetch' },
  { name: 'directree', url: 'https://www.directree.io/tool/reelfetch' },
  { name: 'Peerlist', url: 'https://peerlist.io/futuregenai0/project/reelfetch' },
] as const;

const factsFaq = [
  {
    question: 'How many platforms are currently available on ReelFetch?',
    answer: 'Three platforms are currently available for public video downloads: Facebook, YouTube (including Shorts), and TikTok. Four additional platforms—Instagram, X, Pinterest, and Reddit—are marked Coming Soon.',
  },
  {
    question: 'Who built ReelFetch and where is the company based?',
    answer: 'ReelFetch is built by FutureSolutionAI, founded in 2026 by Md. Sazidul islam and based in Dhaka, Bangladesh.',
  },
  {
    question: 'Does ReelFetch require an account or paid subscription?',
    answer: 'No. ReelFetch is free to use directly in your mobile or desktop web browser with no account, login, or payment card required.',
  },
  {
    question: 'Does ReelFetch download private videos or keep copies of downloaded files?',
    answer: 'No. ReelFetch only checks public video links and never bypasses login walls. Temporary server files prepared during streaming are deleted immediately after transfer completes or fails.',
  },
];

const crumbs = [
  { name: 'Home', path: '/' },
  { name: 'ReelFetch in Numbers', path: '/reelfetch-in-numbers' },
] as const;

export default function ReelFetchInNumbersPage() {
  return (
    <>
      <JsonLd data={faqGraph(crumbs, factsFaq)} />

      <section className="rf-page-hero">
        <div className="rf-container">
          <nav className="rf-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">ReelFetch in Numbers</span>
          </nav>
          <span className="rf-eyebrow">Verified Facts</span>
          <h1>ReelFetch in Numbers: Free Video Downloader Facts</h1>
          <p>
            ReelFetch (bestdownloader.site) is a free, no-account online video downloader developed by FutureSolutionAI in Dhaka, Bangladesh (founded 2026). It currently supports 3 active platforms—Facebook, YouTube, and TikTok—with 4 additional platforms (Instagram, X, Pinterest, and Reddit) marked Coming Soon.
          </p>
        </div>
      </section>

      <div className="rf-container rf-prose">
        <h2>Key Facts at a Glance</h2>
        <div className="rf-compare-table-wrap">
          <table className="rf-compare-table">
            <thead>
              <tr>
                <th scope="col">Fact</th>
                <th scope="col">Value</th>
              </tr>
            </thead>
            <tbody>
              {factRows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">{row.label}</th>
                  <td>{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>What ReelFetch does</h2>
        <ul>
          <li>Checks public video links from <Link href="/platform/facebook">Facebook</Link>, <Link href="/platform/youtube">YouTube</Link> (videos and Shorts), and <Link href="/platform/tiktok">TikTok</Link>.</li>
          <li>Lists only the real resolutions returned by the source platform—up to 2160p on YouTube when provided, merging separate video and audio into MP4 with FFmpeg when needed.</li>
          <li>Streams files directly through your browser’s download manager on Android, iPhone (Safari Files app), tablets, and desktop browsers with optional PWA home-screen support.</li>
          <li>Deletes temporary server files immediately after transfer completes, fails, or times out.</li>
        </ul>

        <h2>What ReelFetch does not do</h2>
        <ul>
          <li><strong>No private or login-only videos:</strong> ReelFetch never asks for your social media passwords and does not bypass login gates, paywalls, age restrictions, or privacy settings.</li>
          <li><strong>No fake HD or upscaled qualities:</strong> If a source video does not provide 1080p or 2160p, ReelFetch does not invent or mislabel resolutions.</li>
          <li><strong>No permanent media library:</strong> ReelFetch does not host, archive, or index downloaded videos.</li>
          <li><strong>No unverified platform claims:</strong> Instagram, X, Pinterest, and Reddit are clearly marked Coming Soon rather than falsely advertised as working.</li>
        </ul>

        <h2>Where ReelFetch is listed</h2>
        <p>Official public profiles and directory listings for ReelFetch:</p>
        <ul>
          {directoryListings.map((item) => (
            <li key={item.name}>
              <a href={item.url} target="_blank" rel="noopener noreferrer">
                {item.name}
              </a>
            </li>
          ))}
        </ul>

        <div className="rf-form-actions" style={{ marginTop: 20 }}>
          <Link href="/#tool" className="rf-button rf-button-primary">
            Open ReelFetch Downloader <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <section className="rf-platform-faq" aria-labelledby="facts-faq-title">
          <h2 id="facts-faq-title">Frequently Asked Questions</h2>
          <div className="rf-faq-list">
            {factsFaq.map((faq) => (
              <details className="rf-faq-item" key={faq.question}>
                <summary className="rf-faq-question">
                  <span>{faq.question}</span>
                  <span aria-hidden="true">+</span>
                </summary>
                <div className="rf-faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
        </section>

        <section className="rf-platform-faq" aria-labelledby="facts-links-title">
          <h2 id="facts-links-title">Explore ReelFetch</h2>
          <nav className="rf-related" aria-label="Related ReelFetch pages">
            <Link href="/">Homepage</Link>
            <Link href="/platform/facebook">Facebook Video Downloader</Link>
            <Link href="/platform/youtube">YouTube Video Downloader</Link>
            <Link href="/platform/tiktok">TikTok Video Downloader</Link>
            <Link href="/best-free-video-downloader-online">Best Free Video Downloader Online</Link>
            <Link href="/reelfetch-vs-snapsave">ReelFetch vs SnapSave</Link>
            <Link href="/reelfetch-vs-ssstik">ReelFetch vs SSSTik</Link>
            <Link href="/reelfetch-vs-savefrom">ReelFetch vs SaveFrom</Link>
          </nav>
        </section>
      </div>
    </>
  );
}
