import { Component, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FiltrosResultados, ResultadoPartido, ResultadosService, TemporadaResumen } from '../../services/resultados.service';
import { UiSelect, UiSelectOption, UiTable, UiTableColumn, UiToastService } from '../../shared/components';

@Component({
  selector: 'app-resultados',
  imports: [ReactiveFormsModule, UiSelect, UiTable],
  templateUrl: './resultados.html',
  styleUrl: './resultados.scss',
})
export class Resultados {
  private readonly resultadosService = inject(ResultadosService);
  private readonly toast = inject(UiToastService);
  private readonly injector = inject(Injector);

  protected readonly temporadas = signal<TemporadaResumen[]>([]);
  protected readonly resultados = signal<ResultadoPartido[]>([]);
  protected readonly temporadaSeleccionada = signal<string | null>(null);
  protected readonly competicionSeleccionada = signal<string | null>(null);
  protected readonly grupoSeleccionado = signal<string | null>(null);
  protected readonly seasonsLoading = signal(true);
  protected readonly resultsLoading = signal(false);
  protected readonly hasSearched = signal(false);

  protected readonly form = new FormGroup({
    temporada: new FormControl<string | null>(null, Validators.required),
    competicion: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
    grupo: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
    jornada: new FormControl<string | null>({ value: null, disabled: true }, Validators.required),
  });

  protected readonly temporadaOptions = computed(() =>
    toOptions(this.temporadas().map((item) => item.temporada)),
  );
  protected readonly competicionOptions = computed(() => {
    const temporada = this.temporadaSeleccionada();
    return toOptions(this.temporadas()
      .filter((item) => item.temporada === temporada)
      .map((item) => item.competicion));
  });
  protected readonly grupoOptions = computed(() => {
    const temporada = this.temporadaSeleccionada();
    const competicion = this.competicionSeleccionada();
    const grupos = this.temporadas()
      .filter((item) => item.temporada === temporada && item.competicion === competicion)
      .map((item) => String(item.grupo));
    return toOptions(grupos);
  });
  protected readonly jornadaOptions = computed<UiSelectOption<string>[]>(() => {
    const item = this.temporadas().find((temporada) =>
      temporada.temporada === this.temporadaSeleccionada()
      && temporada.competicion === this.competicionSeleccionada()
      && String(temporada.grupo) === this.grupoSeleccionado(),
    );
    const count = item?.totalJornadas ?? 0;
    if (!Number.isSafeInteger(count) || count < 1) return [];
    return Array.from({ length: count }, (_, index) => {
      const jornada = String(index + 1);
      return { value: jornada, label: jornada };
    });
  });

  protected readonly columns: UiTableColumn<ResultadoPartido>[] = [
    { key: 'fecha', header: 'Fecha', sortable: true, filterable: true, format: (row) => displayDate(row.fecha) },
    { key: 'local', header: 'Local', sortable: true, filterable: true, image: (row) => arrowLogo(row.local) },
    { key: 'visitante', header: 'Visitante', sortable: true, filterable: true, image: (row) => arrowLogo(row.visitante) },
    { key: 'hora', header: 'Hora', sortable: true, format: (row) => row.hora.slice(0, 5) },
    { key: 'campo', header: 'Campo', sortable: true, filterable: true },
    { key: 'resultado', header: 'Resultado', sortable: true, align: 'center', format: (row) => row.resultado ?? 'Pendiente' },
  ];
  protected readonly resultadoKey = (resultado: ResultadoPartido) => resultado.id;

  constructor() {
    afterNextRender(() => this.loadTemporadas());
  }

  protected loadTemporadas(): void {
    this.seasonsLoading.set(true);
    this.resultadosService.getTemporadas().subscribe({
      next: (temporadas) => {
        this.temporadas.set(temporadas);
        this.seasonsLoading.set(false);
        if (!temporadas.length) {
          this.toast.info('No hay temporadas disponibles.');
          return;
        }
        afterNextRender(() => this.selectFirstFilters(), { injector: this.injector });
      },
      error: () => {
        this.seasonsLoading.set(false);
        this.toast.error('No se pudieron cargar las temporadas.');
      },
    });
  }

  protected onTemporadaChange(value: unknown): void {
    const temporada = typeof value === 'string' ? value : null;
    this.temporadaSeleccionada.set(temporada);
    this.competicionSeleccionada.set(null);
    this.grupoSeleccionado.set(null);
    this.form.controls.competicion.reset(null);
    this.form.controls.grupo.reset(null);
    this.form.controls.jornada.reset(null);
    if (temporada) {
      this.form.controls.competicion.enable();
    } else {
      this.form.controls.competicion.disable();
    }
    this.form.controls.grupo.disable();
    this.form.controls.jornada.disable();
  }

  protected onCompeticionChange(value: unknown): void {
    const competicion = typeof value === 'string' ? value : null;
    this.competicionSeleccionada.set(competicion);
    this.grupoSeleccionado.set(null);
    this.form.controls.grupo.reset(null);
    this.form.controls.jornada.reset(null);
    if (competicion) {
      this.form.controls.grupo.enable();
    } else {
      this.form.controls.grupo.disable();
    }
    this.form.controls.jornada.disable();
  }

  protected onGrupoChange(value: unknown): void {
    const grupo = typeof value === 'string' ? value : null;
    this.grupoSeleccionado.set(grupo);
    this.form.controls.jornada.reset(null);
    if (grupo) {
      this.form.controls.jornada.enable();
    } else {
      this.form.controls.jornada.disable();
    }
  }

  private selectFirstFilters(): void {
    const first = this.temporadas()[0];
    if (!first || !Number.isSafeInteger(first.totalJornadas) || first.totalJornadas < 1) return;

    const temporada = first.temporada;
    const competicion = first.competicion;
    const grupo = String(first.grupo);
    const jornada = '1';
    this.temporadaSeleccionada.set(temporada);
    this.competicionSeleccionada.set(competicion);
    this.grupoSeleccionado.set(grupo);
    this.form.controls.competicion.enable();
    this.form.controls.grupo.enable();
    this.form.controls.jornada.enable();
    this.form.setValue({ temporada, competicion, grupo, jornada });
    this.loadResultados();
  }

  protected loadResultados(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Selecciona temporada, competición, grupo y jornada.');
      return;
    }

    const value = this.form.getRawValue();
    const temporada = value.temporada?.trim();
    const competicion = value.competicion?.trim();
    const grupo = Number(value.grupo);
    const jornada = Number(value.jornada);
    if (!temporada || !competicion || !Number.isSafeInteger(grupo) || !Number.isSafeInteger(jornada)) {
      this.toast.error('Selecciona una opción válida en todos los filtros.');
      return;
    }
    const filtros: FiltrosResultados = {
      temporada,
      competicion,
      grupo,
      jornada,
    };
    this.resultsLoading.set(true);
    this.hasSearched.set(true);
    this.resultados.set([]);
    this.resultadosService.getResultados(filtros).subscribe({
      next: (resultados) => {
        this.resultados.set(resultados);
        this.resultsLoading.set(false);
      },
      error: () => {
        this.resultsLoading.set(false);
        this.hasSearched.set(false);
        this.toast.error('No se pudieron cargar los resultados.');
      },
    });
  }
}

function toOptions(values: string[]): UiSelectOption<string>[] {
  return [...new Set(values)].map((value) => ({ value, label: value }));
}

function displayDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es-ES');
}

function arrowLogo(teamName: string): string | null {
  return teamName.trim().toLocaleLowerCase().includes('arrow') ? '/arrow-logo.png' : null;
}
