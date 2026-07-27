import { millerOrr, computeMO, riskStatus, buildMoResults } from "./millerOrr";
import { AgenciaRiesgoDTO, GlobalParams, OverrideItem } from "../../../types/gestionRiesgo";

/**
 * Vector de prueba canónico (obs. 10 del backend) — ver
 * docs/contrato-gestion-riesgo.md, sección "Vector de prueba canónico".
 * Estos valores se generan ejecutando millerOrr.ts; reemplazan el ejemplo
 * original del contrato, que era inconsistente entre `spread` y `var95`.
 */
describe("millerOrr - núcleo", () => {
    it("calcula spread/Z/H con b=25, sig2=18500, i=0.00038, L=200", () => {
        const result = millerOrr(25, 18500, 0.00038, 200);
        expect(result.spread).toBeCloseTo(2910.17, 1);
        expect(result.Z).toBeCloseTo(1170.06, 1);
        expect(result.H).toBeCloseTo(3110.17, 1);
        expect(result.L).toBe(200);
    });
});

describe("computeMO/buildMoResults - escenario multi-agencia", () => {
    const globals: GlobalParams = { b: 25, i: 0.038, Lbase: 200, scale: 1.0 };
    const agencias: AgenciaRiesgoDTO[] = [
        { agenciaID: 1, nombre: "Agencia 1", bal: 820, sig2: 18500, obs: 90, ingProm: 0, egrProm: 0 },
        { agenciaID: 2, nombre: "Agencia 2", bal: 180, sig2: 8100, obs: 90, ingProm: 0, egrProm: 0 },
        { agenciaID: 3, nombre: "Agencia 3", bal: 1240, sig2: 36000, obs: 90, ingProm: 0, egrProm: 0 },
    ];
    const overrides: OverrideItem[] = agencias.map(() => ({ sig2: null, L: null }));

    it("escala L por σ² relativo al promedio (σ²_prom = 20866.67) sin overrides", () => {
        const mo1 = computeMO(0, agencias, globals, overrides);
        const mo2 = computeMO(1, agencias, globals, overrides);
        const mo3 = computeMO(2, agencias, globals, overrides);

        expect(mo1.L).toBeCloseTo(177.32, 0);
        expect(mo1.Z).toBeCloseTo(1147.37, 0);
        expect(mo1.H).toBeCloseTo(3087.48, 0);
        expect(mo1.spread).toBeCloseTo(2910.17, 0);

        expect(mo2.L).toBeCloseTo(77.64, 0);
        expect(mo2.spread).toBeCloseTo(2209.81, 0);

        expect(mo3.L).toBeCloseTo(345.05, 0);
        expect(mo3.spread).toBeCloseTo(3633.24, 0);
    });

    it("buildMoResults asigna estado 'ok' (EnRango) a las 3 agencias del vector", () => {
        const results = buildMoResults(agencias, agencias.map((a) => a.bal), overrides, globals);
        results.forEach((r) => expect(r.status).toBe("ok"));
    });
});

describe("riskStatus - umbrales", () => {
    const mo = { L: 100, Z: 150, H: 200, spread: 100 };

    it("critical cuando bal <= L*0.8", () => {
        expect(riskStatus(80, mo)).toBe("critical");
    });

    it("under cuando L*0.8 < bal <= L", () => {
        expect(riskStatus(95, mo)).toBe("under");
    });

    it("ok cuando L < bal < H*0.9", () => {
        expect(riskStatus(150, mo)).toBe("ok");
    });

    it("warn-high cuando H*0.9 <= bal < H", () => {
        expect(riskStatus(185, mo)).toBe("warn-high");
    });

    it("over cuando bal >= H", () => {
        expect(riskStatus(200, mo)).toBe("over");
    });
});
