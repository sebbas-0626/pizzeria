# Requisitos del sistema — Plataforma de pedidos de la pizzería

- **Versión:** 2.1
- **Estado:** ✅ **Aprobado** el 2026-12-22
- **Fecha:** 2026-12-22
- **Sustituye a:** [`requirements-v2.0.md`](requirements-v2.0.md) (histórico, congelado el 2026-12-22) y, a través de él, a [`requirements-v1.0.md`](requirements-v1.0.md)
- **Ámbito:** plataforma web de una pizzería con una única sede: menú de **pizzas y bebidas**, pedidos para
  **recogida en el local** y **pago en efectivo** al entregar. Backend Spring Boot + frontend Angular en el
  mismo monorepo
- **Fuente de verdad nº 1** (ver [`AGENTS.md`](../../AGENTS.md) §1)

> **Regla anti-contradicción.** Este documento manda sobre ADR, arquitectura, contrato y código. Si algo
> deja de ser cierto, se corrige aquí y se propaga en la misma historia. `requirements-v2.0.md` no se
> edita: se conserva como histórico de lo aprobado el 2026-12-14.

---

## 1. Objetivo del sistema

Permitir que un cliente entre en la plataforma de la pizzería, consulte el menú de **pizzas y bebidas**,
arme un pedido para **recoger en el local** y lo envíe; y que el personal de la pizzería reciba ese pedido,
lo acepte, lo marque como listo, lo entregue y **registre el cobro en efectivo** en el mismo acto.

El sistema garantiza tres cosas que no se negocian:

1. **Los importes los calcula siempre el servidor.** El cliente elige qué y cuánto, nunca cuánto cuesta.
2. **Cada pedido guarda una foto histórica** de lo que se vendió, a qué precio y con qué nombre.
3. **El cobro y la entrega son atómicos**: no puede existir un pedido entregado sin cobro ni un cobro
   sin pedido entregado.

La interfaz web (Angular, en `frontend/`) consume la API `/api/v1` y forma parte de la plataforma desde
la v2.1. **No implementa reglas de negocio propias**: no calcula importes ni decide transiciones de estado.

---

## 2. Glosario

| Término | Significado |
|---|---|
| **Categoría** | Agrupación del menú: `Pizzas`, `Bebidas`, `Adicionales`… |
| **Producto** | Artículo vendible del menú: una pizza, una bebida o un adicional. No tiene precio propio |
| **Presentación** (`variant`) | Forma concreta de vender un producto: `Mediana`, `Familiar`, `500 ml`, `1.5 L`, `Única`. Tiene precio y disponibilidad propios |
| **Menú** | Conjunto de categorías y productos activos con al menos una presentación disponible |
| **Pedido** | Conjunto de líneas de un cliente, para recoger en el local |
| **Línea de pedido** | Una presentación con una cantidad. Guarda la foto histórica de sus datos comerciales |
| **Foto histórica** | Copia en el momento del pedido: nombre del producto, presentación, precio unitario, cantidad e importe |
| **Recogida** (`PICKUP`) | Única modalidad de entrega en esta versión |
| **Estado terminal** | Estado del que un pedido no puede salir: `DELIVERED` y `CANCELLED` |
| **Cobro** | Registro del efectivo recibido al entregar el pedido |

---

## 3. Actores y permisos

| Actor | Autenticación | Puede |
|---|---|---|
| **Visitante** | Sin token | Consultar el menú público |
| **Cliente** (`CUSTOMER`) | Token JWT | Todo lo del visitante, crear pedidos, ver y cancelar los suyos |
| **Personal** (`EMPLOYEE`) | Token JWT | Ver todos los pedidos, aceptarlos, marcarlos listos, entregarlos y cobrarlos, cancelarlos con motivo |
| **Administrador** (`ADMIN`) | Token JWT | Todo lo del personal, más gestionar el menú y dar de alta al personal |

- Cada usuario tiene **exactamente un rol** del conjunto `{CUSTOMER, EMPLOYEE, ADMIN}`.
- **No existe registro público de `EMPLOYEE` ni de `ADMIN`.** El endpoint público de registro fuerza
  `CUSTOMER` e ignora cualquier rol recibido.
- El rol `EMPLOYEE` se crea desde `POST /admin/staff` (sólo `ADMIN`).
- El primer `ADMIN` se crea por **bootstrap** al arrancar, leyendo email y contraseña de variables de
  entorno, y sólo si la tabla no contiene ningún administrador.

---

## 4. Requisitos funcionales

### 4.1 Identidad — RF-ID

| ID | Requisito | Historia |
|---|---|---|
| **RF-ID-01** | El visitante puede registrarse con email, nombre, apellido y contraseña (mínimo 10 caracteres) | US-101 |
| **RF-ID-02** | El email es único **sin distinguir mayúsculas ni minúsculas** | US-101 |
| **RF-ID-03** | La contraseña se almacena con hash y sal (BCrypt); nunca en claro ni de forma reversible | US-101 |
| **RF-ID-04** | El registro fuerza `CUSTOMER` e ignora cualquier rol enviado; un `role` en el cuerpo produce `400` | US-101 |
| **RF-ID-05** | El registro responde `201` con el cliente creado y **sin token** | US-101 |
| **RF-ID-06** | El cliente puede autenticarse con email y contraseña y recibir un token de acceso | US-102 |
| **RF-ID-07** | El token es un **JWT firmado con RS256**, caduca a los 15 minutos y no hay token de renovación | US-102 |
| **RF-ID-08** | El token identifica al usuario (`sub`) y lleva sus roles | US-102 |
| **RF-ID-09** | Credenciales incorrectas devuelven un error genérico que no revela si el email existe | US-102 |
| **RF-ID-10** | El cliente autenticado puede consultar su perfil; la respuesta nunca incluye el hash | US-103 |
| **RF-ID-11** | El cliente autenticado puede cerrar sesión y el token deja de ser válido hasta su expiración | US-103 |
| **RF-ID-12** | Un `ADMIN` puede dar de alta a un `EMPLOYEE`; no existe alta pública de personal | US-104 |
| **RF-ID-13** | Si no existe ningún `ADMIN`, el sistema crea uno al arrancar desde variables de entorno | US-104 |

### 4.2 Catálogo — RF-CA

| ID | Requisito | Historia |
|---|---|---|
| **RF-CA-01** | El visitante puede listar las categorías activas del menú | US-201 |
| **RF-CA-02** | El visitante puede listar los productos activos, **paginado** y filtrable por categoría | US-202 |
| **RF-CA-03** | El visitante puede consultar el detalle de un producto con sus presentaciones disponibles | US-203 |
| **RF-CA-04** | Un producto sin ninguna presentación disponible **no aparece** en el menú público | US-202 |
| **RF-CA-05** | El `ADMIN` puede crear y editar categorías | US-204 |
| **RF-CA-06** | El `ADMIN` puede crear y editar productos (categoría, nombre, descripción) | US-205 |
| **RF-CA-07** | El `ADMIN` puede añadir una presentación con nombre de tamaño, precio y disponibilidad | US-206 |
| **RF-CA-08** | El `ADMIN` puede cambiar precio, nombre de tamaño y disponibilidad de una presentación | US-206 |
| **RF-CA-09** | El catálogo **no admite borrado físico**: sólo desactivación lógica de categoría, producto o presentación | US-207 |
| **RF-CA-10** | El precio de una presentación es siempre mayor que cero | US-206 |

### 4.3 Pedidos — RF-PE

| ID | Requisito | Historia |
|---|---|---|
| **RF-PE-01** | El cliente puede crear un pedido indicando presentación y cantidad de cada línea | US-301 |
| **RF-PE-02** | El pedido nace en `PENDING`, con pago `CASH` y estado de pago `UNPAID` | US-301 |
| **RF-PE-03** | Cada línea admite entre 1 y 20 unidades; el pedido admite entre 1 y 10 líneas distintas | US-301 |
| **RF-PE-04** | Dos líneas de la misma presentación en el mismo pedido se fusionan sumando cantidades | US-301 |
| **RF-PE-05** | El cliente puede listar sus pedidos, **paginados** y ordenados por fecha descendente | US-302 |
| **RF-PE-06** | El cliente puede consultar el detalle de un pedido propio, con su historial de estados | US-303 |
| **RF-PE-07** | El cliente puede cancelar un pedido propio mientras esté en `PENDING` | US-304 |
| **RF-PE-08** | El personal puede listar todos los pedidos, **paginados** y filtrables por estado | US-501 |
| **RF-PE-09** | El personal puede confirmar un pedido en `PENDING` | US-502 |
| **RF-PE-10** | El personal puede marcar como listo un pedido en `CONFIRMED` | US-502 |
| **RF-PE-11** | El personal puede entregar un pedido en `READY` registrando el cobro | US-401 |
| **RF-PE-12** | El personal puede cancelar un pedido en `PENDING` o `CONFIRMED`; desde `CONFIRMED` el motivo es obligatorio | US-503 |
| **RF-PE-13** | Cada cambio de estado queda registrado con estado origen, destino, actor, fecha y motivo | US-305 |

### 4.4 Cobro — RF-PA

| ID | Requisito | Historia |
|---|---|---|
| **RF-PA-01** | El único método de pago es `CASH` | US-301 |
| **RF-PA-02** | El estado de pago sólo admite `UNPAID` y `PAID` | US-401 |
| **RF-PA-03** | Crear o confirmar un pedido **no** implica que esté pagado | US-401 |
| **RF-PA-04** | El cobro registra importe, fecha y el usuario autenticado que lo recibió | US-401 |
| **RF-PA-05** | El importe recibido debe coincidir exactamente con el total; si no, `422` | US-402 |
| **RF-PA-06** | El cobro y el paso a `DELIVERED` se confirman en la **misma transacción** | US-401 |
| **RF-PA-07** | Un pedido no admite más de un cobro; la base lo garantiza con `UNIQUE (order_id)` | US-402 |
| **RF-PA-08** | Un segundo cobro o una entrega concurrente produce `409` | US-402 |

### 4.5 Personal — RF-EM

| ID | Requisito | Historia |
|---|---|---|
| **RF-EM-01** | El personal autenticado accede a la bandeja de pedidos filtrada por estado | US-501 |
| **RF-EM-02** | El personal puede cancelar con motivo; el motivo se guarda en el historial | US-503 |
| **RF-EM-03** | El actor de cada transición sale siempre del token, nunca del cuerpo de la petición | US-502 |

### 4.6 Frontend — RF-FE (v2.1)

| ID | Requisito | Historia |
|---|---|---|
| **RF-FE-01** | La plataforma web es una SPA Angular en `frontend/`, dentro del monorepo, que consume la API `/api/v1` | US-701 |
| **RF-FE-02** | El frontend no calcula precios, totales ni transiciones de estado: muestra lo que devuelve el servidor y envía sólo la intención | US-701…US-703 |
| **RF-FE-03** | La sesión usa el JWT Bearer del backend; el cierre de sesión revoca el token en el servidor y limpia la sesión local | US-701 |
| **RF-FE-04** | Los errores se interpretan por `code` (`application/problem+json`), nunca comparando `detail` | US-701…US-703 |
| **RF-FE-05** | Pantallas del cliente: registro, login, perfil, menú por categorías, detalle, carrito, crear pedido, mis pedidos y cancelar. Pantallas del personal: bandeja por estado, confirmar, listo, cobrar y cancelar con motivo | US-701…US-703 |
| **RF-FE-06** | Interfaz responsive y accesible (HTML semántico, foco visible, etiquetas); importes en COP sin decimales | US-701 |
| **RF-FE-07** | Calidad del frontend: TypeScript estricto, ESLint y Prettier sin errores, pruebas unitarias con Vitest y build de producción en verde | US-701 |
| **RF-FE-08** | El contrato se consume en una única capa de servicios por feature para absorber el paso de la API v1 actual a la v2.0 sin reescribir las pantallas | US-705 |

---

## 5. Reglas de negocio

### 5.1 Importes y precios — RN-IM

| ID | Regla |
|---|---|
| **RN-IM-01** | El servidor calcula todos los importes. El cliente nunca envía ni decide precio unitario ni total |
| **RN-IM-02** | Cualquier campo no declarado por el contrato produce `400`. En particular `price`, `unitPrice` y `total` **se rechazan**, no se ignoran |
| **RN-IM-03** | El total del pedido es la suma exacta de los importes de sus líneas, sin costo de envío |
| **RN-IM-04** | Los importes usan `BigDecimal`, nunca `double` ni `float` |
| **RN-IM-05** | La moneda es el **peso colombiano (COP)**: escala **0** y `NUMERIC(12,0)` en PostgreSQL |
| **RN-IM-06** | El redondeo es `RoundingMode.UNNECESSARY`: una operación fraccionaria es un error de programación y se rechaza |
| **RN-IM-07** | El precio de una presentación es siempre mayor que cero |

### 5.2 Foto histórica — RN-FH

| ID | Regla |
|---|---|
| **RN-FH-01** | Cada línea guarda el nombre del producto, la presentación y el precio unitario del momento del pedido |
| **RN-FH-02** | Cambiar el precio, renombrar o desactivar una presentación **no** altera pedidos ya creados |
| **RN-FH-03** | El histórico de pedidos es inmutable: no existe operación para modificarlo ni eliminarlo |
| **RN-FH-04** | Dos líneas con la misma presentación en un mismo pedido se fusionan en una con la cantidad sumada |

### 5.3 Estados del pedido — RN-ES

| ID | Regla |
|---|---|
| **RN-ES-01** | Los estados son `PENDING`, `CONFIRMED`, `READY`, `DELIVERED` y `CANCELLED` |
| **RN-ES-02** | `DELIVERED` y `CANCELLED` son terminales |
| **RN-ES-03** | Transiciones permitidas: `PENDING → CONFIRMED`, `CONFIRMED → READY`, `READY → DELIVERED`, `PENDING → CANCELLED`, `CONFIRMED → CANCELLED` |
| **RN-ES-04** | Cualquier otra transición se rechaza con `409` |
| **RN-ES-05** | La máquina de estados vive en el dominio, no en el controlador |
| **RN-ES-06** | Cada transición se registra en el historial con origen, destino, actor, fecha y motivo |
| **RN-ES-07** | Confirmar un pedido **no** cambia su estado de pago |
| **RN-ES-08** | La única vía a `DELIVERED` es la entrega con cobro (`complete`) |
| **RN-ES-09** | Los pedidos no caducan automáticamente en esta versión |

### 5.4 Cancelación — RN-CA

| ID | Regla |
|---|---|
| **RN-CA-01** | El cliente sólo cancela pedidos propios |
| **RN-CA-02** | El cliente sólo cancela en `PENDING` |
| **RN-CA-03** | El personal cancela en `PENDING` y `CONFIRMED` |
| **RN-CA-04** | El cliente no puede cancelar un pedido ajeno, uno `CONFIRMED` ni uno terminal |
| **RN-CA-05** | Cancelar desde `CONFIRMED` exige motivo no vacío (`422` si falta) |
| **RN-CA-06** | Una segunda cancelación produce `409` |

### 5.5 Entrega y cobro — RN-PG

| ID | Regla |
|---|---|
| **RN-PG-01** | Sólo se entrega desde `READY` |
| **RN-PG-02** | El importe registrado es exactamente el total del pedido |
| **RN-PG-03** | Si el importe difiere, la operación se rechaza con `422` sin efectos |
| **RN-PG-04** | El cobro, el paso a `PAID` y el paso a `DELIVERED` ocurren en una única transacción |
| **RN-PG-05** | Si falla, no puede quedar el pedido `DELIVERED` sin cobro |
| **RN-PG-06** | Si falla, no puede quedar un cobro sin el pedido en `DELIVERED` |
| **RN-PG-07** | `UNIQUE (order_id)` en `cash_payments` impide el doble cobro |
| **RN-PG-08** | Un intento repetido o concurrente produce `409` |

### 5.6 Disponibilidad — RN-DS

| ID | Regla |
|---|---|
| **RN-DS-01** | No se puede pedir una presentación desactivada o no disponible |
| **RN-DS-02** | Un producto sin presentaciones disponibles no aparece en el menú público |
| **RN-DS-03** | Desactivar una presentación no bloquea pedidos ya creados: manda la foto histórica |
| **RN-DS-04** | El pedido sólo puede referenciar presentaciones existentes |

### 5.7 Seguridad — RN-SE

| ID | Regla |
|---|---|
| **RN-SE-01** | Cada usuario tiene exactamente un rol: `CUSTOMER`, `EMPLOYEE` o `ADMIN` |
| **RN-SE-02** | Los endpoints de personal exigen `EMPLOYEE` o `ADMIN`; los de administración, `ADMIN` |
| **RN-SE-03** | No existe forma pública de obtener `EMPLOYEE` ni `ADMIN` |
| **RN-SE-04** | La propiedad de un pedido se verifica en el servidor, filtrando por `user_id` en la consulta |
| **RN-SE-05** | El acceso a un pedido ajeno responde `404`, nunca `403` |
| **RN-SE-06** | No se registran contraseñas, tokens, cabeceras ni trazas de pila |
| **RN-SE-07** | El token se firma con `RS256`, caduca a los 15 minutos y no hay renovación |
| **RN-SE-08** | Los tokens revocados se conservan hasta su expiración y se purgan después |
| **RN-SE-09** | Ningún secreto se versiona; la clave privada se inyecta por entorno |
| **RN-SE-10** | El registro público no admite roles ni identificadores de propietario en el cuerpo |

### 5.8 Catálogo — RN-CT

| ID | Regla |
|---|---|
| **RN-CT-01** | `UNIQUE (product_id, size)` por producto: no hay dos presentaciones con el mismo nombre |
| **RN-CT-02** | Una categoría no se desactiva si tiene productos activos, o bien se desactivan en cascada (decisión: **rechazo con `409`**) |
| **RN-CT-03** | El nombre de la categoría es único sin distinguir mayúsculas |
| **RN-CT-04** | Los productos y categorías desactivados no aparecen en el menú público |

---

## 6. Requisitos no funcionales

| ID | Requisito | Verificación |
|---|---|---|
| **RNF-01** | Atomicidad del cobro y la entrega | IT que fuerza un fallo y comprueba que no queda `DELIVERED` sin cobro |
| **RNF-02** | Aislamiento por propietario | IT con dos clientes reales: uno no puede leer ni cancelar el pedido del otro |
| **RNF-03** | Precisión monetaria exacta | Pruebas con `0`, `12.505`, `3 × 0.335` y un fraccionario que debe rechazarse |
| **RNF-04** | Esquema reproducible desde cero | Flyway sobre base vacía |
| **RNF-05** | Arranque local sin AWS | Perfil por defecto sin dependencias de nube |
| **RNF-06** | Errores estables y sin fugas | `application/problem+json` con `code`, `timestamp` y `traceId` |
| **RNF-07** | Dominio y casos de uso sin Spring | Pruebas sin contexto |
| **RNF-08** | Capas verificadas en build | ArchUnit |
| **RNF-09** | Contrato vivo | `openapi.json` versionado y verificado |
| **RNF-10** | Un solo comando | `./mvnw verify` |
| **RNF-11** | Trazas correlacionables | `TraceIdFilter` propagado y devuelto |
| **RNF-12** | Nada simulado | Sin `TODO`, `@Disabled` ni stubs |
| **RNF-13** | Cada endpoint nuevo tiene su petición en Postman | `ColeccionPostmanTest` |
| **RNF-14** | Paginación coherente | `page` 0-based, `size` por defecto 20, máximo 100 |

---

## 7. Modelo de datos

| Tabla | Propósito | Restricciones clave |
|---|---|---|
| `users` | Clientes y personal | Email único case-insensitive; `role ∈ {CUSTOMER, EMPLOYEE, ADMIN}` |
| `revoked_tokens` | Cierre de sesión | `jti` único; purga al expirar |
| `categories` | Agrupaciones del menú | Nombre único case-insensitive; baja lógica |
| `products` | Artículos vendibles | FK a categoría; baja lógica |
| `product_variants` | Presentaciones | `UNIQUE (product_id, size)`, `price > 0` |
| `orders` | Cabecera | `status`, `payment_status`, `version` optimista |
| `order_items` | Líneas con foto histórica | `product_name`, `size`, `unit_price`, `quantity`, `subtotal` |
| `cash_payments` | Cobro | `UNIQUE (order_id)`, `amount > 0` |
| `order_status_history` | Auditoría | Origen, destino, actor, motivo, fecha |

Detalle completo, con justificación columna a columna, en
`docs/architecture/data-model.md` (se escribe en US-608).

---

## 8. Contrato de API (resumen)

Prefijo `/api/v1`. Errores en `application/problem+json` (RFC 9457).

| Método | Ruta | Acceso | Historia |
|---|---|---|---|
| `POST` | `/auth/register` | Público | US-101 |
| `POST` | `/auth/login` | Público | US-102 |
| `POST` | `/auth/logout` | Autenticado | US-103 |
| `GET` | `/customers/me` | Autenticado | US-103 |
| `GET` | `/categories` | Público | US-201 |
| `GET` | `/products` | Público | US-202 |
| `GET` | `/products/{productId}` | Público | US-203 |
| `POST` | `/orders` | `CUSTOMER` | US-301 |
| `GET` | `/orders` | `CUSTOMER` | US-302 |
| `GET` | `/orders/{orderId}` | `CUSTOMER` (propio) | US-303 |
| `POST` | `/orders/{orderId}/cancel` | `CUSTOMER` (propio) | US-304 |
| `GET` | `/staff/orders` | `EMPLOYEE`, `ADMIN` | US-501 |
| `POST` | `/staff/orders/{orderId}/confirm` | `EMPLOYEE`, `ADMIN` | US-502 |
| `POST` | `/staff/orders/{orderId}/ready` | `EMPLOYEE`, `ADMIN` | US-502 |
| `POST` | `/staff/orders/{orderId}/complete` | `EMPLOYEE`, `ADMIN` | US-401 |
| `POST` | `/staff/orders/{orderId}/cancel` | `EMPLOYEE`, `ADMIN` | US-503 |
| `POST` | `/admin/categories` | `ADMIN` | US-204 |
| `PATCH` | `/admin/categories/{categoryId}` | `ADMIN` | US-204 |
| `POST` | `/admin/products` | `ADMIN` | US-205 |
| `PATCH` | `/admin/products/{productId}` | `ADMIN` | US-205 |
| `POST` | `/admin/products/{productId}/variants` | `ADMIN` | US-206 |
| `PATCH` | `/admin/variants/{variantId}` | `ADMIN` | US-206 |
| `POST` | `/admin/staff` | `ADMIN` | US-104 |

> `/staff` y no `/employee`: nombra la función del puesto, no el cargo, y no obliga a renombrar si mañana
> hay cajero y cocinero.

---

## 9. Fuera de alcance

| Tema | Decisión |
|---|---|
| Entrega a domicilio y direcciones | Sólo recogida. No hay `addresses` ni costo de envío |
| Despliegue del frontend en AWS (S3 + CloudFront) | Fuera de la v2.1: se sirve en local con el proxy de desarrollo. Requiere autorización de AWS (D14) |
| Pasarelas de pago | Sólo efectivo |
| Imágenes del menú (S3/Floci) | Fuera de la v2.0: `image_url` queda en `null`. Requiere autorización de AWS |
| Pantalla de cocina | Fuera del MVP |
| Varias sedes | Una sola |
| Microservicios | Monolito modular |
| Rate limiting | Se resuelve en el borde; deuda registrada |
| Idempotencia en la creación de pedidos | Deuda registrada |
| Notificaciones al cliente | Deuda registrada |
| Combos, cupones, inventario/stock | No en esta versión |
| Facturación electrónica | No en esta versión |
| Refresh token | No en esta versión |

---

## 10. Trazabilidad requisito → historia → endpoint

| Módulo | Requisitos | Historias | Endpoints |
|---|---|---|---|
| Identidad | RF-ID-01…13, RN-SE-01…10 | US-101…US-104 | `/auth/*`, `/customers/me`, `/admin/staff` |
| Catálogo | RF-CA-01…10, RN-CT-* | US-201…US-207 | `/categories`, `/products`, `/admin/*` |
| Pedidos | RF-PE-01…13, RN-ES-*, RN-CA-* | US-301…US-305 | `/orders`, `/staff/orders` |
| Cobro | RF-PA-01…08, RN-PG-* | US-401, US-402 | `/staff/orders/{id}/complete` |
| Personal | RF-EM-01…03 | US-501…US-503 | `/staff/orders` |
| Frontend | RF-FE-01…08 | US-701…US-705 | Consume `/api/v1` (cliente) |
| Transversales | RNF-01…14 | US-601…US-605 | — |

Regla: **ninguna historia sin requisito**. Si una historia no puede rastrearse a una fila de esta tabla,
es trabajo no autorizado.

---

## 11. Decisiones registradas

| ID | Decisión | Valor |
|---|---|---|
| **D1** | Escala del dinero | COP escala **0**, `NUMERIC(12,0)`, `UNNECESSARY` |
| **D2** | Modalidad | Sólo recogida (`PICKUP`) |
| **D3** | Cobro | Sólo efectivo al entregar |
| **D4** | Catálogo | Categoría → producto → presentación con precio propio |
| **D5** | Bebidas | Son productos con presentaciones (`500 ml`, `1.5 L`, `Única`) |
| **D6** | Estados | `PENDING`, `CONFIRMED`, `READY`, `DELIVERED`, `CANCELLED` |
| **D7** | Roles | `CUSTOMER`, `EMPLOYEE`, `ADMIN`; alta interna + bootstrap |
| **D8** | Pedido ajeno | `404`, nunca `403` |
| **D9** | Campos desconocidos | `400` (se rechazan `price`, `unitPrice`, `total`) |
| **D10** | Paginación | `page` 0-based, `size` 20, máximo 100 |
| **D11** | Revocación | Tabla `revoked_tokens` hasta la expiración |
| **D12** | Imágenes | Fuera de la v2.0 |
| **D16** | Frontend | Angular 22 en `frontend/` del monorepo, Angular Material, sin librería de estado, pruebas con Vitest (ADR-0012). Despliegue S3 + CloudFront fuera de la v2.1 |

---

## 12. Registro de cambios respecto a v1.0

| Cambio | Motivo |
|---|---|
| Se añaden **bebidas** y se generaliza *pizza* → *producto* + *presentación* | El negocio vende pizzas y bebidas |
| Se añade el rol `EMPLOYEE` | El personal no es administrador del sistema |
| Se añade el estado `READY` | La pizzería necesita marcar el pedido como listo antes de entregarlo |
| Se prohíben direcciones y costo de envío | Sólo recogida; el código las había añadido sin requisito |
| Campos desconocidos: `400` en lugar de ignorar | Rechazar es explícito y verificable; ignorar ocultaba `role` y precios |
| Se retira `US-052` (imágenes) | Requiere AWS y no es necesario para vender |
| Se añade `revoked_tokens` | El logout debe sobrevivir a un reinicio |
| Se aclara el bootstrap del primer `ADMIN` | Sin él, los endpoints de personal son inalcanzables |
| Email único case-insensitive en base de datos | Java no basta ante escrituras concurrentes |

### 12.1 Cambios de v2.1 respecto a v2.0

| Cambio | Motivo |
|---|---|
| El frontend pasa de «fuera de alcance» a estar **en alcance** (`frontend/`, Angular 22) | El responsable aprueba construir la plataforma web para reforzar Angular (D16) |
| Se añaden los requisitos `RF-FE-01…08` | El frontend necesita criterios verificables propios sin inventar reglas de negocio |
| El despliegue del frontend en AWS sigue **fuera de alcance** | Sin autorización escrita de AWS (D14) |
| El backend, el esquema y la API no cambian | La v2.1 no altera ninguna regla de negocio de la v2.0 |

---

## 13. Aprobación

| | |
|---|---|
| Versión | 2.1 |
| Estado | ✅ **Aprobado** |
| Decisiones abiertas | **0** — D1…D16 cerradas con el responsable el 2026-12-22 |
| Responsable | Responsable del proyecto |
| Fecha de aprobación | **2026-12-22** |

**Al aprobar este documento:** se marca como ✅ Aprobado, se anota la fecha y `requirements-v2.0.md`
queda como histórico. Cualquier cambio posterior genera `requirements-v2.2.md`.
