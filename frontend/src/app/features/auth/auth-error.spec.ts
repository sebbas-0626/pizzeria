import { HttpErrorResponse } from '@angular/common/http';
import { authErrorMessage, safeReturnUrl } from './auth-error';

function problemError(code: string, detail = 'detalle'): HttpErrorResponse {
  return new HttpErrorResponse({ status: 400, error: { code, detail } });
}

describe('authErrorMessage', () => {
  it('traduce las credenciales inválidas por código, no por detail', () => {
    const message = authErrorMessage(
      problemError('IDENTITY_INVALID_CREDENTIALS', 'texto que puede cambiar'),
    );
    expect(message).toBe('Correo o contraseña incorrectos.');
  });

  it('traduce el correo duplicado', () => {
    expect(authErrorMessage(problemError('IDENTITY_EMAIL_ALREADY_REGISTERED'))).toBe(
      'Ese correo ya está registrado. Prueba a iniciar sesión.',
    );
  });

  it('une los errores de validación devueltos por el servidor', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        code: 'REQUEST_VALIDATION_FAILED',
        errors: [
          { campo: 'email', mensaje: 'debe ser un correo válido' },
          { campo: 'password', mensaje: 'debe tener 10 caracteres' },
        ],
      },
    });
    expect(authErrorMessage(error)).toBe('debe ser un correo válido · debe tener 10 caracteres');
  });

  it('usa el detail del problema para códigos no mapeados', () => {
    expect(authErrorMessage(problemError('INTERNAL_ERROR', 'Fallo inesperado'))).toBe(
      'Fallo inesperado',
    );
  });
});

describe('safeReturnUrl', () => {
  it('acepta rutas internas', () => {
    expect(safeReturnUrl('/perfil')).toBe('/perfil');
  });

  it('rechaza URLs externas y valores vacíos', () => {
    expect(safeReturnUrl(null)).toBe('/');
    expect(safeReturnUrl('')).toBe('/');
    expect(safeReturnUrl('https://evil.example')).toBe('/');
    expect(safeReturnUrl('//evil.example')).toBe('/');
  });
});
