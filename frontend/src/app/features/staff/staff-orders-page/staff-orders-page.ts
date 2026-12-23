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
import { finalize } from 'rxjs';
import { Order } from '../../../core/api/api.models';
import { CopPipe } from '../../../shared/pipes/cop.pipe';
import { orderErrorMessage } from '../../orders/order-error';
import { orderStatusLabel, orderStatusTone, paymentMethodLabel } from '../../orders/order-status';
import { staffActionConfirmMessage, staffActionLabel, staffActionsFor } from '../staff-actions';
import { StaffOrderAction, StaffService } from '../staff.service';

interface PendingConfirmation {
  readonly orderId: number;
  readonly action: StaffOrderAction;
}

interface StatusFilter {
  readonly value: string | null;
  readonly label: string;
}

@Component({
  selector: 'app-staff-orders-page',
  imports: [DatePipe, MatButtonModule, MatIconModule, MatProgressSpinnerModule, CopPipe],
  templateUrl: './staff-orders-page.html',
  styleUrl: './staff-orders-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StaffOrdersPage implements OnInit {
  private readonly staffService = inject(StaffService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly orders = signal<readonly Order[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly feedback = signal<string | null>(null);
  protected readonly selectedStatus = signal<string | null>(null);
  protected readonly busyOrderId = signal<number | null>(null);
  protected readonly pendingConfirmation = signal<PendingConfirmation | null>(null);

  protected readonly filters: readonly StatusFilter[] = [
    { value: null, label: 'Todos' },
    { value: 'RECEIVED', label: 'Recibidos' },
    { value: 'IN_PREPARATION', label: 'En preparación' },
    { value: 'READY', label: 'Listos' },
    { value: 'DELIVERED', label: 'Entregados' },
    { value: 'CANCELLED', label: 'Cancelados' },
  ];
  protected readonly orderStatusLabel = orderStatusLabel;
  protected readonly orderStatusTone = orderStatusTone;
  protected readonly paymentMethodLabel = paymentMethodLabel;
  protected readonly staffActionsFor = staffActionsFor;
  protected readonly staffActionLabel = staffActionLabel;
  protected readonly staffActionConfirmMessage = staffActionConfirmMessage;

  ngOnInit(): void {
    this.load();
  }

  protected load(showSpinner = true): void {
    if (showSpinner) {
      this.loading.set(true);
    }
    this.error.set(null);
    const status = this.selectedStatus();
    this.staffService
      .list(status ?? undefined)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (orders) => {
          this.orders.set(orders);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(orderErrorMessage(error, 'No se pudieron cargar los pedidos.'));
          this.loading.set(false);
        },
      });
  }

  protected selectStatus(status: string | null): void {
    if (this.selectedStatus() === status) {
      return;
    }
    this.selectedStatus.set(status);
    this.pendingConfirmation.set(null);
    this.feedback.set(null);
    this.load();
  }

  protected runAction(order: Order, action: StaffOrderAction): void {
    this.error.set(null);
    this.feedback.set(null);
    if (action === 'confirm') {
      this.execute(order, action);
      return;
    }
    this.pendingConfirmation.set({ orderId: order.id, action });
  }

  protected confirmPending(): void {
    const pending = this.pendingConfirmation();
    const order = pending
      ? this.orders().find((candidate) => candidate.id === pending.orderId)
      : undefined;
    if (!pending || !order) {
      this.pendingConfirmation.set(null);
      return;
    }
    this.execute(order, pending.action);
  }

  protected dismissPending(): void {
    this.pendingConfirmation.set(null);
  }

  private execute(order: Order, action: StaffOrderAction): void {
    this.busyOrderId.set(order.id);
    this.error.set(null);
    this.staffService
      .run(order.id, action)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busyOrderId.set(null)),
      )
      .subscribe({
        next: (updated) => {
          this.pendingConfirmation.set(null);
          this.feedback.set(`Pedido #${updated.id}: ${orderStatusLabel(updated.status)}.`);
          this.load(false);
        },
        error: (error: unknown) => {
          this.pendingConfirmation.set(null);
          this.error.set(
            orderErrorMessage(error, 'No se pudo completar la acción sobre el pedido.'),
          );
        },
      });
  }
}
