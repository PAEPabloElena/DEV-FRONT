import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { AuthService } from '../../services/auth.service';
import { MenuService } from '../../services/menu.service';
import { ResultadosService } from '../../services/resultados.service';
import { UiToastService } from '../../shared/components';
import { Index } from './index';

describe('Index menu', () => {
  it('opens Inicio directly without requesting a submenu', async () => {
    const menuService = {
      getMenu: () => of([{ id: 'home', label: 'Inicio' }]),
      getSubmenu: vi.fn(() => of([])),
    };
    TestBed.configureTestingModule({
      imports: [Index],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: () => 'Pablo', signOut: vi.fn() } },
        { provide: MenuService, useValue: menuService },
        { provide: ResultadosService, useValue: { getPartidosArrow: () => of([]) } },
        { provide: UiToastService, useValue: { error: vi.fn() } },
      ],
    });
    const fixture = TestBed.createComponent(Index);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const homeButton = fixture.nativeElement.querySelector('.menu-item') as HTMLButtonElement;
    homeButton.click();
    fixture.detectChanges();

    expect(navigate).toHaveBeenCalledWith(['/index']);
    expect(menuService.getSubmenu).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('.submenu')).toBeNull();
    expect(homeButton.getAttribute('aria-current')).toBe('page');
  });
});
