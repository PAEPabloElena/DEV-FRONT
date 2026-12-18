import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

/** Contrato de la API (/api/Usuarios): el email identifica al usuario. */
export interface User { email: string; name: string; estado: string; roles: string[]; }

interface UsuarioDto { email: string; nombre: string; estado: string; roles: string[]; }

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);

  /** GET /api/Usuarios */
  getUsuarios(): Observable<User[]> {
    return this.http.get<UsuarioDto[]>('/api/Usuarios').pipe(map((items) => (items ?? []).map(fromDto)));
  }

  /** POST /api/Usuarios */
  crear(user: User): Observable<User> {
    return this.http.post<UsuarioDto>('/api/Usuarios', toDto(user)).pipe(map(fromDto));
  }

  /** PUT /api/Usuarios/{email} */
  actualizar(email: string, user: User): Observable<User> {
    return this.http.put<UsuarioDto>(`/api/Usuarios/${encodeURIComponent(email)}`, toDto(user)).pipe(map(fromDto));
  }

  /** DELETE /api/Usuarios/{email} */
  eliminar(email: string): Observable<void> {
    return this.http.delete<void>(`/api/Usuarios/${encodeURIComponent(email)}`);
  }
}

function fromDto(dto: UsuarioDto): User {
  return { email: dto.email, name: dto.nombre, estado: dto.estado, roles: dto.roles ?? [] };
}

function toDto(user: User): UsuarioDto {
  return { email: user.email, nombre: user.name, estado: user.estado, roles: user.roles };
}
