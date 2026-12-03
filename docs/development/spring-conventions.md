# Convenciones de Spring, persistencia y pruebas

> Documento normativo. Complementa a [`AGENTS.md`](../../AGENTS.md) y a [`conventions.md`](conventions.md).
> Ante cualquier conflicto: `AGENTS.md` manda.

Stack: **Java 21 LTS · Spring Boot 4.1.x · Spring Framework 7.0.x · Maven 3.10.0 · PostgreSQL 17 · Flyway · JUnit 6 · Testcontainers 2.0.x** ([ADR-0010](../adr/0010-versiones-de-java-y-spring-boot.md)).

---

## 1. Reglas de dependencia entre capas (verificables)

Estas reglas se comprueban automáticamente con **ArchUnit**. Un test de arquitectura es criterio de aceptación de US-001.

Normativa de la estructura: [ADR-0004](../adr/0004-estructura-de-paquetes-por-capas.md) §3. De dónde salen los puertos: [ADR-0005](../adr/0005-los-puertos-se-declaran-en-el-dominio.md).

```java
// Implementado en backend/src/test/java/com/pizzeria/architecture/ArchitectureRulesTest.java
```

| Capa | Puede importar | Prohibido importar |
|---|---|---|
| `..domain..` | `java..`, nada más | `org.springframework..`, `jakarta..`, `com.fasterxml..`, `software.amazon.awssdk..`, `lombok..` |
| `..application..` | `..domain..`, `..application..` | `..infrastructure..`, `..shared..`, `org.springframework.web..`, `org.springframework.data..`, `com.fasterxml..`, `software.amazon.awssdk..` |
| `..infrastructure.adapter.in.web..` | `..application..`, Spring Web/Security/Jackson | `..infrastructure.adapter.out..`, `jakarta.persistence..` |
| `..infrastructure.adapter.out.persistence..` | `..domain.port.out..`, `..domain.model..`, Spring Data | `..infrastructure.adapter.in..`, `..application..` |
| `..infrastructure.adapter.out.storage..` / `..messaging..` | `..domain.port.out..`, SDK AWS v2 | `..infrastructure.adapter.in..`, `..domain.model..`, `..domain.exception..`, `jakarta.persistence..` |
| `..shared..` | `..domain.exception..`, `..shared..`, `..infrastructure..` | `..application..`, `..domain.model..`, `..domain.port..`, `..infrastructure.adapter.out..` |

Además, `noHayPaquetesHuerfanos` comprueba que bajo `com.pizzeria` no exista ningún paquete de primer nivel distinto de `domain`, `application`, `infrastructure` y `shared`.

**Excepciones permitidas y documentadas:**

| Excepción | Motivo |
|---|---|
| `application` puede usar `@Transactional` | La frontera transaccional es una decisión de aplicación. Se registra en [ADR-0002](../adr/0002-transacciones-en-la-capa-de-aplicacion.md) junto con la alternativa más pura rechazada |
| `application` puede usar `Clock` (JDK, no Spring) | Es una abstracción estándar, no un framework |

---

## 2. Componentes Spring

### 2.1 Inyección

```java
// Correcto
public final class PlaceOrderUseCase {

    private final OrderRepository orderRepository;
    private final PricingCatalog pricingCatalog;
    private final Clock clock;

    public PlaceOrderUseCase(OrderRepository orderRepository,
                             PricingCatalog pricingCatalog,
                             Clock clock) {
        this.orderRepository = orderRepository;
        this.pricingCatalog = pricingCatalog;
        this.clock = clock;
    }
}
```

| Regla | Detalle |
|---|---|
| **Prohibido** | `@Autowired` en campos, en cualquier forma |
| **Prohibido** | `Field injection`, setters o construcción manual desde fuera |
| Clases | `final` cuando no se herit'an. Spring soporta beans `final` sin problema |
| Beans | Registrados por constructor o por `@Configuration` explícita; **sin** component scanning amplio sobre los adaptadores |

### 2.2 Configuración

- Configuración transversal en `com.pizzeria.infrastructure.config`.
- Propiedades externas con `@ConfigurationProperties` validadas: nunca cadenas sueltas en `@Value`.
- Perfiles: `application.yml` (base, sólo lo imprescindible), `application-local.yml`, `application-test.yml`. Nada de secretos en ninguna de ellas.
- `ddl-auto=validate`. **Nunca** `create`, `update` ni `none`.

---

## 3. Transacciones ([ADR-0002](../adr/0002-transacciones-en-la-capa-de-aplicacion.md))

**Una historia de negocio = una transacción.**

```java
@Transactional
public OrderResponse placeOrder(PlaceOrderCommand command) { ... }

@Transactional(readOnly = true)
public List<OrderSummary> listMyOrders(UUID customerId, PageRequest page) { ... }
```

| Regla | Detalle |
|---|---|
| Dónde | En la **implementación** del caso de uso (`application.service`), nunca en la interfaz (`application.usecase`) |
| **Prohibido** | `@Transactional` en controladores, entidades de dominio o repositorios |
| Escrituras | `@Transactional` con rollback por defecto ante cualquier `RuntimeException` |
| Lecturas | `@Transactional(readOnly = true)` |
| `rollbackFor` | Sólo si una excepción comprobada debe deshacer; por defecto no hace falta |
| Aislamiento | `READ_COMMITTED` (por defecto). **No** subir el nivel para resolver concurrencia |
| `self-invocation` | No invocar métodos transaccionales desde dentro de la misma clase; rompe el proxy |

**La concurrencia se resuelve con el esquema**, no con el nivel de aislamiento:

- `@Version` (bloqueo optimista) en `orders`.
- `UNIQUE (order_id)` en `cash_payments`: es lo que impide realmente el doble cobro.
- La comprobación del estado se hace dentro de la misma transacción que la escritura.

---

## 4. Persistencia con JPA

### 4.1 Separación de modelos ([ADR-0003](../adr/0003-dominio-separado-de-jpa.md))

Las entidades JPA viven **exclusivamente** en `infrastructure.adapter.out.persistence` y **nunca** se exponen fuera de ese paquete.

```text
domain.model.Order                    ← agregado de negocio, sin anotaciones
            ↑
            │  mapper explícito (OrderPersistenceMapper)
            ↓
infrastructure.adapter.out.persistence.entity.OrderJpaEntity
                                        ← @Entity, tabla orders
```

| Regla | Detalle |
|---|---|
| Nombres | `OrderJpaEntity`, `PizzaJpaEntity`… para que la frontera sea evidente al leer |
| Mapper | **Manual**, sin MapStruct en el MVP. Escribirlos a mano obliga a pensar en qué campos se persisten |
| Constructor | La entidad JPA puede tener constructor vacío; la de dominio, no |
| Relación | El adaptador traduce identificadores; los agregados se referencian por `UUID`, no por `@ManyToOne` |
| Devolver | El adaptador devuelve objetos de **dominio**, nunca entidades JPA |

### 4.2 Consultas

| Regla | Detalle |
|---|---|
| N+1 | Prohibido. Si hace falta `@EntityGraph` o `join fetch`, se usa de forma explícita |
| Filtro de propietario | **Siempre en la consulta**: `findByIdAndCustomerId(id, customerId)`. Nunca `findById` y comparar después |
| Consultas derivadas | Preferidas para filtros simples |
| `@Query` | Sólo cuando la derivada se vuelva ilegible. Se documenta el motivo |
| Proyecciones | Para listados se usan DTOs de lectura, no entidades, cuando el volumen lo justifica |
| Paginación | `Pageable` de Spring Data **sólo en el adaptador**; hacia fuera se traduce a `PageResponse<T>` propio |

### 4.3 Migraciones (Flyway)

| Regla | Detalle |
|---|---|
| Ubicación | `src/main/resources/db/migration/` |
| Nomenclatura | `V<fecha>__<descripcion_en_ingles>.sql`, siempre ascendente |
| **Inmutabilidad** | Una migración aplicada **no se edita jamás**. Se añade una nueva |
| Recursos de Spring Boot 4 | Flyway **no** se autoconfigura sólo con `flyway-core`. Desde Spring Boot 4 la autoconfiguración vive en un módulo propio, **`spring-boot-flyway`**, que hay que declarar |
| Dependencias de Flyway | `flyway-core` + `flyway-database-postgresql` + `spring-boot-flyway` |
| Por qué | Con las dos primeras y sin la tercera, el build compila, la app arranca y **no se ejecuta ninguna migración**. `ddl-auto=validate` tampoco avisa, porque aún no hay entidades que validar. Fallo silencioso, descubierto el 2026-10-11 en US-003 |
| Validación | `spring.flyway.clean-disabled=true` siempre |
| Datos de prueba | **Nunca** en migraciones `V`. Van en el perfil de test o en scripts de `scripts/` |

### 4.4 Integridad en la base de datos

Las reglas de negocio viven en el dominio. La base de datos garantiza que nada se rompa **por accidente**:

```sql
price      NUMERIC(12,0) NOT NULL CHECK (price > 0)
quantity   INTEGER       NOT NULL CHECK (quantity > 0 AND quantity <= 20)
line_total NUMERIC(12,0) NOT NULL CHECK (line_total = unit_price * quantity)
UNIQUE (pizza_id, size)
UNIQUE (order_id)          -- en cash_payments: impide el doble cobro
```

- Importes en **COP, sin decimales**: `NUMERIC(12,0)`. El peso colombiano no tiene subdivisión, así que
  el `CHECK line_total = unit_price * quantity` es una igualdad exacta y además el motor la usa como
  verificación de integridad real. Con `NUMERIC(12,2)` esa comprobación habría que relajarla para tolerar
  fracciones, que es justo lo que no queremos.

- Tipos enumerados: `CHECK` con valores literales, **no** tipos `ENUM` de PostgreSQL (cambiar un valor no requiere `ALTER TYPE` ni bloquea la tabla).
- Claves foráneas con `RESTRICT` donde haya historial. Nunca `CASCADE` sobre datos de negocio.
- Índices para las consultas reales: `orders(customer_id, placed_at DESC)`, `orders(status, placed_at)`, `order_items(order_id)`, `order_status_history(order_id)`.
- `TIMESTAMPTZ` siempre, almacenado en UTC.

---

## 5. Capa web

### 5.1 Controladores

| Regla | Detalle |
|---|---|
| Responsabilidad | Traducir HTTP ↔ aplicación. Cero lógica de negocio |
| `@Valid` | En el `@RequestBody`. Valida formato, **no** reglas de negocio |
| Respuestas | Códigos correctos: `201` + `Location` al crear, `204` al cambiar estado sin cuerpo, `200` con cuerpo al leer |
| Versión | Prefijo `/api/v1` |
| DTOs | `record` para entrada y salida. Nunca se expone una entidad de dominio |
| Mapeo | Conversión explícita en un mapper; nada de reflexión mágica |

### 5.2 Validación (tres capas, sin solapamiento)

| Capa | Qué valida | Herramienta |
|---|---|---|
| Formato | Tipos, obligatoriedad, longitudes, rangos | Bean Validation (`@NotNull`, `@Min`, `@Size`) en el DTO |
| Negocio | Variante no disponible, transición ilegal, pedido vacío | Dominio y caso de uso |
| Integridad | Precio positivo, cantidad válida, unicidad | PostgreSQL |

> La misma regla **no** se implementa en dos capas. Si el dominio dice "precio positivo", el DTO de entrada no repite esa validación.

### 5.3 Errores HTTP

Formato único **RFC 9457** (`application/problem+json`) mediante `ProblemDetail`, ampliado con:

- `code`: identificador estable en mayúsculas (`ORDERS_NOT_FOUND`).
- `timestamp` y `traceId`.

**El estado HTTP no lo decide la excepción, lo decide una tabla.** El dominio no sabe qué es un 404, así
que `DomainException` transporta un `ErrorCode` (`domain.exception`) y `shared.exception.GlobalExceptionHandler`
lo traduce. Añadir un caso es añadir una fila a la tabla, no una rama en cada sitio.

Mapeo por defecto en `shared.exception.GlobalExceptionHandler`:

| Excepción | HTTP | Código |
|---|---|---|
| `MethodArgumentNotValidException` | 400 | `REQUEST_VALIDATION_FAILED` + lista `errors` con campo y mensaje |
| `ConstraintViolationException`, `HandlerMethodValidationException` | 400 | `REQUEST_VALIDATION_FAILED` |
| `HttpMessageNotReadableException`, parámetro inválido | 400 | `MALFORMED_REQUEST` |
| `NoResourceFoundException` | 404 | recurso inexistente |
| Excepción de autenticación | 401 | **Pendiente de US-021** |
| `AccessDeniedException` | 403 | **Pendiente de US-021** |
| `DomainException` con código de `catalog_*` / `identity_*` / `orders_*` / `payments_*` | 404 / 409 / 422 | El que lleve la excepción |
| Cualquier otra | 500 | `INTERNAL_ERROR`, mensaje genérico, sin detalles internos |

> Los casos **401 y 403 no están mapeados todavía**: mapearlos exigiría importar Spring Security, y esa
> dependencia no se añade hasta US-021 a propósito, porque su autoconfiguración bloquearía los
> endpoints antes de que exista configuración de seguridad intencionada.

**Regla dura:** el mensaje de error nunca contiene datos de otro usuario, contraseñas, tokens, cabeceras
de autorización ni SQL. El detalle de un 500 es **siempre** genérico, porque su texto puede contener
cualquier cosa, incluido un fragmento de consulta.

### 5.4 Correlación de peticiones

| Aspecto | Configuración |
|---|---|
| Identificador | UUID por petición, en el MDC bajo `traceId` |
| Filtro | `infrastructure.adapter.in.web.TraceIdFilter` (`OncePerRequestFilter`), orden `HIGHEST_PRECEDENCE` |
| Viaja en | Log, cabecera de respuesta `X-Trace-Id` y cuerpo del error `traceId` |
| Cliente puede enviarlo | Sí, por `X-Trace-Id`, **sólo si tiene forma de UUID**. Si no, se genera otro |
| Limpieza | El MDC se limpia en un `finally`: si no, el hilo del contenedor heredaría el identificador de la petición anterior |

**Por qué se valida el identificador que envía el cliente.** Aceptarlo sin comprobarlo permitiría
inyectar texto arbitrario en los logs, y los logs son justo lo que se usa para diagnosticar. Se acepta
sólo lo que parses como UUID.

> Pendiente en **US-043**: logs en JSON estructurado y redacción de `password`, `token` y `authorization`.

### 5.5 Seguridad

| Aspecto | Configuración |
|---|---|
| Autenticación | JWT **RS256** verificado por Spring Security Resource Server |
| Emisión | Puerto `JwtTokenIssuer` + adaptador con Nimbus JOSE JWT |
| Claims | `sub` (UUID del cliente), `roles`, `iss`, `iat`, `exp` |
| Caducidad | 15 minutos. Sin refresh token en el MVP |
| Contraseñas | `DelegatingPasswordEncoder` con **BCrypt**. Nunca hashing propio, nunca texto plano |
| Autorización | Reglas por ruta en `SecurityFilterChain`: `/api/v1/admin/**` → `hasRole("ADMIN")` |
| `@PreAuthorize` | Sólo para reglas de método que no se puedan expresar por ruta. Un solo criterio, documentado |
| Método | `authorizeHttpRequests` con `requestMatchers`, en orden explícito. Las reglas no implícitas |
| CORS | Sin configurar en el MVP |

### 5.5 Documentación de la API (OpenAPI / Swagger)

| Aspecto | Configuración |
|---|---|
| Librería | `springdoc-openapi-starter-webmvc-ui` **3.1.1** |
| Dónde se configura lo que no se deduce del código | [`OpenApiConfig`](../../backend/src/main/java/com/pizzeria/infrastructure/config/OpenApiConfig.java) |
| Endpoints | `/v3/api-docs`, `/v3/api-docs.yaml`, `/swagger-ui/index.html` |
| **Dónde está activo** | **Sólo en el perfil `local`** |
| **Dónde NO está activo** | En cualquier otro perfil, incluido el de producción |
| Cómo se apaga | `springdoc.api-docs.enabled: false` y `springdoc.swagger-ui.enabled: false` en `application.yml`; se encienden sólo en `application-local.yml` |
| Verificación | `OpenApiDeshabilitadoIT` (sin perfil → 404) y `OpenApiHabilitadoIT` (con `local` → 200) |

**Por qué se apaga por defecto y no en un perfil `prod`.** Springdoc se activa **en cuanto entra en el
classpath**. Un `application-prod.yml` que se olvidara no evitaría nada: el perfil por defecto ya lo
publicaría. Apagarlo en la base y encenderlo donde hace falta hace que el error sea el de producción y
no el de desarrollo.

**El prefijo es `springdoc:`, no `spring:`.** Escrito bajo `spring:` sería una propiedad inventada que
Spring **ignora en silencio**: sin error, sin aviso, y el endpoint seguiría publicado.

**El esquema `bearer` se declara pero no se aplica globalmente.** En esta API hay endpoints públicos
(`GET /api/v1/pizzas`) y protegidos (`POST /api/v1/admin/pizzas`). Un requisito de seguridad global
marcaría como privados los públicos, y quien integra acabaría mandando un token donde no hace falta.
Cada operación declara el suyo en la historia que la crea.

> Sobre anotaciones: **mínimas**. El contrato se deduce de los `record` DTO y de Bean Validation.
> `@Schema` sólo cuando el nombre del campo no se explica solo. Ninguna anotación en el dominio.
| Registro de admin | Sólo por script de bootstrap con variables de entorno. **Ninguna** ruta pública |
| Filtros | Un `OncePerRequestFilter` propio + `SecurityContextHolder`. Sin anotaciones de seguridad en el dominio |

**Sobre 403 vs 404:** un cliente que pide un pedido ajeno recibe **404**, no 403, para no revelar que ese pedido existe. La regla está en `requirements-v1.0.md` y hay test que lo demuestra.

---

## 6. Pruebas

### 6.1 Estrategia por capas

| Capa | Tecnología | Arranque | Qué comprueba |
|---|---|---|---|
| Dominio | JUnit 6 puro | Ninguno | Invariantes, transiciones, redondeos |
| Casos de uso | JUnit 6 + dobles | Ninguno | Orquestación, puertos usados, excepciones |
| Adaptador web | `@WebMvcTest` | Contexto web recortado | Contrato HTTP, validación, códigos, mapeo de errores |
| Persistencia | `@DataJpaTest` | Contexto de datos | Mapeo JPA, constraints, queries |
| Integración | Spring Boot + **Testcontainers** | Contexto completo | El sistema entero contra PostgreSQL real |
| Arquitectura | **ArchUnit** | Ninguno | Reglas de dependencia entre capas |
| AWS (S3/SQS) | Testcontainers contra **Floci** | — | Adaptadores de infraestructura |

### 6.2 Reglas

| Regla | Detalle |
|---|---|
| Nombre | `ClaseTest` para clases de producción, `MetodoTest` para casos de uso. TestNG con la misma clase `XxxTest` |
| Enunciado | DesCRIBE **el comportamiento**, no el método. `shouldRejectOrderWhenVariantIsNotAvailable`, no `testCancel2` |
| **Cada historia incluye su caso negativo** | Un test que sólo verifica el camino feliz no cuenta |
| Sin `@Disabled` | Nunca. Un test pendiente se borra y se anota en el backlog |
| Sin `Thread.sleep` | Para esperas: `Awaitility` con timeout acotado |
| Sin `assertTrue(true)` | Aserciones sobre comportamiento observable |
| Sin mocks como fuente de verdad | Un doble mal configurado hace pasar un test roto |
| Reloj | `Clock.fixed(...)` en los tests de dominio y aplicación |
| Base de datos | **Testcontainers**, nunca H2 ni una BD en memoria. H2 miente sobre tipos y constraints |
| Sin estado compartido | Un test no depende del orden ni de otro test |

### 6.3 Testcontainers

```text
⚠ Testcontainers 2.0 cambió la nomenclatura:
  org.testcontainers:mysql                  → org.testcontainers:testcontainers-mysql
  org.testcontainers.containers.PostgreSQLContainer
                                            → org.testcontainers.postgresql.PostgreSQLContainer
  Se verifica la nomenclatura exacta en US-001 antes de escribir el primer test.
```

| Regla | Detalle |
|---|---|
| Reutilización | `@Testcontainers` + `withReuse(true)` + `~/.testcontainers.properties` para no levantar Postgres por clase |
| Aislamiento | Limpieza por test (`@Sql` con rollback, o `DELETE` en orden) |
| Anatomía | Si Docker no está disponible, el test **falla con un mensaje claro**, no se salta en silencio |
| Imagen | `postgres:17-alpine` con tag **fijado**, nunca `latest` |
| Emulador AWS | Floci en el puerto 4566; el endpoint se inyecta por variable de entorno ([ADR-0006](../adr/0006-floci-como-emulador-aws.md)). **Guía práctica: [aws-local.md](aws-local.md)** |
| Servicios que se usan | **S3** (imágenes), **SQS** (mensajería), **ECR** y **EC2** (despliegue), **IAM**, **STS**, **CloudWatch**. Además, **ECS** sólo en el CD de laboratorio. Ver [aws-local.md §2](aws-local.md) y [ADR-0011](../adr/0011-ecs-de-floci-para-el-cd-de-laboratorio.md) |
| Emulador vs. AWS real | El emulador **no autoriza** nada. Recursos reales siguen exigiendo autorización escrita, presupuesto y alarma de coste (`decisions-pending.md` D14) |

### 6.4 Reemplazos de Spring Boot 3.4+

| Obsoleto | Usar |
|---|---|
| `@MockBean` | **`@MockitoBean`** |
| `@SpyBean` | **`@MockitoSpyBean`** |
| `spring.factories` para auto-configuración | `AutoConfiguration.imports` |

---

## 7. Integraciones AWS

- El **SDK de AWS v2 no aparece** en `domain` ni en `application`.
- Toda integración se declara como un **puerto** en `domain.port.out` y se implementa en `infrastructure.adapter.out.storage` o `..messaging`.
- El perfil por defecto **no** depende de AWS: el arranque sin S3/SQS debe funcionar siempre (ver US-050).
- El emulador local es **Floci** en `http://localhost:4566` con credenciales de prueba; el endpoint se inyecta por variable de entorno ([ADR-0006](../adr/0006-floci-como-emulador-aws.md)).
  Detalle operativo en **[aws-local.md](aws-local.md)**: qué servicios se usan, cómo se levanta y qué
  trampas tiene el AWS SDK v2 con `endpointOverride`.
- **Ningún recurso real de AWS se crea sin autorización escrita del responsable**, con presupuesto y alarma de coste previos. El emulador reduce el riesgo técnico del despliegue; **no reduce su coste**.

---

## 8. Antes de dar por buena una historia

- [ ] ¿`./mvnw verify` pasa **y he reportado la salida real**?
- [ ] ¿Los tests de dominio y aplicación arrancan sin contexto de Spring?
- [ ] ¿Hay test del caso negativo, no sólo del feliz?
- [ ] ¿Las reglas de ArchUnit siguen verdes?
- [ ] ¿Las migraciones se aplican sobre una base **vacía**?
- [ ] ¿`ddl-auto=validate` y no `create`/`update`?
- [ ] ¿Las excepciones comprobadas tienen su código HTTP y su test?
- [ ] ¿Los logs no contienen contraseñas ni tokens?
- [ ] ¿Hay algún `@MockBean` en vez de `@MockitoBean`?
- [ ] ¿El `Clock` está inyectado y los tests no dependen del reloj real?