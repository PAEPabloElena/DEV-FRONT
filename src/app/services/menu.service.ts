import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface MenuItem {
  id: string | number;
  label: string;
  route?: string;
  pantalla?: string;
}

type RawMenuItem = Record<string, unknown>;

@Injectable({ providedIn: 'root' })
export class MenuService {
  private readonly http = inject(HttpClient);

  /** GET /api/Menu con la URL base definida por el entorno. */
  getMenu(): Observable<MenuItem[]> {
    return this.http
      .get<RawMenuItem[]>(`${environment.apiUrl}/api/Menu`)
      .pipe(map((items) => (items ?? []).filter(isVisible).map(toMenuItem)));
  }
  /** GET /api/Menu/{menuId}/submenu */
  getSubmenu(menuId: string | number): Observable<MenuItem[]> {
    return this.http
      .get<RawMenuItem[]>(
        `${environment.apiUrl}/api/Menu/${encodeURIComponent(String(menuId))}/submenu`,
      )
      .pipe(map((items) => (items ?? []).filter(isVisible).map(toMenuItem)));
  }
}

function isVisible(raw: RawMenuItem): boolean {
  const entry = Object.entries(raw).find(([key]) => key.trim().toLocaleLowerCase() === 'visible');
  if (!entry || entry[1] == null) return true;

  const value = entry[1];
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return !Number.isFinite(value) || value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLocaleLowerCase();
    if (normalized === 'false') return false;
    const numeric = Number(normalized);
    return !normalized || !Number.isFinite(numeric) || numeric !== 0;
  }
  return true;
}

// Tolera nombres de campo habituales hasta conocer el contrato real de la API.
function toMenuItem(raw: RawMenuItem, index: number): MenuItem {
  const pick = (...keys: string[]) => keys.map((k) => raw[k]).find((v) => v != null);
  return {
    id: (pick('id', 'Id', 'codigo', 'Codigo') as string | number | undefined) ?? index,
    label: String(
      pick('nombre', 'Nombre', 'titulo', 'Titulo', 'descripcion', 'Descripcion', 'label', 'text') ??
        '',
    ),
    route: pick('ruta', 'Ruta', 'url', 'Url', 'route') as string | undefined,
    pantalla: pick('pantalla', 'Pantalla') as string | undefined,
  };
}
