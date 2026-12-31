import { TestBed } from '@angular/core/testing';
import { UiTable } from './ui-table';

describe('UiTable', () => {
  it('renders per-column skeletons and an accessible status while loading', () => {
    TestBed.configureTestingModule({ imports: [UiTable] });
    const fixture = TestBed.createComponent(UiTable);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre' },
      { key: 'role', header: 'Rol' },
    ]);
    fixture.componentRef.setInput('selectable', true);
    fixture.componentRef.setInput('actions', [{ id: 'edit', label: 'Editar' }]);
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const skeletonRow = root.querySelector('.ui-skeleton-row');

    expect(root.querySelector('.ui-table-wrap')?.getAttribute('aria-busy')).toBe('true');
    expect(skeletonRow?.querySelectorAll('td')).toHaveLength(4);
    expect(skeletonRow?.querySelectorAll('.ui-skeleton')).toHaveLength(4);
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Cargando datos');
  });

  it('removes global search and filters each data column but not the action column', () => {
    TestBed.configureTestingModule({ imports: [UiTable] });
    const fixture = TestBed.createComponent(UiTable);
    fixture.componentRef.setInput('columns', [
      { key: 'name', header: 'Nombre' },
      { key: 'role', header: 'Rol' },
    ]);
    fixture.componentRef.setInput('data', [
      { name: 'Alice', role: 'Coach' },
      { name: 'Bob', role: 'Manager' },
    ]);
    fixture.componentRef.setInput('actions', [{ id: 'edit', label: 'Editar' }]);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const filters = root.querySelectorAll<HTMLInputElement>('.ui-filter-row input[type="search"]');

    expect(root.querySelector('.ui-search')).toBeNull();
    expect(root.querySelector('.ui-toolbar input')).toBeNull();
    expect(filters).toHaveLength(2);
    expect(root.querySelector('.ui-actions-col')).not.toBeNull();

    filters[0].value = 'Alice';
    filters[0].dispatchEvent(new Event('input', { bubbles: true }));
    filters[1].value = 'Coach';
    filters[1].dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const rows = root.querySelectorAll('tbody tr:not(.ui-row-leave)');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('Alice');
  });
});
