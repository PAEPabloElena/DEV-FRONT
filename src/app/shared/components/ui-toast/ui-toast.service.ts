import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type UiToastType = 'success' | 'error' | 'warning' | 'info';

export interface UiToast {
  id: number;
  type: UiToastType;
  message: string;
  title?: string;
}

export interface UiToastOptions {
  title?: string;
  /** Milisegundos hasta cerrarse solo; 0 = permanente. Por defecto 5000. */
  duration?: number;
}

@Injectable({ providedIn: 'root' })
export class UiToastService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private nextId = 0;

  readonly toasts = signal<UiToast[]>([]);

  show(type: UiToastType, message: string, options: UiToastOptions = {}): number {
    const toast: UiToast = { id: this.nextId++, type, message, title: options.title };
    this.toasts.update((list) => [...list, toast]);

    const duration = options.duration ?? 5000;
    if (this.isBrowser && duration > 0) setTimeout(() => this.dismiss(toast.id), duration);
    return toast.id;
  }

  success(message: string, options?: UiToastOptions): number { return this.show('success', message, options); }
  error(message: string, options?: UiToastOptions): number { return this.show('error', message, options); }
  warning(message: string, options?: UiToastOptions): number { return this.show('warning', message, options); }
  info(message: string, options?: UiToastOptions): number { return this.show('info', message, options); }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  clear(): void {
    this.toasts.set([]);
  }
}
