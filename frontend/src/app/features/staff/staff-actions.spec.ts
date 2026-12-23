import { staffActionLabel, staffActionsFor } from './staff-actions';

describe('staff-actions', () => {
  it('en RECEIVED permite confirmar y cancelar', () => {
    expect(staffActionsFor('RECEIVED')).toEqual(['confirm', 'cancel']);
  });

  it('en IN_PREPARATION permite entregar y cancelar', () => {
    expect(staffActionsFor('IN_PREPARATION')).toEqual(['deliver', 'cancel']);
  });

  it('en estados terminales o no accionables no ofrece acciones', () => {
    expect(staffActionsFor('READY')).toEqual([]);
    expect(staffActionsFor('DELIVERED')).toEqual([]);
    expect(staffActionsFor('CANCELLED')).toEqual([]);
  });

  it('etiqueta cada acción en español', () => {
    expect(staffActionLabel('confirm')).toBe('Confirmar pedido');
    expect(staffActionLabel('cancel')).toBe('Cancelar pedido');
    expect(staffActionLabel('deliver')).toBe('Marcar como entregado');
  });
});
