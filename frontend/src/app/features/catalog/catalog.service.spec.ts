import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CatalogService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista las categorías públicas', () => {
    let count = 0;
    service.listCategories().subscribe((categories) => {
      count = categories.length;
    });

    const request = http.expectOne('/api/v1/categories');
    expect(request.request.method).toBe('GET');
    request.flush([{ id: 1, name: 'Pizzas', description: null }]);

    expect(count).toBe(1);
  });

  it('envía page, size y categoryId al listado de productos', () => {
    service.listProducts({ page: 2, size: 12, categoryId: 3 }).subscribe();

    const request = http.expectOne((req) => req.url === '/api/v1/products' && req.method === 'GET');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('size')).toBe('12');
    expect(request.request.params.get('categoryId')).toBe('3');
    request.flush({ content: [], page: 2, size: 12, totalElements: 0, totalPages: 0 });
  });

  it('omite categoryId cuando no hay filtro', () => {
    service.listProducts().subscribe();

    const request = http.expectOne((req) => req.url === '/api/v1/products' && req.method === 'GET');
    expect(request.request.params.has('categoryId')).toBe(false);
    expect(request.request.params.get('page')).toBe('0');
    expect(request.request.params.get('size')).toBe('12');
    request.flush({ content: [], page: 0, size: 12, totalElements: 0, totalPages: 0 });
  });

  it('pide el detalle por identificador', () => {
    let productName: string | undefined;
    service.getProduct(5).subscribe((product) => {
      productName = product.name;
    });

    const request = http.expectOne('/api/v1/products/5');
    request.flush({
      id: 5,
      categoryId: 1,
      name: 'Margarita',
      description: 'Tomate y mozzarella',
      price: 25000,
      imageUrl: null,
      available: true,
    });

    expect(productName).toBe('Margarita');
  });
});
