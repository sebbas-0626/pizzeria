import { CartStore, CART_MAX_LINES, CART_MAX_QUANTITY } from './cart.store';

function product(id: number, price = 10000) {
  return { id, name: `Producto ${id}`, price };
}

describe('CartStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('agrega productos y fusiona cantidades del mismo producto', () => {
    const store = new CartStore();

    expect(store.add(product(1))).toBe(true);
    expect(store.add(product(1), 2)).toBe(true);

    expect(store.items()).toEqual([
      { productId: 1, name: 'Producto 1', price: 10000, quantity: 3 },
    ]);
    expect(store.totalItems()).toBe(3);
  });

  it('limita la cantidad por producto a 20 y elimina la línea al bajar a 0', () => {
    const store = new CartStore();
    store.add(product(1), 19);

    store.increment(1);
    store.increment(1);

    expect(store.items()[0].quantity).toBe(CART_MAX_QUANTITY);
    store.setQuantity(1, 0);
    expect(store.isEmpty()).toBe(true);
  });

  it('rechaza más de 10 líneas distintas', () => {
    const store = new CartStore();
    for (let id = 1; id <= CART_MAX_LINES; id++) {
      expect(store.add(product(id))).toBe(true);
    }

    expect(store.add(product(CART_MAX_LINES + 1))).toBe(false);
    expect(store.items().length).toBe(CART_MAX_LINES);
  });

  it('persiste el carrito y lo restaura desde localStorage', () => {
    const store = new CartStore();
    store.add(product(2, 15000), 2);

    const restored = new CartStore();

    expect(restored.items()).toEqual(store.items());
    expect(restored.totalItems()).toBe(2);
  });

  it('ignora un carrito corrupto en localStorage', () => {
    localStorage.setItem('pizzeria.cart', '{no-json');

    expect(new CartStore().isEmpty()).toBe(true);
  });

  it('clear vacía el carrito y el almacenamiento', () => {
    const store = new CartStore();
    store.add(product(1));

    store.clear();

    expect(store.isEmpty()).toBe(true);
    expect(localStorage.getItem('pizzeria.cart')).toBeNull();
  });
});
