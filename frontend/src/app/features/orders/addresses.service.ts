import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Address, CreateAddressRequest } from '../../core/api/api.models';
import { API_BASE_URL } from '../../core/http/api.config';

/** Direcciones del cliente autenticado (necesarias mientras la API actual exija `addressId`). */
@Injectable({ providedIn: 'root' })
export class AddressesService {
  private readonly http = inject(HttpClient);
  private readonly addressesUrl = `${API_BASE_URL}/addresses`;

  listMine(): Observable<Address[]> {
    return this.http.get<Address[]>(this.addressesUrl);
  }

  create(payload: CreateAddressRequest): Observable<Address> {
    return this.http.post<Address>(this.addressesUrl, payload);
  }
}
