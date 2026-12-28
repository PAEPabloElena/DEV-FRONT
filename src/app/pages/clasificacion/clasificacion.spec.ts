import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ClasificacionService } from '../../services/clasificacion.service';
import { UiToastService } from '../../shared/components';
import { Clasificacion } from './clasificacion';

describe('Clasificacion', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Clasificacion],
      providers: [
        {
          provide: ClasificacionService,
          useValue: {
            getMetadatos: () =>
              of([
                {
                  id: 1,
                  codigoCompeticion: 'liga',
                  codigoGrupo: 'grupo-a',
                  jornada: 1,
                  competicion: 'Liga',
                  grupo: 'Grupo A',
                  fechaJornada: '2026-12-01',
                },
              ]),
            getClasificacion: () => of([]),
            actualizar: () => of(undefined),
          },
        },
        { provide: AuthService, useValue: { roles: signal([]) } },
        {
          provide: UiToastService,
          useValue: { info: () => 0, error: () => 0, success: () => 0 },
        },
      ],
    }).compileComponents();
  });

  it('uses 12 rows per page by default', async () => {
    const fixture = TestBed.createComponent(Clasificacion);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    const select = root.querySelector<HTMLSelectElement>('.ui-page-size select');

    expect(select?.value).toBe('12');
    expect(Array.from(select?.options ?? []).map((option) => option.value)).toContain('12');
  });
});
