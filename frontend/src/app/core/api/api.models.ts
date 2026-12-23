/** Modelos del contrato HTTP actual (`/api/v1`). */

export interface Category {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
}

export interface Product {
  readonly id: number;
  readonly categoryId: number;
  readonly name: string;
  readonly description: string | null;
  readonly price: number;
  readonly imageUrl: string | null;
  readonly available: boolean;
}

export interface PageResponse<T> {
  readonly content: readonly T[];
  readonly page: number;
  readonly size: number;
  readonly totalElements: number;
  readonly totalPages: number;
}

export interface UserResponse {
  readonly id: number;
  readonly email: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone: string | null;
  readonly role: string;
  readonly createdAt: string;
}

export interface AuthResponse {
  readonly token: string;
  readonly userId: number;
  readonly email: string;
  readonly role: string;
}

export interface LoginRequest {
  readonly email: string;
  readonly password: string;
}

export interface RegisterRequest {
  readonly email: string;
  readonly password: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly phone?: string;
}

export type PaymentMethod = 'CASH' | 'CARD_ON_DELIVERY' | 'BANK_TRANSFER';

export interface OrderItem {
  readonly id: number;
  readonly productId: number;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly subtotal: number;
  readonly notes: string | null;
}

export interface Order {
  readonly id: number;
  readonly userId: number;
  readonly addressId: number | null;
  readonly status: string;
  readonly paymentMethod: PaymentMethod | string;
  readonly subtotal: number;
  readonly deliveryFee: number;
  readonly total: number;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly items: readonly OrderItem[];
}

export interface CreateOrderItemRequest {
  readonly productId: number;
  readonly quantity: number;
  readonly notes?: string;
}

export interface CreateOrderRequest {
  readonly addressId: number;
  readonly paymentMethod: PaymentMethod;
  readonly notes?: string;
  readonly items: readonly CreateOrderItemRequest[];
}

export interface Address {
  readonly id: number;
  readonly alias: string;
  readonly street: string;
  readonly city: string;
  readonly neighborhood: string | null;
  readonly reference: string | null;
  readonly createdAt: string;
}

export interface CreateAddressRequest {
  readonly alias: string;
  readonly street: string;
  readonly city: string;
  readonly neighborhood?: string;
  readonly reference?: string;
}
