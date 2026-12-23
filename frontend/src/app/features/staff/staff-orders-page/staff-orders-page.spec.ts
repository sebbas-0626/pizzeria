import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Order } from '../../../core/api/api.models';
import { StaffService } from '../staff.service';
import { StaffOrdersPage } from './staff-orders-page';

function order(status: string): Order {
  return {
    id: 9,
    userId: 7,
    addressId: 3,
    status,
    paymentMethod: 'CASH',
    subtotal: 25000,
    deliveryFee: 0,
    total: 25000,
    notes: null,
    createdAt: '2026-12-23T00:00:00Z',
    items: [{ id: 1, productId: 10, quantity: 1, unitPrice: 25000, subtotal: 25000, notes: null }],
  };
}

function findButton(element: HTMLElement, text: string): HTMLButtonElement {
  const button = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find(
    (candidate) => candidate.textContent?.includes(text),
  );
  if (!button) {
    throw new Error(`No se encontró el botón: ${text}`);
  }
  return button;
}

describe('StaffOrdersPage', () => {
  let fixture: ComponentFixture<StaffOrdersPage>;
  let list: ReturnType<typeof vi.fn>;
  let run: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    list = vi.fn().mockReturnValue(of([order('RECEIVED')]));
    run = vi.fn().mockReturnValue(of(order('IN_PREPARATION')));

    await TestBed.configureTestingModule({
      imports: [StaffOrdersPage],
      providers: [{ provide: StaffService, useValue: { list, run } }],
    }).compileComponents();

    fixture = TestBed.createComponent(StaffOrdersPage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('lista los pedidos y muestra las acciones según el estado', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(list).toHaveBeenCalledWith(undefined);
    expect(element.textContent).toContain('Pedido #9');
    expect(findButton(element, 'Confirmar pedido')).toBeTruthy();
    expect(findButton(element, 'Cancelar pedido')).toBeTruthy();
  });

  it('confirma un pedido y recarga la lista', () => {
    const element = fixture.nativeElement as HTMLElement;

    findButton(element, 'Confirmar pedido').click();
    fixture.detectChanges();

    expect(run).toHaveBeenCalledWith(9, 'confirm');
    expect(list).toHaveBeenCalledTimes(2);
    expect(element.textContent).toContain('Pedido #9: En preparación.');
  });

  it('pide confirmación antes de cancelar y la ejecuta sólo al aceptar', () => {
    const element = fixture.nativeElement as HTMLElement;

    findButton(element, 'Cancelar pedido').click();
    fixture.detectChanges();

    expect(run).not.toHaveBeenCalled();
    expect(element.textContent).toContain('¿Cancelar el pedido #9?');

    findButton(element, 'Sí, continuar').click();
    fixture.detectChanges();

    expect(run).toHaveBeenCalledWith(9, 'cancel');
  });

  it('filtra por estado al pulsar un chip', () => {
    const element = fixture.nativeElement as HTMLElement;
    const chip = Array.from(element.querySelectorAll<HTMLButtonElement>('.filter-chip')).find(
      (candidate) => candidate.textContent?.trim() === 'En preparación',
    );

    chip!.click();
    fixture.detectChanges();

    expect(list).toHaveBeenLastCalledWith('IN_PREPARATION');
  });
});
