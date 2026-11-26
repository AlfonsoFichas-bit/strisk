/**
 * SIMTELE-RISK — Orquestador de los 4 Casos de Estudio × 3 Escenarios (12 Escenarios)
 * Implementa los modelos físicos, asignación de métodos pertinentes,
 * soluciones analíticas cerradas (o referencias numéricas justificadas) y series de gráficos.
 */

import { Raices } from "./numerics/raices.ts";
import { Interpolacion } from "./numerics/interpolacion.ts";
import { Integracion } from "./numerics/integracion.ts";
import { EDO } from "./numerics/edo.ts";
import { Errores } from "./numerics/errores.ts";
import { condicionInf, SistemasLineales } from "./numerics/lineales.ts";
import type {
  EjecucionMetodo,
  EscenarioTipo,
  MetricaError,
  ResumenMetodo,
} from "./types.ts";

export interface OpcionesSimulacion {
  h?: number;
  tol?: number;
  metodosSeleccionados?: string[];
}

export interface MetodoBruto {
  metodo: string;
  tolerancia?: number | null;
  paso?: number | null;
  max_iter?: number | null;
  convergio: boolean;
  tiempo_ms: number;
  iteraciones: EjecucionMetodo["iteraciones"];
  metrica_error: MetricaError;
  estado_final?: unknown;
  raiz?: unknown;
  valor?: unknown;
  solucion?: unknown;
  tabla_romberg?: number[][];
}

export interface SimulacionCaso {
  caso_id: number;
  tipo_escenario: EscenarioTipo;
  parametros: Record<string, unknown>;
  fuente_datos: string;
  paso_usado?: number;
  tol_usada?: number;
  resumen_fisico?: Record<string, number>;
  graficos: Record<string, unknown>;
  ejecuciones: Array<EjecucionMetodo & { resumen: ResumenMetodo }>;
}

function filtrarMetodos(
  todos: MetodoBruto[],
  seleccionados?: string[],
): MetodoBruto[] {
  if (!Array.isArray(seleccionados) || seleccionados.length === 0) return todos;
  const nombresDisponibles = new Set(todos.map((m) => m.metodo));
  const aplicaAlModulo = seleccionados.some((s) => nombresDisponibles.has(s));
  if (!aplicaAlModulo) return todos;
  return todos.filter((m) => seleccionados.includes(m.metodo));
}

function ruidoGaussianoReproducible(
  cantidad: number,
  sigma: number,
  semilla: number,
): number[] {
  if (sigma <= 0) return Array<number>(cantidad).fill(0);
  let state = semilla >>> 0;
  const nextRand = (): number => {
    state = (1664525 * state + 1013904223) >>> 0;
    return Math.max(state / 4294967296, 1e-12);
  };
  const ruidos: number[] = [];
  for (let i = 0; i < cantidad; i += 2) {
    const u1 = nextRand();
    const u2 = nextRand();
    const mag = sigma * Math.sqrt(-2 * Math.log(u1));
    ruidos.push(mag * Math.cos(2 * Math.PI * u2));
    if (i + 1 < cantidad) ruidos.push(mag * Math.sin(2 * Math.PI * u2));
  }
  return ruidos;
}

export const CasosEstudio = {
  detencionEmergencia(
    tipo: EscenarioTipo = "NORMAL",
    customParams: Record<string, unknown> = {},
    options: OpcionesSimulacion = {},
  ): SimulacionCaso {
    const presets: Record<EscenarioTipo, {
      x0: number;
      v0: number;
      tr: number;
      a0: number;
      kDrag: number;
      kLin: number;
      h: number;
      tMax: number;
      d_disp: number;
      fuente: string;
    }> = {
      NORMAL: {
        x0: 0,
        v0: 10,
        tr: 1.0,
        a0: 1.5,
        kDrag: 0,
        kLin: 0,
        h: 0.1,
        tMax: 15,
        d_disp: 80,
        fuente: "Analítico: reacción t_r + desaceleración constante a₀",
      },
      ESTRES: {
        x0: 0,
        v0: 14,
        tr: 1.5,
        a0: 1.0,
        kDrag: 0.015,
        kLin: 0,
        h: 0.25,
        tMax: 20,
        d_disp: 120,
        fuente:
          "Sintético: mayor v₀, reacción prolongada, menor a₀ y arrastre cuadrático k_d·v²",
      },
      MAL_CONDICIONADO: {
        x0: 0,
        v0: 10.7,
        tr: 1.0,
        a0: 1.5,
        kDrag: 0,
        kLin: 0.14,
        h: 0.1,
        tMax: 55,
        d_disp: 500,
        fuente:
          "Subexperimento analítico: dv/dt = −(a₀ − k·v) con v₀ → v_crit = a₀/k ≈ 10.714 m/s",
      },
    };

    const p = { ...presets[tipo], ...customParams };
    if (options.h !== undefined && Number.isFinite(options.h) && options.h > 0) {
      p.h = options.h;
    }
    const tol = options.tol !== undefined && Number.isFinite(options.tol) && options.tol > 0
      ? options.tol
      : 1e-7;

    const esConstante = p.kDrag === 0 && p.kLin === 0;
    const esVariableLineal = p.kLin > 0 && p.kDrag === 0 && p.v0 < p.a0 / p.kLin;

    const dr = p.v0 * p.tr;
    const vc = p.kLin > 0 ? p.a0 / p.kLin : Infinity;

    let tfRef: number | null = null;
    let dfRef: number | null = null;
    if (esConstante) {
      tfRef = p.v0 / Math.max(p.a0, 1e-12);
      dfRef = (p.v0 * p.v0) / (2 * Math.max(p.a0, 1e-12));
    } else if (esVariableLineal) {
      tfRef = p.v0 === 0 ? 0 : (1 / p.kLin) * Math.log(vc / (vc - p.v0));
      dfRef = vc * tfRef - p.v0 / p.kLin;
    }

    const tTotalRef = tfRef !== null ? p.tr + tfRef : null;
    const dTotalRef = dfRef !== null ? dr + dfRef : null;
    const tMax = Math.max(
      p.tMax,
      tTotalRef !== null ? tTotalRef * 1.15 + 1 : p.tr + (p.v0 / Math.max(p.a0, 0.2)) * 1.5 + 2,
    );

    const accel = (v: number): number => {
      const vp = Math.max(v, 0);
      if (esVariableLineal) return Math.max(p.a0 - p.kLin * vp, 1e-12);
      return p.a0 + p.kDrag * vp * vp;
    };

    const F = (_t: number, [_x, v]: number[]): number[] => [
      Math.max(v, 0),
      v > 0 ? -accel(v) : 0,
    ];
    const stopEnCero = (_t: number, Y: number[]): boolean => Y[1] <= 0;

    let refAnaliticaFn: ((t: number) => number[]) | null = null;
    if (esConstante && tfRef !== null && dTotalRef !== null) {
      refAnaliticaFn = (t: number): number[] => {
        if (t <= p.tr) return [p.x0 + p.v0 * t, p.v0];
        const tb = t - p.tr;
        return tb <= tfRef!
          ? [p.x0 + dr + p.v0 * tb - 0.5 * p.a0 * tb * tb, p.v0 - p.a0 * tb]
          : [p.x0 + dTotalRef!, 0];
      };
    } else if (esVariableLineal && tfRef !== null && dTotalRef !== null) {
      refAnaliticaFn = (t: number): number[] => {
        if (t <= p.tr) return [p.x0 + p.v0 * t, p.v0];
        const tb = t - p.tr;
        if (tb > tfRef!) return [p.x0 + dTotalRef!, 0];
        const expKt = Math.exp(p.kLin * tb);
        const v = vc + (p.v0 - vc) * expKt;
        const x = p.x0 + dr + vc * tb + ((p.v0 - vc) / p.kLin) * (expKt - 1);
        return [x, v];
      };
    }

    const xInicioFrenado = p.x0 + dr;
    const rk2 = EDO.rk2Heun(F, p.tr, [xInicioFrenado, p.v0], tMax, p.h, {
      refAnaliticaFn,
      stopCondition: stopEnCero,
    });
    const rk4 = EDO.rk4Clasico(F, p.tr, [xInicioFrenado, p.v0], tMax, p.h, {
      refAnaliticaFn,
      stopCondition: stopEnCero,
    });

    // Para el caso no lineal con arrastre (sin forma cerrada en el código),
    // calculamos una referencia numérica RK4 con paso fino h/20.
    let refNumericaTStop: number | null = null;
    let refNumericaDf: number | null = null;
    if (!refAnaliticaFn) {
      const hFino = Math.min(0.005, p.h / 20);
      const rk4Fino = EDO.rk4Clasico(F, p.tr, [xInicioFrenado, p.v0], tMax, hFino, {
        stopCondition: stopEnCero,
      });
      refNumericaTStop = rk4Fino.t_final;
      refNumericaDf = rk4Fino.estado_final[0] - xInicioFrenado;
    }

    // Construimos vFn y dvFn suaves (C²) para raíces e integración
    let vFn: (t: number) => number;
    let dvFn: (t: number) => number;
    let semillaNewton: number;
    let secX0: number;
    let secX1: number;

    if (esConstante) {
      vFn = (t: number) => (t <= p.tr ? p.v0 : p.v0 - p.a0 * (t - p.tr));
      dvFn = (t: number) => (t < p.tr ? 0 : -p.a0);
      semillaNewton = p.tr + 1;
      secX0 = p.tr + 0.5;
      secX1 = p.tr + 2.0;
    } else if (esVariableLineal) {
      vFn = (t: number) => {
        if (t <= p.tr) return p.v0;
        return vc + (p.v0 - vc) * Math.exp(p.kLin * (t - p.tr));
      };
      dvFn = (t: number) => {
        if (t < p.tr) return 0;
        return p.kLin * (p.v0 - vc) * Math.exp(p.kLin * (t - p.tr));
      };
      // Semilla en zona de frenado cercano a la detención para evitar desbordamiento por exp(kt)
      semillaNewton = p.tr + (tfRef ?? 10) * 0.85;
      secX0 = p.tr + (tfRef ?? 10) * 0.8;
      secX1 = p.tr + (tfRef ?? 10) * 0.95;
    } else {
      const tray = rk4.trayectoria;
      const ts: number[] = [];
      const vs: number[] = [];
      for (const pt of tray) {
        if (ts.length === 0 || pt.t - ts[ts.length - 1] > 1e-9) {
          ts.push(pt.t);
          vs.push(pt.Y[1]);
        }
      }
      const splV = Interpolacion.splinesCubicos(ts, vs);
      const tFin = ts[ts.length - 1];
      const vFin = vs[vs.length - 1];
      const pendFin = -accel(Math.max(vFin, 0));

      vFn = (t: number) => {
        if (t <= p.tr) return p.v0;
        if (t <= tFin) return splV.evaluar(t);
        return vFin + pendFin * (t - tFin);
      };
      dvFn = (t: number) => {
        if (t < p.tr) return 0;
        if (t > tFin) return pendFin;
        const eps = 1e-5;
        const tL = Math.max(p.tr, t - eps);
        const tR = Math.min(tFin, t + eps);
        return (splV.evaluar(tR) - splV.evaluar(tL)) / Math.max(tR - tL, 1e-9);
      };
      semillaNewton = Math.max(p.tr + 0.5, tFin * 0.85);
      secX0 = Math.max(p.tr + 0.2, tFin * 0.7);
      secX1 = Math.max(secX0 + 0.2, tFin * 0.9);
    }

    const refRaiz = tTotalRef ?? refNumericaTStop;
    const bis = Raices.biseccion(vFn, p.tr, tMax, { tol, refAnalitica: refRaiz });
    const newt = Raices.newtonRaphson(vFn, dvFn, semillaNewton, {
      tol,
      refAnalitica: refRaiz,
    });
    const sec = Raices.secante(vFn, secX0, secX1, {
      tol,
      refAnalitica: refRaiz,
    });

    const tLim = bis.convergio
      ? bis.raiz
      : (refRaiz ?? rk4.t_final ?? tMax);
    const refIntegralFrenado = dfRef ?? refNumericaDf;
    const vFrenadoPos = (t: number): number => Math.max(vFn(t), 0);

    // Se integra la fase de frenado [tr, tLim] (donde v(t) es C²/C∞) para obtener d_f
    // y se suma la etapa de reacción d_r = v0 * t_r para d_total.
    const trap = Integracion.trapecioCompuesto(vFrenadoPos, p.tr, tLim, 64, {
      refAnalitica: refIntegralFrenado,
    });
    const simp = Integracion.simpson13Compuesto(vFrenadoPos, p.tr, tLim, 64, {
      refAnalitica: refIntegralFrenado,
    });
    const romb = Integracion.romberg(vFrenadoPos, p.tr, tLim, {
      tol: esConstante || esVariableLineal ? Math.min(tol, 1e-8) : Math.max(tol, 1e-5),
      maxNivel: 10,
      refAnalitica: refIntegralFrenado,
    });

    const distFrenadoCalculada = simp.valor;
    const distTotalCalculada = dr + distFrenadoCalculada;
    const margen = p.d_disp - distTotalCalculada;

    const sens = Errores.sensibilidad(
      dTotalRef ?? distTotalCalculada,
      dr * 1.01 + ((p.v0 * 1.01) ** 2) / (2 * Math.max(p.a0, 1e-6)),
      p.v0,
      p.v0 * 1.01,
    );

    const reaccionPts: Array<{ t: number; x: number; v: number; a: number }> = [];
    if (p.tr > 0) {
      const pasosR = Math.max(1, Math.round(p.tr / p.h));
      for (let i = 0; i < pasosR; i++) {
        const ti = (i * p.tr) / pasosR;
        reaccionPts.push({ t: ti, x: p.x0 + p.v0 * ti, v: p.v0, a: 0 });
      }
    }

    const seriePrincipal = [
      ...reaccionPts.map((pt) => ({
        t: pt.t,
        x_rk4: pt.x,
        v_rk4: pt.v,
        a_rk4: pt.a,
      })),
      ...rk4.trayectoria.map((pt) => ({
        t: pt.t,
        x_rk4: pt.Y[0],
        v_rk4: pt.Y[1],
        a_rk4: pt.Y[1] > 0 ? -accel(pt.Y[1]) : 0,
      })),
    ];

    const serieRk2 = [
      ...reaccionPts.map((pt) => ({ t: pt.t, x_rk2: pt.x, v_rk2: pt.v })),
      ...rk2.trayectoria.map((pt) => ({
        t: pt.t,
        x_rk2: pt.Y[0],
        v_rk2: pt.Y[1],
      })),
    ];

    const todasEjecuciones: MetodoBruto[] = [
      rk2,
      rk4,
      bis,
      newt,
      sec,
      trap,
      simp,
      romb,
    ];
    const filtradas = filtrarMetodos(todasEjecuciones, options.metodosSeleccionados);

    const refTexto = refAnaliticaFn
      ? `Analítica: t_total=${tTotalRef?.toFixed(4)}\u00A0s, d_f=${dfRef?.toFixed(4)}\u00A0m, d_total=${dTotalRef?.toFixed(4)}\u00A0m`
      : `Referencia numérica RK4 paso fino (h=${Math.min(0.005, p.h / 20).toFixed(4)}): t_total≈${refNumericaTStop?.toFixed(4)}\u00A0s, d_f≈${refNumericaDf?.toFixed(4)}\u00A0m`;

    const gapVar = esVariableLineal ? p.a0 - p.kLin * p.v0 : null;

    return {
      caso_id: 1,
      tipo_escenario: tipo,
      parametros: p,
      paso_usado: p.h,
      tol_usada: tol,
      resumen_fisico: {
        tr: p.tr,
        tf: Math.max(0, tLim - p.tr),
        t_total: tLim,
        dr,
        df: distFrenadoCalculada,
        d_total: distTotalCalculada,
        d_disp: p.d_disp,
        margen,
      },
      fuente_datos: p.fuente,
      graficos: {
        serie_principal: seriePrincipal,
        comparacion_rk2: serieRk2,
      },
      ejecuciones: filtradas.map((m) => ({
        ...m,
        resumen: {
          referencia: refTexto,
          valor: m.estado_final ?? m.raiz ?? m.valor,
          metrica_error: m.metrica_error || { sensibilidad: sens },
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO"
              ? `En dv/dt = −(a₀ − k·v), cuando v₀ = ${p.v0}\u00A0m/s se acerca a a₀/k = ${vc.toFixed(3)}\u00A0m/s, el margen a₀ − k·v₀ = ${gapVar?.toFixed(4)} tiende a 0 y la sensibilidad ∂t_f/∂v₀ = 1/(a₀−k·v₀) = ${(1 / Math.max(gapVar || 1e-6, 1e-6)).toFixed(1)}\u00A0s/(m/s) crece exponencialmente. RK4, raíces e integración coinciden con la solución analítica cerrada.`
              : "RK4 y Romberg alcanzan convergencia de alto orden O(h⁴) sobre la etapa de frenado, mientras Bisección, Newton-Raphson y Secante convergen al mismo instante v(t)=0.",
            problema: `Etapa de reacción: ${dr.toFixed(2)}\u00A0m en ${p.tr.toFixed(2)}\u00A0s. Etapa de frenado: ${distFrenadoCalculada.toFixed(2)}\u00A0m en ${(tLim - p.tr).toFixed(2)}\u00A0s. Distancia total: ${distTotalCalculada.toFixed(2)}\u00A0m en ${tLim.toFixed(2)}\u00A0s frente a ${p.d_disp}\u00A0m disponibles (margen: ${margen.toFixed(2)}\u00A0m). ${margen < 0 ? "ALERTA DE SEGURIDAD: la cabina sobrepasa la vía disponible." : "Operación segura con margen de frenado adecuado."}`,
          },
        },
      })),
    };
  },

  deterioroMecanico(
    tipo: EscenarioTipo = "NORMAL",
    customParams: Record<string, unknown> = {},
    options: OpcionesSimulacion = {},
  ): SimulacionCaso {
    const presets: Record<EscenarioTipo, {
      D0: number;
      alpha: number;
      beta: number;
      D_umbral: number;
      epsSPD: number;
      fuente: string;
    }> = {
      NORMAL: {
        D0: 0.10,
        alpha: 0.02,
        beta: 0.001,
        D_umbral: 0.50,
        epsSPD: 3.5,
        fuente: "Analítico: D(t)=D₀+αt+βt² y matriz SPD estrictamente diagonal dominante",
      },
      ESTRES: {
        D0: 0.15,
        alpha: 0.03,
        beta: 0.0015,
        D_umbral: 0.50,
        epsSPD: 2.5,
        fuente: "Sintético: desgaste acelerado y matriz SPD más exigente (diagonal dominante)",
      },
      MAL_CONDICIONADO: {
        D0: 0.499,
        alpha: 0.0001,
        beta: 0.000001,
        D_umbral: 0.50,
        epsSPD: 1e-4,
        fuente:
          "Subexperimento: D′(t*) pequeña (condición 1/|D′| elevada) + matriz SPD sin dominancia diagonal (κ elevado)",
      },
    };
    const p = { ...presets[tipo], ...customParams };
    const tol = options.tol !== undefined && Number.isFinite(options.tol) && options.tol > 0
      ? options.tol
      : 1e-8;

    const f = (t: number): number => p.D0 + p.alpha * t + p.beta * t * t - p.D_umbral;
    const df = (t: number): number => p.alpha + 2 * p.beta * t;

    let tRef: number | null = null;
    if (p.beta === 0) {
      tRef = p.alpha > 0 ? (p.D_umbral - p.D0) / p.alpha : null;
    } else {
      const disc = p.alpha * p.alpha - 4 * p.beta * (p.D0 - p.D_umbral);
      if (disc >= 0) {
        const r1 = (-p.alpha - Math.sqrt(disc)) / (2 * p.beta);
        const r2 = (-p.alpha + Math.sqrt(disc)) / (2 * p.beta);
        const pos = [r1, r2].filter((r) => r >= 0);
        tRef = pos.length > 0 ? Math.min(...pos) : null;
      }
    }

    const bLim = tRef && tRef > 0 ? Math.max(50, Math.ceil(tRef * 2)) : 50;
    const semilla = tRef && tRef > 0 ? Math.max(1, tRef * 0.7) : 10;

    const bis = Raices.biseccion(f, 0, bLim, { tol, refAnalitica: tRef });
    const newt = Raices.newtonRaphson(f, df, semilla, { tol, refAnalitica: tRef });
    const sec = Raices.secante(f, 1, Math.min(bLim, Math.max(5, semilla * 1.3)), {
      tol,
      refAnalitica: tRef,
    });

    const A = Array.from({ length: 4 }, (_, i) =>
      Array.from({ length: 4 }, (_, j) => (i === j ? 1 + p.epsSPD : 1)));
    const xExacta = [1, 1, 1, 1];
    const b = A.map((row) =>
      row.reduce((s, v, j) => s + v * xExacta[j], 0)
    );
    const kappaReal = condicionInf(A);

    const jac = SistemasLineales.jacobi(A, b, { tol, xRef: xExacta, maxIter: 300 });
    const gs = SistemasLineales.gaussSeidel(A, b, { tol, xRef: xExacta, maxIter: 300 });
    const lu = SistemasLineales.luDirecto(A, b, { xRef: xExacta });
    const gc = SistemasLineales.gradienteConjugadoSPD(A, b, {
      tol,
      xRef: xExacta,
      maxIter: 500,
    });

    const tMaxGrafico = tRef && tRef > 0
      ? Math.min(200, Math.ceil(tRef * 1.3))
      : 30;
    const curva = Array.from({ length: 31 }, (_, i) => {
      const t = Number(((i * tMaxGrafico) / 30).toFixed(2));
      return {
        t,
        D: p.D0 + p.alpha * t + p.beta * t * t,
        umbral: p.D_umbral,
      };
    });

    const derivRaiz = tRef !== null ? Math.abs(df(tRef)) : 0;
    const condRaiz = derivRaiz > 0 ? 1 / derivRaiz : Infinity;

    const metodos: MetodoBruto[] = filtrarMetodos(
      [bis, newt, sec, jac, gs, lu, gc],
      options.metodosSeleccionados,
    );

    return {
      caso_id: 2,
      tipo_escenario: tipo,
      parametros: p,
      tol_usada: tol,
      fuente_datos: p.fuente,
      graficos: { curva_deterioro: curva },
      ejecuciones: metodos.map((m) => ({
        ...m,
        resumen: {
          referencia: tRef !== null
            ? `t*=${tRef.toFixed(6)}\u00A0días (1/|D′|=${condRaiz.toFixed(2)}), x*=[1;1;1;1], κ∞(A)=${kappaReal.toExponential(2)}`
            : "Sin raíz real positiva; x*=[1;1;1;1]",
          valor: m.raiz ?? m.solucion,
          metrica_error: { ...m.metrica_error, kappa_inf: kappaReal },
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO"
              ? `D′(t*) = ${derivRaiz.toExponential(3)} produce condición absoluta 1/|D′| ≈ ${condRaiz.toFixed(1)}\u00A0días por unidad de umbral. En el sistema SPD 4×4 (κ∞(A) = ${kappaReal.toExponential(2)}), al perderse la dominancia diagonal Jacobi diverge y Gauss-Seidel se ralentiza, mientras Gradiente Conjugado y LU resuelven el sistema SPD.`
              : `Newton-Raphson y Secante convergen rápidamente a t* = ${tRef?.toFixed(6) ?? "—"}\u00A0días. En el sistema SPD bien condicionado (κ∞(A) = ${kappaReal.toFixed(2)}), los cuatro métodos (Jacobi, Gauss-Seidel, LU y Gradiente Conjugado) convergen a x*=[1;1;1;1].`,
            problema: tRef !== null
              ? `El indicador de desgaste alcanza el umbral D=${p.D_umbral} en t* ≈ ${tRef.toFixed(2)}\u00A0días. Retrasar el mantenimiento más allá de este punto incrementa la exposición operativa; se recomienda inspección preventiva antes de t ≈ ${(tRef * 0.8).toFixed(2)}\u00A0días.`
              : "El nivel de desgaste no alcanza el umbral de mantenimiento en el horizonte evaluado.",
          },
        },
      })),
    };
  },

  oscilacionesViento(
    tipo: EscenarioTipo = "NORMAL",
    customParams: Record<string, unknown> = {},
    options: OpcionesSimulacion = {},
  ): SimulacionCaso {
    const presets: Record<EscenarioTipo, {
      m: number;
      c: number;
      k: number;
      F0: number;
      omegaF: number;
      x0: number;
      v0: number;
      h: number;
      tMax: number;
      fuente: string;
    }> = {
      NORMAL: {
        m: 100,
        c: 20,
        k: 400,
        F0: 0,
        omegaF: 0,
        x0: 0.5,
        v0: 0,
        h: 0.05,
        tMax: 10,
        fuente: "Analítico: vibración libre subamortiguada F(t)=0",
      },
      ESTRES: {
        m: 100,
        c: 10,
        k: 400,
        F0: 350,
        omegaF: 2.0,
        x0: 0.1,
        v0: 0,
        h: 0.05,
        tMax: 25,
        fuente: "Sintético: ráfaga resonante ω_F = ω₀ = 2 rad/s",
      },
      MAL_CONDICIONADO: {
        m: 1,
        c: 5,
        k: 2500,
        F0: 0,
        omegaF: 0,
        x0: 1.0,
        v0: 0,
        h: 0.035,
        tMax: 2,
        fuente: "Subexperimento: sistema rígido (stiff) k/m=2500 con paso h=0.035 s",
      },
    };
    const p = { ...presets[tipo], ...customParams };
    if (options.h !== undefined && Number.isFinite(options.h) && options.h > 0) {
      p.h = options.h;
    }
    const tol = options.tol !== undefined && Number.isFinite(options.tol) && options.tol > 0
      ? options.tol
      : 1e-7;

    const F = (t: number, [x, v]: number[]): number[] => {
      const fExt = p.F0 * Math.sin(p.omegaF * t);
      return [v, (fExt - p.c * v - p.k * x) / p.m];
    };

    const w0 = Math.sqrt(p.k / p.m);
    const zeta = p.c / (2 * Math.sqrt(p.k * p.m));
    const wd = zeta < 1 ? w0 * Math.sqrt(1 - zeta * zeta) : 0;
    const refAnaliticaFn = p.F0 === 0 && zeta < 1
      ? (t: number): number[] => {
        const env = Math.exp(-zeta * w0 * t);
        const C1 = p.x0;
        const C2 = (p.v0 + zeta * w0 * p.x0) / (wd || 1);
        const cosW = Math.cos(wd * t);
        const sinW = Math.sin(wd * t);
        const x = env * (C1 * cosW + C2 * sinW);
        const v = env * (
          (-zeta * w0 * C1 + wd * C2) * cosW +
          (-zeta * w0 * C2 - wd * C1) * sinW
        );
        return [x, v];
      }
      : null;

    const rk2 = EDO.rk2Heun(F, 0, [p.x0, p.v0], p.tMax, p.h, {
      refAnaliticaFn,
    });
    const rk4 = EDO.rk4Clasico(F, 0, [p.x0, p.v0], p.tMax, p.h, {
      refAnaliticaFn,
    });

    // Spline C² sobre la trayectoria RK4 para integrar x(t)² con suavidad en Trapecio, Simpson y Romberg
    const tsOsc = rk4.trayectoria.map((pt) => pt.t);
    const xsOsc = rk4.trayectoria.map((pt) => pt.Y[0]);
    const splX = Interpolacion.splinesCubicos(tsOsc, xsOsc);
    const x2Fn = (t: number): number => splX.evaluar(t) ** 2;

    // Referencia de alta precisión para ∫x(t)² dt
    let refIntegral: number;
    if (refAnaliticaFn) {
      refIntegral = Integracion.simpson13Compuesto(
        (t) => refAnaliticaFn(t)[0] ** 2,
        0,
        p.tMax,
        2000,
      ).valor;
    } else {
      const hFino = Math.min(0.005, p.h / 10);
      const rk4Fino = EDO.rk4Clasico(F, 0, [p.x0, p.v0], p.tMax, hFino);
      const splFino = Interpolacion.splinesCubicos(
        rk4Fino.trayectoria.map((pt) => pt.t),
        rk4Fino.trayectoria.map((pt) => pt.Y[0]),
      );
      refIntegral = Integracion.simpson13Compuesto(
        (t) => splFino.evaluar(t) ** 2,
        0,
        p.tMax,
        2000,
      ).valor;
    }

    const trap = Integracion.trapecioCompuesto(x2Fn, 0, p.tMax, 200, {
      refAnalitica: refIntegral,
    });
    const simp = Integracion.simpson13Compuesto(x2Fn, 0, p.tMax, 200, {
      refAnalitica: refIntegral,
    });
    const romb = Integracion.romberg(x2Fn, 0, p.tMax, {
      tol: Math.max(tol, Math.max(1, Math.abs(refIntegral)) * 1e-5),
      maxNivel: 11,
      refAnalitica: refIntegral,
    });

    const ampMax = Math.max(...rk4.trayectoria.map((pt) => Math.abs(pt.Y[0])));
    const metodos: MetodoBruto[] = filtrarMetodos(
      [rk2, rk4, trap, simp, romb],
      options.metodosSeleccionados,
    );

    return {
      caso_id: 3,
      tipo_escenario: tipo,
      parametros: p,
      paso_usado: p.h,
      tol_usada: tol,
      fuente_datos: p.fuente,
      graficos: {
        oscilacion_rk4: rk4.trayectoria.map((pt) => ({
          t: pt.t,
          x_rk4: pt.Y[0],
          v_rk4: pt.Y[1],
        })),
        oscilacion_rk2: rk2.trayectoria.map((pt) => ({
          t: pt.t,
          x_rk2: pt.Y[0],
          v_rk2: pt.Y[1],
        })),
      },
      ejecuciones: metodos.map((m) => ({
        ...m,
        resumen: {
          referencia: refAnaliticaFn
            ? `Analítica subamortiguada: ω₀=${w0.toFixed(2)}\u00A0rad/s, ζ=${zeta.toFixed(3)}, ∫x²dt≈${refIntegral.toFixed(5)}`
            : `Referencia numérica RK4 paso fino: ∫x²dt≈${refIntegral.toFixed(4)}\u00A0m²·s`,
          valor: Array.isArray(m.estado_final)
            ? m.estado_final[0]
            : m.valor,
          metrica_error: m.metrica_error,
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO"
              ? `En régimen rígido (ω₀=${w0.toFixed(1)}\u00A0rad/s, h·ω₀=${(p.h * w0).toFixed(2)}), el método explícito RK2 excede su región de estabilidad y diverge, mientras RK4 permanece estable y la cuadratura sobre la trayectoria spline converge.`
              : "RK4 modela el oscilador con error de fase de orden O(h⁴) frente a RK2 O(h²); Trapecio, Simpson 1/3 y Romberg convergen consistentemente al valor de ∫x(t)² dt.",
            problema: `Amplitud máxima de oscilación: ${ampMax.toFixed(3)}\u00A0m; índice acumulado de vibración ∫x²dt ≈ ${simp.valor.toFixed(4)}\u00A0m²·s. ${ampMax > 0.8 ? "RIESGO ESTRUCTURAL: la cercanía a resonancia o amplitud exige reducir la velocidad del cable ante viento sostenido." : "Oscilación tolerable dentro del perfil estructural."}`,
          },
        },
      })),
    };
  },

  reconstruccionSensores(
    tipo: EscenarioTipo = "NORMAL",
    customParams: Record<string, unknown> = {},
    options: OpcionesSimulacion = {},
  ): SimulacionCaso {
    const presets: Record<EscenarioTipo, {
      nNodos: number;
      a: number;
      b: number;
      fnTipo: "sin" | "runge";
      sigma: number;
      semilla: number | null;
      umbral: number;
      fuente: string;
    }> = {
      NORMAL: {
        nNodos: 7,
        a: 0,
        b: Math.PI,
        fnTipo: "sin",
        sigma: 0,
        semilla: null,
        umbral: 0.85,
        fuente: "Analítico: muestreo de y(t)=sin(t) sin ruido con 20 puntos ocultos",
      },
      ESTRES: {
        nNodos: 9,
        a: 0,
        b: Math.PI,
        fnTipo: "sin",
        sigma: 0.05,
        semilla: 12345,
        umbral: 0.85,
        fuente:
          "Sintético: señal y(t)=sin(t)+ε_i con ruido gaussiano N(0, 0.05²) reproducible (semilla 12345)",
      },
      MAL_CONDICIONADO: {
        nNodos: 13,
        a: -1,
        b: 1,
        fnTipo: "runge",
        sigma: 0,
        semilla: null,
        umbral: 0.5,
        fuente: "Subexperimento: Fenómeno de Runge f(t)=1/(1+25t²) en nodos equiespaciados",
      },
    };
    const p = { ...presets[tipo], ...customParams };
    const tol = options.tol !== undefined && Number.isFinite(options.tol) && options.tol > 0
      ? options.tol
      : 1e-7;

    const fReal = (t: number): number =>
      p.fnTipo === "sin" ? Math.sin(t) : 1 / (1 + 25 * t * t);

    const xs = Array.from(
      { length: p.nNodos },
      (_, i) => p.a + (i * (p.b - p.a)) / (p.nNodos - 1),
    );
    const ruidos = p.sigma > 0 && p.semilla !== null
      ? ruidoGaussianoReproducible(xs.length, p.sigma, p.semilla)
      : Array<number>(xs.length).fill(0);
    const ys = xs.map((t, i) => fReal(t) + ruidos[i]);

    const V = xs.map((t) => xs.map((_, j) => Math.pow(t, j)));
    const kappaV = condicionInf(V);

    const puntosOcultos = Array.from(
      { length: 20 },
      (_, i) => p.a + ((i + 0.5) * (p.b - p.a)) / 20,
    );
    const refsOcultos = puntosOcultos.map(fReal);

    const lag = Interpolacion.lagrange(xs, ys, puntosOcultos, {
      refsAnaliticas: refsOcultos,
    });
    const newt = Interpolacion.newton(xs, ys, puntosOcultos, {
      refsAnaliticas: refsOcultos,
    });
    const spl = Interpolacion.splinesCubicos(xs, ys, puntosOcultos, {
      refsAnaliticas: refsOcultos,
    });

    const maxErr = (preds: number[]): number =>
      Math.max(...preds.map((v, i) => Math.abs(v - refsOcultos[i])));
    const errLag = maxErr(lag.predicciones);
    const errNewt = maxErr(newt.predicciones);
    const errSpl = maxErr(spl.predicciones);

    // Localizar el primer subintervalo con cambio de signo en [p.a, p.b] para raíces de cruce de umbral
    const fUmbral = (t: number): number => spl.evaluar(t) - p.umbral;
    const dfUmbral = (t: number): number => {
      const eps = 1e-5;
      const tL = Math.max(p.a, t - eps);
      const tR = Math.min(p.b, t + eps);
      return (spl.evaluar(tR) - spl.evaluar(tL)) / Math.max(tR - tL, 1e-9);
    };

    let subA = p.a;
    let subB = p.b;
    const nScan = 200;
    let fPrev = fUmbral(subA);
    for (let i = 1; i <= nScan; i++) {
      const tCur = p.a + (i * (p.b - p.a)) / nScan;
      const fCur = fUmbral(tCur);
      if (fPrev * fCur <= 0) {
        subA = p.a + ((i - 1) * (p.b - p.a)) / nScan;
        subB = tCur;
        break;
      }
      fPrev = fCur;
    }

    const refCruceAnalitico = p.fnTipo === "sin" && Math.abs(p.umbral) <= 1
      ? Math.asin(p.umbral)
      : (p.fnTipo === "runge" && p.umbral > 0 && p.umbral <= 1
        ? -Math.sqrt((1 / p.umbral - 1) / 25)
        : null);

    const cruceBis = Raices.biseccion(fUmbral, subA, subB, {
      tol,
      refAnalitica: refCruceAnalitico,
    });
    const cruceNewt = Raices.newtonRaphson(fUmbral, dfUmbral, (subA + subB) / 2, {
      tol,
      refAnalitica: refCruceAnalitico,
    });
    const cruceSec = Raices.secante(fUmbral, subA, subB, {
      tol,
      refAnalitica: refCruceAnalitico,
    });

    const metodosBase: MetodoBruto[] = [
      {
        ...lag,
        metrica_error: {
          error_max_reconstruccion: errLag,
          error_abs: errLag,
          kappa_inf: kappaV,
        },
      },
      {
        ...newt,
        metrica_error: {
          error_max_reconstruccion: errNewt,
          error_abs: errNewt,
          kappa_inf: kappaV,
        },
      },
      {
        ...spl,
        metrica_error: {
          error_max_reconstruccion: errSpl,
          error_abs: errSpl,
          kappa_inf: kappaV,
        },
      },
      cruceBis,
      cruceNewt,
      cruceSec,
    ];
    const metodos = filtrarMetodos(metodosBase, options.metodosSeleccionados);

    return {
      caso_id: 4,
      tipo_escenario: tipo,
      parametros: p,
      tol_usada: tol,
      fuente_datos: p.fuente,
      graficos: {
        reconstruccion: puntosOcultos.map((t, i) => ({
          t,
          real: refsOcultos[i],
          lagrange: lag.predicciones[i],
          newton: newt.predicciones[i],
          spline: spl.predicciones[i],
        })),
        errores_comparacion: [
          { metodo: "Lagrange", error_max: errLag },
          { metodo: "Newton", error_max: errNewt },
          { metodo: "Splines Cúbicos", error_max: errSpl },
        ],
      },
      ejecuciones: metodos.map((m) => ({
        ...m,
        resumen: {
          referencia: `Señal sintética ${p.fnTipo} en [${p.a}, ${p.b.toFixed(2)}] · κ∞(V)=${kappaV.toExponential(2)}`,
          valor: m.raiz ?? {
            error_max: m.metrica_error?.error_max_reconstruccion,
          },
          metrica_error: m.metrica_error,
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO"
              ? `Fenómeno de Runge demostrado: polinomios globales de grado ${p.nNodos - 1} (κ∞(V)=${kappaV.toExponential(2)}) oscilan fuertemente en los extremos (error máx = ${errLag.toFixed(3)}), mientras los Splines Cúbicos se mantienen estables (error máx = ${errSpl.toFixed(4)}).`
              : tipo === "ESTRES"
              ? `Ante ruido gaussiano σ=${p.sigma}, los polinomios globales amplifican la perturbación entre nodos (error máx = ${errLag.toFixed(4)}), mientras Splines Cúbicos acota la distorsión local (error máx = ${errSpl.toFixed(4)}).`
              : "Lagrange y Newton coinciden algebraicamente (diferencia solo por redondeo en punto flotante); Splines Cúbicos garantiza suavidad C² por tramos.",
            problema: `Reconstrucción de telemetría de sensores: Splines Cúbicos es el método recomendado para mitigar pérdida de paquetes${cruceBis.convergio ? `; cruce del umbral (${p.umbral}) sobre la señal reconstruida detectado en t ≈ ${cruceBis.raiz.toFixed(4)}\u00A0s.` : " (sin cruce de umbral en el intervalo)."}`,
          },
        },
      })),
    };
  },
};
