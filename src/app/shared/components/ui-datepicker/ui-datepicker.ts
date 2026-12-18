import {
  Component, ElementRef, Injector, OnInit, afterNextRender, computed, effect, forwardRef, inject, input, output, signal,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, NG_VALIDATORS, NG_VALUE_ACCESSOR, NgControl, ValidationErrors, Validator } from '@angular/forms';
import { addDays, addMonths, coerceDate, formatDate, parseDate, sameDay, startOfDay } from './ui-datepicker.utils';

export type UiDatepickerSize = 'sm' | 'md' | 'lg';

interface DayCell {
  date: Date;
  label: number;
  inMonth: boolean;
}

let nextId = 0;

@Component({
  selector: 'ui-datepicker',
  templateUrl: './ui-datepicker.html',
  styleUrl: './ui-datepicker.scss',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiDatepicker), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => UiDatepicker), multi: true },
  ],
  host: { '(document:mousedown)': 'onDocumentMouseDown($event)' },
})
export class UiDatepicker implements ControlValueAccessor, Validator, OnInit {
  readonly label = input('');
  readonly placeholder = input('');
  readonly hint = input('');
  /** Tokens: yyyy, yy, MM, M, dd, d */
  readonly format = input('dd/MM/yyyy');
  readonly min = input<Date | null, Date | string | null>(null, { transform: coerceDate });
  readonly max = input<Date | null, Date | string | null>(null, { transform: coerceDate });
  /** Devuelve false para deshabilitar una fecha concreta (p. ej. fines de semana). */
  readonly dateFilter = input<((date: Date) => boolean) | null>(null);
  readonly locale = input('es');
  /** 0 = domingo, 1 = lunes */
  readonly firstDayOfWeek = input<0 | 1>(1);
  readonly size = input<UiDatepickerSize>('md');
  readonly required = input(false);
  readonly readonly = input(false);
  readonly inputId = input(`ui-datepicker-${nextId++}`);
  readonly errorMessages = input<Record<string, string>>({});

  readonly valueChange = output<Date | null>();
  readonly opened = output<void>();
  readonly closed = output<void>();
  readonly blurred = output<void>();

  protected readonly text = signal('');
  protected readonly value = signal<Date | null>(null);
  protected readonly isOpen = signal(false);
  protected readonly viewMonth = signal(startOfDay(new Date()));
  protected readonly focusedDate = signal(startOfDay(new Date()));
  protected readonly parseError = signal(false);
  protected readonly disabledState = signal(false);

  protected readonly today = startOfDay(new Date());

  protected readonly monthTitle = computed(() =>
    new Intl.DateTimeFormat(this.locale(), { month: 'long', year: 'numeric' }).format(this.viewMonth()),
  );

  protected readonly weekdays = computed(() => {
    const short = new Intl.DateTimeFormat(this.locale(), { weekday: 'short' });
    const long = new Intl.DateTimeFormat(this.locale(), { weekday: 'long' });
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(2023, 0, 1 + this.firstDayOfWeek() + i); // 1 ene 2023 = domingo
      return { short: short.format(d), long: long.format(d) };
    });
  });

  protected readonly weeks = computed<DayCell[][]>(() => {
    const m = this.viewMonth();
    const first = new Date(m.getFullYear(), m.getMonth(), 1);
    const offset = (first.getDay() - this.firstDayOfWeek() + 7) % 7;
    return Array.from({ length: 6 }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => {
        const date = new Date(first.getFullYear(), first.getMonth(), 1 - offset + w * 7 + d);
        return { date, label: date.getDate(), inMonth: date.getMonth() === first.getMonth() };
      }),
    );
  });

  protected readonly fullDate = computed(() => new Intl.DateTimeFormat(this.locale(), { dateStyle: 'full' }));

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private ngControl: NgControl | null = null;
  private onChange: (value: Date | null) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    effect(() => {
      this.min(); this.max(); this.dateFilter();
      this.onValidatorChange();
    });
  }

  ngOnInit(): void {
    // Se resuelve aquí para evitar la dependencia circular NgControl -> NG_VALIDATORS -> este componente
    this.ngControl = this.injector.get(NgControl, null, { self: true, optional: true });
  }

  protected get placeholderText(): string {
    return this.placeholder() || this.format().toLowerCase();
  }

  protected get messageId(): string {
    return `${this.inputId()}-msg`;
  }

  protected get popupId(): string {
    return `${this.inputId()}-popup`;
  }

  protected get showError(): boolean {
    const c = this.ngControl?.control;
    return !!c && c.invalid && c.touched;
  }

  protected get errorText(): string {
    const errors = this.ngControl?.control?.errors;
    if (!errors) return '';
    const key = Object.keys(errors)[0];
    const custom = this.errorMessages()[key];
    if (custom) return custom;
    const fmt = (d: Date | null) => (d ? formatDate(d, this.format()) : '');
    switch (key) {
      case 'required': return 'Este campo es obligatorio.';
      case 'dateInvalid': return `Fecha no válida. Usa el formato ${this.format().toLowerCase()}.`;
      case 'dateMin': return `La fecha no puede ser anterior al ${fmt(this.min())}.`;
      case 'dateMax': return `La fecha no puede ser posterior al ${fmt(this.max())}.`;
      case 'dateDisabled': return 'Esa fecha no está disponible.';
      default: return 'El valor no es válido.';
    }
  }

  protected get describedBy(): string | null {
    return this.showError || this.hint() ? this.messageId : null;
  }

  protected isDisabledDate(d: Date): boolean {
    const min = this.min();
    const max = this.max();
    if ((min && d < min) || (max && d > max)) return true;
    return this.dateFilter()?.(d) === false;
  }

  protected isSelected(d: Date): boolean {
    return sameDay(d, this.value());
  }

  protected ariaLabelFor(d: Date): string {
    return this.fullDate().format(d);
  }

  protected onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this.text.set(raw);
    if (!raw.trim()) {
      this.parseError.set(false);
      this.setValue(null);
      return;
    }
    const parsed = parseDate(raw, this.format());
    this.parseError.set(!parsed);
    this.setValue(parsed);
    if (parsed) this.viewMonth.set(parsed);
  }

  protected onInputBlur(): void {
    const v = this.value();
    if (v) this.text.set(formatDate(v, this.format()));
    if (!this.isOpen()) this.onTouched();
    this.blurred.emit();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.open();
    }
  }

  protected toggle(): void {
    this.isOpen() ? this.close(true) : this.open();
  }

  open(): void {
    if (this.disabledState() || this.readonly() || this.isOpen()) return;
    const base = this.value() ?? this.clampToRange(this.today);
    this.viewMonth.set(base);
    this.focusedDate.set(base);
    this.isOpen.set(true);
    this.opened.emit();
    this.focusDay();
  }

  close(returnFocus = false): void {
    if (!this.isOpen()) return;
    this.isOpen.set(false);
    this.onTouched();
    this.closed.emit();
    if (returnFocus) this.host.nativeElement.querySelector<HTMLInputElement>('input')?.focus();
  }

  protected select(d: Date): void {
    if (this.isDisabledDate(d)) return;
    this.value.set(d);
    this.text.set(formatDate(d, this.format()));
    this.parseError.set(false);
    this.setValue(d);
    this.close(true);
  }

  protected clear(): void {
    this.text.set('');
    this.parseError.set(false);
    this.setValue(null);
    this.close(true);
  }

  protected selectToday(): void {
    if (this.isDisabledDate(this.today)) {
      this.moveFocus(this.today);
      return;
    }
    this.select(this.today);
  }

  protected shiftMonth(months: number): void {
    this.moveFocus(addMonths(this.focusedDate(), months));
  }

  protected onGridKeydown(event: KeyboardEvent): void {
    const f = this.focusedDate();
    const dow = (f.getDay() - this.firstDayOfWeek() + 7) % 7;
    const moves: Record<string, Date> = {
      ArrowLeft: addDays(f, -1),
      ArrowRight: addDays(f, 1),
      ArrowUp: addDays(f, -7),
      ArrowDown: addDays(f, 7),
      Home: addDays(f, -dow),
      End: addDays(f, 6 - dow),
      PageUp: addMonths(f, event.shiftKey ? -12 : -1),
      PageDown: addMonths(f, event.shiftKey ? 12 : 1),
    };
    const target = moves[event.key];
    if (target) {
      event.preventDefault();
      this.moveFocus(target);
    }
  }

  protected onPopupKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.close(true);
    }
  }

  protected onDocumentMouseDown(event: MouseEvent): void {
    if (this.isOpen() && !this.host.nativeElement.contains(event.target as Node)) this.close();
  }

  private moveFocus(date: Date): void {
    this.focusedDate.set(date);
    this.viewMonth.set(date);
    this.focusDay();
  }

  private focusDay(): void {
    afterNextRender(
      () => this.host.nativeElement.querySelector<HTMLElement>('.ui-day[tabindex="0"]')?.focus(),
      { injector: this.injector },
    );
  }

  private clampToRange(d: Date): Date {
    const min = this.min();
    const max = this.max();
    if (min && d < min) return min;
    if (max && d > max) return max;
    return d;
  }

  private setValue(d: Date | null): void {
    this.value.set(d);
    this.onChange(d);
    this.valueChange.emit(d);
  }

  writeValue(value: Date | string | null): void {
    const d = coerceDate(value);
    this.value.set(d);
    this.parseError.set(false);
    this.text.set(d ? formatDate(d, this.format()) : '');
    if (d) this.viewMonth.set(d);
  }

  registerOnChange(fn: (value: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledState.set(isDisabled);
    if (isDisabled) this.isOpen.set(false);
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  validate(_: AbstractControl): ValidationErrors | null {
    if (this.parseError()) return { dateInvalid: true };
    const v = this.value();
    if (!v) return null;
    const min = this.min();
    const max = this.max();
    if (min && v < min) return { dateMin: { min } };
    if (max && v > max) return { dateMax: { max } };
    if (this.dateFilter()?.(v) === false) return { dateDisabled: true };
    return null;
  }
}
