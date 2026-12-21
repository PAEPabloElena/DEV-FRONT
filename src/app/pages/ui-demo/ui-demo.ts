import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { UiButton, UiCheckbox, UiDatepicker, UiInput, UiModal, UiSelect, UiSelectOption, UiTable, UiTableAction, UiTableActionEvent, UiTableColumn, UiToastService, formatDate } from '../../shared/components';

interface Person { id: number; name: string; email: string; role: string; salary: number; joined: Date; }

@Component({
  selector: 'app-ui-demo',
  imports: [ReactiveFormsModule, RouterLink, UiInput, UiButton, UiCheckbox, UiSelect, UiModal, UiDatepicker, UiTable],
  templateUrl: './ui-demo.html',
  styleUrl: './ui-demo.scss',
  host: { '[class.embedded]': 'embedded' },
})
export class UiDemo {
  private readonly fb = inject(FormBuilder);
  protected readonly embedded = inject(ActivatedRoute).parent?.routeConfig?.path === 'index';
  protected readonly toast = inject(UiToastService);

  protected readonly modalOpen = signal(false);
  protected readonly tableLoading = signal(false);
  protected readonly tableEmpty = signal(false);
  protected readonly selectedPeople = signal<Person[]>([]);

  private readonly roles = ['Desarrollo', 'Diseño', 'Producto', 'Soporte'];
  protected readonly people = signal<Person[]>(
    Array.from({ length: 37 }, (_, i) => ({
      id: i + 1,
      name: `Persona ${String(i + 1).padStart(2, '0')}`,
      email: `persona${i + 1}@ejemplo.com`,
      role: this.roles[i % this.roles.length],
      salary: 24000 + ((i * 1370) % 31000),
      joined: new Date(2018 + (i % 7), (i * 5) % 12, 1 + ((i * 3) % 28)),
    })),
  );
  protected readonly tableData = computed(() => (this.tableEmpty() ? [] : this.people()));

  protected readonly columns: UiTableColumn<Person>[] = [
    { key: 'name', header: 'Nombre', sortable: true, filterable: true },
    { key: 'email', header: 'Correo', sortable: true, filterable: true },
    { key: 'role', header: 'Área', sortable: true, filterable: true },
    { key: 'salary', header: 'Salario', sortable: true, align: 'right', format: (p) => `${p.salary.toLocaleString('es-ES')} €` },
    { key: 'joined', header: 'Alta', sortable: true, format: (p) => formatDate(p.joined, 'dd/MM/yyyy') },
  ];
  protected readonly tableActions: UiTableAction<Person>[] = [
    { id: 'edit', label: 'Editar' },
    { id: 'delete', label: 'Eliminar', variant: 'danger', disabled: (p) => p.id === 1 },
  ];
  protected readonly personKey = (p: Person) => p.id;

  protected onTableAction({ action, row }: UiTableActionEvent<Person>): void {
    if (action.id === 'delete') {
      this.people.update((list) => list.filter((p) => p.id !== row.id));
      this.selectedPeople.update((list) => list.filter((p) => p.id !== row.id));
      this.toast.success(`${row.name} eliminada.`);
    } else {
      this.toast.info(`Editar ${row.name}`);
    }
  }

  protected reload(): void {
    this.tableLoading.set(true);
    setTimeout(() => this.tableLoading.set(false), 1500);
  }
  protected readonly today = new Date();
  protected readonly minBirth = new Date(1900, 0, 1);
  protected readonly weekdaysOnly = (d: Date) => d.getDay() !== 0 && d.getDay() !== 6;

  protected readonly submitted = signal<string | null>(null);
  protected readonly lastEvent = signal('—');
  protected readonly saving = signal(false);

  protected readonly countries: UiSelectOption[] = [
    { value: 'es', label: 'España' },
    { value: 'pt', label: 'Portugal' },
    { value: 'fr', label: 'Francia' },
    { value: 'xx', label: 'No disponible', disabled: true },
  ];

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12)]],
    age: ['', [Validators.min(18), Validators.max(99)]],
    country: this.fb.control<string | null>(null, Validators.required),
    birth: this.fb.control<Date | null>(null, Validators.required),
    appointment: this.fb.control<Date | null>(null),
    terms: [false, Validators.requiredTrue],
    code: [{ value: 'BLOQUEADO', disabled: true }],
  });

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Revisa los campos marcados.', { title: 'Formulario no válido' });
      this.submitted.set(null);
      return;
    }
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.toast.success('Datos guardados correctamente.');
      this.submitted.set(JSON.stringify(this.form.getRawValue(), null, 2));
    }, 800);
  }

  protected reset(): void {
    this.form.reset();
    this.submitted.set(null);
  }

  protected toggleDisabled(): void {
    const c = this.form.controls.name;
    c.disabled ? c.enable() : c.disable();
  }
}
