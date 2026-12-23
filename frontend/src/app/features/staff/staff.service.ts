import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Order } from '../../core/api/api.models';
import { API_BASE_URL } from '../../core/http/api.config';

export type StaffOrderAction = 'confirm' | 'cancel' | 'deliver';

const ACTION_PATHS: Readonly<Record<StaffOrderAction, string>> = {
  confirm: 'confirm',
  cancel: 'cancel',
  deliver: 'complete-pickup',
};

@Injectable({ providedIn: 'root' })
export class StaffService {
  private readonly http = inject(HttpClient);
  private readonly staffOrdersUrl = `${API_BASE_URL}/employee/orders`;

  list(status?: string): Observable<Order[]> {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<Order[]>(this.staffOrdersUrl, { params });
  }

  run(orderId: number, action: StaffOrderAction): Observable<Order> {
    return this.http.post<Order>(`${this.staffOrdersUrl}/${orderId}/${ACTION_PATHS[action]}`, null);
  }
}
