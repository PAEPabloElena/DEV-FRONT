import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { Disco, DiscosService, GuardarDisco } from '../../services/discos.service';
import { User, UsuariosService } from '../../services/usuarios.service';
import {
  UiButton,
  UiInput,
  UiModal,
  UiTable,
  UiTableAction,
  UiTableActionEvent,
  UiTableColumn,
  UiToastService,
} from '../../shared/components';

@Component({
  selector: 'app-discos',
  imports: [ReactiveFormsModule, UiButton, UiInput, UiModal, UiTable],
  templateUrl: './discos.html',
  styleUrl: './discos.scss',
})
export class Discos {
  private readonly fb = inject(FormBuilder);
  private readonly discosService = inject(DiscosService);
  private readonly usuariosService = inject(UsuariosService);
  protected readonly auth = inject(AuthService);
  protected readonly toast = inject(UiToastService);

  protected readonly discos = signal<Disco[]>([]);
  protected readonly loading = signal(true);
  protected readonly currentUser = signal<User | null>(null);
  protected readonly canManage = computed(() =>
    this.auth.roles().some((role) => role.trim().toLocaleLowerCase() === 'administrador'),
  );

  protected readonly columns: UiTableColumn<Disco>[] = [
    { key: 'nombre', header: 'Nombre', sortable: true, filterable: true },
    { key: 'tipo', header: 'Tipo', sortable: true, filterable: true },
    { key: 'marca', header: 'Marca', sortable: true, filterable: true },
    { key: 'modelo', header: 'Modelo', sortable: true, filterable: true },
    { key: 'numeroSerie', header: 'Número de serie', sortable: true, filterable: true },
    {
      key: 'capacidadGb',
      header: 'Capacidad',
      sortable: true,
      align: 'right',
      format: (disco) => disco.capacidadGb == null ? '—' : `${disco.capacidadGb} GB`,
    },
  ];
  protected readonly actions = computed<UiTableAction<Disco>[]>(() =>
    this.canManage()
      ? [
          { id: 'edit', label: 'Editar' },
          { id: 'delete', label: 'Eliminar', variant: 'danger' },
        ]
      : [],
  );
  protected readonly discoKey = (disco: Disco) => disco.id;

  protected readonly formOpen = signal(false);
  protected readonly editing = signal<Disco | null>(null);
  protected readonly deleting = signal<Disco | null>(null);
  protected readonly deleteOpen = signal(false);
  protected readonly saving = signal(false);
  protected readonly deleteBusy = signal(false);

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    tipo: ['', [Validators.required, Validators.maxLength(60)]],
    marca: ['', Validators.maxLength(100)],
    modelo: ['', Validators.maxLength(100)],
    numeroSerie: ['', Validators.maxLength(100)],
    capacidadGb: ['', Validators.pattern(/^[1-9]\d*$/)],
  });

  constructor() {
    afterNextRender(() => this.load());
  }

  protected load(): void {
    this.loading.set(true);
    this.usuariosService.getUsuarios().subscribe({
      next: (users) => {
        const email = this.auth.user()?.trim().toLocaleLowerCase();
        const user = users.find((item) => item.email.trim().toLocaleLowerCase() === email);
        if (!user || user.id == null) {
          this.loading.set(false);
          this.toast.error('No se pudo identificar al usuario de la sesión.');
          return;
        }
        this.currentUser.set(user);
        this.discosService.getDiscos(user.id).subscribe({
          next: (list) => {
            this.discos.set(list.filter((disco) => disco.usuarioId === user.id));
            this.loading.set(false);
          },
          error: (err: HttpErrorResponse) => {
            this.loading.set(false);
            this.toast.error(this.errorMessage(err, 'No se pudieron cargar los discos.'));
          },
        });
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        this.toast.error(this.errorMessage(err, 'No se pudo identificar al usuario de la sesión.'));
      },
    });
  }

  protected openCreate(): void {
    if (!this.canManage() || !this.currentUser()) return;
    this.editing.set(null);
    this.form.reset({ nombre: '', tipo: '', marca: '', modelo: '', numeroSerie: '', capacidadGb: '' });
    this.formOpen.set(true);
  }

  protected onAction({ action, row }: UiTableActionEvent<Disco>): void {
    if (!this.canManage()) return;
    if (action.id === 'edit') {
      this.editing.set(row);
      this.form.reset({
        nombre: row.nombre,
        tipo: row.tipo,
        marca: row.marca ?? '',
        modelo: row.modelo ?? '',
        numeroSerie: row.numeroSerie ?? '',
        capacidadGb: row.capacidadGb == null ? '' : String(row.capacidadGb),
      });
      this.formOpen.set(true);
      return;
    }
    this.deleting.set(row);
    this.deleteOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Revisa los campos marcados.');
      return;
    }
    const user = this.currentUser();
    if (!user?.id || !this.canManage()) {
      this.toast.error('No tienes permiso para guardar discos.');
      return;
    }
    const value = this.form.getRawValue();
    const capacity = value.capacidadGb ? Number(value.capacidadGb) : null;
    if (capacity !== null && !Number.isSafeInteger(capacity)) {
      this.toast.error('La capacidad debe ser un número entero válido.');
      return;
    }
    const data: GuardarDisco = {
      usuarioId: user.id,
      nombre: value.nombre.trim(),
      tipo: value.tipo.trim(),
      marca: optionalText(value.marca),
      modelo: optionalText(value.modelo),
      numeroSerie: optionalText(value.numeroSerie),
      capacidadGb: capacity,
    };
    const current = this.editing();
    this.saving.set(true);
    const request = current
      ? this.discosService.actualizar(current.id, data)
      : this.discosService.crear(data);
    request.subscribe({
      next: (saved) => {
        this.discos.update((list) =>
          current ? list.map((item) => item.id === current.id ? saved : item) : [...list, saved],
        );
        this.saving.set(false);
        this.formOpen.set(false);
        this.toast.success(current ? 'Disco actualizado.' : 'Disco creado.');
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error(this.errorMessage(err, 'No se pudo guardar el disco.'));
      },
    });
  }

  protected confirmDelete(): void {
    const disco = this.deleting();
    if (!disco || !this.canManage()) return;
    this.deleteBusy.set(true);
    this.discosService.eliminar(disco.id).subscribe({
      next: () => {
        this.discos.update((list) => list.filter((item) => item.id !== disco.id));
        this.deleteBusy.set(false);
        this.deleteOpen.set(false);
        this.toast.success('Disco eliminado.');
      },
      error: (err: HttpErrorResponse) => {
        this.deleteBusy.set(false);
        this.toast.error(this.errorMessage(err, 'No se pudo eliminar el disco.'));
      },
    });
  }

  private errorMessage(err: HttpErrorResponse, fallback: string): string {
    if (err.status === 401) return 'La sesión ha caducado. Inicia sesión de nuevo.';
    if (err.status === 403) return 'No tienes permiso para gestionar discos.';
    if (err.status === 404) return 'El disco o el usuario ya no existe.';
    if (err.status === 400) {
      const body = err.error as { mensaje?: unknown; title?: unknown } | null;
      if (typeof body?.mensaje === 'string') return body.mensaje;
      if (typeof body?.title === 'string') return body.title;
      return 'La API rechazó los datos del disco. Revisa los campos.';
    }
    if (err.status === 500) return 'La API tuvo un error interno. Revisa sus logs.';
    return fallback;
  }
}

function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed || null;
}
