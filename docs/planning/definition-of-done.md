# Definition of Done

> Una historia **no** está terminada porque compile. Se marca `Hecha` en
> [`backlog.md`](backlog.md) sólo si cumple **todos** estos puntos, y en la misma sesión se reporta la
> salida real de las pruebas.

---

## 1. Funcionalidad

- [ ] Se cumplen **todos** los criterios de aceptación de la historia.
- [ ] El comportamiento nuevo está rastreado a un requisito de
      [`requirements-v2.0.md`](../requirements/requirements-v2.0.md) §10.
- [ ] Se han implementado también los **caminos de fallo**: `400`, `401`, `403`, `404`, `409`, `422`.
- [ ] No hay `TODO`, `@Disabled`, `return null` de relleno, mocks fijados ni banderas que finjan
      comportamiento (RNF-12).

## 2. Arquitectura

- [ ] Las dependencias apuntan `infrastructure → application → domain`; nada nuevo en el dominio importa
      Spring, Jakarta, Jackson, Lombok ni AWS.
- [ ] La lógica de negocio vive en `domain`, la orquestación y las transacciones en `application`, y el
      controlador sólo traduce HTTP.
- [ ] Los repositorios son puertos de salida en `domain.port.out`; las entidades JPA no salen de
      `infrastructure`.
- [ ] Si se añadió una abstracción, responde “sí” a las tres preguntas de `AGENTS.md` §3.3.
- [ ] `ArchitectureRulesTest` sigue en verde sin relajar reglas.

## 3. Dinero y datos

- [ ] Importes con `BigDecimal` escala **0**, `RoundingMode.UNNECESSARY` y `NUMERIC(12,0)`.
- [ ] Ningún importe se confía al cliente (RN-IM-01, RN-IM-02).
- [ ] La foto histórica guarda nombre, presentación, precio unitario, cantidad e importe.
- [ ] El actor de una operación sale del token, nunca del cuerpo.
- [ ] La consulta filtra por propietario en SQL (`findByIdAndUserId`), no en memoria.

## 4. Pruebas

- [ ] Pruebas de dominio sin Spring, de caso de uso con dobles, y de persistencia/API con Testcontainers.
- [ ] Hay prueba del **camino feliz y del rechazo** de cada regla tocada.
- [ ] Se cubren los RNF afectados (RNF-01 atomicidad, RNF-02 aislamiento, RNF-03 precisión).
- [ ] `./mvnw verify` ejecutado y **salida literal reportada** (`Tests run: N, Failures: 0, Errors: 0`).

## 5. Base de datos

- [ ] El esquema es **sólo** de Flyway; `ddl-auto=validate` intacto.
- [ ] La migración es nueva e inmutable; no se edita una ya aplicada.
- [ ] Se probó desde base **vacía**.
- [ ] Índices y restricciones que exige el requisito existen en la migración (no sólo en el dominio).

## 6. API y contrato

- [ ] `api-contract.md` actualizado si cambió una ruta, un código de error o un campo.
- [ ] `openapi.json` regenerado y versionado (RNF-09).
- [ ] Cada endpoint nuevo o cambiado tiene su petición en
      `api/bruno/pizzeria.postman_collection.json`, con nombre corto en español y respuesta real
      (RNF-13). `ColeccionPostmanTest` en verde.
- [ ] Los errores salen en `application/problem+json` con `code`, `timestamp` y `traceId`.

## 7. Seguridad

- [ ] Ningún secreto, token, contraseña ni traza en código, logs ni repositorio.
- [ ] Los endpoints nuevos declaran su rol en `SecurityConfig`.
- [ ] Un recurso ajeno responde `404`, no `403` (RN-SE-05).
- [ ] Los logs usan SLF4J parametrizado, sin concatenación y sin datos sensibles.

## 8. Documentación y cierre

- [ ] `AGENTS.md`, requisitos, ADR o arquitectura actualizados **en el mismo cambio** si cambió una
      decisión.
- [ ] `backlog.md`: historia marcada `Hecha` con su enlace.
- [ ] `README.md` no contradice el estado real.
- [ ] Commit atómico con Conventional Commits (`feat`, `fix`, `refactor`, `test`, `docs`, …).
- [ ] Resumen final: archivos tocados, decisiones, pruebas literales, riesgos y siguiente paso.

---

## Firmas de una historia terminada

| Señal | Significado |
|---|---|
| `./mvnw verify` → `BUILD SUCCESS` | Compila, unitarias, integración y empaqueta |
| `Tests run: N, Failures: 0, Errors: 0, Skipped: 0` | Nada desactivado |
| `git status` sin archivos a medio editar | El cambio está completo |
| `openapi.json` y Postman actualizados | El contrato es el que se ejecuta |
