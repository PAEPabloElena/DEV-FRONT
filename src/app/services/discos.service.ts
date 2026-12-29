import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Disco {
  id: number;
  usuarioId: number;
  usuarioEmail: string;
  nombre: string;
  tipo: string;
  marca: string | null;
  modelo: string | null;
  numeroSerie: string | null;
  capacidadGb: number | null;
}

export interface GuardarDisco {
  usuarioId: number;
  nombre: string;
  tipo: string;
  marca: string | null;
  modelo: string | null;
  numeroSerie: string | null;
  capacidadGb: number | null;
}

@Injectable({ providedIn: 'root' })
export class DiscosService {
  private readonly http = inject(HttpClient);

  /** GET /api/Discos?usuarioId={id}; la API limita además los resultados por usuario autenticado. */
  getDiscos(usuarioId: number): Observable<Disco[]> {
    return this.http.get<Disco[]>(`${environment.apiUrl}/api/Discos`, { params: { usuarioId } });
  }

  /** POST /api/Discos */
  crear(disco: GuardarDisco): Observable<Disco> {
    return this.http.post<Disco>(`${environment.apiUrl}/api/Discos`, disco);
  }

  /** PUT /api/Discos/{id} */
  actualizar(id: number, disco: GuardarDisco): Observable<Disco> {
    return this.http.put<Disco>(`${environment.apiUrl}/api/Discos/${id}`, disco);
  }

  /** DELETE /api/Discos/{id} */
  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/api/Discos/${id}`);
  }
}
