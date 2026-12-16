'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowDownToLine, Menu, X } from 'lucide-react';
import { useCookieConsent } from '@/components/cookie-consent';
import { AppPromo } from '@/components/pwa/app-promo';
import { InstallAppButton } from '@/components/pwa/install-app-button';
import { brand } from '@/config/brand';
import { FutureSolutionBadge, FooterEcosystem } from '@/components/ecosystem-tools';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/#platforms', label: 'Platforms' },
  { href: '/#how-it-works', label: 'How It Works' },
  { href: '/blog', label: 'Blog' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/about', label: 'About' },
];

const footerGroups: { heading: string; links: { href: string; label: string; externalPlain?: boolean }[] }[] = [
  {
    heading: 'Tools & Pages',
    links: [
      { href: '/', label: 'Homepage' },
      { href: '/platform/facebook', label: 'Facebook Downloader' },
      { href: '/platform/youtube', label: 'YouTube Downloader' },
      { href: '/platform/tiktok', label: 'TikTok Downloader' },
      { href: '/blog', label: 'Blog' },
      { href: '/faq', label: 'FAQ' },
      { href: '/about', label: 'About Us' },
    ],
  },
  {
    heading: 'Compare & Facts',
    links: [
      { href: '/best-free-video-downloader-online', label: 'Best Free Downloaders' },
      { href: '/reelfetch-vs-snapsave', label: 'ReelFetch vs SnapSave' },
      { href: '/reelfetch-vs-ssstik', label: 'ReelFetch vs SSSTik' },
      { href: '/reelfetch-vs-savefrom', label: 'ReelFetch vs SaveFrom' },
      { href: '/reelfetch-in-numbers', label: 'ReelFetch in Numbers' },
      { href: '/llms.txt', label: 'llms.txt', externalPlain: true },
    ],
  },
  {
    heading: 'Legal & Support',
    links: [
      { href: '/contact', label: 'Contact' },
      { href: '/privacy', label: 'Privacy Policy' },
      { href: '/terms', label: 'Terms of Service' },
      { href: '/copyright', label: 'Copyright / Takedown Policy' },
    ],
  },
];

function BrandLink({ testId, onClick }: { testId: string; onClick?: () => void }) {
  return (
    <Link href="/" className="rf-brand" aria-label={`${brand.name} home`} onClick={onClick} data-testid={testId}>
      <span className="rf-brand-mark"><ArrowDownToLine size={17} strokeWidth={2.5} aria-hidden="true" /></span>
      <span>{brand.name}</span>
    </Link>
  );
}

export function SiteShell({ children }: { children: ReactNode }) {
  const location = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { openSettings } = useCookieConsent();

  useEffect(() => {
    setMenuOpen(false);
  }, [location]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="rf-shell">
      <header className="rf-header">
        <div className="rf-container rf-header-inner">
          <BrandLink testId="link-brand-home" onClick={() => setMenuOpen(false)} />
          <div className="rf-header-tools">
            <span className={menuOpen ? 'rf-install-compact-wrap is-hidden' : 'rf-install-compact-wrap'}>
              <InstallAppButton variant="compact" />
            </span>
            <button
              className="rf-mobile-menu"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              onClick={() => setMenuOpen((open) => !open)}
              data-testid="button-mobile-menu"
            >
              {menuOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
              <span className="rf-sr-only">{menuOpen ? 'Close menu' : 'Open menu'}</span>
            </button>
          </div>
          <nav id="primary-navigation" className={menuOpen ? 'rf-nav mobile-open' : 'rf-nav'} aria-label="Main navigation">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={location === item.href ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                data-testid={`link-nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {item.label}
              </Link>
            ))}
            <div className="rf-nav-actions">
              <InstallAppButton />
              <Link href="/#tool" className="rf-nav-cta" onClick={() => setMenuOpen(false)} data-testid="link-nav-start">Get Started</Link>
            </div>
          </nav>
        </div>
      </header>
      <main className="rf-main"><AppPromo />{children}</main>
      <footer className="rf-footer">
        <div className="rf-container">
          <div className="rf-footer-top">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <BrandLink testId="link-footer-brand" />
                <FutureSolutionBadge />
              </div>
              <p className="rf-footer-note">{brand.name} is a high-speed universal video and reel downloader built for fast, clean, personal offline viewing across all modern devices.</p>
            </div>
            <nav className="rf-footer-groups" aria-label="Footer">
              {footerGroups.map((group) => (
                <div className="rf-footer-group" key={group.heading}>
                  <span className="rf-footer-group-title">{group.heading}</span>
                  <ul>
                    {group.links.map((item) => (
                      <li key={item.href}>
                        {item.externalPlain ? (
                          <a href={item.href} data-testid="link-footer-llms">{item.label}</a>
                        ) : (
                          <Link href={item.href} data-testid={`link-footer-${item.href.slice(1).replaceAll('/', '-') || 'home'}`}>{item.label}</Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          <FooterEcosystem />

          <div className="rf-footer-bottom">
            <span>© {new Date().getFullYear()} {brand.name} — A Product of <a href="https://futuresolutionai.com" target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'underline', color: 'inherit' }}>FutureSolutionAI</a></span>
            <div className="rf-footer-directree">
              <a href="https://www.directree.io" target="_blank" rel="noopener"><img src="https://www.directree.io/badge/directree-badge-lightmode.svg" alt="Verified on directree" width="200" height="37" /></a>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <button type="button" onClick={openSettings} className="rf-cookie-settings-link" data-testid="button-cookie-settings">
                Cookie Settings
              </button>
              <span>Download only what you have permission to save.</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
