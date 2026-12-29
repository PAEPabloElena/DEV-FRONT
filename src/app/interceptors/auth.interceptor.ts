import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';

const API_PREFIX = `${environment.apiUrl.replace(/\/+$/, '')}/api`;
const LOGIN_URL = `${API_PREFIX}/Auth/login`;

/** Añade el token Bearer a las llamadas /api y cierra la sesión si la API responde 401. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  const isApiRequest = req.url === API_PREFIX || req.url.startsWith(`${API_PREFIX}/`);
  if (!isApiRequest || req.url.startsWith(LOGIN_URL)) return next(req);

  const token = auth.token();
  const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.signOut();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    }),
  );
};
