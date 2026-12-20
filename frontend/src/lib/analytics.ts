export const GA_MEASUREMENT_ID = 'G-V30LSQ672C';
export const CLARITY_PROJECT_ID = 'zbyj1kutx9';
export const CONSENT_STORAGE_KEY = 'rf-cookie-consent';
export const CONSENT_VERSION = 1;

export type ConsentChoice = 'accepted' | 'rejected' | null;
export type StoredConsentValue = 'accepted' | 'rejected';
export type TrackablePlatform = 'facebook' | 'youtube' | 'tiktok' | 'instagram' | 'x' | 'pinterest';

export interface StoredConsent {
  version: number;
  choice: StoredConsentValue;
  updatedAt: string;
}

type GtagFn = (...args: unknown[]) => void;
type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[] };

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
    clarity?: ClarityFn;
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: 0 | 1 };
    __rfGaLoaded?: boolean;
    __rfClarityLoaded?: boolean;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const GA_DISABLE_KEY = `ga-disable-${GA_MEASUREMENT_ID}` as const;

export function parseStoredConsent(raw: string | null): StoredConsent | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed === 'accepted' || trimmed === 'rejected') {
    return {
      version: CONSENT_VERSION,
      choice: trimmed,
      updatedAt: new Date(0).toISOString(),
    };
  }
  try {
    const parsed = JSON.parse(trimmed) as Partial<StoredConsent> | null;
    if (
      parsed &&
      parsed.version === CONSENT_VERSION &&
      (parsed.choice === 'accepted' || parsed.choice === 'rejected')
    ) {
      return {
        version: CONSENT_VERSION,
        choice: parsed.choice,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function serializeStoredConsent(choice: StoredConsentValue, now = new Date()): string {
  const payload: StoredConsent = {
    version: CONSENT_VERSION,
    choice,
    updatedAt: now.toISOString(),
  };
  return JSON.stringify(payload);
}

export function normalizeTrackablePlatform(value?: string | null): TrackablePlatform | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  if (lower === 'facebook' || lower.startsWith('facebook')) return 'facebook';
  if (lower === 'youtube' || lower.startsWith('youtube')) return 'youtube';
  if (lower === 'tiktok' || lower.startsWith('tiktok')) return 'tiktok';
  if (lower === 'instagram' || lower.startsWith('instagram')) return 'instagram';
  if (lower === 'x' || lower.startsWith('x ') || lower.startsWith('x(') || lower === 'twitter' || lower.startsWith('twitter')) return 'x';
  if (lower === 'pinterest' || lower.startsWith('pinterest')) return 'pinterest';
  return null;
}

export function ensureGtagStub(win: Window = window): GtagFn {
  win.dataLayer = win.dataLayer || [];
  if (typeof win.gtag !== 'function') {
    // GA4 gtag.js requires pushing the `arguments` object (not a plain Array) into dataLayer.
    win.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer!.push(arguments);
    };
  }
  return win.gtag;
}

export function clearNonEssentialCookies(
  doc: Document = document,
  hostname: string = window.location.hostname,
): void {
  const rawCookies = doc.cookie ? doc.cookie.split(';') : [];
  const analyticsCookiePattern = /^(_ga($|_)|_gid$|_gat|_clck$|_clsk$)/i;
  const domainCandidates = new Set<string>(['']);
  if (hostname && hostname !== 'localhost' && !/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
    domainCandidates.add(hostname);
    domainCandidates.add(`.${hostname}`);
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      const rootDomain = parts.slice(-2).join('.');
      domainCandidates.add(rootDomain);
      domainCandidates.add(`.${rootDomain}`);
    }
  }

  for (const entry of rawCookies) {
    const eqIndex = entry.indexOf('=');
    const name = (eqIndex >= 0 ? entry.slice(0, eqIndex) : entry).trim();
    if (!name || !analyticsCookiePattern.test(name)) continue;
    for (const domain of domainCandidates) {
      const domainAttr = domain ? `; domain=${domain}` : '';
      doc.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainAttr}; SameSite=Lax`;
    }
  }
}

function injectExternalScript(doc: Document, src: string, marker: string): void {
  if (doc.querySelector(`script[data-rf-consent-script="${marker}"]`)) return;
  const script = doc.createElement('script');
  script.async = true;
  script.src = src;
  script.dataset.rfConsentScript = marker;
  (doc.head || doc.documentElement).appendChild(script);
}

export function applyConsentState(choice: ConsentChoice, win: Window = window, doc: Document = document): void {
  const gtag = ensureGtagStub(win);
  win.adsbygoogle = win.adsbygoogle || [];

  if (choice === 'accepted') {
    win[GA_DISABLE_KEY] = false;
    win.adsbygoogle.requestNonPersonalizedAds = 0;
    gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted',
    });

    if (!win.__rfGaLoaded) {
      win.__rfGaLoaded = true;
      gtag('js', new Date());
      gtag('config', GA_MEASUREMENT_ID);
      injectExternalScript(
        doc,
        `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`,
        'ga4',
      );
    } else {
      gtag('event', 'page_view', {
        page_location: win.location.href,
        page_path: `${win.location.pathname}${win.location.search}`,
        page_title: doc.title,
      });
    }

    if (!win.__rfClarityLoaded) {
      win.__rfClarityLoaded = true;
      if (typeof win.clarity !== 'function') {
        const clarityStub: ClarityFn = function clarity() {
          // eslint-disable-next-line prefer-rest-params
          (clarityStub.q = clarityStub.q || []).push(arguments);
        };
        win.clarity = clarityStub;
      }
      win.clarity('consent', true);
      injectExternalScript(
        doc,
        `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}`,
        'clarity',
      );
    } else {
      win.clarity?.('consent', true);
    }
    return;
  }

  // Pending (null) or explicitly rejected: keep GA4, Clarity, and ad personalization off.
  win[GA_DISABLE_KEY] = true;
  win.adsbygoogle.requestNonPersonalizedAds = 1;

  if (choice === 'rejected') {
    gtag('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    });
    if (typeof win.clarity === 'function') {
      try {
        win.clarity('consent', false);
        win.clarity('stop');
      } catch {
        /* Ignore Clarity stop errors if script was never fully initialized */
      }
    }
    clearNonEssentialCookies(doc, win.location.hostname);
  }
}

export function trackDownloadSuccess({
  platform,
  consentChoice,
  win = typeof window !== 'undefined' ? window : undefined,
}: {
  platform?: string | null;
  consentChoice: ConsentChoice;
  win?: Window;
}): boolean {
  if (consentChoice !== 'accepted') return false;
  if (!win) return false;
  if (win[GA_DISABLE_KEY] === true) return false;
  const normalized = normalizeTrackablePlatform(platform);
  if (!normalized) return false;
  if (typeof win.gtag !== 'function') return false;
  win.gtag('event', 'download', { platform: normalized });
  return true;
}
