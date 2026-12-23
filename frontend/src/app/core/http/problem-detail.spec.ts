import { HttpErrorResponse } from '@angular/common/http';
import { problemMessage, toProblem } from './problem-detail';

describe('problem-detail', () => {
  it('extrae un application/problem+json del cuerpo del error', () => {
    const error = new HttpErrorResponse({
      status: 409,
      error: {
        code: 'IDENTITY_EMAIL_ALREADY_REGISTERED',
        detail: 'El email ya está registrado',
        status: 409,
      },
    });

    const problem = toProblem(error);

    expect(problem.code).toBe('IDENTITY_EMAIL_ALREADY_REGISTERED');
    expect(problemMessage(problem)).toBe('El email ya está registrado');
  });

  it('convierte un fallo de red en un problema legible', () => {
    const problem = toProblem(new HttpErrorResponse({ status: 0 }));

    expect(problem.code).toBe('NETWORK_ERROR');
    expect(problemMessage(problem)).toContain('No se pudo conectar');
  });

  it('deja que el llamador use su mensaje de respaldo si el cuerpo no es un problem+json', () => {
    const problem = toProblem(new HttpErrorResponse({ status: 500, error: 'texto plano' }));

    expect(problem.code).toBe('UNKNOWN_ERROR');
    expect(problemMessage(problem, 'Menú no disponible')).toBe('Menú no disponible');
  });

  it('trata un error desconocido como problema genérico', () => {
    const problem = toProblem(new Error('boom'));

    expect(problem.code).toBe('UNKNOWN_ERROR');
    expect(problem.status).toBeUndefined();
  });
});
