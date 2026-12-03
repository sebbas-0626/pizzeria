# ADR-0011 · ECS de Floci para el CD de laboratorio

- **Estado:** Aceptada
- **Fecha:** 2026-12-03
- **Decidido por:** responsable del proyecto
- **Sustituye a:** el apartado de `aws-local.md` §2 que excluía ECS «sin excepciones»
- **ADRs relacionados:** ADR-0006 (Floci como emulador de AWS)
- **Decide:** qué orquestador usa el workflow de CD de laboratorio contra Floci. **No** decide el mecanismo de despliegue real.

---

## 1. Contexto

`docs/development/cd-revision.md` §4 dejó escrita una contradicción: `.github/workflows/cd.yml` desplegaba
en el ECS de Floci, mientras que `aws-local.md` §2 decía que el proyecto **no usa ECS** y que el
despliegue real sería un contenedor en **EC2 orquestado por systemd** (US-072, bloqueada hasta que haya
autorización escrita para tocar AWS real).

La revisión planteó dos salidas:

- **Opción A:** quitar ECS del workflow y dejar el CD en build + push + verificación de ECR.
- **Opción B:** mantener ECS, pero decidiéndolo y documentándolo con un ADR.

También quedó claro que el CD **no puede** convertirse en un despliegue real: US-072 sigue bloqueada y
`AGENTS.md` §4.9 prohíbe crear recursos de AWS con coste sin autorización escrita.

## 2. La decisión

**Se mantiene ECS, pero sólo como orquestador del CD de laboratorio contra Floci.**

| Aspecto | Decisión |
|---|---|
| Disparador | Automático: `workflow_run` del workflow **CI**, sólo si fue un push a `master` y terminó en verde |
| Destino | Floci en `http://localhost:4566`, con credenciales `test`/`test` |
| Orquestador | ECS de Floci (clúster, task definition y service efímeros) |
| Qué valida | La ruta completa **build → push a ECR → contenedor en ejecución → `/actuator/health` UP** |
| Commit construido | `github.event.workflow_run.head_sha`: exactamente el que CI verificó, no la punta de `master` |
| AWS real | **No se toca.** Sigue prohibido sin autorización escrita, presupuesto y alarma |
| Despliegue real | Sigue siendo **EC2 + systemd** (US-072). Este ADR no lo cambia |

El workflow conserva la salvaguarda que aborta si `AWS_ENDPOINT_URL` deja de ser local.

## 3. Alternativas consideradas

| Alternativa | Por qué no |
|---|---|
| **Opción A: quitar ECS** | Deja sin probar la última parte de la ruta: que la imagen publicada arranca de verdad y responde. El push a ECR por sí solo no demuestra que el contenedor sirva |
| **Desplegar el contenedor a mano en el job** (`docker run`) | Funciona, pero no ejercita el ciclo de orquestación (task definition, service, puertos, red) que Floci ya emula y que interesa ensayar |
| **Usar EC2 de Floci en el CD** | También válido y más cercano al mecanismo real, pero requiere AMI, instancia, SSH y puertos publicados. Se deja para US-072: mezclar el ensayo con la decisión pendiente habría vuelto a adelantar el plan |
| **Convertir ECS en el mecanismo real** | Es exactamente lo que este ADR **no** decide. Requeriría otro ADR que sustituya la parte correspondiente de ADR-0006 y el plan de US-072 |

## 4. Consecuencias

### Positivas

- El CD de laboratorio demuestra la ruta completa con una imagen real del backend, no con una de prueba.
- La verificación es de comportamiento (`/actuator/health` UP dentro del contenedor), no un `docker ps`.
- Floci ya emula ECS desde 2.4.0 y el coste de usarlo en el laboratorio es cero.
- La decisión queda escrita y deja de ser un cambio hecho sólo en un YAML.

### Negativas y límites asumidos

- **Floci no es AWS.** Que el task arranque en Floci no garantiza el comportamiento de ECS real.
- El despliegue real sigue **bloqueado** y sin probar contra AWS.
- `aws-local.md` §2 ya no puede decir «ECS: nunca». Debe decir «ECS: sólo en el CD de laboratorio».
- El contenedor del task tiene su propia identidad de red, distinta de la del runner: si la app
  necesitara hablar con otros contenedores, hay que verificarlo explícitamente (en la prueba de este ADR
  resolvía `postgres` y `floci` por nombre, ver §5).

### Lo que este ADR **no** autoriza

> **No autoriza ECS en producción ni ningún recurso de AWS real.**

US-072, US-081 y US-082 siguen **bloqueadas** hasta que exista autorización escrita del responsable.

## 5. Evidencia (2026-12-03)

Reproducción local con `floci/floci:2.4.0`, la misma PostgreSQL del job y la **imagen real** del backend
(`pizzeria-backend:ci`, 386 MB) publicada en el ECR emulado:

| Comprobación | Resultado |
|---|---|
| `create-service` | `runningCount: 0`; no hay contenedor en ese instante |
| Contenedor del task | Aparece unos segundos después (5-6 s en la prueba con `nginx:alpine`), con nombre `floci-aws-ecs-<id>-pizzeria-backend` |
| Red del contenedor | Conectado a `floci-net` y `bridge`; resuelve `postgres` y `floci` por nombre |
| Aplicación | `/actuator/health` respondió `UP` dentro del contenedor a los ~9 s de arrancar (incluye la comprobación de base de datos) |
| `describe-services` | `runningCount: 1` y evento «has reached a steady state» |

Esto explicó el rojo del CD del 2026-12-03: el paso de verificación buscaba el contenedor **inmediatamente**
después de `create-service`, antes de que Floci lo creara. El workflow ahora espera hasta 90 s y, si no
aparece, vuelca `describe-services`, `docker ps -a` y el log de Floci.

## 6. Cuándo se revisa

- Si **US-072** elige el mecanismo real y éste no es ECS, este ADR se queda como está: sólo cubre el laboratorio.
- Si el responsable decide ECS también para el despliegue real, hace falta un **ADR nuevo** que sustituya
  la parte correspondiente de ADR-0006 y actualice US-072.
- Si el workflow deja de apuntar a Floci (AWS real) o se convierte en el despliegue de producción, este
  ADR deja de aplicar y hay que revisarlo antes.

## 7. Referencia

- Revisión original del CD: [`docs/development/cd-revision.md`](../development/cd-revision.md) §4 y §10
- Laboratorio de Floci: [`docs/development/floci-laboratorio.md`](../development/floci-laboratorio.md) §3.4
- Servicios del emulador: [`docs/development/aws-local.md`](../development/aws-local.md) §2
- Decisión del emulador: [`ADR-0006`](0006-floci-como-emulador-aws.md)
