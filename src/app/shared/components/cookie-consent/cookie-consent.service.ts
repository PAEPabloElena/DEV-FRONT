import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';

export interface CookiePreferences {
  necessary: true;
  analytics: boolean;
  advertising: boolean;
}

interface StoredCookiePreferences extends CookiePreferences {
  version: 1;
}

const COOKIE_NAME = 'arrow_cookie_consent';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 180;

@Injectable({ providedIn: 'root' })
export class CookieConsentService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly preferences = signal<CookiePreferences | null>(this.readPreferences());

  acceptAll(): void {
    this.savePreferences({ analytics: true, advertising: true });
  }

  rejectOptional(): void {
    this.savePreferences({ analytics: false, advertising: false });
  }

  savePreferences(options: Pick<CookiePreferences, 'analytics' | 'advertising'>): void {
    const preferences: CookiePreferences = {
      necessary: true,
      analytics: options.analytics,
      advertising: options.advertising,
    };

    this.preferences.set(preferences);
    if (!this.isBrowser) return;

    const value: StoredCookiePreferences = { version: 1, ...preferences };
    const secure = this.document.location.protocol === 'https:' ? '; Secure' : '';
    this.document.cookie = `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(value))}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
  }

  private readPreferences(): CookiePreferences | null {
    if (!this.isBrowser) return null;

    const entry = this.document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${COOKIE_NAME}=`));

    if (!entry) return null;

    try {
      const value: unknown = JSON.parse(decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)));
      if (!isStoredPreferences(value)) return null;

      return {
        necessary: true,
        analytics: value.analytics,
        advertising: value.advertising,
      };
    } catch {
      return null;
    }
  }
}

function isStoredPreferences(value: unknown): value is StoredCookiePreferences {
  if (typeof value !== 'object' || value === null) return false;

  const record = value as Record<string, unknown>;
  return (
    record['version'] === 1 &&
    record['necessary'] === true &&
    typeof record['analytics'] === 'boolean' &&
    typeof record['advertising'] === 'boolean'
  );
}
