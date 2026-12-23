import { Injectable, computed, signal } from '@angular/core';
import { Product } from '../../core/api/api.models';

export interface CartItem {
  readonly productId: number;
  readonly name: string;
  readonly price: number;
  readonly quantity: number;
}

export const CART_MAX_LINES = 10;
export const CART_MAX_QUANTITY = 20;

const STORAGE_KEY = 'pizzeria.cart';

/**
 * Carrito del cliente en el navegador.
 *
 * Guarda sólo la intención (producto y cantidad) y el precio de catálogo para mostrarlo. **Nunca
 * calcula el total ni lo envía al servidor**: los importes definitivos los calcula la API al crear
 * el pedido (`CreateOrderRequest` no admite precios).
 */
@Injectable({ providedIn: 'root' })
export class CartStore {
  private readonly state = signal<readonly CartItem[]>(readStoredCart());

  readonly items = this.state.asReadonly();
  readonly totalItems = computed(() =>
    this.state().reduce((total, item) => total + item.quantity, 0),
  );
  readonly isEmpty = computed(() => this.state().length === 0);

  /** Devuelve `false` si el pedido ya tiene el máximo de líneas distintas. */
  add(product: Pick<Product, 'id' | 'name' | 'price'>, quantity = 1): boolean {
    const current = this.state();
    const existing = current.find((item) => item.productId === product.id);

    if (!existing && current.length >= CART_MAX_LINES) {
      return false;
    }

    const safeQuantity = clampQuantity(quantity);
    if (existing) {
      const next = current.map((item) =>
        item.productId === product.id
          ? { ...item, quantity: clampQuantity(item.quantity + safeQuantity) }
          : item,
      );
      this.write(next);
    } else {
      this.write([
        ...current,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          quantity: safeQuantity,
        },
      ]);
    }
    return true;
  }

  setQuantity(productId: number, quantity: number): void {
    if (!Number.isFinite(quantity)) {
      return;
    }
    if (quantity <= 0) {
      this.remove(productId);
      return;
    }
    const clamped = clampQuantity(quantity);
    this.write(
      this.state().map((item) =>
        item.productId === productId ? { ...item, quantity: clamped } : item,
      ),
    );
  }

  increment(productId: number): void {
    const item = this.state().find((candidate) => candidate.productId === productId);
    if (item) {
      this.setQuantity(productId, item.quantity + 1);
    }
  }

  decrement(productId: number): void {
    const item = this.state().find((candidate) => candidate.productId === productId);
    if (item) {
      this.setQuantity(productId, item.quantity - 1);
    }
  }

  remove(productId: number): void {
    this.write(this.state().filter((item) => item.productId !== productId));
  }

  clear(): void {
    this.write([]);
  }

  private write(items: readonly CartItem[]): void {
    this.state.set(items);
    try {
      if (items.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
      }
    } catch {
      // Si el navegador bloquea el almacenamiento, el carrito sigue funcionando en memoria.
    }
  }
}

function clampQuantity(quantity: number): number {
  const integer = Number.isFinite(quantity) ? Math.trunc(quantity) : 1;
  return Math.min(CART_MAX_QUANTITY, Math.max(1, integer));
}

function readStoredCart(): readonly CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.removeItem(STORAGE_KEY);
      return [];
    }
    const items: CartItem[] = [];
    for (const candidate of parsed) {
      if (!isCartItem(candidate)) {
        continue;
      }
      if (items.some((item) => item.productId === candidate.productId)) {
        continue;
      }
      if (items.length >= CART_MAX_LINES) {
        break;
      }
      items.push({ ...candidate, quantity: clampQuantity(candidate.quantity) });
    }
    return items;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return [];
  }
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    typeof record['productId'] === 'number' &&
    typeof record['name'] === 'string' &&
    typeof record['price'] === 'number' &&
    typeof record['quantity'] === 'number'
  );
}
