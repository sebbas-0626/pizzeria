import { DatePipe } from '@angular/common';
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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Order } from '../../../core/api/api.models';
import { toProblem } from '../../../core/http/problem-detail';
import { CopPipe } from '../../../shared/pipes/cop.pipe';
import { orderErrorMessage } from '../order-error';
import {
  canCancelOwnOrder,
  orderStatusLabel,
  orderStatusTone,
  paymentMethodLabel,
} from '../order-status';
import { OrdersService } from '../orders.service';

@Component({
  selector: 'app-order-detail-page',
  imports: [
    DatePipe,
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    CopPipe,
  ],
  templateUrl: './order-detail-page.html',
  styleUrl: './order-detail-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly ordersService = inject(OrdersService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly order = signal<Order | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly cancelling = signal(false);
  protected readonly confirmingCancel = signal(false);
  protected readonly actionError = signal<string | null>(null);
  protected readonly justCreated = signal(this.route.snapshot.queryParamMap.get('creado') === '1');
  protected readonly orderStatusLabel = orderStatusLabel;
  protected readonly orderStatusTone = orderStatusTone;
  protected readonly canCancelOwnOrder = canCancelOwnOrder;
  protected readonly paymentMethodLabel = paymentMethodLabel;

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const rawId = this.route.snapshot.paramMap.get('id');
    const orderId = rawId === null ? Number.NaN : Number(rawId);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      this.error.set('El pedido indicado no es válido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.ordersService
      .getMine(orderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          const problem = toProblem(error);
          this.error.set(
            problem.status === 404
              ? 'No encontramos ese pedido. Puede que no exista o no sea tuyo.'
              : orderErrorMessage(error, 'No se pudo cargar el pedido.'),
          );
          this.loading.set(false);
        },
      });
  }

  protected askCancel(): void {
    this.actionError.set(null);
    this.confirmingCancel.set(true);
  }

  protected dismissCancel(): void {
    this.confirmingCancel.set(false);
  }

  protected cancelOrder(): void {
    const current = this.order();
    if (!current) {
      return;
    }
    this.actionError.set(null);
    this.cancelling.set(true);
    this.ordersService
      .cancelMine(current.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cancelling.set(false)),
      )
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.confirmingCancel.set(false);
        },
        error: (error: unknown) => {
          this.actionError.set(orderErrorMessage(error, 'No se pudo cancelar el pedido.'));
          this.confirmingCancel.set(false);
        },
      });
  }
}
