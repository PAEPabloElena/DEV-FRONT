import { Component, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

let nextId = 0;

@Component({
  selector: 'ui-checkbox',
  templateUrl: './ui-checkbox.html',
  styleUrl: './ui-checkbox.scss',
})
export class UiCheckbox implements ControlValueAccessor {
  readonly label = input('');
  readonly hint = input('');
  readonly required = input(false);
  readonly indeterminate = input(false);
  readonly inputId = input(`ui-checkbox-${nextId++}`);
  readonly errorMessages = input<Record<string, string>>({});

  readonly valueChange = output<boolean>();
  readonly blurred = output<void>();

  protected readonly checked = signal(false);
  protected readonly disabledState = signal(false);

  private readonly ngControl = inject(NgControl, { self: true, optional: true });
  private onChange: (value: boolean) => void = () => {};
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
    return key === 'required' || key === 'requiredTrue' ? 'Debes marcar esta casilla.' : 'El valor no es válido.';
  }

  protected onToggle(event: Event): void {
    const v = (event.target as HTMLInputElement).checked;
    this.checked.set(v);
    this.onChange(v);
    this.valueChange.emit(v);
  }

  protected onBlur(): void {
    this.onTouched();
    this.blurred.emit();
  }

  writeValue(value: unknown): void {
    this.checked.set(!!value);
  }

  registerOnChange(fn: (value: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledState.set(isDisabled);
  }
}
