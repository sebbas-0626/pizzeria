import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateOrderRequest, Order } from '../../core/api/api.models';
import { API_BASE_URL } from '../../core/http/api.config';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly ordersUrl = `${API_BASE_URL}/orders`;

  /** Envía sólo direcciones, notas y líneas (producto + cantidad). Los precios los calcula la API. */
  create(payload: CreateOrderRequest): Observable<Order> {
    return this.http.post<Order>(this.ordersUrl, payload);
  }

  listMine(): Observable<Order[]> {
    return this.http.get<Order[]>(this.ordersUrl);
  }

  getMine(orderId: number): Observable<Order> {
    return this.http.get<Order>(`${this.ordersUrl}/${orderId}`);
  }

  cancelMine(orderId: number): Observable<Order> {
    return this.http.post<Order>(`${this.ordersUrl}/${orderId}/cancel`, null);
  }
}
