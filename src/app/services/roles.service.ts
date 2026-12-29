import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Role {
  id?: number | string;
  nombre: string;
}

@Injectable({ providedIn: 'root' })
export class RolesService {
  private readonly http = inject(HttpClient);

  /** GET /api/Roles */
  getRoles(): Observable<Role[]> {
    return this.http
      .get<Role[]>(`${environment.apiUrl}/api/Roles`)
      .pipe(map((roles) => roles ?? []));
  }
}
