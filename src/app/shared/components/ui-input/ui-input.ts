import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

export type UiInputType = 'text' | 'email' | 'password' | 'number' | 'tel' | 'url' | 'search';
export type UiInputSize = 'sm' | 'md' | 'lg';

let nextId = 0;

const DEFAULT_ERRORS: Record<string, (e: any) => string> = {
  required: () => 'Este campo es obligatorio.',
  email: () => 'Introduce un correo electrónico válido.',
  minlength: (e) => `Mínimo ${e.requiredLength} caracteres.`,
  maxlength: (e) => `Máximo ${e.requiredLength} caracteres.`,
  min: (e) => `El valor mínimo es ${e.min}.`,
  max: (e) => `El valor máximo es ${e.max}.`,
  pattern: () => 'El formato no es válido.',
};

@Component({
  selector: 'ui-input',
  templateUrl: './ui-input.html',
  styleUrl: './ui-input.scss',
})
export class UiInput implements ControlValueAccessor {
  readonly label = input('');
  readonly type = input<UiInputType>('text');
  readonly placeholder = input('');
  readonly hint = input('');
  readonly size = input<UiInputSize>('md');
  readonly autocomplete = input('off');
  readonly inputId = input(`ui-input-${nextId++}`);
  readonly required = input(false);
  readonly readonly = input(false);
  readonly clearable = input(false);
  readonly maxlength = input<number | null>(null);
  /** Sobrescribe los mensajes por defecto, p. ej. { required: 'Escribe tu nombre' } */
  readonly errorMessages = input<Record<string, string>>({});

  readonly valueChange = output<string>();
  readonly focused = output<void>();
  readonly blurred = output<void>();
  readonly cleared = output<void>();

  protected readonly value = signal('');
  protected readonly disabledState = signal(false);
  protected readonly showPassword = signal(false);

  private readonly ngControl = inject(NgControl, { self: true, optional: true });

  protected readonly effectiveType = computed(() =>
    this.type() === 'password' && this.showPassword() ? 'text' : this.type(),
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
  }

  protected get hintId(): string {
    return `${this.inputId()}-hint`;
  }

  protected get errorId(): string {
    return `${this.inputId()}-error`;
  }

  protected get showError(): boolean {
    const c = this.ngControl?.control;
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  protected get errorText(): string {
    const errors = this.ngControl?.control?.errors;
    if (!errors) return '';
    const key = Object.keys(errors)[0];
    const custom = this.errorMessages()[key];
    if (custom) return custom;
    if (typeof errors[key] === 'string') return errors[key];
    return DEFAULT_ERRORS[key]?.(errors[key]) ?? 'El valor no es válido.';
  }

  protected get describedBy(): string | null {
    if (this.showError) return this.errorId;
    return this.hint() ? this.hintId : null;
  }

  protected onInput(event: Event): void {
    const v = (event.target as HTMLInputElement).value;
    this.value.set(v);
    this.onChange(v);
    this.valueChange.emit(v);
  }

  protected onFocus(): void {
    this.focused.emit();
  }

  protected onBlur(): void {
    this.onTouched();
    this.blurred.emit();
  }

  protected clear(input: HTMLInputElement): void {
    this.value.set('');
    this.onChange('');
    this.valueChange.emit('');
    this.cleared.emit();
    input.focus();
  }

  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  writeValue(value: unknown): void {
    this.value.set(value == null ? '' : String(value));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledState.set(isDisabled);
  }
}
