import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioChange, MatRadioModule } from '@angular/material/radio';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Address } from '../../../core/api/api.models';
import { CopPipe } from '../../../shared/pipes/cop.pipe';
import { AddressesService } from '../addresses.service';
import { CartStore, CART_MAX_QUANTITY } from '../cart.store';
import { orderErrorMessage } from '../order-error';
import { OrdersService } from '../orders.service';

@Component({
  selector: 'app-cart-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatRadioModule,
    CopPipe,
  ],
  templateUrl: './cart-page.html',
  styleUrl: './cart-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPage implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly addressesService = inject(AddressesService);
  private readonly ordersService = inject(OrdersService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly cart = inject(CartStore);
  protected readonly maxQuantity = CART_MAX_QUANTITY;

  protected readonly addresses = signal<readonly Address[]>([]);
  protected readonly addressesLoading = signal(true);
  protected readonly addressesError = signal<string | null>(null);
  protected readonly selectedAddressId = signal<number | null>(null);
  protected readonly showAddressForm = signal(false);
  protected readonly creatingAddress = signal(false);
  protected readonly addressFormError = signal<string | null>(null);

  protected readonly orderForm = this.formBuilder.group({ notes: [''] });
  protected readonly submitting = signal(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly addressForm = this.formBuilder.group({
    alias: ['', [Validators.required, Validators.maxLength(50)]],
    street: ['', [Validators.required, Validators.maxLength(200)]],
    city: ['', [Validators.required, Validators.maxLength(100)]],
    neighborhood: ['', [Validators.maxLength(100)]],
    reference: ['', [Validators.maxLength(500)]],
  });

  ngOnInit(): void {
    this.loadAddresses();
  }

  protected loadAddresses(): void {
    this.addressesLoading.set(true);
    this.addressesError.set(null);
    this.addressesService
      .listMine()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (addresses) => {
          this.addresses.set(addresses);
          const current = this.selectedAddressId();
          if (current === null || !addresses.some((address) => address.id === current)) {
            this.selectedAddressId.set(addresses[0]?.id ?? null);
          }
          if (addresses.length === 0) {
            this.showAddressForm.set(true);
          }
          this.addressesLoading.set(false);
        },
        error: (error: unknown) => {
          this.addressesError.set(
            orderErrorMessage(error, 'No se pudieron cargar tus direcciones.'),
          );
          this.addressesLoading.set(false);
          this.showAddressForm.set(true);
        },
      });
  }

  protected selectAddress(event: MatRadioChange<number>): void {
    this.selectedAddressId.set(event.value);
  }

  protected toggleAddressForm(): void {
    this.addressFormError.set(null);
    this.showAddressForm.update((visible) => !visible);
  }

  protected createAddress(): void {
    this.addressFormError.set(null);
    if (this.addressForm.invalid) {
      this.addressForm.markAllAsTouched();
      return;
    }
    const raw = this.addressForm.getRawValue();
    const neighborhood = raw.neighborhood.trim();
    const reference = raw.reference.trim();

    this.creatingAddress.set(true);
    this.addressesService
      .create({
        alias: raw.alias.trim(),
        street: raw.street.trim(),
        city: raw.city.trim(),
        ...(neighborhood ? { neighborhood } : {}),
        ...(reference ? { reference } : {}),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.creatingAddress.set(false)),
      )
      .subscribe({
        next: (address) => {
          this.addresses.update((current) => [address, ...current]);
          this.selectedAddressId.set(address.id);
          this.addressForm.reset();
          this.showAddressForm.set(false);
        },
        error: (error: unknown) =>
          this.addressFormError.set(orderErrorMessage(error, 'No se pudo guardar la dirección.')),
      });
  }

  protected submitOrder(): void {
    this.submitError.set(null);
    const addressId = this.selectedAddressId();
    if (this.cart.isEmpty()) {
      this.submitError.set('Tu pedido está vacío. Agrega al menos un producto.');
      return;
    }
    if (addressId === null) {
      this.submitError.set('Elige o crea una dirección antes de confirmar el pedido.');
      return;
    }

    const notes = this.orderForm.controls.notes.value.trim();
    this.submitting.set(true);
    this.ordersService
      .create({
        addressId,
        paymentMethod: 'CASH',
        ...(notes ? { notes } : {}),
        items: this.cart.items().map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.submitting.set(false)),
      )
      .subscribe({
        next: (order) => {
          this.cart.clear();
          void this.router.navigate(['/pedidos', order.id], { queryParams: { creado: 1 } });
        },
        error: (error: unknown) =>
          this.submitError.set(
            orderErrorMessage(error, 'No se pudo crear el pedido. Inténtalo de nuevo.'),
          ),
      });
  }
}
