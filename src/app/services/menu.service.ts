import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

export interface MenuItem { id: string | number; label: string; route?: string; pantalla?: string; }

type RawMenuItem = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly http = inject(HttpClient);

  /** GET /api/Menu (pasa por el proxy de desarrollo). */
  getMenu(): Observable<MenuItem[]> {
    return this.http.get<RawMenuItem[]>('/api/Menu').pipe(map((items) => (items ?? []).map(toMenuItem)));
  }
  /** GET /api/Menu/{menuId}/submenu */
  getSubmenu(menuId: string | number): Observable<MenuItem[]> {
    return this.http
      .get<RawMenuItem[]>(`/api/Menu/${encodeURIComponent(String(menuId))}/submenu`)
      .pipe(map((items) => (items ?? []).map(toMenuItem)));
  }
}

// Tolera nombres de campo habituales hasta conocer el contrato real de la API.
function toMenuItem(raw: RawMenuItem, index: number): MenuItem {
  const pick = (...keys: string[]) => keys.map((k) => raw[k]).find((v) => v != null);
  return {
    id: (pick('id', 'Id', 'codigo', 'Codigo') as string | number | undefined) ?? index,
    label: String(pick('nombre', 'Nombre', 'titulo', 'Titulo', 'descripcion', 'Descripcion', 'label', 'text') ?? ''),
    route: pick('ruta', 'Ruta', 'url', 'Url', 'route') as string | undefined,
    pantalla: pick('pantalla', 'Pantalla') as string | undefined,
  };
}
