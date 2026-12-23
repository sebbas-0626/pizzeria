import { StaffOrderAction } from './staff.service';

/**
 * Acciones que permite la API actual (`/api/v1/employee/orders`) según el estado v1.
 * Se concentran aquí para que la migración a los endpoints `/staff` de la v2.0 (US-705) sea local.
 */
export function staffActionsFor(status: string): readonly StaffOrderAction[] {
  switch (status) {
    case 'RECEIVED':
      return ['confirm', 'cancel'];
    case 'IN_PREPARATION':
      return ['deliver', 'cancel'];
    default:
      return [];
  }
}

export function staffActionLabel(action: StaffOrderAction): string {
  switch (action) {
    case 'confirm':
      return 'Confirmar pedido';
    case 'cancel':
      return 'Cancelar pedido';
    case 'deliver':
      return 'Marcar como entregado';
  }
}

export function staffActionConfirmMessage(action: StaffOrderAction, orderId: number): string {
  switch (action) {
    case 'confirm':
      return `¿Confirmar el pedido #${orderId} y pasarlo a preparación?`;
    case 'cancel':
      return `¿Cancelar el pedido #${orderId}? Esta acción no se puede deshacer.`;
    case 'deliver':
      return `¿Marcar el pedido #${orderId} como entregado?`;
  }
}
