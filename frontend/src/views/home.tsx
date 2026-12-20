'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { FaqAccordion } from '@/components/faq-accordion';
import { FeatureGrid } from '@/components/feature-grid';
import { HowItWorks } from '@/components/how-it-works';
import { SupportedDevices } from '@/components/supported-devices';
import { PlatformGrid } from '@/components/platform-list';
import { VideoResultCard } from '@/components/video-result-card';
import { VideoUrlForm } from '@/components/video-url-form';
import { homeFaq } from '@/content/site';
import { useVideoLookup } from '@/hooks/use-video-lookup';

export function HeroSection() {
  const lookup = useVideoLookup();
  return (
    <section className="rf-hero" id="tool">
      <div className="rf-container rf-hero-inner">
        <p className="rf-eyebrow">Online Video Downloader</p>
        <h1>Download Public Videos &amp; Reels</h1>
        <p className="rf-lead">Paste a public link from Facebook, YouTube, TikTok, Instagram, X (Twitter), or Pinterest. ReelFetch lists the qualities that source returns.</p>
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
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <section aria-label="About ReelFetch" style={{ padding: '24px 0 0' }}>
        <div className="rf-container">
          <p style={{ margin: '0 auto', maxWidth: 740, textAlign: 'center', fontSize: 15, lineHeight: 1.65, color: 'hsl(216 14% 38%)' }}>
            ReelFetch is a free online video downloader. Paste a public Facebook, YouTube, TikTok, Instagram, X (Twitter), or Pinterest link, choose a quality the source provides, and download — no account required.
          </p>
        </div>
      </section>
      <PlatformGrid />
      <HowItWorks />
      <FeatureGrid />
      <SupportedDevices />
      <section className="rf-section rf-section-tint" id="faq">
        <div className="rf-container">
          <div className="rf-section-heading">
            <span className="rf-eyebrow">FAQ</span>
            <h2>Questions, answered plainly.</h2>
          </div>
          <FaqAccordion items={homeFaq} defaultIndex={0} idPrefix="home-faq" />
          <Link href="/faq" className="rf-text-link" data-testid="link-more-faq">Read more questions <ArrowRight size={15} aria-hidden="true" /></Link>
        </div>
      </section>
      <section className="rf-section" id="compare-and-learn" aria-labelledby="compare-learn-heading">
        <div className="rf-container">
          <div className="rf-section-heading">
            <span className="rf-eyebrow">Guides &amp; Facts</span>
            <h2 id="compare-learn-heading">Practical guides and verified facts.</h2>
            <p>Read step-by-step platform guides, safety tips, and checkable technical facts about ReelFetch.</p>
          </div>
          <div className="rf-compare-links-grid">
            <Link href="/best-free-video-downloader-online" className="rf-compare-link-card">
              <span>How to Choose a Free Video Downloader</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/reelfetch-in-numbers" className="rf-compare-link-card">
              <span>ReelFetch in Numbers</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/blog/how-to-download-facebook-reels-video-free" className="rf-compare-link-card">
              <span>How to Download Facebook Reels Free</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/blog/how-to-download-tiktok-video-without-watermark-free" className="rf-compare-link-card">
              <span>How to Download TikTok Videos Free</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/blog/how-to-download-instagram-reels-video-free" className="rf-compare-link-card">
              <span>How to Download Instagram Reels Free</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/blog/how-to-download-x-twitter-video-free" className="rf-compare-link-card">
              <span>How to Download X (Twitter) Videos Free</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
            <Link href="/blog/how-to-download-pinterest-video-free" className="rf-compare-link-card">
              <span>How to Download Pinterest Videos Free</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
      <section className="rf-section rf-closing">
        <div className="rf-container rf-closing-inner">
          <div>
            <p className="rf-eyebrow">Ready when you are</p>
            <h2>Paste a link to get started.</h2>
          </div>
          <a href="#tool" className="rf-button rf-button-primary" data-testid="link-return-to-tool">Get Started <ArrowRight size={16} aria-hidden="true" /></a>
        </div>
      </section>
    </>
  );
}
