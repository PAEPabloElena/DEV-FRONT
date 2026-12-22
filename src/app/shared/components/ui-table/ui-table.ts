import { Component, computed, input, model, output, signal } from '@angular/core';
import { UiInput } from '../ui-input/ui-input';

export type UiSortDirection = 'asc' | 'desc';
export type UiSortValue = string | number | boolean | Date | null | undefined;

export interface UiTableColumn<T = any> {
  key: string;
  header: string;
  sortable?: boolean;
  filterable?: boolean;
  hidden?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  /** Texto mostrado en la celda; por defecto row[key]. */
  format?: (row: T) => string;
  /** Imagen decorativa opcional que se muestra junto al texto de la celda. */
  image?: (row: T) => string | null;
  /** Valor usado para ordenar; por defecto row[key]. */
  sortValue?: (row: T) => UiSortValue;
  /** Para columnas con varios valores (arrays): se pintan como etiquetas y alimentan el filtro tipo combo. */
  values?: (row: T) => string[];
  /** 'select' muestra un combo en lugar de un cuadro de texto (requiere `filterable`). */
  filterType?: 'text' | 'select';
  /** Opciones del combo; si se omite se calculan con los valores distintos de los datos. */
  filterOptions?: string[];
}

export interface UiTableAction<T = any> {
  id: string;
  label: string;
  variant?: 'default' | 'danger';
  hidden?: (row: T) => boolean;
  disabled?: (row: T) => boolean;
}

export interface UiSortState {
  key: string;
  direction: UiSortDirection;
}

export interface UiTableFilterState {
  search: string;
  columns: Record<string, string>;
}

export interface UiTablePageState {
  page: number;
  pageSize: number;
}

export interface UiTableActionEvent<T = any> {
  action: UiTableAction<T>;
  row: T;
}

let nextId = 0;

@Component({
  selector: 'ui-table',
  imports: [UiInput],
  templateUrl: './ui-table.html',
  styleUrl: './ui-table.scss',
})
export class UiTable<T extends object = any> {
  readonly columns = input<UiTableColumn<T>[]>([]);
  readonly data = input<T[]>([]);
  readonly actions = input<UiTableAction<T>[]>([]);
  readonly caption = input('Tabla de datos');
  readonly loading = input(false);
  readonly selectable = input(false);
  readonly searchable = input(true);
  readonly searchPlaceholder = input('Buscar…');
  readonly rowClickable = input(false);
  readonly pageSizeOptions = input<number[]>([5, 10, 25, 50]);
  readonly pageSize = model(10);
  readonly emptyMessage = input('No hay datos para mostrar.');
  readonly noResultsMessage = input('No se encontraron resultados con los filtros aplicados.');
  /** Identificador único de fila; por defecto la propia referencia del objeto. */
  readonly rowKey = input<(row: T) => unknown>((row) => row);
  /** Si es true, la tabla no filtra/ordena/pagina: emite eventos y espera `data` y `totalItems` ya procesados. */
  readonly serverSide = input(false);
  readonly totalItems = input<number | null>(null);
  readonly selected = model<T[]>([]);

  readonly sortChange = output<UiSortState | null>();
  readonly filterChange = output<UiTableFilterState>();
  readonly pageChange = output<UiTablePageState>();
  readonly actionClick = output<UiTableActionEvent<T>>();
  readonly rowClick = output<T>();

  protected readonly id = `ui-table-${nextId++}`;
  protected readonly sort = signal<UiSortState | null>(null);
  protected readonly search = signal('');
  protected readonly columnFilters = signal<Record<string, string>>({});
  private readonly page = signal(1);

  protected readonly visibleColumns = computed(() => this.columns().filter((c) => !c.hidden));
  protected readonly hasColumnFilters = computed(() => this.visibleColumns().some((c) => c.filterable));
  protected readonly colspan = computed(
    () => this.visibleColumns().length + (this.selectable() ? 1 : 0) + (this.actions().length ? 1 : 0),
  );
  protected readonly skeletonRows = computed(() => Array.from({ length: Math.min(this.pageSize(), 5) }));

  protected readonly filtersActive = computed(
    () => !!this.search().trim() || Object.values(this.columnFilters()).some((v) => v.trim()),
  );

  private readonly processed = computed(() => {
    const rows = this.data();
    if (this.serverSide()) return rows;

    const term = this.search().trim().toLowerCase();
    const filters = Object.entries(this.columnFilters()).filter(([, v]) => v.trim());
    const cols = this.visibleColumns();

    let result = rows.filter((row) => {
      if (term && !cols.some((c) => this.text(row, c).toLowerCase().includes(term))) return false;
      return filters.every(([key, v]) => {
        const col = cols.find((c) => c.key === key);
        if (!col) return true;
        const needle = v.trim().toLowerCase();
        if (col.filterType === 'select') return this.cellValues(row, col).some((x) => x.toLowerCase() === needle);
        return this.text(row, col).toLowerCase().includes(needle);
      });
    });

    const sort = this.sort();
    const col = sort && this.columns().find((c) => c.key === sort.key);
    if (sort && col) {
      const dir = sort.direction === 'asc' ? 1 : -1;
      result = [...result].sort((a, b) => dir * this.compare(this.sortValue(a, col), this.sortValue(b, col)));
    }
    return result;
  });

  protected readonly total = computed(() =>
    this.serverSide() ? (this.totalItems() ?? this.data().length) : this.processed().length,
  );
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly currentPage = computed(() => Math.min(this.page(), this.pageCount()));

  protected readonly pageRows = computed(() => {
    if (this.serverSide()) return this.processed();
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.processed().slice(start, start + this.pageSize());
  });

  protected readonly rangeStart = computed(() => (this.total() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1));
  protected readonly rangeEnd = computed(() => Math.min(this.currentPage() * this.pageSize(), this.total()));

  private readonly selectedKeys = computed(() => new Set(this.selected().map((r) => this.rowKey()(r))));
  protected readonly pageSelectedCount = computed(
    () => this.pageRows().filter((r) => this.selectedKeys().has(this.rowKey()(r))).length,
  );
  protected readonly allPageSelected = computed(
    () => this.pageRows().length > 0 && this.pageSelectedCount() === this.pageRows().length,
  );
  protected readonly somePageSelected = computed(() => this.pageSelectedCount() > 0 && !this.allPageSelected());

  protected readonly selectOptions = computed(() => {
    const result: Record<string, string[]> = {};
    for (const col of this.visibleColumns()) {
      if (!col.filterable || col.filterType !== 'select') continue;
      const distinct = new Set(col.filterOptions ?? this.data().flatMap((row) => this.cellValues(row, col)));
      result[col.key] = [...distinct].filter(Boolean).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    }
    return result;
  });

  protected cellValues(row: T, col: UiTableColumn<T>): string[] {
    if (col.values) return col.values(row).filter((v) => v != null && v !== '').map(String);
    const text = this.text(row, col);
    return text ? [text] : [];
  }

  protected text(row: T, col: UiTableColumn<T>): string {
    if (col.format) return col.format(row);
    if (col.values) return col.values(row).join(', ');
    const v = (row as Record<string, unknown>)[col.key];
    return v == null ? '' : String(v);
  }

  private sortValue(row: T, col: UiTableColumn<T>): UiSortValue {
    return col.sortValue ? col.sortValue(row) : ((row as Record<string, unknown>)[col.key] as UiSortValue);
  }

  private compare(a: UiSortValue, b: UiSortValue): number {
    const aNull = a == null || a === '';
    const bNull = b == null || b === '';
    if (aNull || bNull) return aNull === bNull ? 0 : aNull ? 1 : -1; // vacíos siempre al final
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    if (typeof a === 'number' && typeof b === 'number') return a - b;
    return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
  }

  protected ariaSort(col: UiTableColumn<T>): 'ascending' | 'descending' | 'none' | null {
    if (!col.sortable) return null;
    const s = this.sort();
    if (s?.key !== col.key) return 'none';
    return s.direction === 'asc' ? 'ascending' : 'descending';
  }

  protected sortIcon(col: UiTableColumn<T>): string {
    const s = this.sort();
    return s?.key === col.key ? (s.direction === 'asc' ? '▲' : '▼') : '↕';
  }

  protected toggleSort(col: UiTableColumn<T>): void {
    const s = this.sort();
    let next: UiSortState | null;
    if (s?.key !== col.key) next = { key: col.key, direction: 'asc' };
    else if (s.direction === 'asc') next = { key: col.key, direction: 'desc' };
    else next = null;
    this.sort.set(next);
    this.sortChange.emit(next);
  }

  protected setSearch(value: string): void {
    this.search.set(value);
    this.filtersChanged();
  }

  protected setColumnFilter(key: string, value: string): void {
    this.columnFilters.update((f) => ({ ...f, [key]: value }));
    this.filtersChanged();
  }

  protected clearFilters(): void {
    this.search.set('');
    this.columnFilters.set({});
    this.filtersChanged();
  }

  private filtersChanged(): void {
    this.page.set(1);
    this.filterChange.emit({ search: this.search(), columns: this.columnFilters() });
    this.pageChange.emit({ page: 1, pageSize: this.pageSize() });
  }

  protected goTo(page: number): void {
    const p = Math.min(Math.max(1, page), this.pageCount());
    if (p === this.currentPage()) return;
    this.page.set(p);
    this.pageChange.emit({ page: p, pageSize: this.pageSize() });
  }

  protected setPageSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    this.pageSize.set(size);
    this.page.set(1);
    this.pageChange.emit({ page: 1, pageSize: size });
  }

  protected isSelected(row: T): boolean {
    return this.selectedKeys().has(this.rowKey()(row));
  }

  protected toggleRow(row: T): void {
    const key = this.rowKey()(row);
    this.selected.update((list) => (this.selectedKeys().has(key) ? list.filter((r) => this.rowKey()(r) !== key) : [...list, row]));
  }

  protected toggleAllPage(): void {
    const pageKeys = new Set(this.pageRows().map((r) => this.rowKey()(r)));
    if (this.allPageSelected()) {
      this.selected.update((list) => list.filter((r) => !pageKeys.has(this.rowKey()(r))));
    } else {
      this.selected.update((list) => [...list, ...this.pageRows().filter((r) => !this.selectedKeys().has(this.rowKey()(r)))]);
    }
  }

  clearSelection(): void {
    this.selected.set([]);
  }

  protected visibleActions(row: T): UiTableAction<T>[] {
    return this.actions().filter((a) => !a.hidden?.(row));
  }

  protected onAction(action: UiTableAction<T>, row: T): void {
    this.actionClick.emit({ action, row });
  }

  protected onRowClick(event: MouseEvent, row: T): void {
    if (!this.rowClickable()) return;
    if ((event.target as HTMLElement).closest('button, input, a, select, label')) return;
    this.rowClick.emit(row);
  }
}
