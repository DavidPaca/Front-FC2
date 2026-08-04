# Contrato de API — Proyección de Flujo de Caja Operativo (FCO econométrico)

> Documento para el equipo de frontend. Describe los **3 endpoints** que alimentan las
> pestañas **Flujo proyectado**, **Backtesting** y **Diagnóstico de modelos**
> (UI de referencia: `FlujoCajaOperativo.jsx`).

## 1. Modelo general

- La proyección la **precalcula** un script Python (`proyeccion_fco.py`) y la persiste en BD.
  **La API solo lee**; no ejecuta el modelo. Si no hay proyección para la fecha pedida →
  `404`.
- Las 3 vistas se sirven desde la **misma corrida** (un escenario = un mes objetivo). El
  selector **M / T / A** (1 / 3 / 12 meses) del front **rebana la senda mensual** que ya
  viene en la respuesta; no requiere llamadas distintas.
- **Generación recomendada:** `--horizonte 12` (una corrida de 12 meses alimenta las 3
  vistas). Por eso `horizonte` es **opcional** en los endpoints: si se omite, se usa la
  corrida más reciente para esa fecha.
- Base URL local (dev): `https://localhost:7048` · Swagger en `/swagger`.

### Envoltura de respuesta (común a todos)

Todas las respuestas usan `ResponseHandler` y **serialización camelCase**:

```json
{ "success": true, "message": "Operación exitosa", "data": { /* payload */ } }
```

En error: `{ "success": false, "message": "<motivo>" }` (con `data` ausente).

### Objeto `corrida` (común a las 3 respuestas)

| Campo | Tipo | Descripción |
|---|---|---|
| `corridaID` | int | Id de la corrida/escenario |
| `fechaProyeccion` | date-time ISO | Primer mes proyectado (mes objetivo). Ej: `2026-05-31T00:00:00` |
| `horizonte` | int | Meses de senda guardados (1 / 3 / 12) |
| `fechaBaseHistoria` | date-time ISO | Último corte contable usado (mes anterior) |
| `numCortesUsados` | int | Nº de cortes históricos que alimentaron el modelo |
| `saldoInicial` | decimal? | Saldo de la cuenta 11 al corte |
| `tieneBacktest` | bool | `true` si el mes objetivo ya ocurrió (hay valores reales) |
| `degNivel` | int? | Suficiencia de datos: 1 (amplia) … 4 (baja confianza) |
| `degNota` | string? | Nota explicativa del nivel |
| `fechaGeneracion` | date-time ISO | Cuándo se generó la corrida |

### Tipos y convenciones

- `tipo` de rubro: `"E"` = entrada, `"S"` = salida.
- Fechas: llegan como date-time ISO a medianoche (el componente de hora es `00:00:00`).
- Decimales: números JSON (no strings). Los campos con `?` pueden venir `null`.
- **Intervalos de confianza:** la API expone **ambas bandas** `lo80/hi80` y `lo95/hi95`.
  El front hoy usa **80%**; puede cambiar a 95% sin tocar backend.

---

## 2. `GET /api/ProyeccionFCO/GetFlujo` — Pestaña *Flujo proyectado*

Devuelve, por rubro, la **senda mensual** proyectada (con intervalos) y la **historia**
reciente.

**Query params**

| Param | Tipo | Obligatorio | Nota |
|---|---|:--:|---|
| `fecha` | date (`YYYY-MM-DD`) | ✅ | Mes objetivo (usar el fin de mes, ej. `2026-05-31`) |
| `horizonte` | int (1/3/12) | | Si se omite, corrida más reciente de esa fecha |

**`data`**

```json
{
  "corrida": { "corridaID": 7, "fechaProyeccion": "2026-05-31T00:00:00", "horizonte": 12,
    "fechaBaseHistoria": "2026-04-30T00:00:00", "numCortesUsados": 52,
    "saldoInicial": 64569351.00, "tieneBacktest": true,
    "degNivel": 2, "degNota": "52 cortes: tres o mas ciclos estacionales...",
    "fechaGeneracion": "2026-07-31T10:22:05" },
  "rubros": [
    {
      "rubroID": 41,
      "nombre": "Comisiones ganadas",
      "tipo": "E",
      "cuentas": "52",
      "modelo": "SeasonalNaive",
      "ultimoReal": 156923.00,
      "hist": [17882, 17192, 16751, 18257, 16970, 17963, 17343, 16242, 32920, 3768, 15736, 197895, 156923],
      "senda": [
        { "mesIndice": 1,  "mesProyectado": "2026-05-31T00:00:00", "proy": 17192.00,
          "lo80": -48957.00, "hi80": 83340.00, "lo95": -70110.00, "hi95": 104494.00 },
        { "mesIndice": 2,  "mesProyectado": "2026-06-30T00:00:00", "proy": 16751.00, "lo80": -49398.00, "hi80": 82899.00, "lo95": -70551.00, "hi95": 104053.00 }
        /* … hasta mesIndice = horizonte */
      ]
    }
    /* … un objeto por rubro (16 rubros) */
  ]
}
```

**Campos del rubro**

| Campo | Tipo | Descripción |
|---|---|---|
| `rubroID` | int | Id del rubro dentro de la corrida (une con `senda`) |
| `nombre` | string | Nombre del rubro |
| `tipo` | `"E"`/`"S"` | Entrada / salida |
| `cuentas` | string | Cuentas contables de origen |
| `modelo` | string | Modelo ganador (`AutoETS`/`AutoARIMA`/`SeasonalNaive`) |
| `ultimoReal` | decimal? | Último valor histórico observado |
| `hist` | decimal[] | Últimos ~13 valores reales (para sparkline) |
| `senda` | array | Punto por mes: `mesIndice`, `mesProyectado`, `proy`, `lo80/hi80/lo95/hi95` |

### Cómo derivar los agregados M / T / A en el front

Para el horizonte `k` (M=1, T=3, A=12), por rubro, a partir de la `senda`:

```
proyK   = Σ  senda[i].proy                 (i = 0 … k-1)
semi_i  = (senda[i].hi80 - senda[i].lo80) / 2
sigmaK  = sqrt( Σ semi_i² )                 (suma en cuadratura, no lineal)
loK     = proyK - sigmaK
hiK     = proyK + sigmaK
```

Totales de la vista: `totalEntradas = Σ proyK (tipo E)`, `totalSalidas = Σ proyK (tipo S)`,
`flujoNeto = totalEntradas − totalSalidas`. La *senda de posición* = `saldoInicial` más el
flujo neto acumulado mes a mes.

---

## 3. `GET /api/ProyeccionFCO/GetBacktesting` — Pestaña *Backtesting*

Devuelve, por rubro, la **proyección del mes objetivo (mes 1)** y el **valor real**. El
front deriva error, z-score, dentro/fuera y confianza (fórmulas abajo).

> Solo tiene sentido cuando `corrida.tieneBacktest = true`. Si es `false`, `real` viene
> `null` en todos los rubros y el front muestra el estado "Backtesting no disponible".

**Query params:** `fecha` (obligatorio), `horizonte` (opcional).

**`data`**

```json
{
  "corrida": { "corridaID": 7, "tieneBacktest": true, "fechaProyeccion": "2026-05-31T00:00:00", "...": "..." },
  "rubros": [
    { "nombre": "Comisiones ganadas", "tipo": "E", "modelo": "SeasonalNaive",
      "mase": 1.5086, "lbP": 0.4038,
      "proy": 17192.00, "lo80": -48957.00, "hi80": 83340.00, "lo95": -70110.00, "hi95": 104494.00,
      "real": 167353.00 }
    /* … un objeto por rubro */
  ]
}
```

**Campos del rubro**

| Campo | Tipo | Descripción |
|---|---|---|
| `nombre`, `tipo`, `modelo` | | Identidad del rubro y modelo ganador |
| `mase`, `lbP` | decimal? | Insumos para la etiqueta de confianza |
| `proy` | decimal | Proyección del mes objetivo (mes 1) |
| `lo80/hi80/lo95/hi95` | decimal? | Intervalo de la proyección del mes 1 |
| `real` | decimal? | Valor realizado del mes objetivo (`null` si aún no ocurrió) |

### Derivaciones del front (por rubro)

Usando la banda activa (80% por defecto → `hi80/lo80`):

```
sd     = (hi80 - lo80) / 2
err    = real - proy
z      = sd > 0 ? err / sd : 0
dentro = (lo80 <= real && real <= hi80)      // ¿el real cayó dentro del intervalo?
```

**Etiqueta de confianza** `conf` (combina capacidad predictiva y diagnóstico de residuos):

```
if (mase == null || mase >= 1.0)  -> "Baja"   ("No supera al modelo ingenuo")
else if (lbP != null && lbP<0.05) -> "Media"  ("Residuos con estructura remanente")
else if (mase < 0.7)              -> "Alta"   ("Buen ajuste fuera de muestra")
else                              -> "Media"  ("Ajuste aceptable")
```

**Totales:** `entP/salP = Σ proy`, `entR/salR = Σ real` por tipo; `netoP = entP − salP`,
`netoR = entR − salR`, `errNeto = netoR − netoP`.

---

## 4. `GET /api/ProyeccionFCO/GetDiagnostico` — Pestaña *Diagnóstico de modelos*

Devuelve, por rubro, el **MASE de cada candidato**, el **ganador**, sMAPE y Ljung-Box.
Es la selección por validación cruzada de origen móvil (12 ventanas, horizonte 1).

**Query params:** `fecha` (obligatorio), `horizonte` (opcional).

**`data`**

```json
{
  "corrida": { "corridaID": 7, "numCortesUsados": 52, "...": "..." },
  "rubros": [
    { "nombre": "Amortizacion obligaciones financieras", "tipo": "S",
      "nObs": 51, "maseEts": 0.681, "maseArima": 0.768, "maseNaive": 1.547,
      "modelo": "AutoETS", "mase": 0.6809, "smape": 66.69, "lbP": 0.4092 }
    /* … un objeto por rubro */
  ]
}
```

**Campos del rubro**

| Campo | Tipo | Columna en la UI |
|---|---|---|
| `nombre` | string | Rubro |
| `nObs` | int? | Obs. |
| `maseEts` | decimal? | AutoETS |
| `maseArima` | decimal? | AutoARIMA |
| `maseNaive` | decimal? | Ingenua est. |
| `modelo` | string | Ganador (el de menor MASE) |
| `mase` | decimal? | MASE del ganador |
| `smape` | decimal? | sMAPE |
| `lbP` | decimal? | Ljung-Box (p-valor) |

La etiqueta de **Confianza** se calcula con el mismo `conf(mase, lbP)` de la §3.

---

## 5. Respuestas de error

| HTTP | Cuándo | Cuerpo |
|---|---|---|
| `400` | (Reservado) parámetros inválidos | `{ "success": false, "message": "..." }` |
| `404` | No existe corrida precalculada para `fecha` (+`horizonte`) | `{ "success": false, "message": "No existe proyeccion precalculada para 2026-05-31. Ejecute el script..." }` |
| `500` | Error interno | `{ "success": false, "message": "Error al obtener ...: <detalle>" }` |

---

## 6. Notas para el front

- Los endpoints devuelven **datos crudos**; la **confianza, z-score, dentro/fuera, agregados
  M/T/A y totales los calcula el front** (fórmulas en §2 y §3). Así el backend no impone
  supuestos de presentación.
- `tipo` es `"E"`/`"S"`; el orden de `rubros` viene por `tipo, nombre`.
- Para replicar la UI de referencia: llamar `GetFlujo?fecha=<mes>&horizonte=12` una vez y
  rebanar M/T/A; llamar `GetBacktesting` y `GetDiagnostico` con la misma `fecha`.
- Las fechas de escenario disponibles dependen de qué corridas se hayan generado; el front
  puede ofrecer un selector de `fecha` con los meses que existan en BD.
