# ADR-0012 · Frontend Angular en el monorepo

- **Estado:** Aceptada
- **Fecha:** 2026-12-22
- **Decidido por:** responsable del proyecto
- **ADRs relacionados:** ADR-0004 (estructura por capas), ADR-0010 (versiones de Java y Spring Boot), ADR-0006 (Floci)
- **Decide:** framework, versión, ubicación y arquitectura del frontend de la plataforma. **No** decide el despliegue en AWS ni modifica el backend.
- **Modifica:** el alcance de `requirements-v2.0.md` §9 («Frontend: fuera de alcance»), recogido en `requirements-v2.1.md` §9 y D16.

---

## 1. Contexto

La carpeta `frontend/` existía como marcador reservado, sin código, y `requirements-v2.0.md` §9 dejaba el
frontend fuera de alcance. El responsable decidió construir la plataforma web para practicar Angular,
manteniendo el backend Spring Boot como fuente de verdad de las reglas de negocio.

El backend actual funciona sobre el modelo v1 (roles `CLIENTE`/`EMPLOYEE`/`ADMIN`, estados
`RECEIVED…`, precio único en `products`, rutas `/api/v1/employee/**`). El roadmap F2–F6 lo llevará al
contrato v2.0 (`/staff`, presentaciones con precio propio, `PENDING → CONFIRMED → READY → DELIVERED`).
El frontend debe poder empezar ya contra los endpoints que existen y absorber ese cambio sin rehacer
las pantallas.

## 2. Hechos verificados (2026-12-22)

| # | Hecho | Fuente |
|---|---|---|
| H1 | La versión estable publicada de Angular es **22.3.2** (`latest`); la anterior es `v21-lts` (21.2.34) | registro de npm (`@angular/cli dist-tags`) |
| H2 | `@angular/cli@22.3.2` exige Node `^22.22.3 \|\| ^24.15.0 \|\| >=26.0.0` | `npm view @angular/cli@22.3.2 engines` |
| H3 | La máquina de desarrollo tenía Node **24.14.0**; se actualizó a **24.22.3** con `winget upgrade --id OpenJS.NodeJS.24` | `node -v`; salida de winget |
| H4 | `@angular/cli@22` genera proyectos **standalone**, zoneless y con **Vitest** por defecto; el estilo de nombres 2025 usa `app.ts` en lugar de `app.component.ts` | `ng new --help` y archivos generados |
| H5 | `@angular/material@22.3.4` y `angular-eslint@22.9.0` son compatibles con Angular 22 | `ng add` sin conflictos |
| H6 | El backend actual expone `/api/v1/auth/*`, `/api/v1/categories`, `/api/v1/products`, `/api/v1/orders`, `/api/v1/addresses`, `/api/v1/customers/me` y `/api/v1/employee/orders/**` | controladores en `backend/.../adapter/in/web` |
| H7 | La API rechaza campos desconocidos con `400 MALFORMED_REQUEST`; el registro no devuelve token (D11) | `docs/architecture/api-contract.md` y código del backend |
| H8 | El contrato v2.0 será distinto en rutas, estados, roles y catálogo; la API v1 se irá sustituyendo en F2–F6 | `docs/planning/roadmap.md` y `requirements-v2.1.md` |

## 3. La decisión

**SPA Angular 22 dentro de `frontend/` del monorepo, con Angular Material, consumiendo `/api/v1` a
través de una capa de servicios por feature.**

| Aspecto | Decisión |
|---|---|
| Ubicación | `frontend/` del mismo repositorio; proyecto npm independiente con su propio `package.json`, `tsconfig`, ESLint y Vitest |
| Framework y versión | **Angular 22.x** (22.3.x al crear el proyecto); standalone, signals, zoneless y control flow nuevo |
| UI | **Angular Material 22** con tema propio (paleta roja/naranja) y estilos globales de marca |
| Estado | Signals + servicios por feature. **Sin NgRx** mientras no exista un estado global que lo justifique |
| Estructura | `core/` (API, sesión, interceptor, guards, errores), `shared/` (layout, pipes), `features/` (`auth`, `catalog`, y después `orders`, `staff`) con rutas lazy |
| Contrato | Servicios por feature centralizan URLs, parámetros y modelos (`core/api/api.models.ts`). Hoy apuntan a la API v1; US-705 los migra al contrato v2.0 sin tocar las pantallas |
| Errores | El backend devuelve `application/problem+json`; el frontend compara `code`, nunca `detail` |
| Sesión | JWT Bearer del backend, guardado en `localStorage` por `SessionStore`; el interceptor lo adjunta y limpia la sesión ante un `401`. El logout llama al servidor y limpia siempre la sesión local |
| Desarrollo local | `ng serve` en `:4200` con `proxy.conf.json` que redirige `/api` a `http://localhost:8080` (sin cambiar CORS en el backend) |
| Pruebas y calidad | TypeScript estricto, ESLint (`angular-eslint`), Prettier, Vitest con jsdom, `npm test`, `npm run lint`, `npm run build` |
| Dinero | El frontend no calcula importes. Muestra el precio del servidor con `CopPipe` (`Intl.NumberFormat('es-CO', COP)`, sin decimales) |
| Despliegue | Fuera de la v2.1: sin S3 ni CloudFront hasta que exista autorización escrita de AWS (D14) |

### 3.1 Por qué así

- **Monorepo:** un solo cambio actualiza backend, contrato y pantalla; una sola persona mantiene un solo
  CI. La separación técnica se consigue con un proyecto npm independiente y pipelines por rutas.
- **Contra la API v1 ahora y adaptación después:** el usuario quiere practicar Angular ya, no esperar a
  F7. La capa de servicios por feature es la frontera que hace barato el cambio a v2.0.
- **Sin librería de estado:** la mayor parte del estado es local a cada pantalla; los signals cubren
  sesión, carga, filtros y paginación. Si aparece estado compartido complejo (carrito persistente,
  bandeja en tiempo real), se evaluará entonces y se documentará en una ADR nueva.

## 4. Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| **Angular 21 LTS** | Evitaba actualizar Node, pero arrancar un proyecto nuevo un major por detrás no aporta ventaja; Angular 22 es la estable actual y la actualización de Node fue un parche menor |
| **Repo separado para el frontend** | Rompe la ventaja del contrato en un solo sitio y duplica CI y coordinación sin equipos independientes (ver conversación de diseño) |
| **React o Vue** | Válidos, pero el objetivo explícito del responsable es reforzar **Angular**; además Angular cubre formularios, DI, routing y pruebas con una sola batería oficial |
| **NgRx / store global desde el inicio** | Complejidad y ceremonia sin un caso de uso que lo exija; los signals bastan para esta escala |
| **CSS propio sin librería de UI** | Más trabajo de accesibilidad, formularios y tablas; Material 22 ofrece componentes accesibles y un tema propio sin bloquear el diseño |
| **Tailwind** | Añade otra capa de configuración y convenciones sin resolver formularios ni diálogos; no se necesita ahora |
| **SSR / Angular Universal** | El MVP es una SPA tras recogida en local y no hay requisito de SEO ni de renderizado en servidor |

## 5. Consecuencias

### Positivas

- La plataforma web empieza con base de calidad equivalente al backend: tipos estrictos, lint, pruebas,
  manejo de errores por `code` y sesión centralizada.
- El contrato v2.0 se podrá adoptar tocando `core/api/api.models.ts`, los servicios por feature y los
  componentes afectados, no la estructura entera.
- `ng serve` con proxy evita tocar la seguridad del backend en desarrollo.
- Todo el stack queda documentado y verificable con comandos propios (`npm run lint`, `npm test`,
  `npm run build`).

### Negativas y límites asumidos

- **Retrabajo planificado:** las pantallas de catálogo y pedidos se escriben contra el modelo v1
  (precio único, `addressId`, estados viejos) y se adaptarán cuando avancen F2–F6 (US-705).
- El frontend actual no cubre todavía carrito, creación de pedidos, mis pedidos ni bandeja de personal:
  están en US-702 y US-703 (pendientes).
- El token en `localStorage` es susceptible de XSS si alguna vez se inyecta script de terceros; no hay
  cookies ni refresh token en esta versión. Se revisará si se añade contenido de terceros o cookies.
- Sin pruebas end-to-end (Playwright) todavía; se incorporarán cuando el flujo de pedido completo exista.
- El despliegue real del frontend (S3 + CloudFront) queda bloqueado hasta autorización de AWS (D14).

## 6. Evidencia (2026-12-22)

| Comprobación | Resultado |
|---|---|
| `npm run lint` | `All files pass linting.` |
| `npm test` | 9 archivos, 32 pruebas en verde (Vitest 5.1.2) |
| `npm run build` | Build de producción correcto (`dist/pizzeria-web`, sin advertencias de presupuesto) |
| `node -v` / `npm -v` | `v24.22.3` / `11.19.1` |
| `@angular/cli` / `@angular/core` / `@angular/material` | 22.3.2 / 22.3.x / 22.3.4 |

## 7. Cuándo se revisa

- Cuando F2–F6 estabilicen el contrato v2.0 y se ejecute US-705 (migración de la capa API).
- Si se añade estado compartido complejo que justifique un store (NgRx u otro).
- Si se aprueba el despliegue en AWS (S3 + CloudFront) o se decide añadir SSR.
- Si Angular cambia de línea mayor: esta ADR se sustituye por una nueva, no se edita.

## 8. Referencias

- Requisitos vigentes: [`requirements-v2.1.md`](../requirements/requirements-v2.1.md) §4.6, §9, D16
- Estructura del repositorio: [`frontend/README.md`](../../frontend/README.md)
- Roadmap y backlog: [`docs/planning/roadmap.md`](../planning/roadmap.md) (F8), [`docs/planning/backlog.md`](../planning/backlog.md) (US-701…US-705)
- Guía de estilos Angular 2025 y Angular Material 22: <https://angular.dev>
