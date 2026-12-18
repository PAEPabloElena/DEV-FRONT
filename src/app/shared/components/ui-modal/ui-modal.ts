import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Component, ElementRef, PLATFORM_ID, effect, inject, input, model, output, viewChild } from '@angular/core';

export type UiModalSize = 'sm' | 'md' | 'lg';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

let nextId = 0;

@Component({
  selector: 'ui-modal',
  templateUrl: './ui-modal.html',
  styleUrl: './ui-modal.scss',
})
export class UiModal {
  /** Admite enlace bidireccional: [(open)]="visible" */
  readonly open = model(false);
  readonly title = input('');
  readonly size = input<UiModalSize>('md');
  readonly closeOnBackdrop = input(true);
  readonly closeOnEscape = input(true);
  readonly showCloseButton = input(true);

  readonly closed = output<void>();

  protected readonly titleId = `ui-modal-title-${nextId++}`;
  private readonly dialog = viewChild<ElementRef<HTMLElement>>('dialog');
  private readonly doc = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private previouslyFocused: HTMLElement | null = null;

  constructor() {
    effect((onCleanup) => {
      const dialog = this.dialog();
      if (!this.isBrowser || !this.open() || !dialog) return;

      this.previouslyFocused = this.doc.activeElement as HTMLElement | null;
      this.doc.body.style.overflow = 'hidden';
      queueMicrotask(() => (dialog.nativeElement.querySelector<HTMLElement>(FOCUSABLE) ?? dialog.nativeElement).focus());

      onCleanup(() => {
        this.doc.body.style.overflow = '';
        this.previouslyFocused?.focus();
      });
    });
  }

  close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.closed.emit();
  }

  protected onBackdrop(event: MouseEvent): void {
    if (this.closeOnBackdrop() && event.target === event.currentTarget) this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.closeOnEscape()) {
      event.stopPropagation();
      this.close();
      return;
    }
    if (event.key !== 'Tab') return;

    const items = Array.from(this.dialog()!.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (!items.length) {
      event.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = this.doc.activeElement;
    if (event.shiftKey && (active === first || active === this.dialog()!.nativeElement)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
