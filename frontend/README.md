# Frontend — Plataforma web (Angular 22)

> **Estado:** flujos de cliente y personal completos. Incluye sesión (registro, login, logout, perfil),
> catálogo público, carrito, pedidos del cliente (crear, listar, detallar y cancelar) y bandeja del
> personal (`EMPLOYEE`/`ADMIN`: confirmar, entregar y cancelar). La administración del catálogo y el
> alta de personal esperan a que existan sus endpoints en el backend (F2–F3); no se simulan.
>
> Decisión técnica: [`ADR-0012`](../docs/adr/0012-frontend-angular-en-monorepo.md). Requisitos:
> [`requirements-v2.1.md`](../docs/requirements/requirements-v2.1.md) §4.6 (RF-FE).

---

## 1. Stack

| Componente         | Versión                                    | Nota                                                                       |
| ------------------ | ------------------------------------------ | -------------------------------------------------------------------------- |
| Node.js            | **24 LTS** (>= 24.15)                      | Angular 22 lo exige; la máquina tenía 24.14.0 y se actualizó a 24.22.3     |
| Angular            | **22.3.x**                                 | Standalone, signals, zoneless, control flow nuevo y estilo de nombres 2025 |
| Angular Material   | **22.3.x**                                 | Tema propio rojo/naranja sobre la API `mat.theme()`                        |
| TypeScript         | ~6.0                                       | Modo estricto                                                              |
| Pruebas            | **Vitest 5** + jsdom                       | `@angular/build:unit-test`; sin Karma                                      |
| Lint / formato     | angular-eslint 22 + ESLint 10 + Prettier 3 | `npm run lint`, `npm run format:check`                                     |
| Gestor de paquetes | npm 11                                     | `package-lock.json` versionado                                             |

## 2. Arrancar en local

Requisitos: **Node 24.15+** y el backend levantado en `http://localhost:8080`
(ver [`README.md`](../README.md) y `scripts/dev-up.ps1`).

```powershell
cd frontend
npm ci
npm start          # ng serve en http://localhost:4200
```

`proxy.conf.json` redirige `/api/**` al backend local, así que el navegador habla con el mismo origen y
**no hace falta tocar CORS en el backend**. Sin backend, el menú muestra el error de red con opción de
reintentar.

## 3. Comandos

| Comando                | Qué hace                                                             |
| ---------------------- | -------------------------------------------------------------------- |
| `npm start`            | Servidor de desarrollo en <http://localhost:4200> con proxy a `/api` |
| `npm run build`        | Build de producción en `dist/pizzeria-web`                           |
| `npm test`             | Pruebas unitarias (Vitest, una pasada)                               |
| `npm run test:watch`   | Pruebas en modo vigilancia                                           |
| `npm run lint`         | ESLint + angular-eslint sobre TypeScript y plantillas                |
| `npm run format`       | Prettier sobre todo el proyecto                                      |
| `npm run format:check` | Comprueba el formato sin escribir                                    |

## 4. Estructura

```text
src/
├── app/
│   ├── core/                 # transversal a la app, sin componentes de página
│   │   ├── api/api.models.ts # tipos del contrato HTTP (/api/v1)
│   │   ├── auth/             # SessionStore, AuthService, interceptor, guards, rol
│   │   └── http/             # API_BASE_URL, ProblemDetail (RFC 9457) y utilidades
│   ├── shared/
│   │   ├── layout/           # cabecera y pie
│   │   └── pipes/            # CopPipe (COP sin decimales)
│   ├── features/
│   │   ├── auth/             # login, registro, perfil y mensajes de error
│   │   ├── catalog/          # servicio, menú por categorías y detalle
│   │   ├── orders/           # carrito (CartStore), direcciones, pedidos del cliente
│   │   └── staff/            # bandeja del personal y acciones por estado
│   ├── app.config.ts         # router, HttpClient + interceptor, LOCALE_ID es-CO
│   ├── app.routes.ts         # rutas lazy con títulos
│   └── app.*                 # shell: header + router-outlet + footer
└── styles.scss               # tema Material y tokens de marca
```

Reglas que se siguen en el código:

- **Feature-first:** cada feature tiene su servicio, modelos de pantalla y componentes. `core` no
  importa de `features`; `features` puede usar `core` y `shared`.
- **El servidor manda:** el frontend no calcula precios, totales ni transiciones de estado. El carrito
  sólo guarda producto, cantidad y el precio de catálogo para mostrarlo; no suma ni envía precios, y
  el total definitivo lo calcula la API al crear el pedido. Las acciones del personal se habilitan
  según el estado que devuelve el servidor (`order-status.ts`, `staff-actions.ts`).
- **Carrito local:** `CartStore` (signals) persiste en `localStorage` (`pizzeria.cart`), fusiona
  cantidades del mismo producto y respeta los límites de la API actual: 1–20 unidades por producto y
  hasta 10 líneas distintas.
- **Direcciones:** la API v1 exige `addressId` al crear un pedido; el checkout lista las direcciones
  del cliente y permite crear una. En la v2.0 (solo recogida) esta pantalla se simplifica en US-705.
- **Errores por `code`:** se lee `application/problem+json` con `toProblem()` y se decide por `code`
  (`IDENTITY_INVALID_CREDENTIALS`, `IDENTITY_EMAIL_ALREADY_REGISTERED`, …), nunca por `detail`.
- **Sesión:** JWT Bearer en `localStorage` gestionado por `SessionStore`; el interceptor lo adjunta a
  las llamadas a `/api/v1` y limpia la sesión ante un `401`. El logout pide revocación al servidor y
  limpia siempre la sesión local.
- **Sin estado global pesado:** signals + `computed`; no hay NgRx mientras no exista un caso que lo
  justifique.
- **Sin campos desconocidos:** el backend rechaza campos no declarados; los servicios envían sólo lo
  que el contrato acepta (p. ej. `phone` se omite si está vacío).
- **Importes:** `CopPipe` usa `Intl.NumberFormat('es-CO', { currency: 'COP' })` sin decimales.
- **HTML semántico y accesible:** `main`, `nav`, `aria-label`, `aria-pressed`, foco visible, enlace
  «Saltar al contenido» y estados de carga/error anunciados.

## 5. Rutas

| Ruta                  | Acceso               | Qué hace                                                    |
| --------------------- | -------------------- | ----------------------------------------------------------- |
| `/`                   | Público              | Menú por categorías con paginación y botón «Agregar»        |
| `/productos/:id`      | Público              | Detalle del producto y alta en el carrito                   |
| `/carrito`            | Autenticado          | Líneas, cantidades, notas, dirección y confirmar pedido     |
| `/pedidos`            | Autenticado          | Historial de pedidos propios                                |
| `/pedidos/:id`        | Autenticado          | Detalle, estado y cancelación si sigue `RECEIVED`/`PENDING` |
| `/personal/pedidos`   | `EMPLOYEE` o `ADMIN` | Bandeja filtrable: confirmar, entregar y cancelar           |
| `/login`, `/registro` | Público (invitado)   | Acceso y alta de cliente                                    |
| `/perfil`             | Autenticado          | Datos del cliente autenticado                               |

## 6. API que consume hoy

El backend del repo está en el modelo **v1** y el roadmap lo llevará al contrato **v2.0** en F2–F6.
Mientras tanto el frontend usa:

| Uso                       | Endpoint actual                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| Registro / login / logout | `POST /api/v1/auth/{register,login,logout}`                                                               |
| Perfil                    | `GET /api/v1/customers/me`                                                                                |
| Categorías                | `GET /api/v1/categories`                                                                                  |
| Menú paginado             | `GET /api/v1/products?page=&size=&categoryId=`                                                            |
| Detalle                   | `GET /api/v1/products/{id}`                                                                               |
| Direcciones               | `GET /api/v1/addresses`, `POST /api/v1/addresses`                                                         |
| Pedidos del cliente       | `POST /api/v1/orders`, `GET /api/v1/orders`, `GET /api/v1/orders/{id}`, `POST /api/v1/orders/{id}/cancel` |
| Personal                  | `GET /api/v1/employee/orders`, `POST /api/v1/employee/orders/{id}/{confirm,cancel,complete-pickup}`       |

La adaptación al contrato v2.0 está planificada en **US-705** y se concentra en
`core/api/api.models.ts`, los servicios por feature y los helpers de estado/acciones. Las pantallas no
deberían cambiar de estructura.

## 7. Próximos pasos

1. **Backend F2–F3** — endpoints de administración (categorías, productos, presentaciones y alta de
   personal) y contrato v2.0 de identidad; después, sus pantallas en Angular.
2. **US-705** — Migrar la capa API y pantallas al contrato v2.0 cuando F5/F6 estén cerradas
   (`/staff`, estados `PENDING → CONFIRMED → READY → DELIVERED`, presentaciones con precio propio y
   alta de pedido sin `addressId`).
3. Pruebas end-to-end con Playwright cuando el flujo completo esté estable contra la API v2.0.
4. **US-704** — Despliegue en S3 + CloudFront: **bloqueado** hasta autorización escrita de AWS (D14).

## 8. Reglas del repositorio para esta carpeta

- El frontend **consume** la API; no modifica `backend/`.
- Ningún secreto del backend se replica en el cliente (sólo el JWT de la sesión del usuario).
- El contrato de referencia es [`docs/architecture/api-contract.md`](../docs/architecture/api-contract.md)
  y, cuando exista, `openapi.json`; hoy manda `requirements-v2.1.md`.
- El despliegue en AWS requiere autorización, igual que el backend (D14).
- Cualquier endpoint nuevo o cambiado actualiza la colección de Postman (`api/bruno/`) del lado backend.
