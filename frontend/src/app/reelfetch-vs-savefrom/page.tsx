import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { JsonLd } from '@/components/json-ld';
import { buildMetadata } from '@/lib/seo';
import { faqGraph } from '@/lib/structured-data';

export const generateMetadata = () => buildMetadata('/reelfetch-vs-savefrom');

const comparisonRows = [
  { feature: 'Price', reelfetch: 'Free', savefrom: 'Free (check SaveFrom for current tiers)' },
  { feature: 'Account required', reelfetch: 'No', savefrom: 'No' },
  { feature: 'Facebook', reelfetch: 'Yes (public videos & Reels)', savefrom: 'Check SaveFrom' },
  { feature: 'YouTube', reelfetch: 'Yes (public videos & Shorts)', savefrom: 'Check SaveFrom' },
  { feature: 'TikTok', reelfetch: 'Yes (public videos)', savefrom: 'Check SaveFrom' },
  { feature: 'Instagram', reelfetch: 'Coming Soon', savefrom: 'Check SaveFrom' },
  { feature: 'Browser extension', reelfetch: 'No extension (web only)', savefrom: 'Known for optional helper extensions (check SaveFrom)' },
  { feature: 'Max quality', reelfetch: 'What the source returns (YouTube up to 2160p when provided)', savefrom: 'Check SaveFrom' },
  { feature: 'Ads/popups', reelfetch: 'Standard display ads; no fake download popups', savefrom: 'Check SaveFrom' },
  { feature: 'Private videos', reelfetch: 'No (public links only)', savefrom: 'Check SaveFrom' },
] as const;

const comparisonFaq = [
  {
    question: 'What is the main difference between ReelFetch and SaveFrom?',
    answer: 'SaveFrom is a long-running multi-site downloader, while ReelFetch is a newer, web-only free tool focused specifically on public Facebook, YouTube (including Shorts), and TikTok videos with no account or browser extension required.',
  },
  {
    question: 'Do I need a browser extension to use ReelFetch?',
    answer: 'No. ReelFetch runs completely in your mobile or desktop web browser with no software or extension install required.',
  },
  {
    question: 'Which platforms does ReelFetch currently support?',
    answer: 'ReelFetch currently supports public Facebook, YouTube, and TikTok videos. Instagram, X, Pinterest, and Reddit are marked Coming Soon.',
  },
  {
    question: 'What is the maximum video quality on ReelFetch?',
    answer: 'ReelFetch lists only the real resolutions that the source platform returns for that link — up to 2160p on YouTube when provided — without faking unavailable HD options.',
  },
  {
    question: 'Can ReelFetch download private or login-only videos?',
    answer: 'No. ReelFetch only checks public video links and does not log into accounts or bypass access controls. Check SaveFrom for its current policies on restricted videos.',
  },
];

const crumbs = [
  { name: 'Home', path: '/' },
  { name: 'ReelFetch vs SaveFrom', path: '/reelfetch-vs-savefrom' },
] as const;

export default function ReelFetchVsSaveFromPage() {
  return (
    <>
      <JsonLd data={faqGraph(crumbs, comparisonFaq)} />

      <section className="rf-page-hero">
        <div className="rf-container">
          <nav className="rf-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">ReelFetch vs SaveFrom</span>
          </nav>
          <span className="rf-eyebrow">Comparison</span>
          <h1>ReelFetch vs SaveFrom: Free Video Downloader Comparison</h1>
          <p>
            SaveFrom is a long-running multi-site video downloader known across desktop browsers, while ReelFetch is a newer free, no-account web tool focused on public Facebook, YouTube, and TikTok videos and Shorts/Reels. Choose ReelFetch for a clean web-only workflow with honest quality limits across those three platforms; choose SaveFrom if you already prefer its broader legacy toolset.
          </p>
        </div>
      </section>

      <div className="rf-container rf-prose">
        <h2>Side-by-Side Comparison</h2>
        <div className="rf-compare-table-wrap">
          <table className="rf-compare-table">
            <thead>
              <tr>
                <th scope="col">Feature</th>
                <th scope="col">ReelFetch</th>
                <th scope="col">SaveFrom</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.feature}>
                  <th scope="row">{row.feature}</th>
                  <td>{row.reelfetch}</td>
                  <td>{row.savefrom}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h2>Where ReelFetch is better</h2>
        <ul>
          <li>
            <strong>Web-only simplicity across three key platforms:</strong> Paste public links from{' '}
            <Link href="/platform/facebook">Facebook</Link>, <Link href="/platform/youtube">YouTube</Link>, or{' '}
            <Link href="/platform/tiktok">TikTok</Link> directly in your browser with no extension install.
          </li>
          <li>
            <strong>Honest quality disclosure:</strong> Shows only the real qualities returned by the source (up to 2160p on YouTube when available, merged into MP4 with FFmpeg when required) with no fake HD promises.
          </li>
          <li>
            <strong>Native browser streaming:</strong> Streams downloads directly to your browser Downloads folder (or the Files app on iPhone Safari) without buffering large files in tab memory.
          </li>
          <li>
            <strong>Clear availability labels:</strong> Platforms not yet verified (Instagram, X, Pinterest, Reddit) are explicitly marked Coming Soon.
          </li>
        </ul>

        <h2>Where SaveFrom may be better</h2>
        <ul>
          <li>
            <strong>Long-running familiarity:</strong> SaveFrom has been around for many years and is familiar to users who already know its workflow and helper extensions.
          </li>
          <li>
            <strong>Potentially wider site list:</strong> Depending on your region and target site, SaveFrom may support additional websites beyond ReelFetch’s three active platforms. Check SaveFrom directly for current availability.
          </li>
        </ul>

        <h2>Verdict</h2>
        <p>
          Choose <strong>ReelFetch</strong> if you want a clean, free, no-account, web-only downloader for public Facebook, YouTube, and TikTok videos with truthful quality options. Choose <strong>SaveFrom</strong> if you prefer a long-running multi-site downloader and check its site for current platform coverage.
        </p>
        <div className="rf-form-actions" style={{ marginTop: 18 }}>
          <Link href="/#tool" className="rf-button rf-button-primary">
            Open ReelFetch Downloader <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <section className="rf-platform-faq" aria-labelledby="compare-savefrom-faq-title">
          <h2 id="compare-savefrom-faq-title">Frequently Asked Questions</h2>
          <div className="rf-faq-list">
            {comparisonFaq.map((faq) => (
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

        <section className="rf-platform-faq" aria-labelledby="compare-savefrom-links-title">
          <h2 id="compare-savefrom-links-title">Explore ReelFetch</h2>
          <nav className="rf-related" aria-label="Related ReelFetch pages">
            <Link href="/">Homepage</Link>
            <Link href="/platform/facebook">Facebook Video Downloader</Link>
            <Link href="/platform/youtube">YouTube Video Downloader</Link>
            <Link href="/platform/tiktok">TikTok Video Downloader</Link>
            <Link href="/reelfetch-vs-snapsave">ReelFetch vs SnapSave</Link>
            <Link href="/reelfetch-vs-ssstik">ReelFetch vs SSSTik</Link>
            <Link href="/best-free-video-downloader-online">Best Free Video Downloader Online</Link>
            <Link href="/reelfetch-in-numbers">ReelFetch in Numbers</Link>
          </nav>
        </section>
      </div>
    </>
  );
}
