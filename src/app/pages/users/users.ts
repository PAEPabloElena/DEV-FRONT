import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { User, UsuariosService } from '../../services/usuarios.service';
import { UiButton, UiInput, UiModal, UiSelect, UiSelectOption, UiTable, UiTableAction, UiTableActionEvent, UiTableColumn, UiToastService } from '../../shared/components';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule, UiButton, UiInput, UiModal, UiSelect, UiTable],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class Users {
  private readonly fb = inject(FormBuilder);
  private readonly usuariosService = inject(UsuariosService);
  protected readonly auth = inject(AuthService);
  protected readonly toast = inject(UiToastService);

  protected readonly users = signal<User[]>([]);
  protected readonly loading = signal(true);

  // Roles y estados base más los que vengan de la API, para que el select siempre pueda mostrar el valor actual.
  protected readonly roleOptions = computed<UiSelectOption[]>(() =>
    toOptions(['Administrador', 'Editor', 'Lector', ...this.users().flatMap((u) => u.roles)]),
  );
  protected readonly estadoOptions = computed<UiSelectOption[]>(() =>
    toOptions(['Activo', 'Inactivo', ...this.users().map((u) => u.estado)]),
  );

  constructor() {
    afterNextRender(() => this.load());
  }

  protected load(): void {
    this.loading.set(true);
    this.usuariosService.getUsuarios().subscribe({
      next: (list) => { this.users.set(list); this.loading.set(false); },
      error: () => {
        this.loading.set(false);
        this.toast.error('No se pudo cargar el listado de usuarios.');
      },
    });
  }
  protected readonly columns: UiTableColumn<User>[] = [
    { key: 'name', header: 'Nombre', sortable: true, filterable: true },
    { key: 'email', header: 'Correo', sortable: true, filterable: true },
    {
      key: 'roles', header: 'Roles', sortable: true, filterable: true, filterType: 'select',
      values: (u) => u.roles, sortValue: (u) => u.roles.join(', '),
    },
    { key: 'estado', header: 'Estado', sortable: true, filterable: true, filterType: 'select' },
  ];
  protected readonly actions = computed<UiTableAction<User>[]>(() =>
    this.auth.isAdmin()
      ? [
          { id: 'edit', label: 'Editar' },
          { id: 'delete', label: 'Eliminar', variant: 'danger' },
        ]
      : [],
  );
  protected readonly userKey = (u: User) => u.email;

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<User | null>(null);
  protected readonly deleting = signal<User | null>(null);
  protected readonly deleteOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly deleteBusy = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    role: this.fb.control<string | null>(null, Validators.required),
    estado: this.fb.control<string | null>(null, Validators.required),
  });

  protected openCreate(): void {
    this.editing.set(null);
    this.form.controls.email.enable();
    this.form.reset({ name: '', email: '', role: null, estado: 'Activo' });
    this.formOpen.set(true);
  }

  protected onAction({ action, row }: UiTableActionEvent<User>): void {
    if (action.id === 'edit') {
      this.editing.set(row);
      // El email identifica al usuario en la API (PUT /api/Usuarios/{email}), por eso no se edita.
      this.form.controls.email.disable();
      this.form.reset({ name: row.name, email: row.email, role: row.roles[0] ?? null, estado: row.estado });
      this.formOpen.set(true);
    } else {
      this.deleting.set(row);
      this.deleteOpen.set(true);
    }
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Revisa los campos marcados.', { title: 'Formulario no válido' });
      return;
    }
    const value = this.form.getRawValue();
    const current = this.editing();
    // Si no se cambia el rol seleccionado se conservan todos los roles del usuario.
    const roles = current && current.roles[0] === value.role ? current.roles : [value.role as string];
    const data: User = { name: value.name, email: value.email, roles, estado: value.estado as string };

    this.saving.set(true);
    const request = current ? this.usuariosService.actualizar(current.email, data) : this.usuariosService.crear(data);
    request.subscribe({
      next: (saved) => {
        const user = saved ?? data;
        this.users.update((list) => (current ? list.map((u) => (u.email === current.email ? user : u)) : [...list, user]));
        this.toast.success(current ? `${user.name} actualizado.` : `${user.name} creado.`);
        this.saving.set(false);
        this.formOpen.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error(this.errorMessage(err, 'No se pudo guardar el usuario.'));
      },
    });
  }

  protected confirmDelete(): void {
    const user = this.deleting();
    if (!user) return;
    this.deleteBusy.set(true);
    this.usuariosService.eliminar(user.email).subscribe({
      next: () => {
        this.users.update((list) => list.filter((u) => u.email !== user.email));
        this.deleteBusy.set(false);
        this.deleteOpen.set(false);
        this.toast.success(`${user.name} eliminado.`);
      },
      error: (err: HttpErrorResponse) => {
        this.deleteBusy.set(false);
        this.toast.error(this.errorMessage(err, 'No se pudo eliminar el usuario.'));
      },
    });
  }

  private errorMessage(err: HttpErrorResponse, fallback: string): string {
    if (err.status === 403) return 'No tienes permisos para realizar esta acción.';
    if (err.status === 409) return 'Ya existe un usuario con ese correo.';
    return fallback;
  }
}

function toOptions(values: string[]): UiSelectOption[] {
  return [...new Set(values.filter(Boolean))].map((v) => ({ value: v, label: v }));
}
