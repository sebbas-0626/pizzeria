import { SessionStore, isTokenExpired } from './session-store';

function fakeJwt(expSeconds: number): string {
  const encode = (value: object): string =>
    btoa(JSON.stringify(value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256' })}.${encode({ sub: 7, exp: expSeconds })}.firma`;
}

const futureExp = (): number => Math.floor(Date.now() / 1000) + 600;

describe('SessionStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('guarda la sesión y la recupera de localStorage', () => {
    const store = new SessionStore();
    const session = {
      token: fakeJwt(futureExp()),
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CUSTOMER',
    };

    store.set(session);

    expect(store.isAuthenticated()).toBe(true);
    expect(store.token()).toBe(session.token);
    const restored = new SessionStore();
    expect(restored.session()).toEqual(session);
  });

  it('limpia la sesión', () => {
    const store = new SessionStore();
    store.set({
      token: fakeJwt(futureExp()),
      userId: 7,
      email: 'lucia@pizzeria.co',
      role: 'CLIENTE',
    });

    store.clear();

    expect(store.session()).toBeNull();
    expect(new SessionStore().session()).toBeNull();
  });

  it('marca al personal (EMPLOYEE/ADMIN) y no al cliente', () => {
    const store = new SessionStore();
    expect(store.isStaff()).toBe(false);

    store.set({
      token: fakeJwt(futureExp()),
      userId: 1,
      email: 'cliente@example.com',
      role: 'CUSTOMER',
    });
    expect(store.isStaff()).toBe(false);

    store.set({
      token: fakeJwt(futureExp()),
      userId: 2,
      email: 'staff@example.com',
      role: 'EMPLOYEE',
    });
    expect(store.isStaff()).toBe(true);

    store.set({
      token: fakeJwt(futureExp()),
      userId: 3,
      email: 'admin@example.com',
      role: 'ADMIN',
    });
    expect(store.isStaff()).toBe(true);
  });

  it('descarta un token caducado al leerlo de localStorage', () => {
    const past = Math.floor(Date.now() / 1000) - 60;
    const expiredToken = fakeJwt(past);

    expect(isTokenExpired(expiredToken)).toBe(true);
    localStorage.setItem(
      'pizzeria.session',
      JSON.stringify({ token: expiredToken, userId: 7, email: 'a@b.co', role: 'CLIENTE' }),
    );

    expect(new SessionStore().session()).toBeNull();
    expect(localStorage.getItem('pizzeria.session')).toBeNull();
  });

  it('descarta un contenido corrupto de localStorage', () => {
    localStorage.setItem('pizzeria.session', '{no-es-json');
    expect(new SessionStore().session()).toBeNull();
  });
});
