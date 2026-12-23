<div align="center">

# 🍕 Pizzeria

**Plataforma web de una pizzería de una sola sede: catálogo, pedidos para recogida presencial y pago en efectivo.**

[![CI](https://github.com/sebbas-0626/pizzeria/actions/workflows/ci.yml/badge.svg)](https://github.com/sebbas-0626/pizzeria/actions/workflows/ci.yml)
[![Integración](https://github.com/sebbas-0626/pizzeria/actions/workflows/ci-integration.yml/badge.svg)](https://github.com/sebbas-0626/pizzeria/actions/workflows/ci-integration.yml)
[![Java 21](https://img.shields.io/badge/java-21_LTS-ED8B00?logo=openjdk&logoColor=white)](https://adoptium.net/temurin/releases/?version=21)
[![Spring Boot 4.1](https://img.shields.io/badge/spring--boot-4.1.x-6DB33F?logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![Angular 22](https://img.shields.io/badge/angular-22-DD0031?logo=angular&logoColor=white)](https://angular.dev)

Java 21 LTS · Spring Boot 4.1 · PostgreSQL 17 · Maven 3.10 · Flyway 12 · JUnit 6 · Testcontainers 2.0
Angular 22 · Angular Material 22 · Node 24 LTS · Vitest 5 · ESLint 10

</div>

---

> **Estado: en realineación.** El backend ya expone endpoints de identidad, catálogo y pedidos, pero
> sobre un modelo anterior al aprobado. El plan vigente es
> [`requirements-v2.1.md`](docs/requirements/requirements-v2.1.md) y el orden de trabajo está en
> [`docs/planning/roadmap.md`](docs/planning/roadmap.md). El frontend Angular ya tiene su base (sesión
> y catálogo). Lo que funciona hoy: [Qué hay hecho](#qué-hay-hecho).

---

## Qué es

Una plataforma web (API REST Spring Boot + SPA Angular) para tomar pedidos de **pizzas y bebidas** para
recoger en el local y pagarlos **en efectivo**.

**No existe, y es una decisión de alcance, no una carencia:**

| No hay | Por qué |
|---|---|
| Envíos a domicilio | Fuera del alcance acordado |
| Direcciones del cliente | Sólo recogida: no hay direcciones ni costo de envío (D2) |
| Pasarelas de pago | Sólo efectivo en el MVP |
| Pantalla de cocina | Fuera del alcance |
| Varias sedes | Una sola sede |
| Despliegue del frontend en AWS | Fuera de la v2.1; requiere autorización de AWS (D14) |

---

## Arrancar en local

Con **Docker Desktop** abierto y **JDK 21** instalado:

```powershell
./scripts/dev-up.ps1          # levanta PostgreSQL y la aplicación
```

La primera vez descarga dependencias y compila dentro del contenedor: puede tardar unos minutos.
Después:

| Qué | Dónde |
|---|---|
| API | <http://localhost:8080> |
| Estado | <http://localhost:8080/actuator/health> |
| Documentación interactiva | <http://localhost:8080/swagger-ui/index.html> |

Para parar:

```powershell
./scripts/dev-down.ps1            # conserva los datos
./scripts/dev-down.ps1 -Volumen   # destruye también los datos
```

### Docker sin los scripts

Los scripts sólo empaquetan esto, con la ventaja de crear el `.env` si falta:

```powershell
Copy-Item infra/local/.env.example infra/local/.env   # sólo si no existe
docker compose -f infra/local/docker-compose.yml up --build -d --wait
docker compose -f infra/local/docker-compose.yml ps
docker compose -f infra/local/docker-compose.yml down            # conserva los datos
docker compose -f infra/local/docker-compose.yml down -v         # destruye también los datos
```

Para usar la imagen de Maven suelta, **siempre con comando**:

```powershell
docker run --rm -v "${PWD}/backend:/workspace" -w /workspace maven:3.10.0-eclipse-temurin-21 mvn -B -ntp verify
```

> **No pulses «Run» sobre `maven:3.10.0-eclipse-temurin-21` en Docker Desktop.** Su `CMD` por defecto es
> `mvn` sin ningún objetivo, y eso falla con `NoGoalSpecifiedException`. No es un fallo del proyecto: es
> `mvn` al que nadie le dijo qué construir. Los nombres `post-site` y `site-deploy` que salen en el
> mensaje no son goals que se estén invocando, son la lista de fases que Maven imprime como ayuda.
> El contenedor que sobra se quita con `docker container prune`.

### Sin Docker

```powershell
cd backend
$env:POSTGRES_HOST='localhost'; $env:POSTGRES_PORT='15432'
$env:POSTGRES_DB='pizzeria'; $env:POSTGRES_USER='pizzeria_dev'; $env:POSTGRES_PASSWORD='...'
./mvnw spring-boot:run '-Dspring-boot.run.profiles=local'
```

---

### Frontend (Angular)

Con el backend levantado en `http://localhost:8080` y **Node 24.15+**:

```powershell
cd frontend
npm ci
npm start          # http://localhost:4200 con proxy /api -> http://localhost:8080
```

Detalles, estructura y reglas: [`frontend/README.md`](frontend/README.md) y
[ADR-0012](docs/adr/0012-frontend-angular-en-monorepo.md).

---

## Comandos

| Comando | Qué hace |
|---|---|
| `./mvnw verify` | Compila, pruebas unitarias, integración y empaqueta. **Todo en uno.** |
| `./mvnw -Dtest=Clase test` | Un test concreto |
| `./mvnw spring-boot:run -Dspring-boot.run.profiles=local` | Arranca en local |
| `./scripts/dev-up.ps1` | Levanta el entorno con Docker Compose |
| `./scripts/dev-down.ps1` | Lo para |
| `./scripts/db.ps1 -Accion seed` | Carga datos de ejemplo (categorías y productos) |
| `./scripts/db.ps1 -Accion shell` | psql dentro del contenedor: el puerto de la base **no** se publica |
| `./scripts/db.ps1 -Accion backup` | Vuelca la base a `infra/local/backups/` (no versionada) |
| `./scripts/db.ps1 -Accion reset -Force` | Destruye el volumen y levanta de cero |
| `cd frontend; npm start` | Frontend en <http://localhost:4200> con proxy a la API |
| `cd frontend; npm test` | Pruebas unitarias del frontend (Vitest) |
| `cd frontend; npm run lint` | Lint del frontend (ESLint + angular-eslint) |
| `cd frontend; npm run build` | Build de producción del frontend |
| [`api/bruno/`](api/bruno) | Colección de Postman: casos de éxito, de 400 y de 404 de cada endpoint |
| `docker compose -f infra/local/docker-compose.yml up --build -d --wait` | Lo mismo que `dev-up.ps1`, sin el script |
| `docker run --rm -v "${PWD}/backend:/workspace" -w /workspace maven:3.10.0-eclipse-temurin-21 mvn -B -ntp verify` | `verify` dentro de la imagen de Maven, sin Compose |

> **⚠️ Ojo con PostgreSQL.** Si tienes uno instalado en Windows, `localhost:5432` responde, pero **es otro
> servidor**: el de la aplicación va en un contenedor cuyo puerto no se publica. Para mirar los datos con
> un cliente SQL hay un stack de inspección que publica el `5435` (ver §5 de
> [`docs/development/entorno-local.md`](docs/development/entorno-local.md)); los datos, el ciclo de vida del
> volumen y los respaldos, también.

---

## Stack

| | |
|---|---|
| Java | **21 LTS** (Temurin), compilado con `--release 21` |
| Framework | **Spring Boot 4.1.x** · Spring Framework 7.0.x |
| Build | **Maven 3.10.0** vía Maven Wrapper con SHA-256 fijado |
| Base de datos | **PostgreSQL 17** · JDBC 42.7 · HikariCP |
| Persistencia | Hibernate ORM 7.4 · Spring Data JPA · **Flyway 12.4** |
| Pruebas | JUnit 6 · Mockito 5.23 · AssertJ · **Testcontainers 2.0** · ArchUnit · JaCoCo |
| Documentación | springdoc-openapi 3.1 (Swagger UI, **sólo en local**) |
| Frontend | **Angular 22** (standalone, signals, zoneless) · **Angular Material 22** · Node **24 LTS** · Vitest 5 |
| AWS | **Ninguno.** Sin S3 ni SQS: el MVP no depende de la nube |

**Sin Lombok en el dominio.** El dominio es Java puro: sin `@Getter`, sin `@Entity`, sin frameworks. Las capas externas sí pueden usar Lombok. **Sin `double`** para dinero: `BigDecimal` escala 0, porque el peso
colombiano no tiene decimales.

Tabla completa con la justificación de cada versión:
[`docs/architecture/architecture.md`](docs/architecture/architecture.md)

---

## Arquitectura

Monolito con arquitectura hexagonal por capas. Las dependencias apuntan en un solo sentido:

```text
infrastructure  ──►  application  ──►  domain
   (conoce a todos)    (orquesta)      (no conoce a nadie)

shared   capa transversal: traduce, registra, correlaciona
```

Bajo `com.pizzeria` sólo existen cuatro paquetes de primer nivel: `domain`, `application`,
`infrastructure` y `shared` ([ADR-0004](docs/adr/0004-estructura-de-paquetes-por-capas.md)).
Los puertos se declaran en `domain.port` y los implementa `infrastructure.adapter.out`
([ADR-0005](docs/adr/0005-los-puertos-se-declaran-en-el-dominio.md)).

**Reglas que el build verifica con ArchUnit**, no sólo en el documento:

| Capa | Prohibido |
|---|---|
| `domain` | Spring, JPA, Jackson, SDK de AWS, Lombok |
| `application` | `infrastructure`, `shared`, Spring Web, Spring Data, SDK de AWS |
| `infrastructure.adapter.in.web` | `infrastructure.adapter.out`, entidades JPA |
| `shared` | `application`, `domain.model`, `domain.port`, adaptadores de salida |

Detalle: [`docs/development/spring-conventions.md`](docs/development/spring-conventions.md)

---

## Documentación

| Documento | Para qué |
|---|---|
| [`docs/requirements/requirements-v2.1.md`](docs/requirements/requirements-v2.1.md) | Las reglas de negocio vigentes. **Fuente de verdad nº1** |
| [`frontend/README.md`](frontend/README.md) | Plataforma web Angular: estructura, comandos y reglas |
| [`docs/planning/`](docs/planning) | Backlog, roadmap y Definition of Done |
| [`docs/adr/`](docs/adr) | Por qué se eligió cada tecnología |
| [`docs/architecture/architecture.md`](docs/architecture/architecture.md) | Stack con versiones y diseño de capas |
| [`docs/architecture/estructuras.md`](docs/architecture/estructuras.md) | Las dos estructuras hexagonales posibles y la arquitectura global del proyecto |
| [`docs/architecture/api-contract.md`](docs/architecture/api-contract.md) | Contrato de la API: errores, autenticación, códigos |
| [`docs/development/conventions.md`](docs/development/conventions.md) | Cómo se escribe el código |
| [`docs/planning/`](docs/planning) | Qué falta y en qué orden |
| Swagger UI | Contrato vivo y ejecutable. Sólo en `local` |
| [`api/bruno/`](api/bruno) | Colección de Postman para probar los endpoints a mano, con sus tests |

---

## Qué hay hecho

| Módulo | Estado |
|---|---|
| Base: stack, Docker Compose, Flyway, `problem+json`, `traceId`, CI | ✅ |
| Identidad: registro, login, perfil y logout | 🟡 Funciona; falta RS256, roles `EMPLOYEE`/`ADMIN` y alta de personal |
| Catálogo: categorías y productos | 🟡 Lectura pública; faltan presentaciones y CRUD de administración |
| Pedidos: crear, listar, ver y cancelar | 🟡 Funciona sobre estados antiguos; faltan paginación y foto histórica completa |
| Cobro en efectivo | ❌ No existe |
| Bandeja de personal (`/staff`) | ❌ No existe como caso de uso |
| Esquema `V2` (roles, presentaciones, cobro, escala 0) | ✅ |
| Documentación v2.0 y planeación | ✅ |
| Frontend Angular: sesión, catálogo, carrito, pedidos del cliente y bandeja del personal (US-701…US-703) | ✅ |

Seguimiento completo: [`docs/planning/backlog.md`](docs/planning/backlog.md).

---

## Reglas que no se saltan

1. **El servidor calcula todos los importes.** Si una petición manda `price`, `unitPrice` o `total`, se rechaza con `400`.
2. **Dinero en COP, sin decimales**, con `RoundingMode.UNNECESSARY`: una fracción es un error, no algo
   que redondear.
3. **Una clave ajena responde 404, no 403**, para no revelar que el recurso existe.
4. **No hay forma pública de obtener los roles `ADMIN` ni `EMPLOYEE`.** El registro siempre fuerza `CUSTOMER`.
5. **Nada de secretos en el repositorio.** `.env` está en `.gitignore` y CI escanea el historial.
6. **Los importes se calculan en el servidor.** El cliente nunca envía precios.

---

## Licencia

Uso interno. Proyecto de portafolio.
