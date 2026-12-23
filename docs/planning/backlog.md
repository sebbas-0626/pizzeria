# Backlog

> Fuente: [`requirements-v2.1.md`](../requirements/requirements-v2.1.md).
> Regla: **ninguna historia sin requisito** (§10 de los requisitos).
> Estado: `Pendiente` · `En curso` · `Hecha` · `Bloqueada`. Nada se marca `Hecha` sin cumplir
> [`definition-of-done.md`](definition-of-done.md).
>
> **Estrategia expand/contract.** El esquema cambia en dos pasos para no romper `ddl-auto=validate`
> ni los tests: `V2` (US-603) **añade y relaja**, `V3` (US-610) **retira**. Nunca se borra en la misma
> migración una columna que el código todavía mapea.

---

## Fase 0 — Documentación

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-601 | Aprobar `requirements-v2.0.md` y crear la planeación | RNF-09 | — | Documento marcado Aprobado con fecha, backlog y roadmap enlazados | Hecha |
| US-602 | Alinear `AGENTS.md` y `README.md` con la v2.0 | RNF-09 | US-601 | Sin referencias a documentos inexistentes ni estados falsos | Hecha |

---

## Fase 1 — Esquema de datos

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-603 | Migración `V2` (**expand**): roles nuevos, estados nuevos, presentaciones, cobro, snapshot, versión, email case-insensitive y dinero escala 0 | RNF-04, RN-ES-01, RN-FH-01, RN-PG-07, D1 | US-601 | `SchemaMigrationIT` (8 pruebas) valida tablas, escala 0 de las 8 columnas monetarias, rol `EMPLOYEE`, precio > 0 y `UNIQUE (order_id)`. La limpieza destructiva es US-610 | Hecha |

---

## Fase 2 — Identidad

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-101 | Registro de cliente, rol forzado y email case-insensitive | RF-ID-01…05, RN-SE-03 | US-603 | `201` sin token; `role` en el cuerpo → `400`; dos emails con distinto case → `409` | Pendiente |
| US-102 | Login con JWT RS256 de 15 minutos | RF-ID-06…09, RN-SE-07 | US-101 | Token verificable con clave pública; caducado → `401`; credenciales malas → error genérico | Pendiente |
| US-103 | Perfil y logout con revocación persistente | RF-ID-10, RF-ID-11, RN-SE-08 | US-102 | Tras logout el token da `401` incluso tras reiniciar la aplicación | Pendiente |
| US-104 | Alta interna de `EMPLOYEE` y bootstrap del primer `ADMIN` | RF-ID-12, RF-ID-13, RF-EM-03 | US-102 | Un `CUSTOMER` recibe `403` en `/admin/staff`; sin admins, el bootstrap crea uno | Pendiente |

---

## Fase 3 — Catálogo

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-201 | Categorías públicas | RF-CA-01, RN-CT-04 | US-603 | Sólo activas; orden estable por `sort_order` | Pendiente |
| US-202 | Listado público paginado con filtro por categoría | RF-CA-02, RF-CA-04, RNF-14 | US-201 | Producto sin presentación disponible no aparece; `page`/`size` validados | Pendiente |
| US-203 | Detalle con presentaciones disponibles | RF-CA-03 | US-202 | Devuelve precio por presentación; las no disponibles se omiten | Pendiente |
| US-204 | CRUD de categorías para `ADMIN` | RF-CA-05, RN-CT-02 | US-201 | Desactivar categoría con productos activos → `409` | Pendiente |
| US-205 | CRUD de productos para `ADMIN` | RF-CA-06 | US-204 | `POST`/`PATCH` con categoría existente; nunca `DELETE` | Pendiente |
| US-206 | Presentaciones: alta y edición | RF-CA-07, RF-CA-08, RF-CA-10 | US-205 | `price <= 0` → `400`; duplicado `(product, size)` → `409` | Pendiente |
| US-207 | Desactivación lógica y prueba de ausencia de `DELETE` | RF-CA-09 | US-206 | Un test enumera las rutas y falla si aparece un `DELETE` | Pendiente |

---

## Fase 4 — Pedidos

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-301 | Crear pedido con presentaciones | RF-PE-01…04, RN-IM-01…07 | US-203 | Importe calculado por el servidor; límites 1–20 y 1–10; líneas repetidas se fusionan | Pendiente |
| US-302 | Mis pedidos, paginados y descendentes | RF-PE-05 | US-301 | Sólo los propios; `page`/`size` | Pendiente |
| US-303 | Detalle propio con historial | RF-PE-06, RF-PE-13 | US-302 | Pedido ajeno → `404`; historial con actor y fecha | Pendiente |
| US-304 | Cancelar pedido propio en `PENDING` | RF-PE-07, RN-CA-01…06 | US-303 | `CONFIRMED` → `409`; repetida → `409` | Pendiente |
| US-305 | Foto histórica y motivo en el historial | RN-FH-01…04, RN-ES-06 | US-603 | Cambiar precio no altera el pedido; cancelación desde `CONFIRMED` exige motivo | Pendiente |

---

## Fase 5 — Cobro

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-401 | Entregar y cobrar en una transacción | RF-PA-01…06, RN-PG-01…06, RN-ES-08 | US-305 | `DELIVERED` y `PAID` juntos; el actor sale del token | Pendiente |
| US-402 | Rechazos del cobro | RF-PA-07, RF-PA-08, RN-PG-03, RN-PG-07, RN-PG-08 | US-401 | Importe distinto → `422`; segundo cobro → `409`; nada persiste tras el fallo | Pendiente |

---

## Fase 6 — Personal

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-501 | Bandeja de pedidos filtrada y paginada | RF-PE-08, RF-EM-01 | US-304 | `status` inválido → `400`, no `500`; sólo `EMPLOYEE`/`ADMIN` | Pendiente |
| US-502 | Confirmar y marcar listo | RF-PE-09, RF-PE-10 | US-501 | Transiciones ilegales → `409`; el actor queda en el historial | Pendiente |
| US-503 | Cancelar con motivo | RF-PE-12, RF-EM-02, RN-CA-05 | US-502 | Desde `CONFIRMED` sin motivo → `422`; motivo visible en el historial | Pendiente |

---

## Fase 7 — Cierre

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-605 | `openapi.json` versionado y verificado | RNF-09 | US-503 | El build regenera y compara; el archivo está en el repo | Pendiente |
| US-606 | Colección de Postman al día | RNF-13 | US-503 | Una petición por caso, con respuesta real guardada | Pendiente |
| US-607 | Pruebas de RNF-01, RNF-02 y RNF-03 | RNF-01…03 | US-402 | Fallo forzado, dos clientes y casos monetarios | Pendiente |
| US-608 | `data-model.md` y contrato definitivo | RNF-09 | US-604 | Cada tabla y columna justificada; `api-contract.md` sin marcas falsas | Pendiente |
| US-609 | Humo end-to-end contra el entorno local | RNF-05 | US-402 | Cliente pide → personal confirma → listo → cobra, con `smoke-test.ps1` | Pendiente |
| US-610 | Migración `V3` (**contract**): retirar `addresses`, `ingredients`, `product_ingredients`, `orders.address_id`, `orders.delivery_fee`, `products.price` y los valores viejos de rol y estado | D2, D4, D13 | US-503, US-402 | `ddl-auto=validate` verde sin esas columnas; no queda `CLIENTE`, `COOK`, `RECEIVED` ni `IN_PREPARATION` en código ni en migraciones | Pendiente |

## Fase 8 — Frontend (v2.1)

| ID | Historia | Requisito | Depende de | Criterio de aceptación | Estado |
|---|---|---|---|---|---|
| US-701 | Base Angular 22 en `frontend/`: sesión JWT, registro, login, perfil, menú por categorías y detalle | RF-FE-01…07 | — (API v1 actual) | ADR-0012 y requirements v2.1; `npm run lint`, `npm test` (32 pruebas) y `npm run build` en verde; auth y catálogo funcionan con el proxy de desarrollo | Hecha |
| US-702 | Carrito y pedidos del cliente | RF-FE-02, RF-FE-05 | US-701 | `CartStore` con signals que no suma ni envía precios (límites 1–20 y 10 líneas), persistencia local, direcciones, crear, listar, detallar y cancelar; errores por `code`; pruebas de store, servicios, helpers y página de carrito en verde | Hecha |
| US-703 | Bandeja y cobro del personal | RF-FE-02, RF-FE-05 | US-702 | Bandeja filtrable por estado; confirmar, entregar y cancelar con confirmación en acciones destructivas; rutas protegidas para `EMPLOYEE`/`ADMIN`; pruebas de servicio, acciones y página en verde | Hecha |
| US-704 | Despliegue estático en S3 + CloudFront | RF-FE-01 | US-703 y autorización escrita de AWS (D14) | Sitio publicado con el build de producción y proxy de API al backend | Bloqueada |
| US-705 | Adaptar la capa API y pantallas al contrato v2.0 | RF-FE-08 | US-503, US-402 | Sin referencias a `/employee`, `addressId`, `RECEIVED` ni precio único; pruebas contra la API v2.0 en verde | Pendiente |

---

## Deuda técnica registrada

| Deuda | Origen | Se paga cuando |
|---|---|---|
| Idempotencia en `POST /orders` | Requisitos §9 | Haya reintentos reales de red o móvil |
| Notificaciones al cliente | Requisitos §9 | Exista frontend o canal de contacto |
| Rate limiting | Requisitos §9 | El servicio se exponga a Internet |
| Imágenes del menú (S3) | D12 | Haya autorización escrita de AWS |
| Caducidad de pedidos `PENDING` | RN-ES-09 | El negocio defina política de no-show |
| Cancelación desde `READY` | RN-ES-03 | El negocio defina qué hacer si el cliente no recoge |
| Redactar ADR-0002 (transacciones en aplicación) y ADR-0003 (dominio separado de JPA) | `AGENTS.md` los cita desde el inicio | Antes de la fase F1, para que las reglas que ya se aplican tengan su ADR |
| Reescribir `api-contract.md` y `data-model.dbml` | Describen el modelo V1 | Fases F3 y F7 |
| Pruebas end-to-end del frontend con Playwright | US-701 las deja fuera por alcance | En cuanto el contrato v2.0 (US-705) estabilice los flujos |
| Migrar el frontend de la API v1 a la v2.0 | El backend aún está en realineación | US-705, cuando F5 y F6 estén cerradas |
| Pantallas de administración del catálogo y alta de personal | No existen endpoints (US-104, US-204…206) ni requisito RF-FE específico todavía | Cuando F2–F3 estén cerradas: se aprueba el requisito en una versión nueva y se añade su historia |

---

## Historias retiradas de v1.0

| Historia v1.0 | Motivo |
|---|---|
| US-052 (imagen de producto con S3) | Fuera de alcance v2.0 (D12) |
| US-070, US-081, US-082 (AWS) | Sin autorización de AWS (D12 y requisitos §9) |
| US-030 «direcciones» | Sólo recogida: no hay direcciones en el MVP |
