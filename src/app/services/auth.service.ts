import { HttpClient } from '@angular/common/http';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  mensaje: string;
  usuario: string;
  token?: string;
}

const SESSION_KEY = 'session-user';
const TOKEN_KEY = 'session-token';
const ROLES_KEY = 'session-roles';
const ADMIN_ROLES = ['administrador', 'admin'];

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly user = signal<string | null>(null);
  readonly token = signal<string | null>(null);
  readonly roles = signal<string[]>([]);
  readonly isAdmin = computed(() =>
    this.roles().some((r) => ADMIN_ROLES.includes(r.toLowerCase())),
  );

  constructor() {
    // Elimina valores de versiones anteriores; los nuevos tokens viven solo en memoria.
    if (this.isBrowser) {
      sessionStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(ROLES_KEY);
    }
  }

  login<TResponse>(url: string, credentials: LoginCredentials): Observable<TResponse> {
    return this.http.post<TResponse>(url, credentials);
  }

  /** POST /api/Auth/login con la URL base definida por el entorno. */
  signIn(credentials: LoginCredentials): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/api/Auth/login`, {
        usuario: credentials.username,
        password: credentials.password,
      })
      .pipe(
        tap((res) => {
          const token = extractToken(res);
          if (!token) throw new Error('La respuesta de autenticación no contiene un token.');
          this.setSession(res.usuario ?? credentials.username, token, extractRoles(res, token));
        }),
      );
  }

  signOut(): void {
    this.user.set(null);
    this.token.set(null);
    this.roles.set([]);
  }

  isLoggedIn(): boolean {
    return !!this.user() && !!this.token();
  }

  private setSession(user: string, token: string | null, roles: string[]): void {
    this.user.set(user);
    this.token.set(token);
    this.roles.set(roles);
  }
}

// Tolera nombres habituales del campo del token hasta conocer el contrato real.
function extractToken(res: unknown): string | null {
  const raw = res as Record<string, unknown> | null;
  const value = ['token', 'Token', 'accessToken', 'access_token', 'jwt']
    .map((k) => raw?.[k])
    .find((v) => typeof v === 'string');
  return (value as string | undefined) ?? null;
}

const ROLE_KEYS = ['rol', 'Rol', 'roles', 'Roles', 'role', 'perfil', 'Perfil', 'permisos'];
const JWT_ROLE_KEYS = [
  'role',
  'roles',
  'rol',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
];

// Los roles pueden venir en la respuesta del login o como claim del token JWT.
function extractRoles(res: unknown, token: string | null): string[] {
  const fromRecord = (raw: Record<string, unknown> | null): string[] => {
    const value = ROLE_KEYS.concat(JWT_ROLE_KEYS)
      .map((k) => raw?.[k])
      .find((v) => v != null);
    return (Array.isArray(value) ? value : value != null ? [value] : []).map(String);
  };
  const direct = fromRecord(res as Record<string, unknown> | null);
  if (direct.length || !token) return direct;
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return fromRecord(JSON.parse(decodeURIComponent(escape(atob(payload)))));
  } catch {
    return [];
  }
}
