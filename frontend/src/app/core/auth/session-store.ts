import { Injectable, computed, signal } from '@angular/core';
import { Session } from './session';

const STORAGE_KEY = 'pizzeria.session';

/**
 * Única fuente de la sesión en el cliente.
 *
 * Se separa de `AuthService` para que el interceptor HTTP pueda leerla y limpiarla sin que
 * exista una dependencia circular (`AuthService` → `HttpClient` → interceptor → `AuthService`).
 * El token se guarda en `localStorage` porque el backend emite JWT Bearer sin cookie; no hay
 * secretos del backend en el cliente, sólo el token de sesión del propio usuario.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly state = signal<Session | null>(readStoredSession());

  readonly session = this.state.asReadonly();
  readonly isAuthenticated = computed(() => this.state() !== null);
  readonly role = computed(() => this.state()?.role ?? null);
  readonly isStaff = computed(() => {
    const role = this.role();
    return role === 'EMPLOYEE' || role === 'ADMIN';
  });

  set(session: Session): void {
    this.state.set(session);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }

  clear(): void {
    this.state.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  token(): string | null {
    return this.state()?.token ?? null;
  }
}

/** Comprueba `exp` sin validar la firma: la firma la valida siempre el servidor. */
export function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  const exp = payload?.['exp'];
  return typeof exp === 'number' && exp * 1000 <= Date.now();
}

function readStoredSession(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const candidate: unknown = JSON.parse(raw);
    if (!isSession(candidate)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (isTokenExpired(candidate.token)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return candidate;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function isSession(value: unknown): value is Session {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record['token'] === 'string' &&
    typeof record['userId'] === 'number' &&
    typeof record['email'] === 'string' &&
    typeof record['role'] === 'string'
  );
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const payloadPart = token.split('.')[1];
  if (!payloadPart) {
    return null;
  }
  try {
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const parsed: unknown = JSON.parse(atob(padded));
    return typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
