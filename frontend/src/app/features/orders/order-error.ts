import { problemMessage, toProblem } from '../../core/http/problem-detail';

const ORDER_MESSAGES: Readonly<Record<string, string>> = {
  CATALOG_PRODUCT_NOT_FOUND: 'Uno de los productos del pedido ya no existe. Revísalo en el menú.',
  CATALOG_PRODUCT_NOT_AVAILABLE: 'Uno de los productos del pedido no está disponible.',
  ORDERS_EMPTY: 'El pedido está vacío. Agrega al menos un producto.',
  ORDERS_NOT_FOUND: 'No encontramos ese pedido.',
  ORDERS_INVALID_TRANSITION: 'Ese pedido ya no permite esa acción. Actualiza la pantalla.',
  IDENTITY_ADDRESS_NOT_FOUND: 'La dirección seleccionada no es válida. Elige o crea otra.',
  MALFORMED_REQUEST: 'La petición contiene datos no válidos.',
};

/** Traduce los códigos `problem+json` de pedidos, direcciones y personal. */
export function orderErrorMessage(error: unknown, fallback: string): string {
  const problem = toProblem(error);

  if (problem.code === 'REQUEST_VALIDATION_FAILED' && problem.errors?.length) {
    return problem.errors.map((fieldError) => fieldError.mensaje).join(' · ');
  }
  if (problem.code && ORDER_MESSAGES[problem.code]) {
    return ORDER_MESSAGES[problem.code];
  }
  return problemMessage(problem, fallback);
}
