import {
  canCancelOwnOrder,
  orderStatusLabel,
  orderStatusTone,
  paymentMethodLabel,
} from './order-status';

describe('order-status', () => {
  it('traduce los estados v1 y v2.0 a etiquetas visibles', () => {
    expect(orderStatusLabel('RECEIVED')).toBe('Recibido');
    expect(orderStatusLabel('IN_PREPARATION')).toBe('En preparación');
    expect(orderStatusLabel('READY')).toBe('Listo para recoger');
    expect(orderStatusLabel('DELIVERED')).toBe('Entregado');
    expect(orderStatusLabel('CANCELLED')).toBe('Cancelado');
    expect(orderStatusLabel('PENDING')).toBe('Pendiente');
    expect(orderStatusLabel('CONFIRMED')).toBe('Confirmado');
  });

  it('asigna un tono visual por estado', () => {
    expect(orderStatusTone('RECEIVED')).toBe('pending');
    expect(orderStatusTone('IN_PREPARATION')).toBe('progress');
    expect(orderStatusTone('READY')).toBe('ready');
    expect(orderStatusTone('DELIVERED')).toBe('done');
    expect(orderStatusTone('CANCELLED')).toBe('cancelled');
  });

  it('sólo permite cancelar al cliente mientras está recibido o pendiente', () => {
    expect(canCancelOwnOrder('RECEIVED')).toBe(true);
    expect(canCancelOwnOrder('PENDING')).toBe(true);
    expect(canCancelOwnOrder('IN_PREPARATION')).toBe(false);
    expect(canCancelOwnOrder('DELIVERED')).toBe(false);
  });

  it('traduce los métodos de pago', () => {
    expect(paymentMethodLabel('CASH')).toBe('Efectivo');
    expect(paymentMethodLabel('CARD_ON_DELIVERY')).toBe('Tarjeta contra entrega');
    expect(paymentMethodLabel('BANK_TRANSFER')).toBe('Transferencia');
  });
});
