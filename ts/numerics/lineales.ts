/**
 * SIMTELE-RISK — Familia de Métodos de Sistemas Lineales y Condicionamiento
 * Implementa Jacobi, Gauss-Seidel, Factorización LU y Gradiente Conjugado (SPD),
 * además del cálculo del número de condición κ∞(A) y verificación de propiedades.
 */

import { Errores } from "./errores.ts";
import type { IteracionResultado, MetricaError } from "../types.ts";

export interface SolverLinealOpciones {
  tol?: number;
  maxIter?: number;
  xRef?: number[] | null;
}

export interface ResultadoLineal {
  metodo: string;
  tolerancia: number | null;
  max_iter: number;
  convergio: boolean;
  solucion: number[];
  valor: number[];
  iteraciones: IteracionResultado[];
  metrica_error: MetricaError;
  tiempo_ms: number;
}

export function normaInfinito(v: number[]): number {
  return v.length === 0 ? 0 : Math.max(...v.map((x) => Math.abs(x)));
}

export function normaInfinitoMatriz(M: number[][]): number {
  return M.length === 0
    ? 0
    : Math.max(...M.map((fila) => fila.reduce((s, x) => s + Math.abs(x), 0)));
}

export function residualLineal(
  A: number[][],
  x: number[],
  b: number[],
): number {
  return normaInfinito(
    b.map((bi, i) => bi - A[i].reduce((s, aij, j) => s + aij * x[j], 0)),
  );
}

export function esDiagonalDominante(M: number[][]): boolean {
  return M.every((fila, i) => {
    const suma = fila.reduce((s, x, j) => (j === i ? s : s + Math.abs(x)), 0);
    return Math.abs(fila[i]) > suma;
  });
}

export function esSimetrica(M: number[][], tol = 1e-12): boolean {
  for (let i = 0; i < M.length; i++) {
    for (let j = i + 1; j < M.length; j++) {
      if (Math.abs(M[i][j] - M[j][i]) > tol) return false;
    }
  }
  return true;
}

export function esSPD(M: number[][], tol = 1e-12): boolean {
  if (!esSimetrica(M, tol)) return false;
  const n = M.length;
  const L = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > tol)) return false;
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return true;
}

export function inversaMatriz(M: number[][]): number[][] | null {
  const n = M.length;
  const aug = M.map((fila, i) => [
    ...fila,
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);

  for (let c = 0; c < n; c++) {
    let pivote = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(aug[r][c]) > Math.abs(aug[pivote][c])) pivote = r;
    }
    if (Math.abs(aug[pivote][c]) < 1e-15) return null;
    [aug[c], aug[pivote]] = [aug[pivote], aug[c]];

    const div = aug[c][c];
    for (let j = 0; j < 2 * n; j++) aug[c][j] /= div;

    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = aug[r][c];
      if (Math.abs(factor) < 1e-300) continue;
      for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[c][j];
    }
  }

  return aug.map((fila) => fila.slice(n));
}

export function condicionInf(M: number[][]): number {
  const inv = inversaMatriz(M);
  if (!inv) return Infinity;
  return normaInfinitoMatriz(M) * normaInfinitoMatriz(inv);
}

function calcularMetricasPaso(
  A: number[][],
  x: number[],
  b: number[],
  xRef: number[] | null | undefined,
): { residual: number; errAbs: number; errRel: number | null } {
  const res = residualLineal(A, x, b);
  const errAbs = xRef
    ? Math.max(...x.map((xi, i) => Math.abs(xi - xRef[i])))
    : res;
  const errRel = xRef
    ? Math.max(...x.map((xi, i) => Errores.errorRelativo(xi, xRef[i]) ?? 0))
    : null;
  return { residual: res, errAbs, errRel };
}

export const SistemasLineales = {
  jacobi(
    A: number[][],
    b: number[],
    { tol = 1e-8, maxIter = 200, xRef = null }: SolverLinealOpciones = {},
  ): ResultadoLineal {
    const t0 = performance.now();
    const n = b.length;
    let x = Array<number>(n).fill(0);
    const iteraciones: IteracionResultado[] = [];
    let convergio = false;
    const kappa = condicionInf(A);

    for (let k = 1; k <= maxIter; k++) {
      const xNext = x.map((_, i) => {
        const suma = A[i].reduce(
          (s, aij, j) => (j !== i ? s + aij * x[j] : s),
          0,
        );
        return (b[i] - suma) / A[i][i];
      });
      const { residual, errAbs, errRel } = calcularMetricasPaso(
        A,
        xNext,
        b,
        xRef,
      );

      if (k <= 15 || residual <= tol || k === maxIter || !Number.isFinite(residual) || residual > 1e12) {
        iteraciones.push({
          numero: k,
          aproximacion: { x: xNext.map((v) => Number(v.toFixed(6))) },
          residual,
          error_abs: errAbs,
          error_rel: errRel,
        });
      }
      x = xNext;
      if (!Number.isFinite(residual) || residual > 1e12) break;
      if (residual <= tol) {
        convergio = true;
        break;
      }
    }

    const ultima = iteraciones[iteraciones.length - 1];
    return {
      metodo: "Jacobi",
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      solucion: x,
      valor: x,
      iteraciones,
      metrica_error: {
        error_abs: ultima?.error_abs ?? 0,
        error_rel: ultima?.error_rel ?? null,
        residual: ultima?.residual ?? null,
        kappa_inf: kappa,
      },
      tiempo_ms: performance.now() - t0,
    };
  },

  gaussSeidel(
    A: number[][],
    b: number[],
    { tol = 1e-8, maxIter = 200, xRef = null }: SolverLinealOpciones = {},
  ): ResultadoLineal {
    const t0 = performance.now();
    const n = b.length;
    const x = Array<number>(n).fill(0);
    const iteraciones: IteracionResultado[] = [];
    let convergio = false;
    const kappa = condicionInf(A);

    for (let k = 1; k <= maxIter; k++) {
      for (let i = 0; i < n; i++) {
        let suma = 0;
        for (let j = 0; j < n; j++) {
          if (j !== i) suma += A[i][j] * x[j];
        }
        x[i] = (b[i] - suma) / A[i][i];
      }
      const { residual, errAbs, errRel } = calcularMetricasPaso(A, x, b, xRef);

      if (k <= 15 || residual <= tol || k === maxIter || !Number.isFinite(residual) || residual > 1e12) {
        iteraciones.push({
          numero: k,
          aproximacion: { x: x.map((v) => Number(v.toFixed(6))) },
          residual,
          error_abs: errAbs,
          error_rel: errRel,
        });
      }
      if (!Number.isFinite(residual) || residual > 1e12) break;
      if (residual <= tol) {
        convergio = true;
        break;
      }
    }

    const ultima = iteraciones[iteraciones.length - 1];
    return {
      metodo: "Gauss-Seidel",
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      solucion: [...x],
      valor: [...x],
      iteraciones,
      metrica_error: {
        error_abs: ultima?.error_abs ?? 0,
        error_rel: ultima?.error_rel ?? null,
        residual: ultima?.residual ?? null,
        kappa_inf: kappa,
      },
      tiempo_ms: performance.now() - t0,
    };
  },

  luDirecto(
    A: number[][],
    b: number[],
    { xRef = null }: SolverLinealOpciones = {},
  ): ResultadoLineal {
    const t0 = performance.now();
    const n = b.length;
    const kappa = condicionInf(A);
    const L: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    const U = Array.from({ length: n }, () => Array<number>(n).fill(0));

    for (let i = 0; i < n; i++) {
      for (let k = i; k < n; k++) {
        let suma = 0;
        for (let j = 0; j < i; j++) suma += L[i][j] * U[j][k];
        U[i][k] = A[i][k] - suma;
      }
      for (let k = i + 1; k < n; k++) {
        let suma = 0;
        for (let j = 0; j < i; j++) suma += L[k][j] * U[j][i];
        L[k][i] = (A[k][i] - suma) /
          (Math.abs(U[i][i]) > 1e-15 ? U[i][i] : 1e-15);
      }
    }

    const y = Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let suma = 0;
      for (let j = 0; j < i; j++) suma += L[i][j] * y[j];
      y[i] = b[i] - suma;
    }

    const x = Array<number>(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let suma = 0;
      for (let j = i + 1; j < n; j++) suma += U[i][j] * x[j];
      x[i] = (y[i] - suma) / (Math.abs(U[i][i]) > 1e-15 ? U[i][i] : 1e-15);
    }

    const { residual, errAbs, errRel } = calcularMetricasPaso(A, x, b, xRef);
    return {
      metodo: "Factorización LU",
      tolerancia: null,
      max_iter: 1,
      convergio: Number.isFinite(errAbs),
      solucion: x,
      valor: x,
      iteraciones: [{
        numero: 1,
        aproximacion: { x: x.map((v) => Number(v.toFixed(6))) },
        residual,
        error_abs: errAbs,
        error_rel: errRel,
      }],
      metrica_error: {
        error_abs: errAbs,
        error_rel: errRel,
        residual,
        kappa_inf: kappa,
      },
      tiempo_ms: performance.now() - t0,
    };
  },

  gradienteConjugadoSPD(
    A: number[][],
    b: number[],
    { tol = 1e-8, maxIter = 200, xRef = null }: SolverLinealOpciones = {},
  ): ResultadoLineal {
    const t0 = performance.now();
    const n = b.length;
    const kappa = condicionInf(A);
    if (!esSPD(A)) {
      return {
        metodo: "Gradiente Conjugado (SPD)",
        tolerancia: tol,
        max_iter: maxIter,
        convergio: false,
        solucion: Array<number>(n).fill(NaN),
        valor: Array<number>(n).fill(NaN),
        iteraciones: [],
        metrica_error: { error_abs: null, residual: null, kappa_inf: kappa },
        tiempo_ms: performance.now() - t0,
      };
    }

    let x = Array<number>(n).fill(0);
    const multMatVec = (M: number[][], v: number[]): number[] =>
      M.map((row) => row.reduce((acc, val, j) => acc + val * v[j], 0));
    const dot = (u: number[], v: number[]): number =>
      u.reduce((acc, val, i) => acc + val * v[i], 0);

    let r = b.map((bi, i) => bi - multMatVec(A, x)[i]);
    let p = [...r];
    let rsOld = dot(r, r);
    const iteraciones: IteracionResultado[] = [];
    let convergio = false;

    for (let k = 1; k <= maxIter; k++) {
      const Ap = multMatVec(A, p);
      const pAp = dot(p, Ap);
      if (!(pAp > 1e-18)) break;

      const alpha = rsOld / pAp;
      x = x.map((xi, i) => xi + alpha * p[i]);
      r = r.map((ri, i) => ri - alpha * Ap[i]);
      const rsNew = dot(r, r);
      const resEuclid = Math.sqrt(rsNew);
      const { residual, errAbs, errRel } = calcularMetricasPaso(A, x, b, xRef);

      iteraciones.push({
        numero: k,
        aproximacion: { x: x.map((v) => Number(v.toFixed(6))) },
        residual,
        error_abs: errAbs,
        error_rel: errRel,
      });

      if (resEuclid <= tol || residual <= tol) {
        convergio = true;
        break;
      }
      p = r.map((ri, i) => ri + (rsNew / rsOld) * p[i]);
      rsOld = rsNew;
    }

    const ultima = iteraciones[iteraciones.length - 1];
    return {
      metodo: "Gradiente Conjugado (SPD)",
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      solucion: x,
      valor: x,
      iteraciones,
      metrica_error: {
        error_abs: ultima?.error_abs ?? 0,
        error_rel: ultima?.error_rel ?? null,
        residual: ultima?.residual ?? null,
        kappa_inf: kappa,
      },
      tiempo_ms: performance.now() - t0,
    };
  },
};
