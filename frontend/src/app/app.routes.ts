import { Routes } from '@angular/router';
import { authGuard, guestGuard, staffGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Menú · Pizzería',
    loadComponent: () =>
      import('./features/catalog/catalog-page/catalog-page').then((m) => m.CatalogPage),
  },
  {
    path: 'productos/:id',
    title: 'Producto · Pizzería',
    loadComponent: () =>
      import('./features/catalog/product-detail-page/product-detail-page').then(
        (m) => m.ProductDetailPage,
      ),
  },
  {
    path: 'carrito',
    title: 'Mi pedido · Pizzería',
    canActivate: [authGuard],
    loadComponent: () => import('./features/orders/cart-page/cart-page').then((m) => m.CartPage),
  },
  {
    path: 'pedidos',
    title: 'Mis pedidos · Pizzería',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/orders/orders-page/orders-page').then((m) => m.OrdersPage),
  },
  {
    path: 'pedidos/:id',
    title: 'Detalle del pedido · Pizzería',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/orders/order-detail-page/order-detail-page').then(
        (m) => m.OrderDetailPage,
      ),
  },
  {
    path: 'personal/pedidos',
    title: 'Pedidos del personal · Pizzería',
    canActivate: [authGuard, staffGuard],
    loadComponent: () =>
      import('./features/staff/staff-orders-page/staff-orders-page').then((m) => m.StaffOrdersPage),
  },
  {
    path: 'login',
    title: 'Iniciar sesión · Pizzería',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    title: 'Crear cuenta · Pizzería',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register-page/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'perfil',
    title: 'Mi perfil · Pizzería',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/auth/profile-page/profile-page').then((m) => m.ProfilePage),
  },
  { path: '**', redirectTo: '' },
];
