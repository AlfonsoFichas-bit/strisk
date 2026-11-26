/**
 * SIMTELE-RISK — Familia de Métodos de Ecuaciones Diferenciales Ordinarias (EDO)
 * Implementa Runge-Kutta 2º orden (variante Heun) y Runge-Kutta 4º orden clásico
 * para sistemas vectoriales de primer orden Y' = F(t, Y).
 */

import { Errores } from "./errores.ts";
import type { IteracionResultado, MetricaError } from "../types.ts";

export interface TrayectoriaPunto {
  t: number;
  Y: number[];
  error_abs: number | null;
}

export interface EDOOpciones {
  refAnaliticaFn?: ((t: number) => number | number[]) | null;
  stopCondition?: ((t: number, Y: number[]) => boolean) | null;
}

export interface ResultadoEDO {
  metodo: string;
  paso: number;
  t0: number;
  tMax: number;
  t_final: number;
  estado_final: number[];
  trayectoria: TrayectoriaPunto[];
  iteraciones: IteracionResultado[];
  convergio: boolean;
  metrica_error: MetricaError;
  tiempo_ms: number;
}

function vecAdd(u: number[], v: number[]): number[] {
  return u.map((val, i) => val + v[i]);
}

function vecScale(u: number[], s: number): number[] {
  return u.map((val) => val * s);
}

function toVec(y: number | number[]): number[] {
  return Array.isArray(y) ? y : [y];
}

export const EDO = {
  rk2Heun(
    F: (t: number, Y: number[]) => number | number[],
    t0: number,
    Y0: number | number[],
    tMax: number,
    h: number,
    { refAnaliticaFn = null, stopCondition = null }: EDOOpciones = {},
  ): ResultadoEDO {
    const startMs = performance.now();
    let t = t0;
    let Y = toVec(Y0);
    const trayectoria: TrayectoriaPunto[] = [];
    const iteraciones: IteracionResultado[] = [];

    const numPasos = Math.max(1, Math.round((tMax - t0) / h));
    const stepH = (tMax - t0) / numPasos;

    const refIni = refAnaliticaFn ? toVec(refAnaliticaFn(t)) : null;
    const errIni = refIni
      ? Math.max(...Y.map((v, i) => Math.abs(v - refIni[i])))
      : null;
    trayectoria.push({ t, Y: [...Y], error_abs: errIni });

    let maxErrorAbs = errIni || 0;

    for (let k = 1; k <= numPasos; k++) {
      const prevT = t;
      const prevY = Y;
      const k1 = toVec(F(t, Y));
      const YPredictor = vecAdd(Y, vecScale(k1, stepH));
      const k2 = toVec(F(t + stepH, YPredictor));

      let YNext = vecAdd(Y, vecScale(vecAdd(k1, k2), stepH / 2));
      let tNext = t0 + k * stepH;
      let detenido = false;

      if (stopCondition && stopCondition(tNext, YNext)) {
        detenido = true;
        if (prevY.length > 1 && prevY[1] > 0 && YNext[1] <= 0) {
          const alpha = Math.min(1, Math.max(0, prevY[1] / (prevY[1] - YNext[1])));
          tNext = prevT + alpha * stepH;
          YNext = prevY.map((v, i) => (i === 1 ? 0 : v + alpha * (YNext[i] - v)));
        }
      }

      Y = YNext;
      t = tNext;

      let errAbs: number | null = null;
      let errRel: number | null = null;
      if (refAnaliticaFn) {
        const ref = toVec(refAnaliticaFn(t));
        errAbs = Math.max(...Y.map((v, i) => Math.abs(v - ref[i])));
        errRel = Math.max(...Y.map((v, i) => Errores.errorRelativo(v, ref[i]) || 0));
        if (errAbs > maxErrorAbs) maxErrorAbs = errAbs;
      }

      trayectoria.push({ t, Y: [...Y], error_abs: errAbs });

      if (
        detenido ||
        k <= 10 ||
        k >= numPasos - 10 ||
        k % Math.max(1, Math.floor(numPasos / 20)) === 0
      ) {
        iteraciones.push({
          numero: k,
          aproximacion: {
            t: Number(t.toFixed(4)),
            Y: Y.map((v) => Number(v.toFixed(6))),
          },
          residual: errAbs,
          error_abs: errAbs,
          error_rel: errRel,
        });
      }

      if (detenido) break;
    }

    return {
      metodo: "Runge-Kutta 2º Orden (Heun)",
      paso: stepH,
      t0,
      tMax,
      t_final: t,
      estado_final: Y,
      trayectoria,
      iteraciones,
      convergio: true,
      metrica_error: { error_abs: maxErrorAbs },
      tiempo_ms: performance.now() - startMs,
    };
  },

  rk4Clasico(
    F: (t: number, Y: number[]) => number | number[],
    t0: number,
    Y0: number | number[],
    tMax: number,
    h: number,
    { refAnaliticaFn = null, stopCondition = null }: EDOOpciones = {},
  ): ResultadoEDO {
    const startMs = performance.now();
    let t = t0;
    let Y = toVec(Y0);
    const trayectoria: TrayectoriaPunto[] = [];
    const iteraciones: IteracionResultado[] = [];

    const numPasos = Math.max(1, Math.round((tMax - t0) / h));
    const stepH = (tMax - t0) / numPasos;

    const refIni = refAnaliticaFn ? toVec(refAnaliticaFn(t)) : null;
    const errIni = refIni
      ? Math.max(...Y.map((v, i) => Math.abs(v - refIni[i])))
      : null;
    trayectoria.push({ t, Y: [...Y], error_abs: errIni });

    let maxErrorAbs = errIni || 0;

    for (let k = 1; k <= numPasos; k++) {
      const prevT = t;
      const prevY = Y;
      const k1 = toVec(F(t, Y));
      const k2 = toVec(F(t + stepH / 2, vecAdd(Y, vecScale(k1, stepH / 2))));
      const k3 = toVec(F(t + stepH / 2, vecAdd(Y, vecScale(k2, stepH / 2))));
      const k4 = toVec(F(t + stepH, vecAdd(Y, vecScale(k3, stepH))));

      const kSuma = vecAdd(
        vecAdd(k1, vecScale(k2, 2)),
        vecAdd(vecScale(k3, 2), k4),
      );
      let YNext = vecAdd(Y, vecScale(kSuma, stepH / 6));
      let tNext = t0 + k * stepH;
      let detenido = false;

      if (stopCondition && stopCondition(tNext, YNext)) {
        detenido = true;
        if (prevY.length > 1 && prevY[1] > 0 && YNext[1] <= 0) {
          const alpha = Math.min(1, Math.max(0, prevY[1] / (prevY[1] - YNext[1])));
          tNext = prevT + alpha * stepH;
          YNext = prevY.map((v, i) => (i === 1 ? 0 : v + alpha * (YNext[i] - v)));
        }
      }

      Y = YNext;
      t = tNext;

      let errAbs: number | null = null;
      let errRel: number | null = null;
      if (refAnaliticaFn) {
        const ref = toVec(refAnaliticaFn(t));
        errAbs = Math.max(...Y.map((v, i) => Math.abs(v - ref[i])));
        errRel = Math.max(...Y.map((v, i) => Errores.errorRelativo(v, ref[i]) || 0));
        if (errAbs > maxErrorAbs) maxErrorAbs = errAbs;
      }

      trayectoria.push({ t, Y: [...Y], error_abs: errAbs });

      if (
        detenido ||
        k <= 10 ||
        k >= numPasos - 10 ||
        k % Math.max(1, Math.floor(numPasos / 20)) === 0
      ) {
        iteraciones.push({
          numero: k,
          aproximacion: {
            t: Number(t.toFixed(4)),
            Y: Y.map((v) => Number(v.toFixed(6))),
          },
          residual: errAbs,
          error_abs: errAbs,
          error_rel: errRel,
        });
      }

      if (detenido) break;
    }

    return {
      metodo: "Runge-Kutta 4º Orden Clásico",
      paso: stepH,
      t0,
      tMax,
      t_final: t,
      estado_final: Y,
      trayectoria,
      iteraciones,
      convergio: true,
      metrica_error: { error_abs: maxErrorAbs },
      tiempo_ms: performance.now() - startMs,
    };
  },
};
