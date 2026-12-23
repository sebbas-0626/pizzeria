# Roadmap

> Orden de ejecución del backend hacia `requirements-v2.1.md` (las fases F0–F7 son las de la v2.0; F8 es el frontend de la v2.1).
> Sin fechas: cada fase termina cuando su criterio de salida se cumple y `./mvnw verify` está en verde.
> El detalle de cada historia vive en [`backlog.md`](backlog.md).

---

## Principio de orden

Cada fase deja el repositorio **coherente y ejecutable**: base migrada, pruebas en verde y documentos
que dicen la verdad. No se empieza una fase con la anterior a medias.

```
F0 Documentación
 └─► F1 Esquema
       ├─► F2 Identidad ─────────────┐
       └─► F3 Catálogo ──► F4 Pedidos ┴─► F5 Cobro ──► F6 Personal ──► F7 Cierre

F8 Frontend (v2.1): en paralelo a F2–F7; US-705 adapta la API cuando F5/F6 estén cerradas
```

`F2` y `F3` pueden ir en paralelo: no comparten tablas salvo `users`.

---

## F0 · Documentación

| | |
|---|---|
| **Entrega** | `requirements-v2.0.md` aprobado, `docs/planning/` creado, `AGENTS.md` y `README.md` alineados |
| **Criterio de salida** | No queda ningún documento que cite archivos inexistentes ni describa endpoints que no existen |
| **Riesgo** | Ninguno de código |

## F1 · Esquema

| | |
|---|---|
| **Entrega** | Migración `V2` **expand**: roles y estados nuevos (conviviendo con los viejos), `product_variants`, `cash_payments`, `revoked_tokens`, snapshot en `order_items`, `version`, email case-insensitive y dinero a escala 0 |
| **Criterio de salida** | `SchemaMigrationIT` aplica desde cero; las 8 columnas monetarias tienen escala 0; un rol inventado y un precio 0 son rechazados |
| **Riesgo** | Medio: `V2` no borra nada, así que el código sigue funcionando. El borrado de `addresses`, `ingredients` y `delivery_fee` se hace en F7 (`V3`), cuando ya nadie los use |

## F2 · Identidad

| | |
|---|---|
| **Entrega** | Registro, login RS256, perfil, logout persistente, alta de `EMPLOYEE`, bootstrap de `ADMIN` |
| **Criterio de salida** | Un `CUSTOMER` no puede tocar endpoints de personal; el token revocado da `401` tras reiniciar |
| **Riesgo** | Cambiar el algoritmo del token invalida los tokens emitidos: se documenta el reinicio de sesiones |

## F3 · Catálogo

| | |
|---|---|
| **Entrega** | Menú público paginado y CRUD de categorías, productos y presentaciones |
| **Criterio de salida** | Una bebida con `500 ml` y `1.5 L` se publica y se vende igual que una pizza |
| **Riesgo** | Bajo: módulo nuevo sobre tablas ya migradas |

## F4 · Pedidos

| | |
|---|---|
| **Entrega** | Crear, listar, detallar y cancelar, con estados nuevos, paginación, snapshot y motivo |
| **Criterio de salida** | Un pedido creado hoy conserva nombre y precio aunque mañana cambie el menú |
| **Riesgo** | Medio: se reescribe la máquina de estados y los tests actuales de `Order` |

## F5 · Cobro

| | |
|---|---|
| **Entrega** | `complete` atómico con `cash_payments`, `PAID` y `DELIVERED`; rechazos `422`/`409` |
| **Criterio de salida** | RNF-01 y RNF-03 en verde; ningún camino a `DELIVERED` sin cobro |
| **Riesgo** | Alto: dinero. Se prueba con fallo forzado dentro de la transacción |

## F6 · Personal

| | |
|---|---|
| **Entrega** | Casos de uso `/staff` con transacciones: bandeja, confirmar, listo, cancelar con motivo |
| **Criterio de salida** | Flujo completo cliente → confirmar → listo → cobrar, sin lógica de negocio en controladores |
| **Riesgo** | Medio: se retiran los controladores que hoy llaman puertos directamente |

## F7 · Cierre

| | |
|---|---|
| **Entrega** | `openapi.json`, Postman, RNF-02, `data-model.md`, contrato definitivo, humo end-to-end y migración `V3` **contract** (US-610) |
| **Criterio de salida** | `./mvnw verify` verde con el contrato verificado y el humo pasando contra el laboratorio local |
| **Riesgo** | Bajo |

---

## F8 · Frontend (v2.1)

| | |
|---|---|
| **Entrega** | SPA Angular 22 en `frontend/`: US-701 ✅ (base, identidad y catálogo), US-702 ✅ (carrito y pedidos del cliente), US-703 ✅ (bandeja del personal) y US-705 (adaptación al contrato v2.0) |
| **Criterio de salida** | `npm run lint`, `npm test` y `npm run build` en verde; flujo cliente → personal funcionando contra la API local; sin referencias a la API v1 tras US-705 |
| **Riesgo** | Medio: se construye sobre la API v1 y necesita la adaptación US-705 cuando F2–F6 cierren. Las pantallas de administración del catálogo esperan a F2–F3 |

F8 avanza en paralelo a F2–F6: la capa de servicios del frontend (`core/api` y servicios por feature) es
la única que conoce rutas y modelos, para que el paso a la API v2.0 no obligue a rehacer pantallas.

---

## Qué no se hace

Todo lo de `requirements-v2.1.md` §9: domicilio, pasarelas, imágenes en S3, notificaciones, cupones,
inventario, facturación electrónica, refresh token y despliegue del frontend en AWS. Si alguna aparece en
una conversación, primero se aprueba una versión nueva de los requisitos.
