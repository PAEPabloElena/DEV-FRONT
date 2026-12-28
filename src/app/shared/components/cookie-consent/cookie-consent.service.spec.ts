import { TestBed } from '@angular/core/testing';
import { CookieConsentService } from './cookie-consent.service';

const COOKIE_NAME = 'arrow_cookie_consent';

describe('CookieConsentService', () => {
  beforeEach(() => {
    document.cookie = `${COOKIE_NAME}=; Max-Age=0; Path=/`;
    TestBed.configureTestingModule({});
  });

  it('does not store a consent cookie before a choice is made', () => {
    const service = TestBed.inject(CookieConsentService);

    expect(service.preferences()).toBeNull();
    expect(document.cookie).not.toContain(`${COOKIE_NAME}=`);
  });

  it('persists and restores a reject-optional choice', () => {
    const service = TestBed.inject(CookieConsentService);
    service.rejectOptional();

    const stored = document.cookie
      .split('; ')
      .find((part) => part.startsWith(`${COOKIE_NAME}=`))
      ?.slice(COOKIE_NAME.length + 1);

    expect(stored).toBeDefined();
    expect(JSON.parse(decodeURIComponent(stored!))).toEqual({
      version: 1,
      necessary: true,
      analytics: false,
      advertising: false,
    });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});

    expect(TestBed.inject(CookieConsentService).preferences()).toEqual({
      necessary: true,
      analytics: false,
      advertising: false,
    });
  });
});
