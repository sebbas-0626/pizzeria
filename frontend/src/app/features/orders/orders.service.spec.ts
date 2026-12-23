import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Order } from '../../core/api/api.models';
import { AddressesService } from './addresses.service';
import { OrdersService } from './orders.service';

const ORDER: Order = {
  id: 9,
  userId: 7,
  addressId: 3,
  status: 'RECEIVED',
  paymentMethod: 'CASH',
  subtotal: 25000,
  deliveryFee: 0,
  total: 25000,
  notes: null,
  createdAt: '2026-12-23T00:00:00Z',
  items: [{ id: 1, productId: 10, quantity: 1, unitPrice: 25000, subtotal: 25000, notes: null }],
};

describe('OrdersService + AddressesService', () => {
  let orders: OrdersService;
  let addresses: AddressesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    orders = TestBed.inject(OrdersService);
    addresses = TestBed.inject(AddressesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('crea un pedido enviando sólo intención, sin precios ni totales', () => {
    let created: Order | undefined;
    orders
      .create({
        addressId: 3,
        paymentMethod: 'CASH',
        notes: 'Sin cebolla',
        items: [{ productId: 10, quantity: 2 }],
      })
      .subscribe((order) => {
        created = order;
      });

    const request = http.expectOne('/api/v1/orders');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      addressId: 3,
      paymentMethod: 'CASH',
      notes: 'Sin cebolla',
      items: [{ productId: 10, quantity: 2 }],
    });
    const keys = Object.keys(request.request.body as Record<string, unknown>);
    expect(keys).not.toContain('price');
    expect(keys).not.toContain('unitPrice');
    expect(keys).not.toContain('total');
    request.flush(ORDER);

    expect(created?.id).toBe(9);
  });

  it('lista mis pedidos', () => {
    let count = 0;
    orders.listMine().subscribe((result) => {
      count = result.length;
    });

    const request = http.expectOne('/api/v1/orders');
    expect(request.request.method).toBe('GET');
    request.flush([ORDER]);

    expect(count).toBe(1);
  });

  it('consulta y cancela un pedido propio', () => {
    orders.getMine(9).subscribe();
    const detail = http.expectOne('/api/v1/orders/9');
    expect(detail.request.method).toBe('GET');
    detail.flush(ORDER);

    let cancelled: Order | undefined;
    orders.cancelMine(9).subscribe((order) => {
      cancelled = order;
    });
    const cancel = http.expectOne('/api/v1/orders/9/cancel');
    expect(cancel.request.method).toBe('POST');
    cancel.flush({ ...ORDER, status: 'CANCELLED' });

    expect(cancelled?.status).toBe('CANCELLED');
  });

  it('lista y crea direcciones del cliente', () => {
    addresses.listMine().subscribe();
    const list = http.expectOne('/api/v1/addresses');
    expect(list.request.method).toBe('GET');
    list.flush([
      {
        id: 3,
        alias: 'Casa',
        street: 'Calle 1 # 2-3',
        city: 'Bogotá',
        neighborhood: null,
        reference: null,
        createdAt: '2026-12-23T00:00:00Z',
      },
    ]);

    let createdAlias: string | undefined;
    addresses
      .create({ alias: 'Trabajo', street: 'Carrera 7 # 10-20', city: 'Bogotá' })
      .subscribe((address) => {
        createdAlias = address.alias;
      });
    const create = http.expectOne('/api/v1/addresses');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({
      alias: 'Trabajo',
      street: 'Carrera 7 # 10-20',
      city: 'Bogotá',
    });
    create.flush({
      id: 4,
      alias: 'Trabajo',
      street: 'Carrera 7 # 10-20',
      city: 'Bogotá',
      neighborhood: null,
      reference: null,
      createdAt: '2026-12-23T00:00:00Z',
    });

    expect(createdAlias).toBe('Trabajo');
  });
});
