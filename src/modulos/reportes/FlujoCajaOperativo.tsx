import React, { useState, useMemo, useEffect } from "react";
import { Table, Input, Select, Spin, Button, Segmented } from "antd";
import type { ColumnType } from "antd/es/table";
import useService from "../../hooks/useService";
import VistaEconometrica from "./flujoCajaOperativoEconometrico/VistaEconometrica";
import { EscenarioDTO, BucketDTO } from "../../types/escenario";
import { getAllEscenarios, getAllBuckets, getFlujoCajaOperativo, getFechas } from "../../services/escenarioService";
import { SearchOutlined, FolderOpenOutlined, BarChartOutlined, ArrowUpOutlined, FilterOutlined, DownOutlined, UpOutlined, DownloadOutlined, TableOutlined, FundOutlined } from "@ant-design/icons";
import ReactECharts from "echarts-for-react";
import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

interface FlujoItem {
  label: string;
  s: number[];
  proy: number;
}

interface TableRow {
  key: string;
  type: "group" | "data" | "subtotal" | "neto";
  label: string;
  values: number[];
  total: number;
  proy: number;
  vari: number;
}

type Vista = "operativo" | "econometrico";

const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);

const sumCols = (items: FlujoItem[]) =>
  items.reduce<number[]>(
    (acc, item) => item.s.map((v, i) => v + (acc[i] ?? 0)),
    []
  );

const fmt = (v: number, sign = false) => {
  const s = sign && v > 0 ? "+" : "";
  return s + "$" + Math.abs(v).toLocaleString("en-US");
};

const KPI_META = [
  { label: "Saldo Inicial", footer: null, border: "#3b82f6", textCls: "text-slate-400", secondaryLabel: null },
  { label: "Total Ingresos", footer: null, border: "#10b981", textCls: "text-emerald-600", secondaryLabel: "% Recuperación" },
  { label: "Total Egresos", footer: null, border: "#ef4444", textCls: "text-red-500", secondaryLabel: "% Renovación plazo" },
  { label: "Flujo Neto", footer: null, border: "#3b82f6", textCls: "text-emerald-600", signed: true, secondaryLabel: null },
  { label: "Saldo Final", footer: null, border: "#3b82f6", textCls: "text-emerald-600", secondaryLabel: null },
];

const formatFechaFooter = (f: string | null): string => {
  if (!f) return "Sin fecha";
  const [y, m, d] = f.split('-');
  const meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  return `${Number(d)} ${meses[Number(m) - 1]} ${y}`;
};

function buildBarOption(items: FlujoItem[], color: string) {
  const sorted = [...items].sort((a, b) => sum(b.s) - sum(a.s));
  return {
    tooltip: {
      trigger: "axis" as const,
      axisPointer: { type: "shadow" as const },
      formatter: (params: { name: string; value: number }[]) => {
        const p = params[0];
        return `${p.name}: <b>${fmt(p.value)}</b>`;
      },
    },
    grid: { left: 120, right: 50, top: 5, bottom: 10 },
    xAxis: { type: "value" as const, show: false },
    yAxis: {
      type: "category" as const,
      data: sorted.map((i) => i.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 9, color: "#64748b", fontWeight: 500 },
    },
    series: [
      {
        type: "bar" as const,
        data: sorted.map((i) => ({
          value: sum(i.s),
          itemStyle: { color, borderRadius: [0, 4, 4, 0] },
        })),
        barWidth: 8,
        label: {
          show: true,
          position: "right" as const,
          formatter: ({ value }: { value: number }) => fmt(value),
          fontSize: 9,
          color: "#64748b",
        },
      },
    ],
  };
}

function buildTableData(data: { ingresos: FlujoItem[]; egresos: FlujoItem[] }): TableRow[] {
  const totIng = sumCols(data.ingresos);
  const totEgr = sumCols(data.egresos);
  const proyIng = sum(data.ingresos.map((i) => i.proy));
  const proyEgr = sum(data.egresos.map((i) => i.proy));

  const rows: TableRow[] = [];

  rows.push({ key: "ing-header", type: "group", label: "ENTRADAS DE EFECTIVO", values: [], total: 0, proy: 0, vari: 0 });
  data.ingresos.forEach((item, i) => {
    const t = sum(item.s);
    rows.push({
      key: `ing-${i}`, type: "data", label: item.label,
      values: [...item.s], total: t, proy: item.proy, vari: t - item.proy,
    });
  });
  rows.push({
    key: "sub-ing", type: "subtotal", label: "TOTAL INGRESOS",
    values: [...totIng], total: sum(totIng), proy: proyIng, vari: sum(totIng) - proyIng,
  });

  rows.push({ key: "egr-header", type: "group", label: "SALIDAS DE EFECTIVO", values: [], total: 0, proy: 0, vari: 0 });
  data.egresos.forEach((item, i) => {
    const t = sum(item.s);
    rows.push({
      key: `egr-${i}`, type: "data", label: item.label,
      values: [...item.s], total: t, proy: item.proy, vari: t - item.proy,
    });
  });
  rows.push({
    key: "sub-egr", type: "subtotal", label: "TOTAL EGRESOS",
    values: [...totEgr], total: sum(totEgr), proy: proyEgr, vari: sum(totEgr) - proyEgr,
  });

  return rows;
}

function buildColumns(buckets: BucketDTO[]): ColumnType<TableRow>[] {
  const bucketCount = buckets.length || 4;
  const colCount = 1 + bucketCount + 3;

  const conceptCol: ColumnType<TableRow> = {
    title: "Concepto",
    dataIndex: "label",
    key: "label",
    width: 130,
    className: "text-left",
    render: (text, record) => {
      if (record.type === "group") {
        return <span className="font-semibold text-[9px] uppercase tracking-wider text-slate-400">{text}</span>;
      }
      if (record.type === "subtotal") {
        return <span className="font-semibold text-[10px] text-slate-800">{text}</span>;
      }
      return <span className="font-medium text-[10px] text-slate-800">{text}</span>;
    },
    onCell: (record) => ({ colSpan: record.type === "group" ? colCount : 1 }),
  };

  const defaultTitle = (i: number) => `S${i + 1} (${i * 7 + 1}-${(i + 1) * 7})`;

  const bucketCols: ColumnType<TableRow>[] = Array.from({ length: bucketCount }, (_, i) => {
    const bucket = i < buckets.length ? buckets[i] : null;
    const title = bucket
      ? (
        <div className="w-full flex flex-col items-center leading-tight">
          <span className="text-[10px] font-semibold">{bucket.nombre}</span>
          <span className="text-[8px] text-slate-400 font-normal">
            {Number(bucket.rangoInicio).toLocaleString("en-US")} - {Number(bucket.rangoFin).toLocaleString("en-US")}
          </span>
        </div>
      )
      : defaultTitle(i);

    return {
      title,
      key: bucket ? `b-${bucket.bucketID}` : `s${i + 1}`,
      width: 72,
      align: "right" as const,
      render: (_: unknown, record: TableRow) => {
        const val = record.values[i];
        if (record.type === "group" || val === undefined) return null;
        const cls = record.type === "subtotal" ? "font-bold text-[10px] text-slate-800" : "text-[10px] text-slate-700";
        return <span className={cls}>{fmt(val)}</span>;
      },
      onCell: (record: TableRow) => ({ colSpan: record.type === "group" ? 0 : 1 }),
    };
  });

  const totalCol: ColumnType<TableRow> = {
    title: "Total Mes", dataIndex: "total", key: "total", width: 76, align: "right",
    render: (val, record) => {
      if (record.type === "group" || val === undefined) return null;
      const cls = record.type === "subtotal" ? "font-bold text-[10px] text-slate-900" : "font-semibold text-[10px] text-slate-800";
      return <span className={cls}>{fmt(val)}</span>;
    },
    onCell: (record) => ({ colSpan: record.type === "group" ? 0 : 1 }),
  };

  const proyCol: ColumnType<TableRow> = {
    title: "Proyectado", dataIndex: "proy", key: "proy", width: 76, align: "right",
    render: (val, record) => {
      if (record.type === "group" || val === undefined) return null;
      const cls = record.type === "subtotal" ? "font-bold text-[10px] text-slate-600" : "text-[10px] text-slate-400";
      return <span className={cls}>{fmt(val)}</span>;
    },
    onCell: (record) => ({ colSpan: record.type === "group" ? 0 : 1 }),
  };

  const variCol: ColumnType<TableRow> = {
    title: "Variación", dataIndex: "vari", key: "vari", width: 76, align: "right",
    render: (val, record) => {
      if (record.type === "group" || val === undefined) return null;
      const isGood = record.type === "subtotal" && record.label === "TOTAL EGRESOS" ? val <= 0 : val >= 0;
      const fontWeight = record.type === "subtotal" ? "font-bold " : "";
      return <span className={`${fontWeight}text-[10px] ${isGood ? "text-emerald-600" : "text-red-500"}`}>{fmt(val, true)}</span>;
    },
    onCell: (record) => ({ colSpan: record.type === "group" ? 0 : 1 }),
  };

  return [conceptCol, ...bucketCols, totalCol, proyCol, variCol];
}

export default function FlujoCajaOperativo() {
  const [searchText, setSearchText] = useState("");
  const [escenariosList, setEscenariosList] = useState<EscenarioDTO[]>([]);
  const [bucketsList, setBucketsList] = useState<BucketDTO[]>([]);
  const [escenarioId, setEscenarioId] = useState<number | undefined>(1);
  const [fecha, setFecha] = useState<string | undefined>("2026-04-30");
  const [showOptionalFilters, setShowOptionalFilters] = useState(false);
  const [appliedEscenarioId, setAppliedEscenarioId] = useState<number | undefined>(undefined);
  const [appliedFecha, setAppliedFecha] = useState<string | undefined>(undefined);
  const [mesesBase, setMesesBase] = useState<number | undefined>(undefined);
  const [saldoInicial, setSaldoInicial] = useState<number | undefined>(undefined);
  const [metodoRecuperacion, setMetodoRecuperacion] = useState<string | undefined>(undefined);
  const [metodoRenovacion, setMetodoRenovacion] = useState<string | undefined>(undefined);
  const [diaPago, setDiaPago] = useState<number | undefined>(undefined);
  const [isExporting, setIsExporting] = useState(false);
  const [vista, setVista] = useState<Vista>("econometrico");
  // El panel del motor se monta al abrirlo por primera vez y luego se conserva: cada proyección cuesta segundos o minutos
  const [motorAbierto, setMotorAbierto] = useState(true);

  const cambiarVista = (v: Vista) => {
    setVista(v);
    if (v === "econometrico") setMotorAbierto(true);
  };

  const { data: dataEscenarios, execute: dataEscenariosExecute } = useService<EscenarioDTO[]>(
    getAllEscenarios, [], []
  );
  useEffect(() => { dataEscenariosExecute(); }, []);
  useEffect(() => {
    if (dataEscenarios) setEscenariosList(dataEscenarios);
  }, [dataEscenarios]);

  const { data: fechasList, execute: fechasExecute } = useService<string[]>(
    getFechas, [], []
  );
  useEffect(() => { fechasExecute(); }, []);

  const { data: dataBuckets, execute: dataBucketsExecute } = useService<BucketDTO[]>(
    getAllBuckets, [], []
  );
  useEffect(() => {
    if (dataBuckets) setBucketsList(dataBuckets);
  }, [dataBuckets]);

  const activeBuckets = useMemo(() => {
    if (!appliedEscenarioId) return [];
    return bucketsList.filter((b) => b.escenarioID === appliedEscenarioId);
  }, [appliedEscenarioId, bucketsList]);

  const bucketCount = activeBuckets.length || 4;

  const { data: flujoData, execute: fetchFlujoData, loading: flujoLoading } = useService<any[]>(
    getFlujoCajaOperativo, [], [], false
  );

  const handleFilter = () => {
    setAppliedEscenarioId(escenarioId);
    setAppliedFecha(fecha);
    dataBucketsExecute();
    if (escenarioId && fecha) {
      fetchFlujoData({
        escenarioID: escenarioId,
        fecha: fecha,
        ...(mesesBase !== undefined && { mesesBase }),
        ...(saldoInicial !== undefined && { saldoInicial }),
        ...(metodoRecuperacion !== undefined && { metodoRecuperacion }),
        ...(metodoRenovacion !== undefined && { metodoRenovacion }),
        ...(diaPago !== undefined && { diaPago }),
      });
    }
  };

  const mesesBaseOptions = [
    { value: 3, label: "3 meses" },
    { value: 6, label: "6 meses" },
    { value: 9, label: "9 meses" },
    { value: 12, label: "12 meses" },
  ];

  const metodoRecuperacionOptions = [
    { value: "A", label: "A - Amortización" },
    { value: "U", label: "U - Único" },
  ];

  const metodoRenovacionOptions = [
    { value: "ID", label: "ID - Identificación" },
    { value: "RV", label: "RV - Renovadas" },
  ];

  const getBucketColName = (bucket: BucketDTO) =>
    `${bucket.nombre}(${bucket.rangoInicio} a ${bucket.rangoFin} d.)`;

  const tablaFlujo = useMemo(() => (flujoData as any)?.tablaFlujo ?? [], [flujoData]);
  const parametros = useMemo(() => (flujoData as any)?.parametros ?? [], [flujoData]);

  const apiData = useMemo(() => {
    if (!tablaFlujo.length || !activeBuckets.length) return null;

    const ingresos = tablaFlujo
      .filter((r: any) => r.Seccion === "Entrada")
      .map((r: any) => ({
        label: r.Concepto,
        s: activeBuckets.map(b => Number(r[getBucketColName(b)]) || 0),
        proy: Number(r['TOTAL HORIZONTE']) || 0,
      }));

    const egresos = tablaFlujo
      .filter((r: any) => r.Seccion === "Salida")
      .map((r: any) => ({
        label: r.Concepto,
        s: activeBuckets.map(b => Number(r[getBucketColName(b)]) || 0),
        proy: Number(r['TOTAL HORIZONTE']) || 0,
      }));

    return { ingresos, egresos };
  }, [tablaFlujo, activeBuckets]);

  const kpiValues = useMemo(() => {
    if (!tablaFlujo.length) return null;
    const findTotal = (concepto: string): number | null => {
      const row = tablaFlujo.find((r: any) => r.Concepto === concepto);
      return row ? Number(row['TOTAL HORIZONTE']) || 0 : null;
    };
    const saldoInicialParam = parametros.find((p: any) => p.Parametro === "Saldo inicial (USD)");
    const saldoInicialFromApi = saldoInicialParam ? Number(saldoInicialParam.Valor.replace(/,/g, '')) : 0;
    const recuperacionParam = parametros.find((p: any) => p.Parametro === "% Recuperacion efectiva");
    const renovacionParam = parametros.find((p: any) => p.Parametro === "% Renovacion plazo aplicado");
    return {
      saldoInicial: saldoInicial ?? saldoInicialFromApi,
      totalIngresos: findTotal('TOTAL ENTRADAS'),
      totalEgresos: findTotal('TOTAL SALIDAS'),
      flujoNeto: findTotal('FLUJO NETO'),
      saldoFinal: findTotal('POSICION PROYECTADA'),
      recuperacionPct: recuperacionParam ? Number(recuperacionParam.Valor) : null,
      renovacionPct: renovacionParam ? Number(renovacionParam.Valor) : null,
    };
  }, [tablaFlujo, parametros, saldoInicial]);

  const kpiDisplay = useMemo(() => {
    if (!kpiValues) return [];

    const saldoInicialNum = kpiValues.saldoInicial ?? 0;
    const saldoFinalNum = kpiValues.saldoFinal ?? 0;
    const pctVsInicial = saldoInicialNum > 0
      ? ((saldoFinalNum - saldoInicialNum) / saldoInicialNum * 100)
      : 0;

    return KPI_META.map(item => {
      let val: number | null = null;
      let footer: React.ReactNode = item.footer;
      let secondaryValue: string | null = null;

      switch (item.label) {
        case 'Saldo Inicial':
          val = saldoInicialNum;
          footer = formatFechaFooter(appliedFecha ?? null);
          break;
        case 'Total Ingresos':
          val = kpiValues.totalIngresos ?? 0;
          footer = `Proyectado: ${fmt(kpiValues.totalIngresos ?? 0)}`;
          secondaryValue = kpiValues.recuperacionPct != null ? `Recuperación: ${kpiValues.recuperacionPct.toFixed(2)}%` : null;
          break;
        case 'Total Egresos':
          val = kpiValues.totalEgresos ?? 0;
          footer = `Proyectado: ${fmt(kpiValues.totalEgresos ?? 0)}`;
          secondaryValue = kpiValues.renovacionPct != null ? `Renovación: ${kpiValues.renovacionPct.toFixed(2)}%` : null;
          break;
        case 'Flujo Neto':
          val = kpiValues.flujoNeto ?? 0;
          footer = (kpiValues.flujoNeto ?? 0) >= 0
            ? "Superávit del período"
            : "Déficit del período";
          break;
        case 'Saldo Final':
          val = kpiValues.saldoFinal ?? 0;
          footer = `${pctVsInicial >= 0 ? '+' : ''}${pctVsInicial.toFixed(1)}% vs inicial`;
          break;
      }
      return { ...item, value: val ?? 0, footer, secondaryValue };
    });
  }, [kpiValues, appliedFecha]);

  const totIngCols = useMemo(() => apiData ? sumCols(apiData.ingresos) : [], [apiData]);
  const totEgrCols = useMemo(() => apiData ? sumCols(apiData.egresos) : [], [apiData]);
  const netoCols = useMemo(() => apiData ? totIngCols.map((v, i) => v - (totEgrCols[i] ?? 0)) : [], [apiData, totIngCols, totEgrCols]);
  const netoTotal = useMemo(() => apiData ? sum(netoCols) : 0, [apiData, netoCols]);
  const proyNeto = useMemo(() => {
    if (!apiData) return 0;
    const pIng = sum(apiData.ingresos.map((i: any) => i.proy));
    const pEgr = sum(apiData.egresos.map((i: any) => i.proy));
    return pIng - pEgr;
  }, [apiData]);
  const variNeto = useMemo(() => netoTotal - proyNeto, [netoTotal, proyNeto]);

  const tableData = useMemo(() => apiData ? buildTableData(apiData) : [], [apiData]);

  const columns = useMemo(() => buildColumns(activeBuckets), [activeBuckets]);

  const dataFiltrada = useMemo(() => {
    if (!apiData || !searchText) return tableData;
    return tableData.filter((item) => {
      if (item.type === "group") return true;
      return item.label.toLowerCase().includes(searchText.toLowerCase());
    });
  }, [searchText, tableData, apiData]);

  const ingresosBarOption = useMemo(() => apiData ? buildBarOption(apiData.ingresos, "#10b981") : null, [apiData]);
  const egresosBarOption = useMemo(() => apiData ? buildBarOption(apiData.egresos, "#ef4444") : null, [apiData]);

  const chartHeight = apiData
    ? Math.max(
      apiData.ingresos.length * 26 + 10,
      apiData.egresos.length * 26 + 10,
      160
    )
    : 160;

  const handleExportExcel = async () => {
    if (!dataFiltrada.length) return;
    setIsExporting(true);
    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = "Sistema Flujo de Caja";
      workbook.created = new Date();

      const sheet = workbook.addWorksheet("Flujo de Caja");

      const headers = ["Concepto", ...activeBuckets.map(b => `${b.nombre}(${b.rangoInicio} a ${b.rangoFin} d.)`), "Total Mes", "Proyectado", "Variación"];
      const headerRow = sheet.addRow(headers);

      headerRow.eachCell((cell) => {
        cell.font = { bold: true, size: 10, color: { argb: "FF1E293B" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
        };
        cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      });

      const currencyFmt = '"$"#,##0.00';

      dataFiltrada.forEach((row) => {
        const values = [
          row.label,
          ...row.values.map(v => v || 0),
          row.total,
          row.proy,
          row.vari,
        ];
        const excelRow = sheet.addRow(values);

        if (row.type === "group") {
          excelRow.eachCell((cell, colNumber) => {
            cell.font = { bold: true, size: 10, color: { argb: "FF475569" } };
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
          });
        } else if (row.type === "subtotal") {
          excelRow.eachCell((cell, colNumber) => {
            cell.font = { bold: true, size: 10, color: { argb: "FF1E293B" } };
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
          });
        } else if (row.label === "FLUJO NETO ACUMULADO") {
          excelRow.eachCell((cell, colNumber) => {
            cell.font = { bold: true, size: 10, color: { argb: "FFFFFFFF" } };
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } };
          });
        }

        excelRow.eachCell((cell, colNumber) => {
          if (colNumber > 1) {
            cell.numFmt = currencyFmt;
            cell.alignment = { horizontal: "right" };
          } else {
            cell.alignment = { horizontal: "left" };
          }
        });
      });

      sheet.columns.forEach((col) => {
        if (!col) return;
        let maxLen = 12;
        (col as ExcelJS.Column).eachCell({ includeEmpty: false }, (cell: ExcelJS.Cell) => {
          const len = String(cell.value ?? "").length;
          if (len > maxLen) maxLen = len;
        });
        col.width = Math.min(maxLen + 4, 30);
      });

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const fecha = appliedFecha || "sin_fecha";
      saveAs(blob, `Flujo_Caja_Operativo_${fecha}.xlsx`);
    } catch (error) {
      console.error("Error al exportar:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-2 p-1">
      {/* Header */}
      <div className="bg-white rounded-2xl p-3 shadow-sm border border-slate-100 border-l-8 border-l-blue-600 flex flex-col md:flex-row md:items-center md:justify-between gap-2">
        <div className="flex items-center space-x-2">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-2 rounded-xl flex items-center justify-center shadow-inner border border-blue-200/50">
            <FolderOpenOutlined className="text-blue-600 text-lg" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-base md:text-lg font-black text-slate-800 tracking-tight leading-none">
              Flujo de Caja Operativo
            </h1>
            <p className="text-[10px] text-slate-400 font-medium">
              {vista === "operativo"
                ? "Reporte de flujo de caja operativo de la cooperativa"
                : "Proyección econométrica del flujo por rubro sobre los balances mensuales (B11)"}
            </p>
          </div>
        </div>
        <Segmented
          value={vista}
          onChange={(v) => cambiarVista(v as Vista)}
          options={[
            { value: "econometrico", label: <span className="flex items-center gap-1 text-[11px]"><FundOutlined /> Econométrico</span> },
            { value: "operativo", label: <span className="flex items-center gap-1 text-[11px]"><TableOutlined /> Operativo</span> },
          ]}
        />
      </div>

      {motorAbierto && (
        <div className={vista === "econometrico" ? "" : "hidden"}>
          <VistaEconometrica />
        </div>
      )}

      <div className={vista === "operativo" ? "space-y-2" : "hidden"}>
      {/* Filter bar */}
      <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-1.5">
          {/* IZQUIERDA: Filtros requeridos */}
          <div className="flex items-end gap-1.5 flex-wrap">
            <div className="flex flex-col gap-0.5">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Fecha</label>
              <Select
                placeholder="Seleccione fecha..."
                className="h-10 min-w-[140px]"
                styles={{ popup: { root: { borderRadius: '8px' } } }}
                allowClear
                value={fecha}
                onChange={(val) => setFecha(val)}
              >
                {(fechasList || []).map((f) => (
                  <Select.Option key={f} value={f}>
                    {f}
                  </Select.Option>
                ))}
              </Select>
            </div>
            <div className="flex flex-col gap-0.5">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Escenario</label>
              <Select
                placeholder="Seleccione escenario..."
                className="h-10 min-w-[140px]"
                styles={{ popup: { root: { borderRadius: '8px' } } }}
                allowClear
                value={escenarioId}
                onChange={(val) => setEscenarioId(val)}
              >
                {escenariosList.map((e) => (
                  <Select.Option key={e.escenarioID} value={e.escenarioID}>
                    {e.nombre}
                  </Select.Option>
                ))}
              </Select>
            </div>
          </div>

          {/* DERECHA: Link + Botón */}
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={() => setShowOptionalFilters(!showOptionalFilters)}
              className="text-[10px] text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
            >
              Mostrar filtros opcionales
              {showOptionalFilters ? <UpOutlined /> : <DownOutlined />}
            </button>
            <Button
              type="primary"
              icon={<FilterOutlined />}
              onClick={handleFilter}
              className="h-10 rounded-lg"
              size="small"
            >
              Filtrar
            </Button>
          </div>
        </div>

        {/* Filtros opcionales - Full width */}
        {showOptionalFilters && (
          <div className="flex items-end gap-1.5 flex-wrap pt-2 border-t border-slate-100">
            {/* mesesBase */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-[120px]">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Meses Base</label>
              <Select
                placeholder="Seleccione..."
                className="h-10"
                styles={{ popup: { root: { borderRadius: '8px' } } }}
                allowClear
                value={mesesBase}
                onChange={(val) => setMesesBase(val)}
              >
                {mesesBaseOptions.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
            </div>
            {/* saldoInicial */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-[120px]">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Saldo Inicial</label>
              <Input
                placeholder="Ingrese saldo..."
                className="h-10 w-full"
                allowClear
                value={saldoInicial !== undefined ? `$ ${saldoInicial.toLocaleString("en-US")}` : ""}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9]/g, "");
                  setSaldoInicial(raw ? Number(raw) : undefined);
                }}
              />
            </div>
            {/* metodoRecuperacion */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-[120px]">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Método Recuperación</label>
              <Select
                placeholder="Seleccione..."
                className="h-10"
                styles={{ popup: { root: { borderRadius: '8px' } } }}
                allowClear
                value={metodoRecuperacion}
                onChange={(val) => setMetodoRecuperacion(val)}
              >
                {metodoRecuperacionOptions.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
            </div>
            {/* metodoRenovacion */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-[120px]">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Método Renovación</label>
              <Select
                placeholder="Seleccione..."
                className="h-10"
                styles={{ popup: { root: { borderRadius: '8px' } } }}
                allowClear
                value={metodoRenovacion}
                onChange={(val) => setMetodoRenovacion(val)}
              >
                {metodoRenovacionOptions.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
            </div>
            {/* diaPago */}
            <div className="flex flex-col gap-0.5 flex-1 min-w-[100px]">
              <label className="text-[9px] font-semibold text-slate-400 uppercase">Día Pago</label>
              <Input
                placeholder="Día..."
                className="h-10 w-full"
                allowClear
                value={diaPago !== undefined ? String(diaPago) : ""}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9]/g, "");
                  if (!raw) { setDiaPago(undefined); return; }
                  const num = Math.min(31, Math.max(1, Number(raw)));
                  setDiaPago(num);
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Main content */}
      <div className="bg-white rounded-2xl p-3 shadow-md border border-gray-100 space-y-2">
        {/* KPI Cards */}
        <div className="grid grid-cols-5 gap-1.5">
          {kpiDisplay.map((k) => (
            <div
              key={k.label}
              className="relative bg-white rounded-lg border border-slate-200 shadow-sm p-1.5 flex flex-col gap-0.5"
              style={{ borderTop: `3px solid ${k.border}` }}
            >
              {k.secondaryValue && (
                <span className="absolute top-1 right-1 max-w-[60%] truncate text-[8px] font-semibold bg-slate-100 px-1 py-0.5 rounded-full text-slate-600" title={k.secondaryValue}>
                  {k.secondaryValue}
                </span>
              )}
              <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                {k.label}
              </div>
              <div className="text-[11px] font-medium text-slate-800 tracking-tight">
                {k.signed
                  ? `${k.value > 0 ? "+" : ""}$${k.value.toLocaleString("en-US")}`
                  : `$${k.value.toLocaleString("en-US")}`}
              </div>
              <div className={`text-[9px] font-medium ${k.textCls}`}>{k.footer}</div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-1.5 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
          <Input
            placeholder="Buscar concepto..."
            prefix={<SearchOutlined className="text-gray-400" />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-full sm:w-64 rounded-lg"
            allowClear
            size="middle"
          />
          <Button
            icon={<DownloadOutlined />}
            loading={isExporting}
            disabled={!apiData}
            onClick={handleExportExcel}
            className="border-slate-300 rounded-lg text-slate-600 font-medium hover:text-blue-600"
            size="middle"
          >
            Exportar
          </Button>
        </div>

        {/* Table + Charts side by side */}
        {flujoLoading ? (
        <div className="flex justify-center py-4">
          <Spin size="small" />
        </div>
        ) : apiData ? (
        <div className="flex gap-2">
            {/* Table */}
            <div className="flex-1 min-w-0 overflow-hidden rounded-xl border border-gray-200 shadow-sm">
              <Table
                dataSource={dataFiltrada}
                columns={columns}
                rowKey="key"
                size="small"
                scroll={{ x: "max-content" }}
                locale={{ emptyText: "No hay registros disponibles" }}
                pagination={{
                  defaultPageSize: 10,
                  showSizeChanger: true,
                  pageSizeOptions: ["10", "20", "50"],
                  showTotal: (total, range) => `Registros ${range[0]}-${range[1]} de ${total}`,
                }}
                summary={() => (
                  <Table.Summary fixed>
                    <Table.Summary.Row className="neto-summary-row bg-slate-900">
                      <Table.Summary.Cell index={0}>
                        <span className="font-bold text-[10px] text-white">FLUJO NETO ACUMULADO</span>
                      </Table.Summary.Cell>
                      {netoCols.map((v, i) => (
                        <Table.Summary.Cell key={i} index={i + 1} align="right">
                          <span className="text-[10px] text-white">{fmt(v)}</span>
                        </Table.Summary.Cell>
                      ))}
                      <Table.Summary.Cell index={bucketCount + 1} align="right">
                        <span className="font-bold text-[10px] text-white">{fmt(netoTotal)}</span>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={bucketCount + 2} align="right">
                        <span className="text-[10px] text-white">{fmt(proyNeto)}</span>
                      </Table.Summary.Cell>
                      <Table.Summary.Cell index={bucketCount + 3} align="right">
                        <span className={`text-[10px] ${variNeto >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{fmt(variNeto, true)}</span>
                      </Table.Summary.Cell>
                    </Table.Summary.Row>
                  </Table.Summary>
                )}
                rowClassName={(record) => {
                  if (record.type === "group") return "group-row";
                  if (record.type === "subtotal") return "subtotal-row";
                  return "";
                }}
              />
              <style>{`
              .group-row,
              .group-row > td,
              .group-row:hover > td {
                background: #f1f5f9 !important;
              }
              .subtotal-row,
              .subtotal-row > td,
              .subtotal-row:hover > td {
                background: #f8fafc !important;
              }
              .neto-summary-row:hover > td {
                background: #0f172a !important;
              }
            `}</style>
            </div>

            {/* Charts sidebar */}
            <div className="w-[250px] flex-shrink-0 space-y-2">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-2 py-1 border-b border-slate-200 flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-md bg-emerald-50 flex items-center justify-center text-emerald-600 text-[8px]">
                    <BarChartOutlined />
                  </div>
                  <span className="text-[9px] font-semibold text-slate-800">Top Ingresos</span>
                </div>
                <div className="p-1.5">
                  <ReactECharts option={ingresosBarOption} style={{ height: chartHeight }} notMerge />
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
                <div className="px-2 py-1 border-b border-slate-200 flex items-center gap-1.5">
                  <div className="w-4 h-4 rounded-md bg-red-50 flex items-center justify-center text-red-500 text-[8px]">
                    <BarChartOutlined />
                  </div>
                  <span className="text-[9px] font-semibold text-slate-800">Top Egresos</span>
                </div>
                <div className="p-1.5">
                  <ReactECharts option={egresosBarOption} style={{ height: chartHeight }} notMerge />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-4 text-slate-500 text-[10px] font-medium">No existen datos. Seleccione una fecha y un Escenario.</div>
        )}
      </div>
      </div>
    </div>
  );
}
