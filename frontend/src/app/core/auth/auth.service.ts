import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { AuthResponse, LoginRequest, RegisterRequest, UserResponse } from '../api/api.models';
import { API_BASE_URL } from '../http/api.config';
import { SessionStore } from './session-store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sessionStore = inject(SessionStore);
  private readonly authUrl = `${API_BASE_URL}/auth`;

  login(credentials: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.authUrl}/login`, credentials).pipe(
      tap((response) => {
        this.sessionStore.set({
          token: response.token,
          userId: response.userId,
          email: response.email,
          role: response.role,
        });
      }),
    );
  }

  register(payload: RegisterRequest): Observable<UserResponse> {
    return this.http.post<UserResponse>(`${this.authUrl}/register`, payload);
  }

  me(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${API_BASE_URL}/customers/me`);
  }

  /**
   * Pide la revocación al servidor, pero limpia la sesión local siempre: aunque falle la red,
   * el navegador no debe conservar un token con el que el usuario quiso salir.
   */
  logout(): Observable<void> {
    return this.http
      .post<void>(`${this.authUrl}/logout`, null)
      .pipe(finalize(() => this.sessionStore.clear()));
  }
}
