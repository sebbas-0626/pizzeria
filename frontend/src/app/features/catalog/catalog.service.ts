import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Category, PageResponse, Product } from '../../core/api/api.models';
import { API_BASE_URL } from '../../core/http/api.config';

export interface ProductQuery {
  readonly categoryId?: number;
  readonly page?: number;
  readonly size?: number;
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);

  listCategories(): Observable<Category[]> {
    return this.http.get<Category[]>(`${API_BASE_URL}/categories`);
  }

  listProducts(query: ProductQuery = {}): Observable<PageResponse<Product>> {
    let params = new HttpParams()
      .set('page', String(query.page ?? 0))
      .set('size', String(query.size ?? 12));
    if (query.categoryId !== undefined) {
      params = params.set('categoryId', String(query.categoryId));
    }
    return this.http.get<PageResponse<Product>>(`${API_BASE_URL}/products`, { params });
  }

  getProduct(productId: number): Observable<Product> {
    return this.http.get<Product>(`${API_BASE_URL}/products/${productId}`);
  }
}
