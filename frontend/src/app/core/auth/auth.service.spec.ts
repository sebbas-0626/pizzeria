import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { authInterceptor } from './auth.interceptor';
import { SessionStore } from './session-store';

describe('AuthService + authInterceptor', () => {
  let service: AuthService;
  let sessionStore: SessionStore;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(AuthService);
    sessionStore = TestBed.inject(SessionStore);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('el login guarda la sesión devuelta por el servidor', () => {
    let responseRole: string | undefined;
    service
      .login({ email: 'lucia@pizzeria.co', password: 'secreto-largo' })
      .subscribe((response) => {
        responseRole = response.role;
      });

    const request = http.expectOne('/api/v1/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: 'lucia@pizzeria.co',
      password: 'secreto-largo',
    });
    request.flush({
      token: 'token-123',
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CLIENTE',
    });

    expect(responseRole).toBe('CLIENTE');
    expect(sessionStore.isAuthenticated()).toBe(true);
    expect(sessionStore.token()).toBe('token-123');
  });

  it('adjunta el Bearer en las peticiones autenticadas y limpia la sesión ante un 401', () => {
    sessionStore.set({
      token: 'token-123',
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CLIENTE',
    });

    service.me().subscribe({ error: () => undefined });

    const request = http.expectOne('/api/v1/customers/me');
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-123');
    request.flush({ code: 'UNAUTHORIZED' }, { status: 401, statusText: 'Unauthorized' });

    expect(sessionStore.isAuthenticated()).toBe(false);
  });

  it('el logout avisa al servidor con el token y limpia la sesión aunque falle', () => {
    sessionStore.set({
      token: 'token-123',
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CLIENTE',
    });

    service.logout().subscribe({ error: () => undefined });

    const request = http.expectOne('/api/v1/auth/logout');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-123');
    request.flush(null, { status: 500, statusText: 'Server Error' });

    expect(sessionStore.isAuthenticated()).toBe(false);
  });
});
