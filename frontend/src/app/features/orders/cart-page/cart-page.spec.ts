import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { Order } from '../../../core/api/api.models';
import { AddressesService } from '../addresses.service';
import { CartStore } from '../cart.store';
import { OrdersService } from '../orders.service';
import { CartPage } from './cart-page';

const ADDRESS = {
  id: 3,
  alias: 'Casa',
  street: 'Calle 1 # 2-3',
  city: 'Bogotá',
  neighborhood: null,
  reference: null,
  createdAt: '2026-12-23T00:00:00Z',
};

const CREATED_ORDER: Order = {
  id: 9,
  userId: 7,
  addressId: 3,
  status: 'RECEIVED',
  paymentMethod: 'CASH',
  subtotal: 50000,
  deliveryFee: 0,
  total: 50000,
  notes: 'Sin cebolla',
  createdAt: '2026-12-23T00:00:00Z',
  items: [{ id: 1, productId: 10, quantity: 2, unitPrice: 25000, subtotal: 50000, notes: null }],
};

describe('CartPage', () => {
  let fixture: ComponentFixture<CartPage>;
  let cartStore: CartStore;
  let createOrder: ReturnType<typeof vi.fn>;
  let router: Router;

  beforeEach(async () => {
    localStorage.clear();

    createOrder = vi.fn().mockReturnValue(of(CREATED_ORDER));
    const addresses = {
      listMine: vi.fn().mockReturnValue(of([ADDRESS])),
      create: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [CartPage],
      providers: [
        provideRouter([]),
        { provide: AddressesService, useValue: addresses },
        { provide: OrdersService, useValue: { create: createOrder } },
      ],
    }).compileComponents();

    cartStore = TestBed.inject(CartStore);
    cartStore.add({ id: 10, name: 'Margarita', price: 25000 }, 2);

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(CartPage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('muestra las líneas del carrito y la dirección seleccionada', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Margarita');
    expect(element.textContent).toContain('Casa');
    expect(element.querySelectorAll('.cart-line').length).toBe(1);
  });

  it('confirma el pedido sin enviar precios, vacía el carrito y navega al detalle', () => {
    const element = fixture.nativeElement as HTMLElement;
    const notes = element.querySelector<HTMLTextAreaElement>('textarea');
    notes!.value = 'Sin cebolla';
    notes!.dispatchEvent(new Event('input'));

    element.querySelector<HTMLButtonElement>('.submit-button')!.click();
    fixture.detectChanges();

    expect(createOrder).toHaveBeenCalledWith({
      addressId: 3,
      paymentMethod: 'CASH',
      notes: 'Sin cebolla',
      items: [{ productId: 10, quantity: 2 }],
    });
    expect(cartStore.isEmpty()).toBe(true);
    expect(router.navigate).toHaveBeenCalledWith(['/pedidos', 9], {
      queryParams: { creado: 1 },
    });
  });
});
