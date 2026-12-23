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
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Product } from '../../../core/api/api.models';
import { problemMessage, toProblem } from '../../../core/http/problem-detail';
import { CopPipe } from '../../../shared/pipes/cop.pipe';
import { CartStore } from '../../orders/cart.store';
import { CatalogService } from '../catalog.service';

@Component({
  selector: 'app-product-detail-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    CopPipe,
  ],
  templateUrl: './product-detail-page.html',
  styleUrl: './product-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly catalog = inject(CatalogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly cart = inject(CartStore);
  protected readonly product = signal<Product | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  ngOnInit(): void {
    this.reload();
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

  protected reload(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    const productId = rawId === null ? Number.NaN : Number(rawId);
    if (!Number.isInteger(productId) || productId <= 0) {
      this.error.set('El producto indicado no es válido.');
      this.loading.set(false);
      return;
    }
    this.load(productId);
  }

  private load(productId: number): void {
    this.loading.set(true);
    this.error.set(null);
    this.product.set(null);

    this.catalog
      .getProduct(productId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          this.loading.set(false);
        },
        error: (err: unknown) => {
          const problem = toProblem(err);
          this.error.set(
            problem.code === 'CATALOG_PRODUCT_NOT_FOUND' || problem.status === 404
              ? 'No encontramos ese producto. Puede que ya no esté disponible.'
              : problemMessage(problem, 'No se pudo cargar el producto.'),
          );
          this.loading.set(false);
        },
      });
  }
}
