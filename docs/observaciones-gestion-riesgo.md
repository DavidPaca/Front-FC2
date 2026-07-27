# Observaciones al contrato de Gestión de Riesgo de Liquidez (Miller-Orr)

**De:** equipo backend · **Para:** equipo frontend
**Ref:** `Docs/contrato-gestion-riesgo.md`
**Base verificada:** `idce_cashflow_xavier` + configuración actual de `API-FC-Xavier`

Revisamos el contrato contra la base de datos real y contra cómo está hoy configurado el API.
Ordenadas por impacto. Varias no son objeciones al diseño del front, sino cosas a cerrar entre
ambos equipos antes de poder cumplir el contrato al pie de la letra.

## 🔴 De fondo (bloqueantes)

**1. Los datos históricos todavía no existen.** `GetDatosModelo` y `CalcularCupos` se alimentan de
`MovimientosCajaOficina`, que está **vacía (0 filas)**. La estructura sirve para lo que pide el
contrato (`IngresosEfectivo`, `EgresosEfectivo`, `SaldoTotalFin`, `AgenciaID`, `FechaID`), pero hasta
que se cargue, el backend solo podría devolver mock — lo mismo que ya hace el fallback del front.
**¿Quién y cuándo puebla esa tabla?**

**2. ¿Quién es el dueño del cálculo?** El front ya implementó Miller-Orr + redistribución + estrés en
`millerOrr.ts`. El contrato pide reimplementar exactamente lo mismo en C#. Dos implementaciones que
deben coincidir al decimal es caro y frágil. Decidir: **(A)** back solo entrega datos + persistencia y
el cálculo se queda en el front, o **(B)** back es dueño total y el front elimina su cálculo. El estado
intermedio (ambos calculan) es el peor. Es lo primero a zanjar.

**3. Redistribución y pruebas de estrés están sub-especificadas.** El contrato define la *forma de
salida* de `redistribucion[]` y `pruebasEstres[]`, pero no el *algoritmo*: cómo se elige
origen/destino/monto de cada transferencia, y si el set de escenarios (títulos, shocks) es fijo o
configurable y quién lo define. Sin eso el back no puede reproducir esas secciones. Lo ideal: que
`millerOrr.ts` sea la especificación ejecutable.

## 🟠 Contrato técnico (rompen con la config actual del API)

**4. Los enums saldrían como número, no string.** El contrato espera `estado: "EnRango"`. Con
`AddControllers()` sin configurar, System.Text.Json serializa enums como entero (`estado: 3`). El back
debe registrar `JsonStringEnumConverter`.

**5. Casing de `L`, `Z`, `H` y `Lbase`.** La política camelCase por defecto baja la primera letra:
`L`/`Z`/`H` → `l`/`z`/`h` y `Lbase` → `lbase`, que no es lo que pide el contrato. El back puede forzarlo
con `[JsonPropertyName]`, pero **¿de verdad quieren `L`/`Z`/`H`/`Lbase` con esas mayúsculas, o
normalizamos a `l`/`z`/`h`/`lBase`?** Alinearlo evita campos `undefined` silenciosos. (`sig2`, `var95`,
`b`, `i`, `ingProm`… no tienen problema.)

**6. El formato de error no coincide.** El contrato define `{ message, detalle }`. Hoy: (a) los
controllers devuelven un string plano en el catch, no JSON; (b) el `ExceptionHandlingMiddleware`
devuelve `{ success, message }` — sin `detalle` y con un `success` de más. Hay que unificar el envelope;
`detalle` hoy no existiría.

**7. El 401 no se emite hoy.** El contrato asume `401 no autenticado`. El pipeline tiene
`UseAuthorization()` sin `UseAuthentication()` y ningún controller `[Authorize]`, así que el token no se
valida y nunca sale un 401 (el `TenantProvider` sí lee `institucionID` del claim para elegir la BD, pero
sin validar firma). Si el módulo debe ser realmente autenticado, es trabajo adicional de back; si no, el
front no debe esperar 401.

## 🟡 Persistencia y unidades

**8. Reutilizar `CupoEfectivo` en vez de tablas nuevas.** El contrato modela `ParametrosGlobales` y
`Overrides` como conceptos nuevos, pero la BD ya tiene `CupoEfectivo` con esos campos: `LimiteInferior`
(L), `LimiteSuperior` (H), `SaldoOptimo` (Z), `VarianzaFlujoDiario` (σ²), `CostoFijoTransaccion` (b),
`CostoOportunidad` (i), `CalibradoPorID`/`FechaCalibracion` (auditoría) y un patrón `(Tipo, ReferenciaID)`
que ya guarda cupos a varios niveles (7 filas, Tipo 0/1/2). Params globales → fila nivel institución;
overrides → filas nivel agencia. No cambia el contrato del front, pero sí de dónde sale `parametroID` y
la auditoría.

**9. Frontera de unidades K ↔ USD.** El contrato trabaja en miles (K); las tablas fuente están en
`money`/`decimal` en USD reales (`MovimientosCajaOficina.*`, `CupoEfectivo.LimiteInferior`…). Hay una
conversión ÷1000 / ×1000 en el borde que hay que fijar por escrito. Corolario: `σ²` debe ser la varianza
de flujos **en K** — en el ejemplo `var95 = 223.9 = √18500 · 1.645` es consistente con σ en K, o sea
`sig2` se calcula sobre `(Ingresos − Egresos)/1000`.

## ⚠️ Consistencia del ejemplo (problema del documento)

**10. El ejemplo de `cupos[0]` no es reproducible con sus propias fórmulas.** Con `sig2=18500`,
`b=25`, `i=0.038`: `Spread = 3·(3·25·18500/(4·0.00038))^(1/3) ≈ 2910`, pero el ejemplo pone
`spread: 2177` (que correspondería a σ²≈7743). En cambio `var95: 223.9` sí corresponde a σ²=18500. O
sea, dentro de la misma fila, `var95` y `spread` implican σ² distintos. Los ejemplos parecen hechos a
mano; **no sirven como fixture de paridad**. Pedimos un **vector de prueba canónico** (inputs → outputs
esperados, generado por `millerOrr.ts`) para validar la paridad del back.

## 🔵 Menores

**11. `redistribucion` usa nombres de agencia, no IDs.** `origen`/`destino` vienen como strings
(`"Guayaquil"`, `"Manta"`), a diferencia del resto del contrato que usa `agenciaID`. Emparejar por
nombre es frágil (tildes, mayúsculas, homónimos). Recomendamos `origenAgenciaID`/`destinoAgenciaID`
(+ nombre para display si lo quieren).

**12. `fechaCorte` (YYYY-MM-DD) vs `FechaID` (int).** `MovimientosCajaOficina` usa `FechaID` entero y no
hay tabla de calendario/`Dim_Fecha` en la BD. Para mapear `fechaCorte`↔`FechaID` y para
`volatilidadSemanal` por día de semana ("Lunes") hace falta saber cómo decodifica `FechaID` a fecha real
(¿smart key `YYYYMMDD`? ¿dimensión ausente?).

**13. `CalcularCupos` recibe `parametros`/`overrides` en el body** en vez de leer los persistidos. Bien
para "preview sin guardar", pero implica que el front siempre manda el estado completo. Confirmar que es
intencional y que los `Save*` son solo para persistir, no precondición de calcular.

---

**Prioridad para responder:** el punto **2 (dueño del cálculo)** define si esto es "el back expone
datos" o "el back reimplementa todo el modelo". Los puntos 4–7 son ajustes globales de configuración del
API que el back hará de todos modos.
