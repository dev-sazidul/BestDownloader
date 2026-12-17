'use client';

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  applyConsentState,
  CONSENT_STORAGE_KEY,
  parseStoredConsent,
  serializeStoredConsent,
  type ConsentChoice,
  type StoredConsentValue,
} from '@/lib/analytics';

export type { ConsentChoice };

type CookieConsentContextValue = {
  choice: ConsentChoice;
  bannerOpen: boolean;
  acceptAll: () => void;
  rejectNonEssential: () => void;
  openSettings: () => void;
  closeSettings: () => void;
};

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

export function CookieConsentProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<ConsentChoice>(null);
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      const parsed = parseStoredConsent(raw);
      if (parsed) {
        if (raw === 'accepted' || raw === 'rejected') {
          window.localStorage.setItem(CONSENT_STORAGE_KEY, serializeStoredConsent(parsed.choice));
        }
        setChoice(parsed.choice);
        setBannerOpen(false);
        applyConsentState(parsed.choice);
      } else {
        setChoice(null);
        setBannerOpen(true);
        applyConsentState(null);
      }
    } catch {
      setChoice(null);
      setBannerOpen(true);
      applyConsentState(null);
    }
  }, []);

  const persist = useCallback((next: StoredConsentValue) => {
    setChoice(next);
    setBannerOpen(false);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, serializeStoredConsent(next));
    } catch {
      /* Storage unavailable */
    }
    applyConsentState(next);
  }, []);

  const acceptAll = useCallback(() => persist('accepted'), [persist]);
  const rejectNonEssential = useCallback(() => persist('rejected'), [persist]);
  const openSettings = useCallback(() => setBannerOpen(true), []);
  const closeSettings = useCallback(() => {
    if (choice !== null) setBannerOpen(false);
  }, [choice]);

  return (
    <CookieConsentContext.Provider value={{ choice, bannerOpen, acceptAll, rejectNonEssential, openSettings, closeSettings }}>
      {children}
      {bannerOpen && (
        <aside className="rf-cookie-banner" role="dialog" aria-label="Cookie preferences" data-testid="cookie-consent-banner">
          <div className="rf-cookie-content">
            <div>
              <strong>Cookie &amp; Privacy Preferences</strong>
              <p>
                ReelFetch uses essential browser storage for site preferences and, only with your consent, loads analytics (Google Analytics &amp; Microsoft Clarity) and personalized ads. Learn more in our{' '}
                <a href="/privacy">Privacy Policy</a>.
                {choice !== null && (
                  <>
                    {' '}
                    Current preference:{' '}
                    <span style={{ fontWeight: 600 }}>
                      {choice === 'accepted' ? 'Accepted' : 'Rejected'}
                    </span>
                    .
                  </>
                )}
              </p>
            </div>
            <div className="rf-cookie-actions">
              <button type="button" className="rf-button rf-button-secondary" onClick={rejectNonEssential} data-testid="button-cookie-reject">
                Reject Non-Essential
              </button>
              <button type="button" className="rf-button rf-button-primary" onClick={acceptAll} data-testid="button-cookie-accept">
                Accept All
              </button>
              {choice !== null && (
                <button type="button" className="rf-button rf-button-secondary" onClick={closeSettings} data-testid="button-cookie-close">
                  Close
                </button>
              )}
            </div>
          </div>
        </aside>
      )}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) throw new Error('useCookieConsent must be used within CookieConsentProvider');
  return ctx;
}
