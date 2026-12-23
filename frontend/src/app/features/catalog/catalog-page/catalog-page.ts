import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { Category, Product } from '../../../core/api/api.models';
import { problemMessage, toProblem } from '../../../core/http/problem-detail';
import { CopPipe } from '../../../shared/pipes/cop.pipe';
import { CartStore } from '../../orders/cart.store';
import { CatalogService, ProductQuery } from '../catalog.service';

@Component({
  selector: 'app-catalog-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    CopPipe,
  ],
  templateUrl: './catalog-page.html',
  styleUrl: './catalog-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogPage implements OnInit {
  private readonly catalog = inject(CatalogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private productRequestId = 0;

  protected readonly cart = inject(CartStore);

  protected readonly categories = signal<readonly Category[]>([]);
  protected readonly products = signal<readonly Product[]>([]);
  protected readonly selectedCategoryId = signal<number | null>(null);
  protected readonly currentPage = signal(0);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.loadCategories();
    this.loadProducts();
  }

  protected reload(): void {
    this.loadCategories();
    this.loadProducts();
  }

  protected selectCategory(categoryId: number | null): void {
    if (this.selectedCategoryId() === categoryId) {
      return;
    }
    this.selectedCategoryId.set(categoryId);
    this.currentPage.set(0);
    this.loadProducts();
  }

  protected addToCart(product: Product): void {
    if (!this.cart.add(product)) {
      this.snackBar.open('Tu pedido ya tiene el máximo de 10 productos distintos.', 'Cerrar', {
        duration: 4000,
      });
      return;
    }
    this.snackBar
      .open(`${product.name} agregado al pedido.`, 'Ver pedido', { duration: 3000 })
      .onAction()
      .subscribe(() => void this.router.navigateByUrl('/carrito'));
  }

  protected goToPage(page: number): void {
    if (page < 0 || page >= this.totalPages() || page === this.currentPage()) {
      return;
    }
    this.currentPage.set(page);
    this.loadProducts();
  }

  private loadCategories(): void {
    this.catalog
      .listCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (categories) => this.categories.set(categories),
        error: () => this.categories.set([]),
      });
  }

  private loadProducts(): void {
    const requestId = ++this.productRequestId;
    this.loading.set(true);
    this.error.set(null);

    const categoryId = this.selectedCategoryId();
    const query: ProductQuery = {
      page: this.currentPage(),
      size: 12,
      ...(categoryId !== null ? { categoryId } : {}),
    };

    this.catalog
      .listProducts(query)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (page) => {
          if (requestId !== this.productRequestId) {
            return;
          }
          this.products.set(page.content);
          this.currentPage.set(page.page);
          this.totalElements.set(page.totalElements);
          this.totalPages.set(page.totalPages);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          if (requestId !== this.productRequestId) {
            return;
          }
          this.error.set(problemMessage(toProblem(err), 'No se pudo cargar el menú.'));
          this.loading.set(false);
        },
      });
  }
}
