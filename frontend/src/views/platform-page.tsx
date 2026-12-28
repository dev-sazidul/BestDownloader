'use client';

import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import { getPlatformById, getPlatformStatus, platformRegistry } from '@/data/platforms';
import { PlatformStatusBadge } from '@/components/platform-list';
import { VideoResultCard } from '@/components/video-result-card';
import { VideoUrlForm } from '@/components/video-url-form';
import { useVideoLookup } from '@/hooks/use-video-lookup';
import { NotFoundPage } from '@/views/info-pages';

const platformGuidesBySlug: Record<string, { href: string; label: string }[]> = {
  facebook: [
    { href: '/blog/how-to-download-facebook-reels-video-free', label: 'Facebook Reels Download Guide' },
    { href: '/best-free-video-downloader-online', label: 'How to Choose a Video Downloader' },
    { href: '/reelfetch-in-numbers', label: 'ReelFetch in Numbers' },
  ],
  tiktok: [
    { href: '/blog/how-to-download-tiktok-video-without-watermark-free', label: 'TikTok Video Download Guide' },
    { href: '/best-free-video-downloader-online', label: 'How to Choose a Video Downloader' },
    { href: '/reelfetch-in-numbers', label: 'ReelFetch in Numbers' },
  ],
  instagram: [
    { href: '/blog/how-to-download-instagram-reels-video-free', label: 'Instagram Reels Download Guide' },
    { href: '/best-free-video-downloader-online', label: 'How to Choose a Video Downloader' },
    { href: '/reelfetch-in-numbers', label: 'ReelFetch in Numbers' },
  ],
  x: [
    { href: '/blog/how-to-download-x-twitter-video-free', label: 'X (Twitter) Video Download Guide' },
    { href: '/best-free-video-downloader-online', label: 'How to Choose a Video Downloader' },
    { href: '/reelfetch-in-numbers', label: 'ReelFetch in Numbers' },
  ],
  pinterest: [
    { href: '/blog/how-to-download-pinterest-video-free', label: 'Pinterest Video Download Guide' },
    { href: '/best-free-video-downloader-online', label: 'How to Choose a Video Downloader' },
    { href: '/reelfetch-in-numbers', label: 'ReelFetch in Numbers' },
  ],
};

export default function PlatformPage({ slug }: { slug: string }) {
  const platform = getPlatformById(slug);
  const lookup = useVideoLookup();

  if (!platform) return <NotFoundPage />;

  const status = getPlatformStatus(platform.id);
  const isAvailable = status === 'Available';
  const isTemporarilyUnavailable = status === 'Temporarily unavailable';
  const PlatformIcon = platform.Icon;

  return (
    <>
      <section className="rf-page-hero">
        <div className="rf-container">
          <span className="rf-eyebrow">Platform guide</span>
          <nav className="rf-breadcrumb" aria-label="Breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{platform.name}</span>
          </nav>
          <div className="rf-platform-page-heading">
            <span className="rf-platform-card-icon" aria-hidden="true"><PlatformIcon size={25} /></span>
            <h1>{platform.headline}</h1>
          </div>
          <p>{platform.intro}</p>
        </div>
      </section>
      <section className="rf-container rf-platform-page-content">
        <div className="rf-platform-page-status">
          <div>
            <span className="rf-eyebrow">Service status</span>
            <p>
              {isAvailable
                ? `${platform.name} links can be checked below when the video is public. Only listed qualities can be saved.`
                : isTemporarilyUnavailable
                  ? `${platform.name} downloads are temporarily unavailable while ${platform.name} blocks server requests from our host network. Facebook, TikTok, Instagram, X (Twitter), and Pinterest remain available.`
                  : `${platform.name} downloads are not supported because ${platform.name} requires account authentication for server requests.`}
            </p>
            {platform.lastTested && (
              <p className="rf-result-note" style={{ marginTop: 6 }} data-testid="platform-last-tested">
                <strong>Last tested:</strong> {platform.lastTested}
              </p>
            )}
          </div>
          <PlatformStatusBadge status={status} />
        </div>

        {isAvailable ? (
          <div style={{ marginBottom: 28 }}>
            <VideoUrlForm
              url={lookup.url}
              notice={lookup.notice}
              isLoading={lookup.isLoading}
              onUrlChange={lookup.updateUrl}
              onPaste={() => void lookup.pasteUrl()}
              onClear={lookup.clearUrl}
              onSubmit={(event) => void lookup.submit(event)}
            />
            {lookup.result && lookup.provider && <VideoResultCard result={lookup.result} provider={lookup.provider} />}
            <p className="rf-result-note" style={{ marginTop: 12 }}>
              <strong>Permission reminder:</strong> Download only your own videos or public content you have explicit permission to save. See our{' '}
              <Link href="/copyright" style={{ textDecoration: 'underline', color: 'inherit' }}>
                Copyright &amp; DMCA Policy
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="rf-status warning" role="note" style={{ marginBottom: 28 }}>
            <AlertCircle size={16} aria-hidden="true" />
            <span>
              {isTemporarilyUnavailable ? (
                <>
                  {platform.name} downloads are currently <strong>temporarily unavailable</strong> because {platform.name} is blocking requests from our server network. Facebook, TikTok, Instagram, X (Twitter), and Pinterest continue to work normally.{' '}
                  <Link href="/#platforms" style={{ textDecoration: 'underline', color: 'inherit', fontWeight: 600 }}>
                    View supported platforms
                  </Link>
                  .
                </>
              ) : (
                <>
                  {platform.name} downloads are currently <strong>not supported</strong>. ReelFetch does not use login cookies or bypass platform authentication.{' '}
                  <Link href="/#platforms" style={{ textDecoration: 'underline', color: 'inherit', fontWeight: 600 }}>
                    View supported platforms
                  </Link>
                  .
                </>
              )}
            </span>
          </div>
        )}

        {platform.directAnswer && (
          <p style={{ margin: '0 0 28px', fontSize: 15, lineHeight: 1.65, color: 'hsl(216 14% 34%)' }}>
            {platform.directAnswer}
          </p>
        )}

        <section className="rf-platform-faq" aria-labelledby="platform-steps-title">
          <h2 id="platform-steps-title">How to use ReelFetch for {platform.name}</h2>
          <ol className="rf-steps">
            {platform.steps.map((step, index) => (
              <li className="rf-step" key={step}>
                <span className="rf-step-number">Step {index + 1}</span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
          <p className="rf-result-note">{platform.note}</p>
        </section>

        {isAvailable && platform.supportedFormats && platform.supportedFormats.length > 0 && (
          <section className="rf-platform-faq" aria-labelledby="platform-formats-title">
            <h2 id="platform-formats-title">Supported {platform.name} link formats</h2>
            <div className="rf-compare-table-wrap">
              <table className="rf-compare-table">
                <thead>
                  <tr>
                    <th scope="col">Link type</th>
                    <th scope="col">Example format</th>
                    <th scope="col">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {platform.supportedFormats.map((fmt) => (
                    <tr key={fmt.label}>
                      <th scope="row">{fmt.label}</th>
                      <td><code>{fmt.example}</code></td>
                      <td>{fmt.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {isAvailable && platform.qualityBehavior && (
          <section className="rf-platform-faq" aria-labelledby="platform-quality-title">
            <h2 id="platform-quality-title">How {platform.name} video quality &amp; formats work</h2>
            <p className="rf-prose" style={{ margin: 0 }}>{platform.qualityBehavior}</p>
          </section>
        )}

        {isAvailable && platform.commonErrors && platform.commonErrors.length > 0 && (
          <section className="rf-platform-faq" aria-labelledby="platform-errors-title">
            <h2 id="platform-errors-title">Common {platform.name} errors &amp; fixes</h2>
            <div className="rf-compare-table-wrap">
              <table className="rf-compare-table">
                <thead>
                  <tr>
                    <th scope="col">Error or symptom</th>
                    <th scope="col">How to fix</th>
                  </tr>
                </thead>
                <tbody>
                  {platform.commonErrors.map((item) => (
                    <tr key={item.error}>
                      <th scope="row">{item.error}</th>
                      <td>{item.fix}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {isAvailable && platform.deviceNotes && platform.deviceNotes.length > 0 && (
          <section className="rf-platform-faq" aria-labelledby="platform-devices-title">
            <h2 id="platform-devices-title">Android, iPhone &amp; desktop notes for {platform.name}</h2>
            <div className="rf-platform-device-grid">
              {platform.deviceNotes.map((item) => (
                <div key={item.device} className="rf-platform-device-card">
                  <h3>{item.device}</h3>
                  <p>{item.guidance}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {isAvailable && platform.limitations && platform.limitations.length > 0 ? (
          <section className="rf-platform-faq" aria-labelledby="platform-limits-title">
            <h2 id="platform-limits-title">{platform.name} limitations &amp; boundaries</h2>
            <ul className="rf-prose" style={{ paddingLeft: 20 }}>
              {platform.limitations.map((limit) => (
                <li key={limit} style={{ marginBottom: 8 }}>{limit}</li>
              ))}
            </ul>
          </section>
        ) : platform.troubleshooting.length > 0 ? (
          <section className="rf-platform-faq" aria-labelledby="platform-troubleshoot-title">
            <h2 id="platform-troubleshoot-title">{platform.name} notes</h2>
            <ul className="rf-prose" style={{ paddingLeft: 20 }}>
              {platform.troubleshooting.map((tip) => (
                <li key={tip} style={{ marginBottom: 8 }}>{tip}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="rf-platform-faq" aria-labelledby="platform-faq-title">
          <h2 id="platform-faq-title">About {platform.name} links</h2>
          <div className="rf-faq-list">
            {platform.faqs.map((faq) => (
              <details className="rf-faq-item" key={faq.question}>
                <summary className="rf-faq-question"><span>{faq.question}</span><span aria-hidden="true">+</span></summary>
                <div className="rf-faq-answer">{faq.answer}</div>
              </details>
            ))}
          </div>
        </section>

        <section className="rf-platform-faq" aria-labelledby="related-title">
          <h2 id="related-title">Other download pages &amp; guides</h2>
          <nav className="rf-related" aria-label="Related platforms">
            {platformRegistry
              .filter((item) => item.id !== platform.id && getPlatformStatus(item.id) === 'Available')
              .map((item) => (
                <Link key={item.id} href={`/platform/${item.id}`}>{item.name} downloader</Link>
              ))}
            {(platformGuidesBySlug[platform.id] ?? []).map((guide) => (
              <Link key={guide.href} href={guide.href}>{guide.label}</Link>
            ))}
            <Link href="/faq">Downloader FAQ</Link>
            <Link href="/copyright">Copyright policy</Link>
          </nav>
        </section>
      </section>
    </>
  );
}
