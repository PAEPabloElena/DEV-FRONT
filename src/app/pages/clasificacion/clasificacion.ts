import { HttpErrorResponse } from '@angular/common/http';
import { Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormRecord,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import {
  ClasificacionMetadato,
  ClasificacionRegistro,
  ClasificacionService,
  FiltrosClasificacion,
} from '../../services/clasificacion.service';
import {
  UiInput,
  UiModal,
  UiSelect,
  UiSelectOption,
  UiTable,
  UiTableAction,
  UiTableActionEvent,
  UiTableColumn,
  UiToastService,
} from '../../shared/components';

type EditableField = {
  key: keyof ClasificacionRegistro;
  label: string;
  type: 'text' | 'number';
};

@Component({
  selector: 'app-clasificacion',
  imports: [ReactiveFormsModule, UiInput, UiModal, UiSelect, UiTable],
  templateUrl: './clasificacion.html',
  styleUrl: './clasificacion.scss',
})
export class Clasificacion {
  private readonly clasificacionService = inject(ClasificacionService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(UiToastService);
  private readonly injector = inject(Injector);

  protected readonly metadatos = signal<ClasificacionMetadato[]>([]);
  protected readonly clasificacion = signal<ClasificacionRegistro[]>([]);
  protected readonly selectedCompeticion = signal<string | null>(null);
  protected readonly selectedGrupo = signal<string | null>(null);
  protected readonly loadingMetadatos = signal(true);
  protected readonly loadingClasificacion = signal(false);
  protected readonly hasSearched = signal(false);
  protected readonly tablePageSize = signal(12);
  protected readonly tablePageSizeOptions = [5, 10, 12, 25, 50];
  protected readonly saving = signal(false);
  protected readonly editing = signal<ClasificacionRegistro | null>(null);
  protected readonly editOpen = signal(false);
  protected readonly editFields = signal<EditableField[]>([]);
  protected readonly editForm = new FormRecord<FormControl<string>>({});
  protected readonly canManage = computed(() =>
    this.auth.roles().some((role) => role.trim().toLocaleLowerCase() === 'administrador'),
  );

  protected readonly filters = new FormGroup({
    competicion: new FormControl<string | null>(null, Validators.required),
    grupo: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
    jornada: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
  });

  protected readonly competicionOptions = computed(() =>
    uniqueOptions(this.metadatos().map((item) => [item.codigoCompeticion, item.competicion])),
  );
  protected readonly grupoOptions = computed(() => {
    const codigoCompeticion = this.selectedCompeticion();
    return uniqueOptions(
      this.metadatos()
        .filter((item) => item.codigoCompeticion === codigoCompeticion)
        .map((item) => [item.codigoGrupo, item.grupo]),
    );
  });
  protected readonly jornadaOptions = computed(() => {
    const codigoCompeticion = this.selectedCompeticion();
    const codigoGrupo = this.selectedGrupo();
    return uniqueOptions(
      this.metadatos()
        .filter(
          (item) =>
            item.codigoCompeticion === codigoCompeticion && item.codigoGrupo === codigoGrupo,
        )
        .map((item) => [
          String(item.jornada),
          `Jornada ${item.jornada} · ${displayDate(item.fechaJornada)}`,
        ]),
    );
  });

  protected readonly columns: UiTableColumn<ClasificacionRegistro>[] = [
    { key: 'posicion', header: 'Pos.', sortable: true, align: 'right' },
    {
      key: 'nombre',
      header: 'Equipo',
      sortable: true,
      filterable: true,
      image: (row) => arrowLogo(row.nombre),
    },
    { key: 'jugados', header: 'J', sortable: true, align: 'right' },
    { key: 'ganados', header: 'G', sortable: true, align: 'right' },
    { key: 'empatados', header: 'E', sortable: true, align: 'right' },
    { key: 'perdidos', header: 'P', sortable: true, align: 'right' },
    { key: 'golesFavor', header: 'GF', sortable: true, align: 'right' },
    { key: 'golesContra', header: 'GC', sortable: true, align: 'right' },
    { key: 'puntos', header: 'Puntos', sortable: true, align: 'right' },
    { key: 'puntosSancion', header: 'Sanción', sortable: true, align: 'right' },
  ];
  protected readonly actions = computed<UiTableAction<ClasificacionRegistro>[]>(() =>
    this.canManage() ? [{ id: 'edit', label: 'Editar' }] : [],
  );
  protected readonly rowKey = (row: ClasificacionRegistro) => row.id;

  constructor() {
    afterNextRender(() => this.loadMetadatos());
  }

  protected loadMetadatos(): void {
    this.loadingMetadatos.set(true);
    this.clasificacionService.getMetadatos().subscribe({
      next: (items) => {
        this.metadatos.set(items);
        this.loadingMetadatos.set(false);
        if (!items.length) {
          this.toast.info('No hay datos de clasificación disponibles.');
          return;
        }
        afterNextRender(() => this.selectFirstFilters(), { injector: this.injector });
      },
      error: (error: HttpErrorResponse) => {
        this.loadingMetadatos.set(false);
        this.toast.error(this.errorMessage(error, 'No se pudieron cargar las competiciones.'));
      },
    });
  }

  protected onCompeticionChange(value: unknown): void {
    const codigo = typeof value === 'string' ? value : null;
    this.selectedCompeticion.set(codigo);
    this.selectedGrupo.set(null);
    this.filters.controls.grupo.reset(null);
    this.filters.controls.jornada.reset(null);
    if (codigo) {
      this.filters.controls.grupo.enable();
    } else {
      this.filters.controls.grupo.disable();
    }
    this.filters.controls.jornada.disable();
  }

  protected onGrupoChange(value: unknown): void {
    const codigo = typeof value === 'string' ? value : null;
    this.selectedGrupo.set(codigo);
    this.filters.controls.jornada.reset(null);
    if (codigo) {
      this.filters.controls.jornada.enable();
    } else {
      this.filters.controls.jornada.disable();
    }
  }

  private selectFirstFilters(): void {
    const first = this.metadatos()[0];
    if (!first) return;

    const competicion = first.codigoCompeticion;
    const grupo = first.codigoGrupo;
    const jornada = String(first.jornada);
    this.selectedCompeticion.set(competicion);
    this.selectedGrupo.set(grupo);
    this.filters.controls.grupo.enable();
    this.filters.controls.jornada.enable();
    this.filters.setValue({ competicion, grupo, jornada });
    this.loadClasificacion();
  }

  protected loadClasificacion(): void {
    if (this.filters.invalid) {
      this.filters.markAllAsTouched();
      this.toast.error('Selecciona competición, grupo y jornada.');
      return;
    }
    const value = this.filters.getRawValue();
    const codigoCompeticion = value.competicion?.trim();
    const codigoGrupo = value.grupo?.trim();
    const jornada = Number(value.jornada);
    if (!codigoCompeticion || !codigoGrupo || !Number.isSafeInteger(jornada)) {
      this.toast.error('Selecciona una opción válida en todos los filtros.');
      return;
    }
    const filtros: FiltrosClasificacion = {
      codigoCompeticion,
      codigoGrupo,
      jornada,
    };
    this.loadingClasificacion.set(true);
    this.hasSearched.set(true);
    this.clasificacion.set([]);
    this.clasificacionService.getClasificacion(filtros).subscribe({
      next: (items) => {
        this.clasificacion.set(items);
        this.loadingClasificacion.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.loadingClasificacion.set(false);
        this.hasSearched.set(false);
        this.toast.error(this.errorMessage(error, 'No se pudo cargar la clasificación.'));
      },
    });
  }

  protected onAction({ action, row }: UiTableActionEvent<ClasificacionRegistro>): void {
    if (action.id !== 'edit' || !this.canManage()) return;
    this.editing.set(row);
    const fields = Object.keys(row)
      .filter((key) => key !== 'id')
      .map((key) => ({
        key: key as keyof ClasificacionRegistro,
        label: labelFor(key),
        type:
          typeof row[key as keyof ClasificacionRegistro] === 'number'
            ? ('number' as const)
            : ('text' as const),
      }));
    this.editFields.set(fields);
    for (const key of Object.keys(this.editForm.controls)) this.editForm.removeControl(key);
    for (const field of fields) {
      const current = row[field.key];
      const validators =
        typeof current === 'number' ? [Validators.required, Validators.pattern(/^-?\d+$/)] : [];
      this.editForm.addControl(
        field.key,
        new FormControl(current == null ? '' : String(current), { nonNullable: true, validators }),
      );
    }
    this.editOpen.set(true);
  }

  protected saveChanges(): void {
    const current = this.editing();
    if (!current || !this.canManage()) return;
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      this.toast.error('Revisa los valores numéricos antes de guardar.');
      return;
    }
    const values = this.editForm.getRawValue();
    const payload: Record<string, unknown> = { ...current };
    for (const field of this.editFields()) {
      const original = current[field.key];
      const value = values[field.key] ?? '';
      payload[field.key] =
        typeof original === 'number'
          ? Number(value)
          : original === null && value === ''
            ? null
            : value;
    }
    this.saving.set(true);
    this.clasificacionService.actualizar(current.id, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.editOpen.set(false);
        this.toast.success('Clasificación actualizada.');
        this.loadClasificacion();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.toast.error(this.errorMessage(error, 'No se pudo actualizar la clasificación.'));
      },
    });
  }

  private errorMessage(error: HttpErrorResponse, fallback: string): string {
    if (error.status === 401) return 'La sesión ha caducado. Inicia sesión de nuevo.';
    if (error.status === 403) return 'No tienes permiso para modificar la clasificación.';
    if (error.status === 404) return 'La clasificación solicitada ya no existe.';
    return fallback;
  }
}

function uniqueOptions(values: [string, string][]): UiSelectOption<string>[] {
  const options = new Map<string, string>();
  for (const [value, label] of values) {
    if (!options.has(value)) options.set(value, label);
  }
  return [...options].map(([value, label]) => ({ value, label }));
}

function labelFor(value: string): string {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (letter) => letter.toLocaleUpperCase());
}

function displayDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-ES');
}

function arrowLogo(teamName: string): string | null {
  return teamName.trim().toLocaleLowerCase().includes('arrow') ? '/arrow-logo.png' : null;
}
