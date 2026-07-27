# Contrato de Servicios — Gestión de Riesgo de Liquidez (Miller-Orr)

Contrato para el equipo **backend**. Consumido por el módulo `src/modulos/gestionRiesgo`.

> **Modelo de responsabilidad — Opción A (acordada).**
> El **cálculo** Miller-Orr (L/Z/H, estado, redistribución, pruebas de estrés) vive en el **front** (`src/modulos/gestionRiesgo/utils/millerOrr.ts`), que es la **especificación ejecutable**. El **backend** se encarga de: (1) entregar los **datos históricos** y estadísticas, (2) **persistir** la calibración cuando el usuario lo pida. El recálculo es **en vivo** en el front; **guardar es una acción explícita** (botón "Guardar cálculos"). No hay doble implementación del algoritmo.

- **Módulo front:** `src/modulos/gestionRiesgo`
- **Service front:** `src/services/gestionRiesgoService.tsx`
- **Tipos front:** `src/types/gestionRiesgo.ts`
- **Spec ejecutable del cálculo:** `src/modulos/gestionRiesgo/utils/millerOrr.ts`

## 1. Mapa pestaña → servicio

| Pestaña del front | Servicio |
|-------------------|----------|
| 1. Datos del Modelo | `GET /GestionRiesgo/GetDatosModelo` |
| 2. Supuestos y Parámetros | `GET …ParametrosGlobales`, `GET …Overrides` (cargar); se persisten con GuardarCupos |
| 3. Cupos por Oficina | cálculo **en el front**; persistencia con `POST /GestionRiesgo/GuardarCupos` |
| 4. Exposición al Riesgo | cálculo **en el front** (misma vista) |

Solo **3 endpoints de lectura** + **1 de guardado**. La redistribución y las pruebas de estrés **no son endpoints**: se calculan en el front (ver §5).

## 2. Convenciones

- **Base URL:** `REACT_APP_API_URL` (API_FC) + ruta. Ej.: `https://localhost:7048/api/GestionRiesgo/GetDatosModelo`.
- **Auth:** JWT `Authorization: Bearer <token>` (interceptor `authInterceptor`, igual que Agencia/Escenario). El backend obtiene institución/usuario del token para el multi-tenant.
- **Formato:** JSON, camelCase; cifras monetarias en **USD reales** — mismo formato que las tablas fuente (`MovimientosCajaOficina`, `CupoEfectivo`), sin escalado en ningún borde (ver §6, frontera de unidades).
- **Enums como string** (obs. 4): registrar `JsonStringEnumConverter` para que `estado` salga `"EnRango"`, no `3`.
- **Casing L/Z/H/Lbase** (obs. 5): se **mantienen en mayúscula** por ser la notación del modelo Miller-Orr y coincidir con la UI. El backend debe forzarlo con `[JsonPropertyName("L")]`, `[JsonPropertyName("Lbase")]`, etc. (los demás campos —`sig2`, `var95`, `b`, `i`, `ingProm`…— no requieren anotación).
- **Error** (obs. 6): unificar envelope a `{ "message": string, "detalle"?: string }` en 4xx/5xx.
- **401** (obs. 7): el front lo contempla solo si el módulo es realmente autenticado. Si el pipeline aún no valida el token (`UseAuthentication` ausente), el front no esperará 401 hasta que se habilite.

### Enum `EstadoRiesgo`

| `EstadoRiesgo` | Condición sobre el saldo `bal` |
|----------------|-------------------------------|
| `EnRango` | `L < bal < 0.9·H` |
| `SobreMaximo` | `bal ≥ H` |
| `CercaMaximo` | `0.9·H ≤ bal < H` |
| `BajoMinimo` | `0.8·L < bal ≤ L` |
| `Critico` | `bal ≤ 0.8·L` |

## 3. Fórmulas Miller-Orr (referencia — el backend NO las recalcula bajo Opción A)

Se incluyen para trazabilidad y validación. Parámetros: `b` (costo fijo, USD), `i` (tasa diaria en %/día, ej. `0.038`), `Lbase` (mínimo base, USD), `scale` (×).

```
i_efectiva = i / 100
σ²_prom    = promedio de σ² sobre todas las agencias
σ²_ag      = override.sig2 ?? σ² histórico
L_ag       = override.L ?? (Lbase · (σ²_ag / σ²_prom) · scale)
Spread     = 3 · (3 · b · σ²_ag / (4 · i_efectiva))^(1/3)
Z          = L_ag + Spread / 3
H          = L_ag + Spread
σ_ag       = sqrt(σ²_ag)
VaR95      = σ_ag · 1.645
probDeficit   = clamp( (1 − (bal − L)/(2·σ_ag)) · 100 , 0 , 100 )
distanciaLPct = (bal − L) / L · 100
```

### Vector de prueba canónico (obs. 10)

Generado ejecutando `millerOrr.ts` (reemplaza al ejemplo anterior, que era inconsistente).

**Núcleo** `millerOrr(b, sig2, i_efectiva, L)` con `b=25, sig2=18500, i_efectiva=0.00038, L=200`:

| spread | Z | H |
|--------|-----|-----|
| 2910.17 | 1170.06 | 3110.17 |

**Escenario multi-agencia** — globals `b=25, i=0.038, Lbase=200, scale=1.0`, sin overrides, `σ²_prom = 20866.67`:

| agenciaID | sig2 | saldo | L | Z | H | spread | var95 | estado |
|-----------|------|-------|-------|--------|--------|--------|--------|--------|
| 1 | 18500 | 820 | 177.32 | 1147.37 | 3087.48 | 2910.17 | 223.74 | EnRango |
| 2 | 8100 | 180 | 77.64 | 814.24 | 2287.45 | 2209.81 | 148.05 | EnRango |
| 3 | 36000 | 1240 | 345.05 | 1556.13 | 3978.29 | 3633.24 | 312.12 | EnRango |

> Si en el futuro se optara por cálculo en el backend, este vector es el fixture de paridad. Bajo Opción A sirve como documentación de la spec.
>
> **Nota de unidades:** las funciones de `millerOrr.ts` son agnósticas a escala — este vector es una prueba matemática pura (validada en `millerOrr.test.ts`) y sus cifras no necesitan reinterpretarse en K ni en ningún otro múltiplo. En producción se alimentan directamente con los montos en USD reales que entregan `MovimientosCajaOficina`/`CupoEfectivo`, sin ningún factor de conversión.

---

## 4. Endpoints

### 4.1 `GET /GestionRiesgo/GetDatosModelo`

Estadísticas históricas por agencia + agregados (pestaña 1). **Fuente:** `MovimientosCajaOficina`.

**Query params**

| Param | Tipo | Req. | Descripción |
|-------|------|------|-------------|
| `fechaCorte` | string (`YYYY-MM-DD`) | No | Fecha de corte del período. Ver nota de `FechaID` abajo. |
| `ventanaDias` | number | No | Ventana de días hábiles para estimar σ². Default `90`. |

**Response `200` — `DatosModeloResponseDTO`**

```json
{
  "agencias": [
    { "agenciaID": 1, "nombre": "Agencia Loja", "ingProm": 180000, "egrProm": 162000,
      "sig2": 18500000000, "obs": 90, "maxFlujoPos": 324000, "maxFlujoNeg": -308000, "saldoActual": 820000 }
  ],
  "distribucion": [
    { "label": "−20.000", "rangoDesde": -40000, "rangoHasta": -20000, "porcentaje": 12 }
  ],
  "volatilidadSemanal": [ { "dia": "Lunes", "factor": 1.38 } ],
  "resumen": {
    "agenciasAnalizadas": 12, "totalObservaciones": 1080, "flujoPromedioDiario": 48200,
    "sigmaPromedio": 148000, "diaMayorVolatilidad": "Lunes", "agenciasAltoRiesgo": 3, "coefAsimetria": 0.14
  }
}
```

`agencias[]` = `DatoAgenciaDTO`: `agenciaID`, `nombre`, `ingProm`, `egrProm`, `sig2`, `obs`, `maxFlujoPos`, `maxFlujoNeg` (negativo), `saldoActual`. Todas en USD reales (salvo `agenciaID`, `nombre`, `obs`).

> **Unidades (obs. 9, resuelto):** las tablas fuente están en USD reales (`money`/`decimal`) y el backend las entrega **tal cual, sin conversión de escala**. `σ²` se calcula sobre `(Ingresos − Egresos)` en USD reales. Esto elimina el paso de conversión ÷1000 que se había planteado inicialmente: front y backend comparten la misma unidad de principio a fin.
>
> **`FechaID` (obs. 12):** `MovimientosCajaOficina.FechaID` es entero y no hay `Dim_Fecha`. El backend define cómo decodifica `FechaID` ↔ fecha real (¿smart key `YYYYMMDD`?) para mapear `fechaCorte` y derivar `volatilidadSemanal` (día de semana). Si `distribucion`/`volatilidadSemanal` no se pueden calcular al inicio, pueden omitirse (arrays vacíos) y el front degrada la vista.

### 4.2 `GET /GestionRiesgo/GetParametrosGlobales`

Carga los parámetros globales persistidos. **Fuente (obs. 8):** fila nivel institución de `CupoEfectivo` (`CostoFijoTransaccion`→`b`, `CostoOportunidad`→`i`, etc.).

**Response `200` — `ParametrosGlobalesDTO`**

```json
{ "parametroID": 1, "b": 25, "i": 0.038, "Lbase": 200000, "scale": 1.0,
  "actualizadoPor": "usuario@coop.ec", "fechaActualizacion": "2026-07-17T10:00:00Z" }
```

Si no hay registro previo, devolver los valores por defecto (`b=25, i=0.038, Lbase=200000, scale=1.0`) o `404` (el front usa defaults).

### 4.3 `GET /GestionRiesgo/GetOverrides`

Overrides σ²/L por agencia persistidos. **Fuente (obs. 8):** filas nivel agencia de `CupoEfectivo`. Solo agencias con override.

**Response `200` — `OverrideAgenciaDTO[]`**

```json
[ { "agenciaID": 6, "sig2": 40000000000, "L": null },
  { "agenciaID": 9, "sig2": null,  "L": 350000 } ]
```

`sig2`/`L` nullable (`null` = usar valor calculado/histórico).

### 4.4 `POST /GestionRiesgo/GuardarCupos`

**Único punto de guardado.** Persiste la calibración completa que el front calculó. Disparado por "Guardar cálculos". **Destino (obs. 8):** `CupoEfectivo` — `parametros` → fila institución; `overrides`+`cupos` → filas agencia (`LimiteInferior`=L, `SaldoOptimo`=Z, `LimiteSuperior`=H, `VarianzaFlujoDiario`=σ², `CalibradoPorID`/`FechaCalibracion` = auditoría).

**Request — `GuardarCuposRequestDTO`**

```json
{
  "fechaCorte": "2026-03-31",
  "parametros": { "b": 25, "i": 0.038, "Lbase": 200000, "scale": 1.0 },
  "overrides": [ { "agenciaID": 6, "sig2": 40000000000, "L": null } ],
  "cupos": [
    { "agenciaID": 1, "nombre": "Agencia Loja", "saldo": 350000, "sig2": 18500000000,
      "L": 200000, "Z": 297006, "H": 491017, "spread": 291017,
      "estado": "EnRango", "accion": "Sin acción", "distanciaLPct": 75.0,
      "var95": 223745, "probDeficit": 44.9 }
  ]
}
```

| Campo | Tipo | Req. | Descripción |
|-------|------|------|-------------|
| `fechaCorte` | string | No | Fecha de corte de la calibración. |
| `parametros` | ParametrosGlobalesRequestDTO | Sí | Parámetros aplicados. |
| `overrides` | OverrideAgenciaDTO[] | Sí | Overrides (puede ir `[]`). |
| `cupos` | CupoAgenciaDTO[] | Sí | Cupos ya calculados por el front (persistir tal cual). |

**Response `200` — `GuardarCuposResponseDTO`**

```json
{ "guardado": true, "calibracionID": 42, "fechaCalibracion": "2026-07-17T10:05:00Z",
  "registrosAfectados": 13, "mensaje": "Calibración guardada" }
```

**`cupos[]` = `CupoAgenciaDTO`**

| Campo | Tipo | Descripción |
|-------|------|-------------|
| `agenciaID` / `nombre` | number / string | Agencia. |
| `saldo` | number | Saldo usado (USD). |
| `sig2` | number | σ² efectiva. |
| `L` / `Z` / `H` | number | Cupo mínimo/óptimo/máximo (USD). |
| `spread` | number | H − L. |
| `estado` | EstadoRiesgo | Estado de riesgo. |
| `accion` | string | Acción recomendada (texto). |
| `distanciaLPct` | number | % del saldo respecto a L. |
| `var95` | number | VaR 95% a 1 día (USD). |
| `probDeficit` | number | Probabilidad de déficit (%). |

> **`GuardarCupos` recibe el estado completo (obs. 13):** es intencional. El front siempre manda `parametros`/`overrides`/`cupos` porque el cálculo vive ahí; el backend solo persiste, no recalcula.

---

## 5. Cálculo en el front (no son endpoints) — spec para trazabilidad

Estas secciones se calculan en `millerOrr.ts` + `gestionRiesgoService.ts (construirVistaCupos)` y **no** las reproduce el backend. Se documentan para que negocio las valide (obs. 3).

**Redistribución** (`redistribucion[]`): se separan las agencias con **excedente** (`bal > H`, ordenadas por excedente desc.) y con **déficit** (`bal < L`, ordenadas por necesidad `Z−bal` desc.). Por cada déficit se propone una **transferencia** desde la agencia de mayor excedente (o "Bóveda Central" si no hay), monto `Z − bal`. Por cada excedente se propone **invertir** el monto `bal − Z`. Se identifican por `origenAgenciaID`/`destinoAgenciaID` (obs. 11), con nombres para display; `null` = contraparte externa (Bóveda/Inversiones).

**Pruebas de estrés** (`pruebasEstres[]`): set **fijo** de 4 escenarios con shock `0, −0.20, −0.40, −0.60` aplicado a los saldos. Por escenario: `agenciasDeficit` = conteo con `bal·(1+shock) < L`; `brechaLiquidez` = `Σ max(0, Z − bal·(1+shock))`. **Pendiente de negocio:** confirmar si este set debe ser configurable y quién lo define.

---

## 6. Resolución de las 13 observaciones

| # | Observación | Resolución |
|---|-------------|-----------|
| 1 | `MovimientosCajaOficina` vacía | **Pendiente de ustedes/ops:** definir quién/cuándo puebla la tabla. Interín: fallback del front. |
| 2 | Dueño del cálculo | **Opción A:** cálculo en el front; backend entrega datos + persiste. Sin doble implementación. |
| 3 | Redistribución/estrés sub-especificadas | Especificadas en §5; `millerOrr.ts` es la spec ejecutable. Set de estrés a validar por negocio. |
| 4 | Enums como número | Registrar `JsonStringEnumConverter`. |
| 5 | Casing `L/Z/H/Lbase` | Se mantienen en mayúscula; backend con `[JsonPropertyName]`. |
| 6 | Formato de error | Envelope `{ message, detalle? }`. |
| 7 | 401 no se emite | El front no espera 401 hasta que se habilite `UseAuthentication`. |
| 8 | Reutilizar `CupoEfectivo` | Adoptado: params→fila institución, overrides+cupos→filas agencia; auditoría de `CalibradoPorID`/`FechaCalibracion`. |
| 9 | Frontera de unidades K↔USD | **Actualizado:** se eliminó la escala K. Todo el módulo (front y contrato) trabaja en USD reales; no hay conversión ÷1000 en ningún borde. |
| 10 | Ejemplo no reproducible | Corregido: vector canónico generado por `millerOrr.ts` (§3). |
| 11 | Redistribución por nombre | Cambiado a `origenAgenciaID`/`destinoAgenciaID` (+ nombres para display). |
| 12 | `fechaCorte` vs `FechaID` | El backend define el mapeo `FechaID`↔fecha; agregados opcionales si no hay `Dim_Fecha`. |
| 13 | `GuardarCupos` recibe estado completo | Intencional; el backend solo persiste. |
