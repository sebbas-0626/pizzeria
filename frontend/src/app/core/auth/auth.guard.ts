import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session-store';

/** Rutas privadas: sin sesión se redirige al login recordando a dónde se quería ir. */
export const authGuard: CanActivateFn = (_route, state) => {
  const sessionStore = inject(SessionStore);
  if (sessionStore.isAuthenticated()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], {
    queryParams: { returnUrl: state.url },
  });
};

/** Rutas de personal: exige sesión y rol `EMPLOYEE` o `ADMIN`; un cliente vuelve al inicio. */
export const staffGuard: CanActivateFn = (_route, state) => {
  const sessionStore = inject(SessionStore);
  const router = inject(Router);
  if (!sessionStore.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }
  return sessionStore.isStaff() ? true : router.createUrlTree(['/']);
};

/** Rutas de acceso público (login/registro): con sesión activa no tiene sentido mostrarlas. */
export const guestGuard: CanActivateFn = () => {
  const sessionStore = inject(SessionStore);
  return sessionStore.isAuthenticated() ? inject(Router).createUrlTree(['/']) : true;
};
