import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

/** Contrato de la API (/api/Usuarios): el email identifica al usuario. */
export interface User {
  id?: number;
  email: string;
  name: string;
  estado: string;
  roles: string[];
}

interface UsuarioDto {
  id?: number;
  email: string;
  nombre: string;
  estado: string;
  roles: string[];
}
interface CrearUsuarioDto extends UsuarioDto {
  password: string;
}
interface ActualizarUsuarioDto {
  nombre: string;
  password: string | null;
  estado: string;
  roles: string[];
}

@Injectable({ providedIn: 'root' })
export class UsuariosService {
  private readonly http = inject(HttpClient);

  /** GET /api/Usuarios */
  getUsuarios(): Observable<User[]> {
    return this.http
      .get<UsuarioDto[]>(`${environment.apiUrl}/api/Usuarios`)
      .pipe(map((items) => (items ?? []).map(fromDto)));
  }

  /** POST /api/Usuarios */
  crear(user: User, password: string): Observable<User> {
    const body: CrearUsuarioDto = { ...toDto(user), password };
    return this.http
      .post<UsuarioDto>(`${environment.apiUrl}/api/Usuarios`, body)
      .pipe(map(fromDto));
  }

  /** PUT /api/Usuarios/{email} */
  actualizar(email: string, user: User): Observable<User> {
    const body: ActualizarUsuarioDto = {
      nombre: user.name,
      password: null,
      estado: user.estado,
      roles: user.roles,
    };
    return this.http
      .put<UsuarioDto>(`${environment.apiUrl}/api/Usuarios/${encodeURIComponent(email)}`, body)
      .pipe(map(fromDto));
  }

  /** DELETE /api/Usuarios/{email} */
  eliminar(email: string): Observable<void> {
    return this.http.delete<void>(
      `${environment.apiUrl}/api/Usuarios/${encodeURIComponent(email)}`,
    );
  }

  /** PUT /api/Usuarios/{email}/password */
  cambiarPassword(email: string, password: string): Observable<void> {
    return this.http.put<void>(
      `${environment.apiUrl}/api/Usuarios/${encodeURIComponent(email)}/password`,
      { password },
    );
  }
}

function fromDto(dto: UsuarioDto): User {
  return {
    id: dto.id,
    email: dto.email,
    name: dto.nombre,
    estado: dto.estado,
    roles: dto.roles ?? [],
  };
}

function toDto(user: User): UsuarioDto {
  return { email: user.email, nombre: user.name, estado: user.estado, roles: user.roles };
}
