import { Component, inject, input } from '@angular/core';
import { UiToastService, UiToastType } from './ui-toast.service';

export type UiToastPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

/** Colocar una sola vez (p. ej. en el layout principal). Los avisos se lanzan con UiToastService. */
@Component({
  selector: 'ui-toast',
  templateUrl: './ui-toast.html',
  styleUrl: './ui-toast.scss',
})
export class UiToastContainer {
  readonly position = input<UiToastPosition>('top-right');

  protected readonly service = inject(UiToastService);

  protected readonly icons: Record<UiToastType, string> = { success: '✓', error: '!', warning: '▲', info: 'i' };

  protected role(type: UiToastType): 'alert' | 'status' {
    return type === 'error' || type === 'warning' ? 'alert' : 'status';
  }
}
