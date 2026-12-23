import { HttpErrorResponse } from '@angular/common/http';

/** Error de validación de un campo devuelto por la API en un `application/problem+json`. */
export interface FieldError {
  readonly campo: string;
  readonly mensaje: string;
}

/** Cuerpo de error RFC 9457 que devuelve la API. El contrato es `code`, nunca `detail`. */
export interface ProblemDetail {
  readonly type?: string;
  readonly title?: string;
  readonly status?: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code?: string;
  readonly timestamp?: string;
  readonly traceId?: string;
  readonly errors?: readonly FieldError[];
}

const DEFAULT_MESSAGE = 'No se pudo completar la operación. Inténtalo de nuevo.';
const NETWORK_MESSAGE =
  'No se pudo conectar con el servidor. Comprueba que la API esté en marcha e inténtalo de nuevo.';

/** Normaliza cualquier error de `HttpClient` a un `ProblemDetail` predecible. */
export function toProblem(error: unknown): ProblemDetail {
  if (!(error instanceof HttpErrorResponse)) {
    return { code: 'UNKNOWN_ERROR' };
  }
  if (error.status === 0) {
    return { code: 'NETWORK_ERROR', status: 0, detail: NETWORK_MESSAGE };
  }
  if (isProblemDetail(error.error)) {
    return error.error;
  }
  return { code: 'UNKNOWN_ERROR', status: error.status };
}

/** Mensaje legible para el usuario; el `detail` de la API sólo es el último recurso. */
export function problemMessage(problem: ProblemDetail, fallback = DEFAULT_MESSAGE): string {
  return problem.detail?.trim() || problem.title?.trim() || fallback;
}

function isProblemDetail(value: unknown): value is ProblemDetail {
  return (
    typeof value === 'object' &&
    value !== null &&
    ('code' in value || 'detail' in value || 'title' in value)
  );
}
