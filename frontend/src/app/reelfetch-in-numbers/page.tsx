import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { JsonLd } from '@/components/json-ld';
import { buildMetadata } from '@/lib/seo';
import { faqGraph } from '@/lib/structured-data';

export const generateMetadata = () => buildMetadata('/reelfetch-in-numbers');

const factRows = [
  { label: 'Last verified', value: 'December 20, 2026' },
  { label: 'Official website', value: 'https://bestdownloader.site' },
  { label: 'Price', value: 'Free (no paywalls or paid tiers)' },
  { label: 'Account or login required', value: 'No' },
  { label: 'Verified public platforms', value: '6 (Facebook, YouTube, TikTok, Instagram, X, Pinterest)' },
  { label: 'Supported URL families', value: 'Facebook watch/reel/fb.watch; YouTube watch/shorts/youtu.be; TikTok video; Instagram /reel/, /reels/, /p/ video, /tv/; X/Twitter /status/; Pinterest /pin/ video' },
  { label: 'Maximum file size per download', value: '512 MB' },
  { label: 'In-memory lookup expiration', value: '10 minutes (600 seconds)' },
  { label: 'Per-download transfer timeout', value: '120 seconds' },
  { label: 'Quality policy', value: 'Only real qualities returned by the source (YouTube up to 2160p when provided; FFmpeg audio/video merge into MP4 when separate)' },
  { label: 'Watermark added by ReelFetch', value: 'None' },
  { label: 'Private / login-only / DRM videos', value: 'Not supported' },
  { label: 'Installation required', value: 'None — browser-based (optional PWA support)' },
  { label: 'Operator', value: 'FutureSolutionAI, Dhaka, Bangladesh (founded 2026; Founder: Md. Sazidul islam)' },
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
    question: 'How many platforms are verified and active on ReelFetch?',
    answer: 'Six public video platforms are verified and active as of December 20, 2026: Facebook, YouTube (including Shorts), TikTok, Instagram (public Reels and video posts), X (Twitter), and Pinterest (public video pins).',
  },
  {
    question: 'What are ReelFetch’s technical file size and storage limits?',
    answer: 'Each download is capped at 512 MB with a 120-second server transfer timeout. Lookup metadata expires from server memory after 10 minutes, and temporary streaming files are deleted immediately after transfer completes or fails.',
  },
  {
    question: 'Who operates ReelFetch and where is the team based?',
    answer: 'ReelFetch (bestdownloader.site) is a product of FutureSolutionAI, founded in 2026 by Md. Sazidul islam and based in Dhaka, Bangladesh.',
  },
  {
    question: 'Does ReelFetch download private videos or keep copies of user downloads?',
    answer: 'No. ReelFetch only checks public video links without login cookies and never bypasses access controls. It does not host or archive downloaded videos.',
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
          <span className="rf-eyebrow">Verified Technical Facts</span>
          <h1>ReelFetch in Numbers: Verified Technical Facts</h1>
          <p>
            Checkable engineering facts about ReelFetch at bestdownloader.site (last verified December 20, 2026): 6 active public platforms, a 512 MB per-file limit, 10-minute lookup expiry, zero account requirement, and no hosted video archive.
          </p>
        </div>
      </section>

      <div className="rf-container rf-prose">
        <h2>Verifiable Specifications</h2>
        <div className="rf-compare-table-wrap">
          <table className="rf-compare-table">
            <thead>
              <tr>
                <th scope="col">Specification</th>
                <th scope="col">Verified Value</th>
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
          <li>Checks public video links from <Link href="/platform/facebook">Facebook</Link>, <Link href="/platform/youtube">YouTube</Link> (videos and Shorts), <Link href="/platform/tiktok">TikTok</Link>, <Link href="/platform/instagram">Instagram</Link> (public Reels and video posts), <Link href="/platform/x">X (Twitter)</Link>, and <Link href="/platform/pinterest">Pinterest</Link> (public video pins).</li>
          <li>Lists only the real resolutions returned by the source platform—up to 2160p on YouTube when provided—merging separate video and audio into MP4 with FFmpeg when required.</li>
          <li>Streams files directly through your browser’s download manager on Android, iPhone (Safari Files app), tablets, and desktop browsers.</li>
          <li>Deletes temporary server files immediately after transfer completes, fails, or times out.</li>
        </ul>

        <h2>What ReelFetch does not do</h2>
        <ul>
          <li><strong>No private or login-only videos:</strong> ReelFetch never asks for social media passwords or cookies and does not bypass login gates, paywalls, age restrictions, or privacy settings.</li>
          <li><strong>No fake HD or upscaled qualities:</strong> If a source video does not provide 1080p or 2160p, ReelFetch never invents or mislabels resolutions.</li>
          <li><strong>No permanent media library:</strong> ReelFetch does not host, archive, or index downloaded videos.</li>
          <li><strong>No unverified platform claims:</strong> ReelFetch only lists platforms whose unauthenticated public video extraction has been verified.</li>
        </ul>

        <h2>Public Directory Profiles</h2>
        <p>Official profiles where ReelFetch is listed:</p>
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
            <Link href="/platform/instagram">Instagram Video Downloader</Link>
            <Link href="/platform/x">X (Twitter) Video Downloader</Link>
            <Link href="/platform/pinterest">Pinterest Video Downloader</Link>
            <Link href="/best-free-video-downloader-online">How to Choose a Video Downloader</Link>
            <Link href="/about">About &amp; Editorial Policy</Link>
            <Link href="/copyright">Copyright &amp; DMCA Policy</Link>
          </nav>
        </section>
      </div>
    </>
  );
}
