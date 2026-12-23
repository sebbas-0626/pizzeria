import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { CatalogService } from '../catalog.service';
import { CatalogPage } from './catalog-page';

const PAGE = {
  content: [
    {
      id: 10,
      categoryId: 1,
      name: 'Margarita',
      description: 'Tomate y mozzarella',
      price: 25000,
      imageUrl: null,
      available: true,
    },
  ],
  page: 0,
  size: 12,
  totalElements: 1,
  totalPages: 1,
};

describe('CatalogPage', () => {
  let fixture: ComponentFixture<CatalogPage>;
  let listCategories: ReturnType<typeof vi.fn>;
  let listProducts: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    localStorage.clear();
    listCategories = vi.fn().mockReturnValue(
      of([
        { id: 1, name: 'Pizzas', description: null },
        { id: 2, name: 'Bebidas', description: null },
      ]),
    );
    listProducts = vi.fn().mockReturnValue(of(PAGE));

    await TestBed.configureTestingModule({
      imports: [CatalogPage],
      providers: [
        provideRouter([]),
        {
          provide: CatalogService,
          useValue: { listCategories, listProducts, getProduct: vi.fn() },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CatalogPage);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('carga categorías y productos al iniciar', () => {
    expect(listCategories).toHaveBeenCalledTimes(1);
    expect(listProducts).toHaveBeenCalledWith({ page: 0, size: 12 });

    const element = fixture.nativeElement as HTMLElement;
    expect(element.textContent).toContain('Margarita');
    expect(element.textContent).toContain('Pizzas');
    expect(element.querySelector('.product-price')?.textContent).toContain('25.000');
  });

  it('al elegir una categoría filtra y vuelve a la página 0', () => {
    const element = fixture.nativeElement as HTMLElement;
    const chips = Array.from(element.querySelectorAll<HTMLButtonElement>('.filter-chip'));
    expect(chips.length).toBe(3);

    chips[2].click();
    fixture.detectChanges();

    expect(listProducts).toHaveBeenLastCalledWith({ page: 0, size: 12, categoryId: 2 });
    expect(chips[2].getAttribute('aria-pressed')).toBe('true');
  });
});
