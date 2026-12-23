# Decisiones — histórico y estado

> **Documento de transición.** Existía para registrar las decisiones abiertas durante la redacción de
> `requirements-v1.0.md`. Desde la v2.1, las decisiones vigentes viven en
> [`requirements-v2.1.md`](../requirements/requirements-v2.1.md) §11.

---

## Estado actual

**No hay decisiones pendientes.** Las D1…D15 están cerradas con el responsable; la v2.1 añade D16
(frontend Angular 22 en `frontend/`, ADR-0012), también cerrada el 2026-12-22:

| Antes (v1.0) | Ahora (v2.0) |
|---|---|
| D1 Moneda y decimales | D1 · COP escala 0, `NUMERIC(12,0)` |
| D2 Cancelación del administrador | RN-CA-03, RN-CA-05 |
| D3 Cancelación repetida (`409`) | RN-CA-06 |
| D4 Pedido ajeno: `404` | D8 |
| D5 Límites de cantidad y líneas | RF-PE-03 |
| D6 Variante desactivada con pedido abierto | RN-DS-03 |
| D7 Cambio de precio con pedido abierto | RN-FH-02 |
| D8 Caducidad de `PENDING` | RN-ES-09 (deuda) |
| D9 Importe recibido en la recogida | RN-PG-02, RN-PG-03 |
| D10 Ficha de cliente | RF-ID-01 |
| D11 Registro sin token | RF-ID-05 |
| D12 Token RS256, 15 min | RN-SE-07 |
| D13 Historial visible al cliente | RF-PE-06 |
| **D14 AWS sin autorización** | **Sigue vigente**: ningún recurso de AWS con coste sin autorización escrita |
| D15 Estado del pago en `orders` | D3 + RF-PA-02 |
| D16 Frontend (v2.1) | Angular 22 en `frontend/` del monorepo, Angular Material y Vitest (ADR-0012); S3 + CloudFront fuera de la v2.1 |

---

## Cómo se añade una decisión nueva

1. Se discute y se cierra con el responsable.
2. Se añade una fila en `requirements-v2.1.md` §11 con ID, decisión y valor (o en la versión vigente).
3. Se propaga a contrato, esquema y código en la misma historia.
4. Si cambia algo ya aprobado, se emite una versión nueva de los requisitos (`v2.2`), no se edita esta.
