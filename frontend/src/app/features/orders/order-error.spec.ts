import { HttpErrorResponse } from '@angular/common/http';
import { orderErrorMessage } from './order-error';

function problem(code: string, detail = 'detalle'): HttpErrorResponse {
  return new HttpErrorResponse({ status: 422, error: { code, detail } });
}

describe('orderErrorMessage', () => {
  it('traduce productos no disponibles por código', () => {
    expect(orderErrorMessage(problem('CATALOG_PRODUCT_NOT_AVAILABLE'), 'fallback')).toBe(
      'Uno de los productos del pedido no está disponible.',
    );
  });

  it('traduce una transición inválida', () => {
    expect(orderErrorMessage(problem('ORDERS_INVALID_TRANSITION'), 'fallback')).toBe(
      'Ese pedido ya no permite esa acción. Actualiza la pantalla.',
    );
  });

  it('une los errores de validación', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: {
        code: 'REQUEST_VALIDATION_FAILED',
        errors: [
          { campo: 'alias', mensaje: 'no debe estar vacío' },
          { campo: 'city', mensaje: 'no debe estar vacío' },
        ],
      },
    });
    expect(orderErrorMessage(error, 'fallback')).toBe('no debe estar vacío · no debe estar vacío');
  });

  it('usa el respaldo para errores no mapeados', () => {
    const error = new HttpErrorResponse({ status: 500, error: {} });
    expect(orderErrorMessage(error, 'No se pudo completar.')).toBe('No se pudo completar.');
  });
});
