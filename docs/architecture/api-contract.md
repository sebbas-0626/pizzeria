# Contrato de la API

> ⚠️ **Desactualizado respecto a [`requirements-v2.0.md`](../requirements/requirements-v2.0.md).**
> Describe el contrato anterior (products con precio único, estados `RECEIVED…`, `/employee`). Se
> reescribe en la fase F7 (US-608) junto con `openapi.json`. Hasta entonces, **manda la v2.0**: estados
> `PENDING → CONFIRMED → READY → DELIVERED`, presentaciones con precio propio y rutas `/staff`.
>
> Contrato de la API de la pizzería. **Fuente de verdad: [`requirements-v2.0.md`](../requirements/requirements-v2.0.md).**
> Especificación legible por máquina (la que Spring genera del código):
> <http://localhost:8080/v3/api-docs> en local. Su copia versionada, contrastada automáticamente con
> este documento, llega en **US-045**.
>
> Qué es cada cosa: **Swagger** es la documentación viva y ejecutable. Este documento es el contrato
> con las reglas que no se deducen del código: qué es un 404, por qué un 409, qué está fuera de
> alcance. No duplica la lista de endpoints; para eso está el OpenAPI.
>
> Última actualización: **2026-11-19**. El catálogo es de **productos** (categoría y precio único por
> producto); la pizzería es el negocio, no el modelo de datos.

---

## 1. Convenciones globales

| Regla | Valor |
|---|---|
| Base | `/api/v1` |
| Formato de petición y respuesta | `application/json`, salvo `multipart/form-data` en las subidas de imagen |
| Formato de error | `application/problem+json` (RFC 9457) |
| Moneda | **COP** (peso colombiano). Importes con **2 decimales** |
| Fechas | ISO-8601 con zona, siempre en UTC: `2026-10-11T18:30:50Z` |
| Identificadores | Enteros (BIGINT) en todas las tablas. Los genera la aplicación en el servidor |
| Correlación | Toda respuesta lleva `X-Trace-Id`. Enviarlo de vuelta es opcional pero útil |

### 1.1 Los importes se calculan en el servidor

**El cliente nunca envía ni decide un precio.** Si una petición incluye `price`, `unitPrice` o `total`,
**se ignoran** y se aplican los del catálogo (RN-IM-01, RN-IM-02).

Es la regla que más repetir aparece en el backlog, y la razón es concreta: si el cliente pudiera
mandar el total, podría mandar `1`. El servidor calcula; el cliente sólo dice **qué** pide y **cuánto**.

---

## 2. Autenticación

| Aspecto | Regla |
|---|---|
| Mecanismo | **Bearer** (JWT), cabecera `Authorization: Bearer <token>` |
| Firma | **HS256**, con el secreto configurado en `jwt.secret` |
| Caducidad | **15 minutos**. No hay token de renovación: al caducar, hay que iniciar sesión otra vez |
| Claims | `sub` (id numérico del cliente), `email`, `roles`, `jti`, `iat`, `exp` |
| Roles | `CLIENTE`, `EMPLOYEE` o `ADMIN`. El primero es el único al que llega el registro público; los otros dos los crea el responsable por dentro |
| Obtener `ADMIN` | **Imposible por vía pública.** El registro siempre fuerza `CLIENTE` (RN-SE-03) |

Se documenta en el contrato con el esquema `bearerAuth`, declarado en
[`OpenApiConfig`](../../backend/src/main/java/com/pizzeria/infrastructure/config/OpenApiConfig.java).

**El esquema se declara, pero no se aplica a todas las operaciones.** Los endpoints públicos no llevan
autenticación; cada endpoint protegido declara el suyo. Aplicarlo globalmente marcaría como privados
endpoints que no lo son.

---

## 3. Errores

Todo error sale como `application/problem+json` con esta forma:

```json
{
  "type": "https://pizzeria.local/errors/ORDERS_EMPTY",
  "title": "Unprocessable Entity",
  "status": 422,
  "detail": "El pedido no puede estar vacío",
  "instance": "/api/v1/orders",
  "code": "ORDERS_EMPTY",
  "timestamp": "2026-10-11T18:30:50.102439Z",
  "traceId": "b7c432a7-b5c8-40ce-8c12-0cab6d03d91d"
}
```

Un error de validación **añade** la lista de campos:

```json
{
  "code": "REQUEST_VALIDATION_FAILED",
  "status": 400,
  "errors": [
    { "campo": "items[0].quantity", "mensaje": "debe ser menor o igual que 20" }
  ]
}
```

### 3.1 Cómo se consume un error

**Compara el `code`, nunca el `detail`.** El `detail` está en español y puede cambiar; el `code` es
contrato y no cambia nunca.

### 3.2 Catálogo de códigos

| Código | HTTP | Cuándo |
|---|---|---|
| `REQUEST_VALIDATION_FAILED` | 400 | El cuerpo o un parámetro no supera la validación. Incluye `errors` |
| `MALFORMED_REQUEST` | 400 | El JSON no se puede deserializar, un parámetro no tiene el tipo esperado, o el cuerpo trae un campo que la API no declara |
| `IDENTITY_INVALID_CREDENTIALS` | 401 | Email o contraseña incorrectos |
| `RESOURCE_NOT_FOUND` | 404 | La ruta no existe en la API |
| `ORDERS_NOT_FOUND` | 404 | El pedido no existe **o es de otro cliente** |
| `CATALOG_PRODUCT_NOT_FOUND` | 404 | El producto no existe o no está disponible |
| `IDENTITY_CUSTOMER_NOT_FOUND` | 404 | El cliente no existe |
| `IDENTITY_ADDRESS_NOT_FOUND` | 404 | La dirección indicada en un pedido no existe **o es de otro cliente** |
| `IDENTITY_EMAIL_ALREADY_REGISTERED` | 409 | El email ya está registrado |
| `ORDERS_INVALID_TRANSITION` | 409 | La transición de estado no está permitida desde el estado actual |
| `PAYMENTS_ALREADY_REGISTERED` | 409 | El pedido ya tiene un cobro |
| `ORDERS_EMPTY` | 422 | Se intentó crear un pedido sin líneas |
| `CATALOG_PRODUCT_NOT_AVAILABLE` | 422 | El producto está dado de baja o agotado |
| `PAYMENTS_AMOUNT_MISMATCH` | 422 | El importe recibido no coincide con el total |
| `INTERNAL_ERROR` | 500 | Fallo no previsto. El mensaje es **siempre** genérico |

El catálogo vive en
[`ErrorCode`](../../backend/src/main/java/com/pizzeria/domain/exception/ErrorCode.java); es la única
fuente y cada código se mapea a un estado en
[`GlobalExceptionHandler`](../../backend/src/main/java/com/pizzeria/shared/exception/GlobalExceptionHandler.java).

### 3.3 Por qué 404 y no 403

Un cliente que pide el pedido de **otro** recibe **404**, no 403 (RN-SE-06).

403 confirmaría que ese pedido existe: bastaría con probarlo con identificadores ajenos para enumerar
pedidos reales. El 404 no revela nada. La propiedad del recurso se verifica **en la consulta**
(`findByIdAndCustomerId`), nunca comparando después.

---

## 4. Endpoints

| Método | Ruta | Acceso | Historia | Estado |
|---|---|---|---|---|
| `GET` | `/api/v1/products` | Público | US-010 | ✅ **Hecho** |
| `GET` | `/api/v1/products/{productId}` | Público | US-010 | ✅ **Hecho** |
| `GET` | `/api/v1/categories` | Público | US-010 | ✅ **Hecho** |
| `POST` | `/api/v1/admin/products` | `ADMIN` | US-011 | Pendiente |
| `PATCH` | `/api/v1/admin/products/{productId}` | `ADMIN` | US-011 | Pendiente |
| `POST` | `/api/v1/auth/register` | Público | US-020 | ✅ **Hecho** |
| `POST` | `/api/v1/auth/login` | Público | US-021 | ✅ **Hecho** |
| `POST` | `/api/v1/auth/logout` | Público | US-022 | ✅ **Hecho** |
| `GET` | `/api/v1/customers/me` | Autenticado | US-023 | ✅ **Hecho** |
| `POST` | `/api/v1/addresses` | Autenticado | US-030 | ✅ **Hecho** |
| `GET` | `/api/v1/addresses` | Autenticado | US-030 | ✅ **Hecho** |
| `POST` | `/api/v1/orders` | Autenticado | US-030 | ✅ **Hecho** |
| `GET` | `/api/v1/orders` | Autenticado | US-031 | ✅ **Hecho** |
| `GET` | `/api/v1/orders/{orderId}` | Autenticado | US-032 | ✅ **Hecho** |
| `POST` | `/api/v1/orders/{orderId}/cancel` | Autenticado | US-033 | ✅ **Hecho** |
| `GET` | `/api/v1/employee/orders` | `ADMIN`, `EMPLOYEE` | US-034 | ✅ **Hecho** |
| `POST` | `/api/v1/employee/orders/{id}/confirm` | `ADMIN`, `EMPLOYEE` | US-035 | ✅ **Hecho** |
| `POST` | `/api/v1/employee/orders/{id}/cancel` | `ADMIN`, `EMPLOYEE` | US-036 | ✅ **Hecho** |
| `POST` | `/api/v1/employee/orders/{id}/complete-pickup` | `ADMIN`, `EMPLOYEE` | US-037 | ✅ **Hecho** |
| `POST` | `/api/v1/admin/products/{id}/image` | `ADMIN` | US-052 | Pendiente |

---

## 4.0 Qué entra por dónde

| Prefijo | Quién entra | Qué hay dentro |
|---|---|---|
| `/api/v1/products/**` | **Público**, sin token | Leer el catálogo |
| `/api/v1/categories/**` | **Público**, sin token | Leer las categorías activas del catálogo |
| `/api/v1/admin/**` | `ADMIN` | **El catálogo**: crear y editar productos, precios, disponibilidad e imágenes (US-011, US-013, US-052) |
| `/api/v1/employee/**` | `ADMIN` o `EMPLOYEE` | **Los pedidos del mostrador**: listar todos, confirmar, cancelar y registrar la recogida con el cobro (US-034…US-037) |
| `/api/v1/auth/**` | Público | Registrarse, hacer login y cerrar sesión |
| `/api/v1/addresses/**` | Autenticado | Las direcciones **del propio cliente** |
| `/api/v1/orders/**` | Autenticado | Los pedidos **del propio cliente** |

La separación no es cosmetics: **`/admin/**` es lo que cuesta dinero y `/employee/**` es lo que se hace
todos los días**. Por eso un `EMPLOYEE` no entra en `/admin/**` aunque sus rutas sean de pedidos
(requisitos v1.1 §2.1), y un `ADMIN` entra en `/employee/**` porque puede hacerlo todo.

---

## 4.1 El catálogo público

Las rutas de lectura son **públicas**: no llevan token y no se les pide uno. Lo protegido es
`/api/v1/admin/**`, que llega con US-011.

### `GET /api/v1/products`

Lista el catálogo en páginas.

| Parámetro | Tipo | Por defecto | Valores | Regla |
|---|---|---|---|---|
| `categoryId` | entero | — | ≥ 1 | Filtra por categoría. Ausente devuelve todas |
| `onlyAvailable` | booleano | **`true`** | `true`, `false` | `true` muestra **sólo lo vendible** (RN-DS-02). `false` añade lo dado de baja |
| `page` | entero | `0` | ≥ 0 | Índice de página, empezando en 0 |
| `size` | entero | `20` | ≥ 1 | Filas por página |

Respuesta `200`:

```json
{
  "content": [
    {
      "id": 1,
      "categoryId": 1,
      "name": "Margarita",
      "description": "Tomate y mozzarella",
      "price": 12000.00,
      "imageUrl": null,
      "available": true
    }
  ],
  "page": 0,
  "size": 20,
  "totalElements": 1,
  "totalPages": 1
}
```

Reglas del contrato:

| Regla | Detalle |
|---|---|
| **Orden** | Por `name` ascendente. **No** por fecha ni por precio |
| **`price`** | Número JSON, **no texto**. Se serializa con la escala del valor almacenado (`DECIMAL(10,2)`) |
| **`imageUrl`** | `null` mientras no se haya subido imagen (US-052) |
| **`available`** | `false` en productos dados de baja o agotados; sólo aparecen si `onlyAvailable=false` |
| **`categoryId`** | Categoría a la que pertenece el producto. La FK de la base impide un producto sin categoría |
| **Catálogo vacío** | `200` con `content: []`, `totalElements: 0` y `totalPages: 0`. Nunca `404` |
| **Página fuera de rango** | `200` con `content: []` y el `totalElements` correcto. Un `404` obligaría al cliente a distinguir dos casos indistinguibles desde fuera |
| **`description` ausente** | `null`, nunca `""` |
| **`totalElements` y `totalPages`** | Siempre con el **mismo filtro** que el contenido. Si no coinciden, el cliente pagina sobre una cuenta que no ve |

> **Deuda conocida:** `page` negativo o `size` menor que 1 no se validan en el controlador todavía; hoy
> acaban en `500`. El contrato fija los valores válidos y la validación con `400`
> (`REQUEST_VALIDATION_FAILED`) es el siguiente paso del catálogo.

**Por qué `onlyAvailable` viene en `true` por defecto.** El catálogo público muestra lo que se puede pedir.
Un producto agotado (RN-DS-02) no aparece: anunciarlo sería una entrada que nadie puede convertir en pedido.

### `GET /api/v1/products/{productId}`

Detalle de un producto, mismo cuerpo que un elemento de la lista.

| Situación | Respuesta |
|---|---|
| Existe y está disponible | `200` con `id`, `categoryId`, `name`, `description`, `price`, `imageUrl` y `available` |
| No existe | `404` `CATALOG_PRODUCT_NOT_FOUND` |
| Está dado de baja o agotado | `404` `CATALOG_PRODUCT_NOT_FOUND` |
| `productId` no es un número entero | `400` `MALFORMED_REQUEST` |

Las dos filas de 404 son **la misma respuesta a propósito**: el catálogo público no enseña lo dado de baja,
así que confirmar por el mismo camino que buscar sería filtrar información. Es el mismo criterio que aplica
D4 a los pedidos ajenos.

### `GET /api/v1/categories`

Lista las categorías activas del catálogo, ordenadas por `name`. **Pública**.

Respuesta `200`:

```json
[
  { "id": 1, "name": "Pizzas", "description": "Nuestras pizzas artesanales" },
  { "id": 2, "name": "Bebidas", "description": "Gaseosas y jugos" }
]
```

| Regla | Detalle |
|---|---|
| **Sólo activas** | Las categorías con `active=false` no aparecen |
| **Orden** | Por `name` ascendente |
| **Sin categorías** | `200` con `[]`, nunca `404` |

### 4.3 Identidad

#### `POST /api/v1/auth/register`

Registra un cliente. **Pública**: no lleva token.

Cuerpo:

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `email` | texto | sí | Formato de email válido. Se guarda **en minúsculas** |
| `password` | texto | sí | 10 caracteres como mínimo. Se guarda **codificada con BCrypt**, nunca en claro |
| `firstName` | texto | sí | 1 a 100 caracteres |
| `lastName` | texto | sí | 1 a 100 caracteres |
| `phone` | texto | no | Ausente sale como `null` |

> **No hay campo de rol, y se note.** Un `"role": "ADMIN"` —o un `"roles"`, o cualquier otro campo que no
> esté en la tabla— devuelve **400** `MALFORMED_REQUEST`. La regla es global
> (`spring.jackson.deserialization.fail-on-unknown-properties=true`): **la API rechaza los campos que no
> declara**, y el rol nunca se toma del cuerpo (RF-ID-04). El registro **siempre** crea `CLIENTE`.

Respuesta `201`:

```json
{
  "id": 1,
  "email": "lucia@pizzeria.co",
  "firstName": "Lucia",
  "lastName": "Perez",
  "phone": "+573001234567",
  "role": "CLIENTE",
  "createdAt": "2026-10-18T15:00:00Z"
}
```

**No devuelve token** (D11, ratificada): quien se registra hace login después. **No devuelve la contraseña
ni su hash**: son dos formas de filtrar el mismo secreto.

| Situación | Respuesta |
|---|---|
| Falta `email`, `firstName`, `lastName`, o la contraseña no llega a 10 caracteres | `400` `REQUEST_VALIDATION_FAILED`, con la lista de campos |
| El cuerpo trae un campo que no existe (un `role`, una errata) | `400` `MALFORMED_REQUEST` |
| El email ya está registrado | `409` `IDENTITY_EMAIL_ALREADY_REGISTERED` |

> **El 409 permite enumerar correos.** Está aceptado en el MVP y anotado como deuda en `backlog.md`: la
> alternativa —responder «registrado» siempre— deja al usuario sin saber por qué falla su alta.

#### `POST /api/v1/auth/login`

Intercambia credenciales por un token. **Pública**.

Cuerpo:

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `email` | texto | sí | Formato de email válido |
| `password` | texto | sí | No puede ir vacía |

Respuesta `200`:

```json
{
  "token": "jwt-de-ejemplo",
  "userId": 1,
  "email": "lucia@pizzeria.co",
  "role": "CLIENTE"
}
```

| Situación | Respuesta |
|---|---|
| Credenciales correctas | `200` con el token |
| Email o contraseña incorrectos, o el usuario no existe | `401` `IDENTITY_INVALID_CREDENTIALS`. **No se distingue** cuál de los dos falló |
| Falta `email` o `password` | `400` `REQUEST_VALIDATION_FAILED` |

#### `POST /api/v1/auth/logout`

Revoca el token recibido en `Authorization`. **Pública**: no exige un token válido para responder.

| Situación | Respuesta |
|---|---|
| Token válido y no revocado | `204` y el token deja de servir |
| Token ilegible o ya revocado | `204`: el resultado es el mismo y repetir la llamada no falla |

#### `GET /api/v1/customers/me`

Perfil del cliente autenticado, con el mismo cuerpo que la respuesta del registro. El `id` sale del
token, nunca de la petición.

| Situación | Respuesta |
|---|---|
| Token válido | `200` con `id`, `email`, `firstName`, `lastName`, `phone`, `role` y `createdAt` |
| Sin token o token inválido | `401` |

### 4.4 Direcciones del cliente

Las direcciones existen porque `POST /api/v1/orders` exige una `addressId` y el servidor no acepta un
identificador que no sabe comprobar. No tienen historia propia: son el soporte de US-030.

Ambas rutas son **del cliente autenticado**. El propietario sale del token y **nunca del cuerpo**, del
mismo modo que un `role` no se toma del cuerpo en el registro.

#### `POST /api/v1/addresses`

Cuerpo:

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `alias` | texto | sí | 1 a 50 caracteres |
| `street` | texto | sí | 1 a 200 caracteres |
| `city` | texto | sí | 1 a 100 caracteres |
| `neighborhood` | texto | no | 100 caracteres como máximo. Ausente sale como `null` |
| `reference` | texto | no | 500 caracteres como máximo. Ausente sale como `null` |

> **No hay campo de propietario.** Un `userId` en el cuerpo devuelve **400** `MALFORMED_REQUEST`
> diciendo el nombre del campo que sobra: la API rechaza los campos que no declara.

Respuesta `201`:

```json
{
  "id": 7,
  "alias": "casa",
  "street": "calle 1 # 2-3",
  "city": "Bogota",
  "neighborhood": "Centro",
  "reference": "Portón verde",
  "createdAt": "2026-10-30T03:30:00Z"
}
```

| Situación | Respuesta |
|---|---|
| Falta `alias`, `street` o `city` | `400` `REQUEST_VALIDATION_FAILED`, con la lista de campos |
| El cuerpo trae un campo que no existe | `400` `MALFORMED_REQUEST`, diciendo el nombre del campo |
| No hay token | `401` |

#### `GET /api/v1/addresses`

`200` con las direcciones **del propio cliente**, de más reciente a más antigua. Nunca incluye las de
otro cliente, y devuelve `[]` cuando no hay ninguna: un `404` obligaría al cliente a distinguir dos casos
que para él son lo mismo.

#### Su uso en `POST /api/v1/orders`

| Situación | Respuesta |
|---|---|
| La dirección existe y es del cliente | `201` |
| La dirección no existe | `404` `IDENTITY_ADDRESS_NOT_FOUND` |
| La dirección existe, pero es de otro cliente | `404` `IDENTITY_ADDRESS_NOT_FOUND` |
| Falta `addressId` | `400` `REQUEST_VALIDATION_FAILED` |

> **Las dos filas de 404 son la misma respuesta a propósito**, el criterio de §3.3 aplicado a las
> direcciones: si una dirección ajena devolviera algo distinto de una inexistente, bastaría con probar
> identificadores para averiguar qué direcciones tienen otros clientes. El filtro va **en la consulta**
> (`findByIdAndUserId`), nunca comparando después.

> **`is_default` no sale por la API.** La columna existe en el esquema (`addresses.is_default`), pero
> ningún requisito define todavía lo que significa que una dirección sea la predeterminada. Se guarda
> siempre el valor por defecto y no se puede escribir: una marca que nadie interpreta sería una regla de
> negocio inventada.

### 4.5 Lo que todavía no está en el catálogo

| Ausente | Llega con |
|---|---|
| `imageUrl` con una URL real | US-052. Se publica una URL prefirmada generada por el servidor, nunca una clave de almacenamiento. Hoy el campo existe y sale `null` |
| Alta, edición y baja de productos | US-011 y US-013 |
| Administración de categorías | Pendiente de historia: hoy sólo se leen las activas |
| Cualquier campo de precio en la entrada | Nunca: el cliente no manda precios (RN-IM-01) |

### 4.2 No existe ningún `DELETE` en el catálogo

El catálogo se desactiva, no se borra (RF-CA-09). Desactivar es un `PATCH` con `active=false`. Si algún
día apareciera un `DELETE` en el catálogo, sería un error de diseño, no una mejora. US-013 lo verifica con
un test que enumera las rutas registradas y falla si aparece cualquiera.

---

## 5. Fuera de alcance

Decidido antes de escribir código, para que no se lea como un olvido:

| No existe | Por qué |
|---|---|
| Envíos a domicilio | Fuera del alcance acordado |
| Pasarelas de pago | Sólo efectivo en el MVP |
| Módulo de cocina | Fuera del alcance |
| Múltiples sedes | Una sola sede |
| Token de renovación | Fuera de alcance en esta versión |
| Caducidad automática de `PENDING` | Sin módulo de temporizadores; anotado como deuda |

---

## 6. Cómo se mantiene este documento

| Cambio | Qué hay que actualizar aquí |
|---|---|
| Endpoint nuevo o modificado | La tabla de §4, su sección de detalle y el OpenAPI, en el mismo cambio |
| Código o código HTTP nuevo | §3.2 y `ErrorCode` |
| Regla de negocio que afecta al contrato | §1, §2 o §3 y `requirements-v1.0.md` |
| Razón por la que un 404 no es un 403 | §3.3 |
| Parámetro, orden o límite de un listado | Su sección de detalle, con el valor exacto |

Una historia **no** se cierra con este documento desfasado. Si el OpenAPI y `api-contract.md` no coinciden,
la historia no está terminada (criterio 3 de US-005 y definición de terminado).

> El contraste automático entre el OpenAPI generado y `openapi.json` llega en **US-045**. Hasta entonces,
> la alineación es responsabilidad de quien revisa.
