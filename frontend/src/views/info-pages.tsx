'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Mail, Send } from 'lucide-react';
import { useCookieConsent } from '@/components/cookie-consent';
import { FaqAccordion } from '@/components/faq-accordion';
import { fullFaq } from '@/content/site';

function PageHero({ eyebrow, title, intro, current }: { eyebrow: string; title: string; intro: string; current: string }) {
  return (
    <section className="rf-page-hero">
      <div className="rf-container">
        <nav className="rf-breadcrumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{current}</span>
        </nav>
        <span className="rf-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{intro}</p>
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About ReelFetch"
        title="An independent downloader for public videos."
        intro="ReelFetch is our web video downloader product, and bestdownloader.site is its official website. ReelFetch checks public video links and prepares downloads only when the source platform returns a public media stream."
        current="About"
      />
      <div className="rf-container rf-prose">
        <h2>Brand, Website &amp; Operator</h2>
        <p>
          <strong>ReelFetch</strong> is the name of the downloader product, and{' '}
          <strong>bestdownloader.site</strong> is its official web address. ReelFetch is a product of{' '}
          <a href="https://futuresolutionai.com" target="_blank" rel="noopener noreferrer" style={{ fontWeight: 600, color: 'hsl(var(--rf-accent))', textDecoration: 'underline' }}>
            FutureSolutionAI
          </a>
          , founded in 2026 by <strong>Md. Sazidul islam</strong> and based in Dhaka, Bangladesh.
        </p>
        <p>
          <strong>Support &amp; general inquiries:</strong> Both{' '}
          <a href="mailto:support@reelfetch.com" style={{ fontWeight: 600, color: 'hsl(var(--rf-accent))', textDecoration: 'underline' }}>
            support@reelfetch.com
          </a>{' '}
          and{' '}
          <a href="mailto:contact@bestdownloader.site" style={{ fontWeight: 600, color: 'hsl(var(--rf-accent))', textDecoration: 'underline' }}>
            contact@bestdownloader.site
          </a>{' '}
          reach the ReelFetch team (or use our <Link href="/contact" style={{ fontWeight: 600, color: 'hsl(var(--rf-accent))', textDecoration: 'underline' }}>Contact form</Link>). For copyright or takedown requests, email{' '}
          <a href="mailto:dmca@reelfetch.com" style={{ fontWeight: 600, color: 'hsl(var(--rf-accent))', textDecoration: 'underline' }}>
            dmca@reelfetch.com
          </a>{' '}
          or read our <Link href="/copyright">Copyright &amp; DMCA Policy</Link>.
        </p>

        <h2>What ReelFetch Does</h2>
        <p>
          ReelFetch is a free, no-account online video downloader for public <Link href="/platform/facebook">Facebook</Link>, <Link href="/platform/youtube">YouTube</Link>, <Link href="/platform/tiktok">TikTok</Link>, <Link href="/platform/instagram">Instagram</Link>, <Link href="/platform/x">X (Twitter)</Link>, and <Link href="/platform/pinterest">Pinterest</Link> videos. Paste a public link to view the actual qualities returned by that source and download directly through your browser.
        </p>

        <h2>Editorial Policy &amp; Testing Standards</h2>
        <ul>
          <li>
            <strong>Who writes and reviews guides:</strong> All platform guides, troubleshooting notes, and blog articles on bestdownloader.site are written and reviewed by the ReelFetch engineering and editorial team at FutureSolutionAI, overseen by founder Md. Sazidul islam.
          </li>
          <li>
            <strong>How tools and platforms are tested:</strong> Before a platform is listed as Available, our team tests real public video URLs without login cookies or private-account workarounds, checking metadata extraction, real resolution options, FFmpeg audio/video merging when streams are separate, and playable MP4 output. Platforms that require account login or block unauthenticated requests are not listed as Available.
          </li>
          <li>
            <strong>Update dates and accuracy:</strong> Every guide and policy page displays its publication or last-updated date and is revised whenever supported platforms, URL formats, file limits, or legal policies change. We never publish fake ratings, invented download counts, or unverified 4K/HD claims.
          </li>
        </ul>

        <h2>Privacy &amp; Copyright Boundaries</h2>
        <p>
          <strong>No Account Required:</strong> You never need to register or sign into social accounts. Lookups expire automatically after 10 minutes, and temporary download files are deleted immediately after streaming finishes.
        </p>
        <p>
          <strong>Own Content &amp; Permission Only:</strong> ReelFetch is built for personal offline saving of videos you own or have permission to keep. Analytics, advertising, and cookie controls are documented in our <Link href="/privacy">Privacy Policy</Link>.
        </p>

        <p style={{ marginTop: 20, fontSize: 12, color: 'hsl(216 13% 49%)' }}>
          Last updated: December 20, 2026 · ReelFetch (bestdownloader.site)
        </p>

        <Link href="/#tool" className="rf-button rf-button-primary" style={{ marginTop: 14 }} data-testid="link-about-home">
          Start Downloading <ArrowRight size={15} />
        </Link>
      </div>
    </>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [status, setStatus] = useState<{ kind: 'idle' | 'loading' | 'success' | 'error'; text: string }>({ kind: 'idle', text: '' });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus({ kind: 'loading', text: 'Sending your message…' });
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ name, email, subject, message, website }),
      });
      const data = (await response.json()) as { ok?: boolean; message?: string };
      if (!response.ok || !data.ok) {
        setStatus({ kind: 'error', text: data.message || 'Could not send your message. Please check all fields.' });
        return;
      }
      setStatus({ kind: 'success', text: data.message || 'Message received.' });
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setStatus({ kind: 'error', text: 'Network error while sending message. Please try again or email support@reelfetch.com or contact@bestdownloader.site.' });
    }
  };

  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Contact ReelFetch"
        intro="Use the form below or our support email for product questions and bug reports on bestdownloader.site."
        current="Contact"
      />
      <div className="rf-container rf-prose">
        <div className="rf-contact-card" style={{ marginBottom: 28 }}>
          <span className="rf-iconbox"><Mail size={20} /></span>
          <h2 style={{ marginTop: 18 }}>Customer Support &amp; Inquiries</h2>
          <p>
            For technical support, bug reports, or privacy requests, email us at{' '}
            <a href="mailto:support@reelfetch.com" style={{ fontWeight: 700, color: 'hsl(var(--rf-accent))' }}>
              support@reelfetch.com
            </a>{' '}
            or{' '}
            <a href="mailto:contact@bestdownloader.site" style={{ fontWeight: 700, color: 'hsl(var(--rf-accent))' }}>
              contact@bestdownloader.site
            </a>{' '}
            (both reach the ReelFetch team), or use the contact form below.
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="rf-contact-form" noValidate data-testid="form-contact">
          <div style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input id="contact-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
          <div className="rf-form-row">
            <label htmlFor="contact-name">Name</label>
            <input id="contact-name" type="text" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </div>
          <div className="rf-form-row">
            <label htmlFor="contact-email">Email</label>
            <input id="contact-email" type="email" required maxLength={160} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div className="rf-form-row">
            <label htmlFor="contact-subject">Subject</label>
            <input id="contact-subject" type="text" required minLength={3} maxLength={150} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="How can we help?" />
          </div>
          <div className="rf-form-row">
            <label htmlFor="contact-message">Message</label>
            <textarea id="contact-message" required minLength={10} maxLength={2000} rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe your question or issue..." />
          </div>
          <button type="submit" className="rf-button rf-button-primary" disabled={status.kind === 'loading'} data-testid="button-contact-submit">
            <Send size={15} aria-hidden="true" /> {status.kind === 'loading' ? 'Sending…' : 'Send Message'}
          </button>
          {status.kind !== 'idle' && (
            <p className={`rf-status ${status.kind}`} role="status" style={{ marginTop: 14 }}>
              {status.text}
            </p>
          )}
        </form>

        <p style={{ marginTop: 24 }}>
          For copyright or content removal requests, please review our <Link href="/copyright" className="rf-text-link" style={{ marginTop: 0 }}>Copyright &amp; Takedown Policy</Link>.
        </p>
      </div>
    </>
  );
}

const legalCopy: Record<string, { eyebrow: string; title: string; intro: string; headings: [string, string][] }> = {
  privacy: {
    eyebrow: 'Privacy Policy',
    title: 'Privacy Policy for ReelFetch (bestdownloader.site)',
    intro: 'This policy explains what information ReelFetch processes when you visit bestdownloader.site, how submitted video URLs and temporary files are handled, and how you can manage analytics and advertising cookies.',
    headings: [
      ['1. Information We Do Not Collect', 'ReelFetch does not require account registration, passwords, or payment details. We do not maintain a user database or personal download history library.'],
      ['2. Submitted Video URLs & Server Processing', 'When you submit a public video URL, our server validates the link, resolves its public metadata, and stores a temporary lookup record in server memory for up to 10 minutes (600 seconds) so you can start a download. IP-based rate-limiting counters are held temporarily in memory (60-second window) to prevent abuse.'],
      ['3. Temporary Files & Data Retention', 'When a download requires server-side stream preparation or audio/video merging, a temporary file is written to server temporary storage and deleted immediately once streaming finishes, fails, or times out. We do not permanently store or archive downloaded videos.'],
      ['4. Cookies, Analytics & Advertising', 'Essential browser storage (localStorage) remembers your cookie preference and PWA installation state. Non-essential analytics scripts—Google Analytics (Measurement ID G-V30LSQ672C) and Microsoft Clarity (project zbyj1kutx9)—are loaded only if you accept non-essential cookies via our Cookie Preferences banner. Google AdSense (Publisher ID ca-pub-5871594289590523) is also integrated on this site and may use cookies or device identifiers in accordance with Google’s Privacy & Terms.'],
      ['5. Managing Consent & Your Rights', 'You can accept or reject non-essential analytics cookies at any time using the Cookie Settings link in the website footer. Depending on your jurisdiction (such as GDPR or CCPA), you may also request information about or deletion of any contact inquiries you have submitted by emailing support@reelfetch.com or contact@bestdownloader.site.'],
      ['6. Security', 'All pages and API requests are served over HTTPS. Do not submit private links, credentials, or confidential URLs that you are not authorized to process through a public web tool.'],
    ],
  },
  terms: {
    eyebrow: 'Terms of Service',
    title: 'Terms of Service',
    intro: 'By accessing or using ReelFetch at bestdownloader.site, you agree to these Terms of Service. Please read them carefully before submitting any video URL.',
    headings: [
      ['1. Permitted Use — Own Content or Permission Only', 'ReelFetch is a technical browser utility provided strictly for personal, non-commercial offline saving of publicly accessible videos that you created yourself, own the rights to, or have explicit permission or a license from the copyright holder to download.'],
      ['2. Prohibited Uses', 'You may not use ReelFetch to download copyrighted third-party works without authorization, redistribute or re-upload downloaded videos without permission, exploit downloaded media commercially, run automated bulk scraping, or attempt to circumvent rate limits or security controls.'],
      ['3. Public Links Only — No Private or Login Bypass', 'ReelFetch only inspects publicly accessible video links on supported platforms. We do not accept social media credentials, use login cookies, or bypass private accounts, paywalls, DRM protections, age gates, or platform access controls.'],
      ['4. User Responsibility & Copyright Compliance', 'You are solely responsible for verifying that your download complies with applicable copyright law and the source platform’s terms of service. Rights holders can submit takedown or URL-blocking notices under our Copyright & DMCA Policy at dmca@reelfetch.com.'],
      ['5. Third-Party Platform Disclaimers', 'ReelFetch (bestdownloader.site) is an independent tool operated by FutureSolutionAI and is not affiliated with, endorsed by, or sponsored by Meta (Facebook, Instagram), Google (YouTube), ByteDance (TikTok), X Corp., or Pinterest.'],
      ['6. Service Availability & Limits', 'ReelFetch is provided on an "as is" and "as available" basis without warranties of any kind. Individual downloads are capped at 512 MB, lookups expire after 10 minutes, and platform availability may change without notice if a third-party site restricts public access.'],
    ],
  },
  copyright: {
    eyebrow: 'Copyright & DMCA',
    title: 'Copyright & DMCA Takedown Policy',
    intro: 'ReelFetch (bestdownloader.site) respects intellectual property rights and responds promptly to valid copyright takedown and URL-blocking notices.',
    headings: [
      ['1. What ReelFetch Does and Does Not Host', 'ReelFetch does not host, upload, store, index, or distribute video files. All media remains on its original third-party platform. ReelFetch only resolves publicly accessible links on demand at a user’s request, and any temporary file created during server-side stream preparation or FFmpeg merging is deleted immediately after transfer completes, fails, or times out.'],
      ['2. User Ownership & Permission Requirement', 'Users may only use ReelFetch to save public videos they own, created themselves, or have explicit permission or a lawful license from the copyright holder to keep for personal offline viewing. ReelFetch does not access private accounts, login-only posts, or DRM-protected streams.'],
      ['3. How to Submit a Copyright / DMCA Takedown Notice', 'If you are a copyright owner or authorized agent and want specific URLs, channels, or domains blocked from processing on ReelFetch—or believe any text or material hosted on bestdownloader.site infringes your copyright—send a written notice to dmca@reelfetch.com (also reachable via /dmca). Please include: (a) identification of the copyrighted work claimed to be infringed; (b) the exact URL(s) on the source platform or bestdownloader.site to review or block; (c) your full name, organization (if applicable), email address, and phone number or mailing address; (d) a statement that you have a good-faith belief that the disputed use is not authorized by the copyright owner, its agent, or the law; (e) a statement under penalty of perjury that the information in your notice is accurate and that you are the copyright owner or authorized to act on the owner’s behalf; and (f) your physical or electronic signature.'],
      ['4. Response Timeframe', 'We acknowledge complete copyright and DMCA notices promptly and review actionable requests within 2 business days (and no later than 5 business days for complex multi-URL reviews). Incomplete notices may require follow-up before action can be taken.'],
      ['5. Repeat-Infringer & URL-Blocking Policy', 'When we receive a valid, verifiable notice, we block the identified URL(s) or domain patterns from being processed through ReelFetch and remove any infringing site-hosted copy. We also restrict or block repeat-infringing automated clients and abusive IP addresses under our rate-limiting and abuse controls.'],
      ['6. Independent Status & Counter-Notices', 'ReelFetch is an independent utility at bestdownloader.site and has no affiliation with Facebook, Instagram, YouTube, TikTok, X, or Pinterest. If you believe material was blocked in error, contact dmca@reelfetch.com with the relevant URL and explanation of authorization.'],
    ],
  },
};

function LegalPage({ page }: { page: 'privacy' | 'terms' | 'copyright' }) {
  const content = legalCopy[page];
  const { openSettings } = useCookieConsent();
  return (
    <>
      <PageHero eyebrow={content.eyebrow} title={content.title} intro={content.intro} current={content.eyebrow} />
      <div className="rf-container rf-prose">
        {content.headings.map(([heading, text]) => (
          <section key={heading}>
            <h2>{heading}</h2>
            <p>{text}</p>
          </section>
        ))}
        {page === 'privacy' && (
          <p style={{ marginTop: 20 }}>
            <button type="button" className="rf-button rf-button-secondary" onClick={openSettings}>
              Manage Cookie Preferences
            </button>
          </p>
        )}
        <p style={{ marginTop: 32, fontSize: 12, color: 'hsl(216 13% 49%)' }}>
          Last updated: December 20, 2026 · ReelFetch (bestdownloader.site)
        </p>
      </div>
    </>
  );
}

export function PrivacyPage() { return <LegalPage page="privacy" />; }
export function TermsPage() { return <LegalPage page="terms" />; }
export function CopyrightPage() { return <LegalPage page="copyright" />; }

export function FaqPage() {
  return (
    <>
      <PageHero
        eyebrow="FAQ"
        title="Video downloader questions"
        intro="Answers about supported platforms, selectable qualities, file size limits, mobile downloads, and copyright."
        current="FAQ"
      />
      <div className="rf-container" style={{ padding: '8px 0 80px' }}>
        <p style={{ margin: '0 0 24px', maxWidth: 760, fontSize: 15, lineHeight: 1.65, color: 'hsl(216 14% 34%)' }}>
          ReelFetch is a free online video downloader for public Facebook, YouTube, TikTok, Instagram, X (Twitter), and Pinterest videos. No account is required, quality depends on what the source returns, and private or login-only videos cannot be downloaded.
        </p>
        <FaqAccordion items={fullFaq} idPrefix="faq" />
        <p style={{ margin: '24px 0 0', fontSize: 13, color: 'hsl(216 14% 38%)' }}>
          Looking for quick basics or platform-specific link formats and error fixes? Visit our{' '}
          <Link href="/#faq" style={{ color: 'hsl(var(--rf-accent))', textDecoration: 'underline' }}>homepage quick FAQ</Link>{' '}
          or open a dedicated platform guide below.
        </p>
        <nav className="rf-related" aria-label="Platform guides" style={{ marginTop: 28 }}>
          <Link href="/platform/facebook">Facebook</Link>
          <Link href="/platform/youtube">YouTube</Link>
          <Link href="/platform/tiktok">TikTok</Link>
          <Link href="/platform/instagram">Instagram</Link>
          <Link href="/platform/x">X</Link>
          <Link href="/platform/pinterest">Pinterest</Link>
          <Link href="/#tool">Open the downloader</Link>
        </nav>
      </div>
    </>
  );
}

export function NotFoundPage() {
  return <><PageHero eyebrow="Not found" title="That page isn’t here." intro="The address may have changed, or the page may not exist." current="Not found" /><div className="rf-container rf-prose"><Link href="/" className="rf-button rf-button-primary" data-testid="link-not-found-home">Back to ReelFetch <ArrowRight size={15} /></Link></div></>;
}
