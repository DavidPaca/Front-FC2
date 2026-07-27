# Respuesta a las observaciones del backend (Gestión de Riesgo de Liquidez, Miller-Orr)

**De:** equipo frontend · **Para:** equipo backend
**Ref:** `docs/observaciones-gestion-riesgo.md`, `docs/contrato-gestion-riesgo.md`

Respondemos en el mismo orden y numeración del documento de observaciones. Para cada punto
indicamos si ya está resuelto (con la referencia exacta en el contrato y en el código), si
depende de una decisión de backend/ops, o si generó una acción nueva de nuestro lado.

## 🔴 De fondo (bloqueantes)

**1. Datos históricos (`MovimientosCajaOficina` vacía).** No es accionable desde el frontend.
Confirmamos que mientras la tabla esté vacía seguiremos operando con los datos mock ya aislados
en `src/services/gestionRiesgoService.tsx` (`AGENCIAS_FALLBACK` / `augmentAgencia`), sin bloquear
el resto del módulo. **Pregunta abierta para ustedes/ops:** quién y cuándo puebla la tabla — no
podemos estimar fecha de integración real sin esa respuesta.

**2. Dueño del cálculo.** Confirmado: **Opción A**. El cálculo Miller-Orr (L/Z/H, estado,
redistribución, pruebas de estrés) vive en el frontend, en
`src/modulos/gestionRiesgo/utils/millerOrr.ts` (fórmulas núcleo) y
`src/services/gestionRiesgoService.tsx` (`construirVistaCupos`, líneas 156-263: redistribución y
escenarios de estrés). El backend solo entrega datos históricos y persiste (`POST GuardarCupos`).
Ya es el comportamiento real del código, no requiere cambios. Ver `docs/contrato-gestion-riesgo.md`
línea 5-6 y 216.

**3. Algoritmo de redistribución y pruebas de estrés.** Ya especificado en
`docs/contrato-gestion-riesgo.md` §5 (líneas 201-208) y coincide con la implementación real en
`gestionRiesgoService.tsx` líneas 200-249. Sobre la pregunta de si el set de 4 escenarios de
estrés debe ser configurable: **decidimos mantenerlo fijo** (Base 0%, Retiro Masivo -20%, Corte de
Liquidez -40%, Severo -60%), tal como está hoy hardcodeado. No se prevé UI de configuración por
ahora.

## 🟠 Contrato técnico

**4. Enums como string.** Confirmado y sin impacto en frontend: nuestros tipos ya esperan
`estado` como string (`EstadoRiesgo` en `src/types/gestionRiesgo.ts` línea 79), no como número.
Cuando el backend registre `JsonStringEnumConverter`, quedamos alineados sin cambios de nuestro
lado.

**5. Casing `L`/`Z`/`H`/`Lbase`.** Confirmado: se mantienen en **mayúscula**. Ya es así en todo
el tipado (`GlobalParams.Lbase`, `MillerOrrResult.L/Z/H`, `CupoAgenciaDTO.L/Z/H`, etc., en
`src/types/gestionRiesgo.ts`). Por favor anoten `[JsonPropertyName]` en el backend como se
propuso.

**6. Formato de error `{message, detalle}`.** Sin objeción. El frontend no depende de parsear
un shape estricto de error hoy: los servicios de este módulo (`gestionRiesgoService.tsx`)
capturan cualquier error y caen a datos mock/simulados, y el interceptor global
(`src/interceptors/authInterceptor.js` líneas 36-58) solo reacciona a `status 401` y a errores de
red — no a la forma del body. Cuando unifiquen el envelope no rompe nada existente.

**7. 401 no emitido hoy.** Sin objeción. El frontend ya maneja 401 de forma genérica en el
interceptor global (redirige a `/login`), pero no lo *espera* activamente en este módulo. Si el
módulo termina siendo autenticado, no requiere cambios adicionales de nuestro lado — el manejo ya
existe a nivel de aplicación.

**8. Reutilizar `CupoEfectivo`.** Decisión puramente de backend/BD, no cambia el contrato
consumido por el frontend. Sin objeción.

## 🟡 Persistencia y unidades

**9. Frontera de unidades K ↔ USD — actualizado.** Decidimos eliminar la escala K por completo:
el frontend ahora trabaja de punta a punta en **USD reales**, igual que las tablas fuente
(`MovimientosCajaOficina`, `CupoEfectivo`, `money`/`decimal`). Esto simplifica la integración porque
**ya no hay ningún factor de conversión ÷1000/×1000 en el borde** — el backend puede entregar y
recibir los montos tal cual están en la base.
- `src/types/gestionRiesgo.ts` (`AgenciaRiesgoDTO`, `GlobalParams`) y
  `src/modulos/gestionRiesgo/utils/millerOrr.ts`: comentarios actualizados para reflejar que todas
  las cifras (incluido `b`) están en USD reales.
- Datos mock/fallback del servicio (`AGENCIAS_FALLBACK`, `augmentAgencia`, `DEFAULT_GLOBALS`) y la
  UI (formateador `fUSD`, inputs de `SupuestosParametros`/`CuposOficina`) se actualizaron para
  mostrar y editar montos completos (ej. `$820.000`), no abreviados en miles.
- `sig2` sigue siendo la varianza de `(Ingresos − Egresos)`, ahora calculada directamente sobre
  USD reales, sin dividir entre 1000.

**10. Vector de prueba canónico no reproducible.** Corregido. El ejemplo original
(`spread: 2177`) era inconsistente con `var95`. El valor recalculado ejecutando `millerOrr.ts` es
`spread≈2910.17, Z≈1170.06, H≈3110.17` (con `b=25, sig2=18500, i_efectiva=0.00038, L=200`), ya
documentado en `docs/contrato-gestion-riesgo.md` (sección "Vector de prueba canónico"). Además,
creamos un **test automatizado ejecutable** que lo valida en cada build:
`src/modulos/gestionRiesgo/utils/millerOrr.test.ts` (8 casos: núcleo, escenario multi-agencia de 3
agencias, y los 5 umbrales de `riskStatus`). Pueden correrlo con
`npx react-scripts test millerOrr.test.ts --watchAll=false` para verificar paridad si en algún
momento se decide reimplementar el cálculo en backend.

## ⚠️ Consistencia del ejemplo

Cubierto por el punto 10 arriba.

## 🔵 Menores

**11. `redistribucion` con IDs, no nombres.** Ya implementado así:
`MovimientoRedistribucionDTO` (`src/types/gestionRiesgo.ts` líneas 206-213) usa
`origenAgenciaID`/`destinoAgenciaID` (`number | null`), con `origenNombre`/`destinoNombre` solo
como campos de display. Sin cambios pendientes.

**12. `fechaCorte` vs `FechaID`.** No accionable desde frontend — depende de que ustedes definan
el mapeo `FechaID` ↔ fecha real (o confirmen que no existe `Dim_Fecha`). Nuestro tipo
`DatosModeloResponseDTO` ya contempla que `distribucion`/`volatilidadSemanal` puedan venir
vacíos/ausentes si no se pueden calcular; la UI puede degradar la vista en ese caso. **Pregunta
abierta:** ¿`FechaID` es una smart key `YYYYMMDD` o hace falta una dimensión de fecha nueva?

**13. `GuardarCupos` recibe el estado completo en el body.** Confirmado, es intencional: el
frontend siempre envía `parametros`/`overrides`/`cupos` completos porque el cálculo vive ahí
(Opción A, punto 2). Los endpoints `Get*` son solo para cargar datos al abrir la pantalla, no una
precondición para calcular ni para guardar.

---

**Resumen de acciones de nuestro lado ya aplicadas en este ciclo:**
- Test automatizado del vector canónico: `src/modulos/gestionRiesgo/utils/millerOrr.test.ts`.
- Eliminada la escala K: todo el módulo (tipos, servicio, UI) trabaja en USD reales — ver punto 9.

**Pendientes que dependen de backend/ops (no bloquean al frontend):**
- Punto 1: quién/cuándo puebla `MovimientosCajaOficina`.
- Punto 12: definición del mapeo `FechaID` ↔ fecha real.
