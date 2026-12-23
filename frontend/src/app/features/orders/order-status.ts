import { PaymentMethod } from '../../core/api/api.models';

export type OrderStatusTone = 'pending' | 'progress' | 'ready' | 'done' | 'cancelled';

/** Traduce los estados v1 actuales y los v2.0 previstos a una etiqueta visible. */
export function orderStatusLabel(status: string): string {
  switch (status) {
    case 'RECEIVED':
      return 'Recibido';
    case 'PENDING':
      return 'Pendiente';
    case 'IN_PREPARATION':
      return 'En preparación';
    case 'CONFIRMED':
      return 'Confirmado';
    case 'READY':
      return 'Listo para recoger';
    case 'ON_THE_WAY':
      return 'En camino';
    case 'DELIVERED':
      return 'Entregado';
    case 'CANCELLED':
      return 'Cancelado';
    default:
      return status;
  }
}

export function orderStatusTone(status: string): OrderStatusTone {
  switch (status) {
    case 'RECEIVED':
    case 'PENDING':
      return 'pending';
    case 'IN_PREPARATION':
    case 'CONFIRMED':
    case 'ON_THE_WAY':
      return 'progress';
    case 'READY':
      return 'ready';
    case 'DELIVERED':
      return 'done';
    case 'CANCELLED':
      return 'cancelled';
    default:
      return 'pending';
  }
}

/** El cliente sólo puede cancelar mientras el pedido está pendiente de aceptación. */
export function canCancelOwnOrder(status: string): boolean {
  return status === 'RECEIVED' || status === 'PENDING';
}

export function paymentMethodLabel(method: PaymentMethod | string): string {
  switch (method) {
    case 'CASH':
      return 'Efectivo';
    case 'CARD_ON_DELIVERY':
      return 'Tarjeta contra entrega';
    case 'BANK_TRANSFER':
      return 'Transferencia';
    default:
      return method;
  }
}
