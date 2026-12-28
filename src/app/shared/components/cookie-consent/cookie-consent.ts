import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { UiModal } from '../ui-modal/ui-modal';
import { CookieConsentService } from './cookie-consent.service';

@Component({
  selector: 'app-cookie-consent',
  imports: [UiModal],
  styleUrl: './cookie-consent.scss',
  templateUrl: './cookie-consent.html',
})
export class CookieConsent {
  protected readonly consent = inject(CookieConsentService);
  protected readonly initialized = signal(false);
  protected readonly settingsOpen = signal(false);
  protected readonly analytics = signal(false);
  protected readonly advertising = signal(false);
  protected readonly showBanner = computed(
    () => this.initialized() && !this.consent.preferences() && !this.settingsOpen(),
  );
  protected readonly showPreferencesButton = computed(
    () => this.initialized() && !!this.consent.preferences() && !this.settingsOpen(),
  );

  constructor() {
    afterNextRender(() => this.initialized.set(true));
  }

  protected acceptAll(): void {
    this.consent.acceptAll();
    this.settingsOpen.set(false);
  }

  protected rejectOptional(): void {
    this.consent.rejectOptional();
    this.settingsOpen.set(false);
  }

  protected openSettings(): void {
    const current = this.consent.preferences();
    this.analytics.set(current?.analytics ?? false);
    this.advertising.set(current?.advertising ?? false);
    this.settingsOpen.set(true);
  }

  protected saveSettings(): void {
    this.consent.savePreferences({
      analytics: this.analytics(),
      advertising: this.advertising(),
    });
    this.settingsOpen.set(false);
  }

  protected updateAnalytics(event: Event): void {
    this.analytics.set((event.target as HTMLInputElement).checked);
  }

  protected updateAdvertising(event: Event): void {
    this.advertising.set((event.target as HTMLInputElement).checked);
  }
}
