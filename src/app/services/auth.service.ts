import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface LoginCredentials { username: string; password: string; }

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  login<TResponse>(url: string, credentials: LoginCredentials): Observable<TResponse> {
    return this.http.post<TResponse>(url, credentials);
  }
}
