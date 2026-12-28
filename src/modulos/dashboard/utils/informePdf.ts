import * as echarts from "echarts";
import { DashboardResponseDTO } from "../../../types/dashboard";
import { conf, intervalo } from "../../reportes/flujoCajaOperativoEstadistico/utils/flujoEstadistico";
import { opcionBacktest, opcionNeto, opcionRubros, opcionSaldo } from "../components/GraficoLiquidez";
import { fechaDMA, fmtUSD } from "./formato";
import { MetaInforme, etiquetaHorizonte, fechaHora } from "./informeExcel";

// ════════════════════════════════════════════════════════════════
// Informe ejecutivo en PDF del Dashboard Gerencial.
//
// Se arma un documento HTML con formato de impresión (A4) en una pestaña
// nueva y se abre el diálogo del navegador, donde el usuario elige
// «Guardar como PDF». Los gráficos son las mismas opciones de ECharts
// del dashboard, renderizadas como imagen. Solo datos reales: una sección
// sin fuente muestra «Sin datos».
// ════════════════════════════════════════════════════════════════

export const PAGINAS_PDF = 4;

const esc = (texto: string) =>
    String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

/** Renderiza una opción de ECharts fuera de pantalla y devuelve la imagen PNG. */
const graficoComoImagen = (opcion: Record<string, unknown>, ancho: number, alto: number): string => {
    const nodo = document.createElement("div");
    nodo.style.cssText = `position:fixed;left:-10000px;top:0;width:${ancho}px;height:${alto}px;`;
    document.body.appendChild(nodo);
    const grafico = echarts.init(nodo, undefined, { width: ancho, height: alto, renderer: "canvas" });
    try {
        grafico.setOption({ ...opcion, animation: false });
        return grafico.getDataURL({ type: "png", pixelRatio: 2, backgroundColor: "#ffffff" });
    } finally {
        grafico.dispose();
        nodo.remove();
    }
};

const sinDatos = (motivo?: string) => `<div class="sindatos"><b>Sin datos</b>${motivo ? `<span>${esc(motivo)}</span>` : ""}</div>`;
const imagen = (src: string, alt: string) => `<img class="graf" src="${src}" alt="${esc(alt)}" />`;

const ESTILOS = `
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; margin: 0; background: #e2e8f0; font-size: 11px; }
  .barra { position: sticky; top: 0; background: #0f172a; color: #fff; padding: 10px 16px; display: flex; align-items: center; justify-content: space-between; z-index: 5; }
  .barra button { background: #dc2626; color: #fff; border: 0; border-radius: 6px; padding: 8px 14px; font-weight: 600; cursor: pointer; font-size: 12px; }
  .pagina { background: #fff; width: 210mm; min-height: 297mm; margin: 16px auto; padding: 14mm 12mm 18mm; position: relative; }
  .pagina + .pagina { page-break-before: always; }
  h1 { font-size: 22px; margin: 0; } h2 { font-size: 14px; margin: 16px 0 8px; color: #1e3a8a; border-bottom: 2px solid #1e40af; padding-bottom: 4px; }
  .portada { background: #0f172a; color: #fff; border-radius: 10px; padding: 22px; }
  .portada .chip { display: inline-block; background: #2563eb; border-radius: 99px; padding: 2px 10px; font-size: 10px; margin-bottom: 10px; }
  .portada p { color: #cbd5e1; margin: 6px 0 0; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #1e40af; color: #fff; text-align: left; font-size: 9.5px; text-transform: uppercase; padding: 5px 6px; }
  td { border-bottom: 1px solid #e2e8f0; padding: 4px 6px; }
  td.n, th.n { text-align: right; font-variant-numeric: tabular-nums; }
  .ficha td:first-child { color: #64748b; width: 34%; }
  .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .kpi { border: 1px solid #e2e8f0; border-top: 3px solid #2563eb; border-radius: 6px; padding: 8px; }
  .kpi .t { font-size: 9px; text-transform: uppercase; color: #64748b; font-weight: 600; }
  .kpi .v { font-size: 16px; font-weight: 700; margin: 2px 0; } .kpi .v.vacio { color: #cbd5e1; }
  .kpi .d { color: #64748b; font-size: 10px; }
  .alerta { border-left: 4px solid #f59e0b; background: #fffbeb; padding: 7px 10px; margin-bottom: 6px; }
  .alerta.critico { border-left-color: #e11d48; background: #fff1f2; }
  .alerta b { display: block; } .alerta code { font-size: 10px; color: #475569; }
  .ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; border-radius: 6px; padding: 7px 10px; }
  .sindatos { border: 1px dashed #cbd5e1; background: #f8fafc; border-radius: 6px; padding: 14px; text-align: center; color: #94a3b8; }
  .sindatos b { display: block; color: #64748b; } .sindatos span { font-size: 10px; }
  img.graf { width: 100%; border: 1px solid #e2e8f0; border-radius: 6px; }
  .tag { padding: 1px 7px; border-radius: 99px; font-size: 9px; font-weight: 600; }
  .E { background: #d1fae5; color: #047857; } .S { background: #ffe4e6; color: #be123c; }
  .pie { position: absolute; bottom: 8mm; left: 12mm; right: 12mm; display: flex; justify-content: space-between; color: #94a3b8; font-size: 9px; border-top: 1px solid #e2e8f0; padding-top: 4px; }
  @media print {
    body { background: #fff; }
    .barra { display: none; }
    .pagina { margin: 0; width: auto; min-height: 0; padding: 0 0 12mm; }
    .pie { position: fixed; bottom: 0; left: 0; right: 0; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;

export const construirHtmlInforme = (d: DashboardResponseDTO, meta: MetaInforme): string => {
    const p = d.proyeccion.datos;
    const h = d.horizonte;

    const pie = (n: number) =>
        `<div class="pie"><span>${esc(meta.referencia)} · Dashboard Gerencial — Flujo de Caja</span><span>Página ${n} de ${PAGINAS_PDF}</span></div>`;

    const ficha: [string, string][] = [
        ["Período proyectado", d.periodo.etiqueta],
        ["Corte contable", p ? `${p.proyeccion.corte} · ${p.proyeccion.nCortes} cortes` : "Sin datos"],
        ["Horizonte", `${etiquetaHorizonte(d)}${p ? ` (${p.proyeccion.etiquetas[h]})` : ""}`],
        ["Moneda", "USD ($)"],
        ["Modelo", "Flujo de Caja Operativo Estadístico"],
        ["Agencias registradas", d.agencias.datos ? String(d.agencias.datos.length) : "Sin datos"],
        ["Bóvedas registradas", d.bovedas.datos ? String(d.bovedas.datos.length) : "Sin datos"],
        ["Referencia", meta.referencia],
        ["Generado", fechaHora(meta.generado)],
        ["Usuario responsable", meta.usuario],
    ];

    const rubros = p ? [...p.proyeccion.rubros].sort((a, b) => (a.tipo === b.tipo ? intervalo(b, h).proyeccion - intervalo(a, h).proyeccion : a.tipo === "E" ? -1 : 1)) : [];
    const bt = p?.backtest;

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(meta.nombreBase)}</title><style>${ESTILOS}</style></head><body>
<div class="barra"><span>Vista previa del informe · ${PAGINAS_PDF} páginas · elija «Guardar como PDF» en el diálogo de impresión</span><button onclick="window.print()">Imprimir / Guardar PDF</button></div>

<section class="pagina">
  <div class="portada">
    <span class="chip">Flujo de Caja · Comité de Liquidez</span>
    <h1>Informe Gerencial de Flujo de Caja</h1>
    <p>Flujo proyectado, precisión del modelo, agencias, bóvedas y calendario</p>
    <p><b style="color:#fff">${esc(d.periodo.etiqueta)}</b> · Horizonte ${esc(etiquetaHorizonte(d))}</p>
  </div>
  <h2>Ficha técnica</h2>
  <table class="ficha">${ficha.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join("")}</table>
  <h2>Indicadores clave</h2>
  <div class="kpis">${d.kpis
      .map(
          (k) =>
              `<div class="kpi"><div class="t">${esc(k.titulo)}</div><div class="v ${k.valor ? "" : "vacio"}">${esc(k.valor ?? "Sin datos")}</div><div class="d">${esc(k.detalle)}</div>${k.variacion ? `<div class="d">${esc(k.variacion)}</div>` : ""}</div>`
      )
      .join("")}</div>
  ${pie(1)}
</section>

<section class="pagina">
  <h2>Requiere atención (${d.alertas.length})</h2>
  ${
      d.alertas.length
          ? d.alertas.map((a) => `<div class="alerta ${a.nivel}"><b>${esc(a.titulo)}</b><code>${esc(a.etiqueta)}</code><div>${esc(a.descripcion)}</div></div>`).join("")
          : `<div class="ok"><b>Sin alertas activas.</b></div>`
  }
  <h2>Saldo proyectado</h2>
  ${p ? imagen(graficoComoImagen(opcionSaldo(p, h), 900, 340), "Saldo proyectado con banda del 80%") : sinDatos(d.proyeccion.motivo)}
  <h2>Flujo neto mensual</h2>
  ${p ? imagen(graficoComoImagen(opcionNeto(p, h), 900, 280), "Flujo neto proyectado por mes") : sinDatos(d.proyeccion.motivo)}
  ${pie(2)}
</section>

<section class="pagina">
  <h2>Rubros proyectados — ${esc(p ? p.proyeccion.etiquetas[h] : "")}</h2>
  ${
      p
          ? `<table><tr><th>Rubro</th><th>Tipo</th><th>Modelo</th><th>Confianza</th><th class="n">Proyección</th><th class="n">Intervalo 80%</th></tr>
  ${rubros
      .map((r) => {
          const v = intervalo(r, h);
          return `<tr><td>${esc(r.rubro)}</td><td><span class="tag ${r.tipo}">${r.tipo === "E" ? "Entrada" : "Salida"}</span></td><td>${esc(r.modelo)}</td><td>${conf(r).nivel}</td><td class="n">${fmtUSD(v.proyeccion)}</td><td class="n">${fmtUSD(v.lo80)} – ${fmtUSD(v.hi80)}</td></tr>`;
      })
      .join("")}</table>`
          : sinDatos(d.proyeccion.motivo)
  }
  ${p && p.proyeccion.rubrosNoCalculables.length ? `<h2>Rubros que no se pueden proyectar</h2><ul>${p.proyeccion.rubrosNoCalculables.map((r) => `<li><b>${esc(r.rubro)}</b> — ${esc(r.motivo)}</li>`).join("")}</ul>` : ""}
  ${pie(3)}
</section>

<section class="pagina">
  <h2>Backtesting del modelo</h2>
  ${
      bt
          ? `<p>${bt.dentro} de ${bt.n} rubros cayeron dentro de su banda del 80% · Neto proyectado ${fmtUSD(bt.netoProyectado)} · Neto real ${fmtUSD(bt.netoReal)} · Error ${fmtUSD(bt.errorNeto)}</p>${imagen(graficoComoImagen(opcionBacktest(bt), 900, 300), "Proyectado frente a real por rubro")}`
          : sinDatos(p ? "El período no tiene cierre real cargado para contrastar la proyección." : d.proyeccion.motivo)
  }
  <h2>Bóvedas</h2>
  ${
      d.bovedas.datos
          ? `<table><tr><th>Código</th><th>Agencia</th><th class="n">Límite inf.</th><th class="n">Saldo óptimo</th><th class="n">Límite sup.</th></tr>${d.bovedas.datos
                .map((b) => `<tr><td>${esc(b.codigo)}</td><td>${esc(b.agenciaNombre)}</td><td class="n">${b.limiteInferior ? fmtUSD(b.limiteInferior) : "Sin configurar"}</td><td class="n">${b.saldoOptimo ? fmtUSD(b.saldoOptimo) : "Sin configurar"}</td><td class="n">${b.limiteSuperior ? fmtUSD(b.limiteSuperior) : "Sin configurar"}</td></tr>`)
                .join("")}</table>`
          : sinDatos(d.bovedas.motivo)
  }
  <h2>Feriados registrados</h2>
  ${
      d.feriados.datos
          ? `<table><tr><th>Fecha</th><th>Alcance</th><th>Descripción</th></tr>${[...d.feriados.datos]
                .sort((a, b) => a.fecha.localeCompare(b.fecha))
                .map((f) => `<tr><td>${fechaDMA(f.fecha)}</td><td>${f.esNacional ? "Nacional" : "Local"}</td><td>${esc(f.descripcion)}</td></tr>`)
                .join("")}</table>`
          : sinDatos(d.feriados.motivo)
  }
  <h2>Cupos y riesgo de liquidez por agencia</h2>
  ${sinDatos("El servicio de Gestión de Riesgo todavía no devuelve saldos por agencia, cupos Miller-Orr, VaR ni pruebas de estrés.")}
  ${pie(4)}
</section>
<script>window.addEventListener("load", function () { setTimeout(function () { window.print(); }, 300); });</script>
</body></html>`;
};

/**
 * Abre el informe en una pestaña nueva y lanza el diálogo de impresión.
 * Devuelve false si el navegador bloqueó la ventana emergente.
 */
export const abrirInformePdf = (d: DashboardResponseDTO, meta: MetaInforme): boolean => {
    const ventana = window.open("", "_blank");
    if (!ventana) return false;
    ventana.document.open();
    ventana.document.write(construirHtmlInforme(d, meta));
    ventana.document.close();
    return true;
};
