import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { StaffService } from './staff.service';

describe('StaffService', () => {
  let service: StaffService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(StaffService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('lista todos los pedidos cuando no hay filtro', () => {
    service.list().subscribe();

    const request = http.expectOne(
      (req) => req.url === '/api/v1/employee/orders' && req.method === 'GET',
    );
    expect(request.request.params.has('status')).toBe(false);
    request.flush([]);
  });

  it('envía el estado como parámetro de filtro', () => {
    service.list('RECEIVED').subscribe();

    const request = http.expectOne(
      (req) => req.url === '/api/v1/employee/orders' && req.method === 'GET',
    );
    expect(request.request.params.get('status')).toBe('RECEIVED');
    request.flush([]);
  });

  it('ejecuta las acciones de la API actual en su ruta correcta', () => {
    service.run(5, 'confirm').subscribe();
    const confirm = http.expectOne('/api/v1/employee/orders/5/confirm');
    expect(confirm.request.method).toBe('POST');
    confirm.flush({});

    service.run(5, 'cancel').subscribe();
    const cancel = http.expectOne('/api/v1/employee/orders/5/cancel');
    expect(cancel.request.method).toBe('POST');
    cancel.flush({});

    service.run(5, 'deliver').subscribe();
    const deliver = http.expectOne('/api/v1/employee/orders/5/complete-pickup');
    expect(deliver.request.method).toBe('POST');
    deliver.flush({});
  });
});
