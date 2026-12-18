import { Component, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

export interface UiSelectOption<T = unknown> {
  value: T;
  label: string;
  disabled?: boolean;
}

export type UiSelectSize = 'sm' | 'md' | 'lg';

let nextId = 0;

@Component({
  selector: 'ui-select',
  templateUrl: './ui-select.html',
  styleUrl: './ui-select.scss',
})
export class UiSelect implements ControlValueAccessor {
  readonly label = input('');
  readonly options = input<UiSelectOption[]>([]);
  readonly placeholder = input('Selecciona una opción');
  readonly hint = input('');
  readonly size = input<UiSelectSize>('md');
  readonly required = input(false);
  readonly inputId = input(`ui-select-${nextId++}`);
  readonly errorMessages = input<Record<string, string>>({});

  readonly valueChange = output<unknown>();
  readonly focused = output<void>();
  readonly blurred = output<void>();

  // Índice de la opción elegida; -1 = sin selección (permite valores no string)
  protected readonly selectedIndex = signal(-1);
  protected readonly disabledState = signal(false);

  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private pendingValue: unknown = null;
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    if (this.ngControl) this.ngControl.valueAccessor = this;
  }

  protected get messageId(): string {
    return `${this.inputId()}-msg`;
  }

  protected get showError(): boolean {
    const c = this.ngControl?.control;
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  protected get errorText(): string {
    const errors = this.ngControl?.control?.errors;
    if (!errors) return '';
    const key = Object.keys(errors)[0];
    if (this.errorMessages()[key]) return this.errorMessages()[key];
    return key === 'required' ? 'Selecciona una opción.' : 'El valor no es válido.';
  }

  protected get currentIndex(): number {
    // Recalcula contra las opciones actuales por si llegan después de writeValue
    const idx = this.options().findIndex((o) => o.value === this.pendingValue);
    return idx;
  }

  protected onSelect(event: Event): void {
    const idx = Number((event.target as HTMLSelectElement).value);
    const value = idx >= 0 ? this.options()[idx].value : null;
    this.pendingValue = value;
    this.selectedIndex.set(idx);
    this.onChange(value);
    this.valueChange.emit(value);
  }

  protected onBlur(): void {
    this.onTouched();
    this.blurred.emit();
  }

  writeValue(value: unknown): void {
    this.pendingValue = value;
    this.selectedIndex.set(this.currentIndex);
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledState.set(isDisabled);
  }
}
