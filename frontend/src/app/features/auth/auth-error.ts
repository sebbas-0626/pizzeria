import { problemMessage, toProblem } from '../../core/http/problem-detail';

/** Traduce los códigos `problem+json` del backend a mensajes de la pantalla de acceso. */
export function authErrorMessage(error: unknown): string {
  const problem = toProblem(error);

  if (problem.code === 'REQUEST_VALIDATION_FAILED' && problem.errors?.length) {
    return problem.errors.map((fieldError) => fieldError.mensaje).join(' · ');
  }

  switch (problem.code) {
    case 'IDENTITY_INVALID_CREDENTIALS':
      return 'Correo o contraseña incorrectos.';
    case 'IDENTITY_EMAIL_ALREADY_REGISTERED':
      return 'Ese correo ya está registrado. Prueba a iniciar sesión.';
    case 'MALFORMED_REQUEST':
      return 'La petición contiene datos no válidos.';
    default:
      return problemMessage(problem, 'No se pudo completar la operación. Inténtalo de nuevo.');
  }
}

/** Evita que un `returnUrl` manipulado saque al usuario de la aplicación. */
export function safeReturnUrl(url: string | null): string {
  if (!url || !url.startsWith('/') || url.startsWith('//')) {
    return '/';
  }
  return url;
}
