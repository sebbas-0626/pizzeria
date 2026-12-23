import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../http/api.config';
import { SessionStore } from './session-store';

/**
 * Adjunta el token Bearer a las peticiones a la API y limpia la sesión si el servidor
 * responde 401 (token caducado o revocado). Un login fallido no debe limpiar nada.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const sessionStore = inject(SessionStore);
  const token = sessionStore.token();
  const isApiRequest = req.url.startsWith(API_BASE_URL);
  const isLoginRequest = req.url.endsWith('/auth/login');

  const authorizedRequest =
    isApiRequest && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (
        isApiRequest &&
        !isLoginRequest &&
        token &&
        error instanceof HttpErrorResponse &&
        error.status === 401
      ) {
        sessionStore.clear();
      }
      return throwError(() => error);
    }),
  );
};
