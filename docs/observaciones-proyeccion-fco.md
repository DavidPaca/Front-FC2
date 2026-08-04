# Observaciones al contrato — Proyección de Flujo de Caja Operativo (`ProyeccionFCO`)

Notas del equipo **frontend** tras integrar los tres endpoints de [ContratoProyeccionFCO.md](ContratoProyeccionFCO.md) en el módulo `src/modulos/reportes/FlujoCajaOperativoEstadistico.tsx`.

**Estado: integración completa y funcionando.** Los tres endpoints responden correctamente y las cifras de la pantalla cuadran con los payloads. Las observaciones de abajo son mejoras, no bloqueos.

- **Service front:** `src/services/flujoCajaOperativoEstadisticoService.tsx`
- **Tipos front:** `src/types/flujoCajaOperativoEstadistico.ts`
- **Ruta:** `/Dashboard/Reportes/FlujoCajaOperativoEstadistico`

## 1. Lo que el front resuelve por su cuenta

Conforme a §2 y §6 del contrato, estas derivaciones viven en el front y **no** se piden al backend:

| Derivación | Dónde |
|---|---|
| Agregados Mensual / Trimestral / Anual (suma de `proy` + sigma **en cuadratura**) | `agregarSenda()` en el service |
| Sigma del flujo neto agregado, por horizonte | `sigmaDeRubros()` |
| Etiquetas del rango ("mayo 2026 a julio 2026") | `etiquetaHorizonte()`, desde `senda[i].mesProyectado` |
| Semáforo de confianza `conf(mase, lbP)` | `utils/flujoEstadistico.ts` |
| Error, z-score, dentro/fuera, cobertura, contribución al error, factor de compensación | `construirBacktest()` |
| Senda agregada del gráfico de abanico | `construirSenda()` |

Se llama siempre con **`horizonte=12`**: una sola corrida alimenta las tres pestañas y el selector Mensual/Trimestral/Anual **no dispara peticiones** (verificado en el panel de red).

## 2. Observaciones

### 2.1 Falta un endpoint que liste las corridas disponibles — **la más importante**

El Select "Período a proyectar" no tiene de dónde leer qué corridas existen en BD. Hoy está resuelto con una constante en el front:

```ts
const PERIODOS_DISPONIBLES: PeriodoProyeccionDTO[] = [
    { periodo: "2026-05", etiqueta: "Mayo 2026",  fecha: "2026-05-31" },
    { periodo: "2026-06", etiqueta: "Junio 2026", fecha: "2026-06-30" },
];
```

Eso **no escala a producción ni al multi-institución**: cada vez que se genere una corrida nueva habría que desplegar el front. Se propone:

```
GET /api/ProyeccionFCO/GetCorridas
→ [ { "corridaID": 3, "fechaProyeccion": "2026-05-31T00:00:00",
      "horizonte": 12, "tieneBacktest": true, "fechaGeneracion": "..." } ]
```

Ordenado ascendentemente por `fechaProyeccion`; el front preselecciona el último.

### 2.2 `GetFlujo` no incluye `mase` ni `lbP`

La tabla de *Flujo proyectado* tiene columnas **MASE** y **Confianza**, y el semáforo `conf()` necesita ambos campos. Como `GetFlujo` no los trae, el front se ve obligado a llamar también a `GetDiagnostico` y cruzar por `nombre` solo para pintar esas dos columnas.

Incluir `mase` y `lbP` en cada rubro de `GetFlujo` ahorraría una petición completa. (Hoy funciona: si `GetDiagnostico` falla, esas dos columnas degradan a "—" sin romper la pantalla.)

### 2.3 `GetDiagnostico` no incluye `cuentas`

La tabla de diagnóstico muestra la cuenta contable bajo el nombre del rubro. Como ese campo solo viene en `GetFlujo`, el front lo cruza por `nombre`. Sería más limpio incluir `cuentas` también en `GetDiagnostico`.

### 2.4 El cruce entre endpoints se hace por `nombre`, no por id

`rubroID` solo aparece en `GetFlujo`; `GetDiagnostico` y `GetBacktesting` identifican el rubro por `nombre`. Verificamos que los 16 nombres coinciden exactamente entre los tres endpoints, así que el cruce es fiable hoy — pero es frágil ante cualquier cambio de tildes, guiones o mayúsculas.

**Sugerencia:** exponer `rubroID` en los tres endpoints y cruzar por id.

### 2.5 No hay institución ni autenticación

El contrato no menciona el multi-institución y hoy los endpoints responden **sin token**. La pantalla está pensada para varias cooperativas, así que hace falta definir cómo se filtra: se asume que el backend tomará la institución del **JWT**, igual que se acordó en [contrato-gestion-riesgo.md](contrato-gestion-riesgo.md) §2. El front ya envía el `Authorization: Bearer` vía `authInterceptor` en cuanto exista la cookie.

### 2.6 `rubrosNoCalculables` no existe en la API

La pantalla muestra un panel con los rubros que la base no permite estimar y su motivo (préstamos de instituciones financieras, recuperación de cuentas por cobrar, retiros brutos, castigos de cartera). Hoy es una constante en el service. Si esa lista varía por institución, debería venir del backend.

### 2.7 Detalles menores

- **Acentos:** los nombres llegan sin tildes (`"Captacion neta - ahorro a la vista"`, `"Desembolsos de credito"`) y así se muestran en pantalla. Si se corrigen en BD, el front los tomará automáticamente.
- **`degNota`** llega con el texto completo y se muestra tal cual en "Restricción muestral". Correcto.
- **Bandas al 95%:** la API ya las entrega (`lo95`/`hi95`) pero el front usa solo el 80%. Queda listo para ofrecer un selector 80/95 sin tocar backend.

## 3. Contraste de cifras (Mayo 2026, horizonte Mensual)

Validado contra el payload de `GetFlujo?fecha=2026-05-31&horizonte=12`:

| Indicador | Pantalla |
|---|---|
| Saldo inicial | 64.569.351 |
| Total entradas | 10.710.576 |
| Total salidas | 12.178.298 |
| Flujo neto | −1.467.723 |
| Saldo final estimado | 63.101.629 |

Y contra `GetBacktesting` del mismo período:

| Indicador | Pantalla |
|---|---|
| Flujo neto proyectado | −1.467.723 |
| Flujo neto real | −253.150 |
| Error del neto | +1.214.573 (5,82% del flujo bruto) |
| Cobertura del intervalo 80% | 14 de 16 (88%) |
| Desviación media | 0,57 σ |

> La cobertura observada (88%) por encima del 80% teórico y una desviación media de 0,57σ frente a los ~0,80 de un intervalo bien calibrado indican que **las bandas están algo anchas**: el modelo es prudente. La pantalla ya lo advierte al usuario.
