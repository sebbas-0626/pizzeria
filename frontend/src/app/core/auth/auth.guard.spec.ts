import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { authGuard, guestGuard, staffGuard } from './auth.guard';
import { SessionStore } from './session-store';

function runGuard(guard: typeof authGuard, state: RouterStateSnapshot) {
  return TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, state));
}

describe('guards de sesión', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  it('sin sesión, authGuard redirige al login recordando el destino', () => {
    const result = runGuard(authGuard, { url: '/perfil' } as RouterStateSnapshot);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fperfil',
    );
  });

  it('con sesión, authGuard permite el paso', () => {
    TestBed.inject(SessionStore).set({
      token: 'token',
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CLIENTE',
    });

    const result = runGuard(authGuard, { url: '/perfil' } as RouterStateSnapshot);

    expect(result).toBe(true);
  });

  it('guestGuard envía al inicio a quien ya tiene sesión', () => {
    TestBed.inject(SessionStore).set({
      token: 'token',
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CLIENTE',
    });

    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot),
    );

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/');
  });

  it('guestGuard deja entrar al login sin sesión', () => {
    const result = TestBed.runInInjectionContext(() =>
      guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot),
    );

    expect(result).toBe(true);
  });

  it('staffGuard sin sesión redirige al login', () => {
    const result = runGuard(staffGuard, { url: '/personal/pedidos' } as RouterStateSnapshot);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fpersonal%2Fpedidos',
    );
  });

  it('staffGuard devuelve al inicio a un cliente', () => {
    TestBed.inject(SessionStore).set({
      token: 'token',
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CUSTOMER',
    });

    const result = runGuard(staffGuard, { url: '/personal/pedidos' } as RouterStateSnapshot);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/');
  });

  it('staffGuard permite el paso a EMPLOYEE y ADMIN', () => {
    const store = TestBed.inject(SessionStore);

    store.set({ token: 'token', userId: 2, email: 'staff@x.co', role: 'EMPLOYEE' });
    expect(runGuard(staffGuard, { url: '/personal/pedidos' } as RouterStateSnapshot)).toBe(true);

    store.set({ token: 'token', userId: 3, email: 'admin@x.co', role: 'ADMIN' });
    expect(runGuard(staffGuard, { url: '/personal/pedidos' } as RouterStateSnapshot)).toBe(true);
  });
});
