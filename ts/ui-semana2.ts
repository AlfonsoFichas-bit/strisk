/**
 * SIMTELE-RISK — Controlador de UI, Gráficos y Persistencia para Semana 2 / 3
 * Gestiona la ejecución de los 4 módulos en sus 3 escenarios (12 escenarios),
 * renderiza los dos gráficos interactivos por módulo (Chart.js),
 * las tablas de iteraciones con criterios de parada,
 * las dos conclusiones separadas y la persistencia SQLite con prueba de tolerancia.
 */

import {
  CasosEstudio,
  type OpcionesSimulacion,
  type SimulacionCaso,
} from "./casos.ts";
import {
  type FiltrosHistorial,
  PersistenciaAPI,
} from "./persistencia.ts";
import type { ChartInstance, EscenarioTipo } from "./types.ts";

let chartPrincipal: ChartInstance | null = null;
let chartErrores: ChartInstance | null = null;
let simulacionActual: SimulacionCaso | null = null;
let pasoEditadoManualmente = false;

function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function parseEscenarioFromSelect(raw: string | undefined): EscenarioTipo {
  const esc = (raw || "NORMAL").toUpperCase();
  if (esc.includes("MAL")) return "MAL_CONDICIONADO";
  if (esc.includes("ESTRES")) return "ESTRES";
  return "NORMAL";
}

function extraerValorNumerico(val: unknown): number[] {
  if (typeof val === "number") return [val];
  if (Array.isArray(val)) return val.map(Number);
  if (val && typeof val === "object") {
    const obj = val as Record<string, unknown>;
    if (obj.error_max !== undefined) return [Number(obj.error_max)];
    if (obj.x !== undefined) return [Number(obj.x)];
  }
  return [Number(val)];
}

export function inicializarPanelSemana2(): void {
  const btnEjecutar = byId<HTMLButtonElement>("btn-ejecutar-s2");
  const btnGuardar = byId<HTMLButtonElement>("btn-guardar-s2");
  const btnHistorial = byId<HTMLButtonElement>("btn-cargar-historial");
  const selectCaso = byId<HTMLSelectElement>("select-caso");
  const selectEscenario = byId<HTMLSelectElement>("select-escenario");
  const inputPaso = byId<HTMLInputElement>("s2-paso");

  if (inputPaso) {
    inputPaso.addEventListener("input", () => {
      pasoEditadoManualmente = true;
    });
  }

  selectCaso?.addEventListener("change", () => {
    pasoEditadoManualmente = false;
  });
  selectEscenario?.addEventListener("change", () => {
    pasoEditadoManualmente = false;
  });

  if (btnEjecutar) {
    btnEjecutar.addEventListener("click", () => {
      const casoId = Number(selectCaso ? selectCaso.value : 1);
      const tipo = (selectEscenario ? selectEscenario.value : "NORMAL") as EscenarioTipo;
      ejecutarYRenderizar(casoId, tipo);
    });
  }

  if (btnGuardar) {
    btnGuardar.addEventListener("click", async () => {
      if (!simulacionActual) {
        alert("Primero ejecuta una simulación antes de guardarla.");
        return;
      }
      btnGuardar.disabled = true;
      btnGuardar.textContent = "Guardando en BD...";
      try {
        const resp = await PersistenciaAPI.guardarSimulacion(simulacionActual);
        const modo = resp.modo === "localStorage"
          ? "Almacenamiento Local (offline)"
          : resp.modo === "postgres"
          ? "PostgreSQL (Neon)"
          : "SQLite (db/simtele.db)";
        alert(`¡Simulación guardada con éxito!\nID #${resp.simulacion_id} en ${modo}`);
        await refrescarHistorial();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        alert("Error guardando simulación: " + msg);
      } finally {
        btnGuardar.disabled = false;
        btnGuardar.textContent = "Guardar en Base de Datos";
      }
    });
  }

  if (btnHistorial) {
    btnHistorial.addEventListener("click", () => {
      void refrescarHistorial();
    });
  }

  const btnFiltrarHistorial = byId<HTMLButtonElement>("btn-filtrar-historial");
  if (btnFiltrarHistorial) {
    btnFiltrarHistorial.addEventListener("click", () => {
      void refrescarHistorial();
    });
  }

  const btnImprimir = byId<HTMLButtonElement>("btn-imprimir-s2");
  if (btnImprimir) {
    btnImprimir.addEventListener("click", () => window.print());
  }

  const btnCompararS2 = byId<HTMLButtonElement>("btn-comparar-s2");
  if (btnCompararS2) {
    btnCompararS2.addEventListener("click", compararEscenariosS2);
  }

  conectarBotonesModulos();
  void refrescarHistorial();
  ejecutarYRenderizar(1, "NORMAL");
}

function leerOpcionesS2(): OpcionesSimulacion {
  const h = Number(byId<HTMLInputElement>("s2-paso")?.value);
  const tol = Number(byId<HTMLInputElement>("s2-tol")?.value);
  const checkboxes = document.querySelectorAll<HTMLInputElement>(
    '#s2-filtro-metodos input[type="checkbox"]',
  );
  const metodosSeleccionados = Array.from(checkboxes)
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);

  return {
    h: pasoEditadoManualmente && Number.isFinite(h) && h > 0 ? h : undefined,
    tol: Number.isFinite(tol) && tol > 0 ? tol : undefined,
    metodosSeleccionados: metodosSeleccionados.length > 0 &&
        metodosSeleccionados.length < checkboxes.length
      ? metodosSeleccionados
      : undefined,
  };
}

function leerParamsModulo1(tipo: EscenarioTipo): Record<string, number> | null {
  if (tipo === "MAL_CONDICIONADO") {
    const a0 = Number(byId<HTMLInputElement>("mal-a0")?.value);
    const kLin = Number(byId<HTMLInputElement>("mal-k")?.value);
    const v0 = Number(byId<HTMLInputElement>("mal-v0")?.value);
    const tr = Number(byId<HTMLInputElement>("mal-tr")?.value);
    const d_disp = Number(byId<HTMLInputElement>("mal-disponible")?.value);
    if (
      ![a0, kLin, v0, tr, d_disp].every(Number.isFinite) ||
      a0 <= 0 ||
      kLin <= 0 ||
      v0 < 0 ||
      v0 >= a0 / kLin ||
      tr < 0 ||
      d_disp <= 0
    ) {
      return null;
    }
    return { a0, kLin, kDrag: 0, v0, tr, d_disp };
  }

  const x0 = Number(byId<HTMLInputElement>("det-x0")?.value);
  const v0 = Number(byId<HTMLInputElement>("det-v0")?.value);
  const tr = Number(byId<HTMLInputElement>("det-tr")?.value);
  const a0 = Number(byId<HTMLInputElement>("det-a")?.value);
  const d_disp = Number(byId<HTMLInputElement>("det-disponible")?.value);

  if (
    ![x0, v0, tr, a0, d_disp].every(Number.isFinite) ||
    v0 < 0 ||
    tr < 0 ||
    a0 <= 0 ||
    d_disp <= 0
  ) {
    return null;
  }
  return { x0, v0, tr, a0, d_disp };
}

function leerParamsModulo2(): Record<string, number> | null {
  const raw = ["der-d0", "der-alpha", "der-beta", "der-umbral"].map(
    (id) => byId<HTMLInputElement>(id)?.value ?? "",
  );
  if (raw.some((v) => v.trim() === "")) return null;
  const [D0, alpha, beta, D_umbral] = raw.map(Number);
  if (
    ![D0, alpha, beta, D_umbral].every(Number.isFinite) ||
    D0 < 0 ||
    alpha < 0 ||
    beta < 0 ||
    D_umbral <= 0
  ) {
    return null;
  }
  return { D0, alpha, beta, D_umbral };
}

function leerParamsModulo3(): Record<string, number> | null {
  const raw = [
    "osc-m",
    "osc-c",
    "osc-k",
    "osc-f0",
    "osc-w",
    "osc-x0",
    "osc-v0",
  ].map((id) => byId<HTMLInputElement>(id)?.value ?? "");
  if (raw.some((v) => v.trim() === "")) return null;
  const [m, c, k, F0, omegaF, x0, v0] = raw.map(Number);
  if (
    ![m, c, k, F0, omegaF, x0, v0].every(Number.isFinite) ||
    m <= 0 ||
    c < 0 ||
    k <= 0 ||
    F0 < 0 ||
    omegaF < 0
  ) {
    return null;
  }
  return { m, c, k, F0, omegaF, x0, v0 };
}

function leerParamsModulo4(): Record<string, number> | null {
  const nNodosRaw = byId<HTMLInputElement>("sen-nodos")?.value ?? "";
  const umbralRaw = byId<HTMLInputElement>("sen-umbral")?.value ?? "";
  if (nNodosRaw.trim() === "" || umbralRaw.trim() === "") return {};
  const nNodos = Number(nNodosRaw);
  const umbral = Number(umbralRaw);
  if (
    !Number.isInteger(nNodos) ||
    nNodos < 3 ||
    nNodos > 25 ||
    !Number.isFinite(umbral)
  ) {
    return null;
  }
  return { nNodos, umbral };
}

function conectarBotonesModulos(): void {
  const selSensores = byId<HTMLSelectElement>("escenario-sensores");
  selSensores?.addEventListener("change", () => {
    const tipo = parseEscenarioFromSelect(selSensores.value);
    const inputN = byId<HTMLInputElement>("sen-nodos");
    const inputU = byId<HTMLInputElement>("sen-umbral");
    if (tipo === "NORMAL") {
      if (inputN) inputN.value = "7";
      if (inputU) inputU.value = "0.85";
    } else if (tipo === "ESTRES") {
      if (inputN) inputN.value = "9";
      if (inputU) inputU.value = "0.85";
    } else {
      if (inputN) inputN.value = "13";
      if (inputU) inputU.value = "0.5";
    }
  });

  const btnMod1 = byId("btn-s2-mod1");
  if (btnMod1) {
    btnMod1.addEventListener("click", () => {
      pasoEditadoManualmente = false;
      const tipo = parseEscenarioFromSelect(
        byId<HTMLSelectElement>("escenario-detencion")?.value,
      );
      const customParams = leerParamsModulo1(tipo);
      if (!customParams) {
        alert(
          tipo === "MAL_CONDICIONADO"
            ? "Revisa los parámetros del subexperimento MAL: a₀ > 0, k > 0, 0 ≤ v₀ < a₀/k, t_r ≥ 0 y d_disponible > 0."
            : "Revisa los parámetros del Módulo 1: v₀ ≥ 0, t_r ≥ 0, a > 0 y d_disponible > 0.",
        );
        return;
      }
      ejecutarYRenderizar(1, tipo, customParams);
      byId("panel-semana2")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  const btnMod2 = byId("btn-s2-mod2");
  if (btnMod2) {
    btnMod2.addEventListener("click", () => {
      pasoEditadoManualmente = false;
      const tipo = parseEscenarioFromSelect(
        byId<HTMLSelectElement>("escenario-deterioro")?.value,
      );
      const customParams = leerParamsModulo2();
      if (!customParams) {
        alert("Revisa los parámetros del Módulo 2: D₀ ≥ 0, α ≥ 0, β ≥ 0 y D_umbral > 0.");
        return;
      }
      ejecutarYRenderizar(2, tipo, customParams);
      byId("panel-semana2")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  let oscEditado = false;
  ["osc-m", "osc-c", "osc-k", "osc-f0", "osc-w", "osc-x0", "osc-v0"].forEach(
    (id) => {
      byId(id)?.addEventListener("input", () => {
        oscEditado = true;
      });
    },
  );
  byId("escenario-oscilaciones")?.addEventListener("change", () => {
    oscEditado = false;
  });

  const btnMod3 = byId("btn-s2-mod3");
  if (btnMod3) {
    btnMod3.addEventListener("click", () => {
      pasoEditadoManualmente = false;
      const tipo = parseEscenarioFromSelect(
        byId<HTMLSelectElement>("escenario-oscilaciones")?.value,
      );
      let customParams: Record<string, unknown> = {};
      if (oscEditado) {
        const leidos = leerParamsModulo3();
        if (!leidos) {
          alert("Revisa los parámetros del Módulo 3: m > 0, c ≥ 0, k > 0, F₀ ≥ 0 y ω ≥ 0.");
          return;
        }
        customParams = leidos;
      }
      ejecutarYRenderizar(3, tipo, customParams);
      byId("panel-semana2")?.scrollIntoView({ behavior: "smooth" });
    });
  }

  const btnMod4 = byId("btn-s2-mod4");
  if (btnMod4) {
    btnMod4.addEventListener("click", () => {
      pasoEditadoManualmente = false;
      const tipo = parseEscenarioFromSelect(
        byId<HTMLSelectElement>("escenario-sensores")?.value,
      );
      const customParams = leerParamsModulo4();
      if (!customParams) {
        alert("Revisa los parámetros del Módulo 4: Nodos N entero entre 3 y 25, y umbral numérico.");
        return;
      }
      ejecutarYRenderizar(4, tipo, customParams);
      byId("panel-semana2")?.scrollIntoView({ behavior: "smooth" });
    });
  }
}

export function ejecutarYRenderizar(
  casoId: number,
  tipo: EscenarioTipo,
  customParams: Record<string, unknown> = {},
  customOptions: OpcionesSimulacion | null = null,
): SimulacionCaso {
  const selCaso = byId<HTMLSelectElement>("select-caso");
  const selEsc = byId<HTMLSelectElement>("select-escenario");
  if (selCaso) selCaso.value = String(casoId);
  if (selEsc) selEsc.value = tipo;

  const opts = customOptions || leerOpcionesS2();

  const mapaCasos: Record<number, () => SimulacionCaso> = {
    1: () => CasosEstudio.detencionEmergencia(tipo, customParams, opts),
    2: () => CasosEstudio.deterioroMecanico(tipo, customParams, opts),
    3: () => CasosEstudio.oscilacionesViento(tipo, customParams, opts),
    4: () => CasosEstudio.reconstruccionSensores(tipo, customParams, opts),
  };

  simulacionActual = (mapaCasos[casoId] || mapaCasos[1])();

  const inputPaso = byId<HTMLInputElement>("s2-paso");
  if (inputPaso && simulacionActual.paso_usado !== undefined) {
    inputPaso.value = String(simulacionActual.paso_usado);
  }
  const inputTol = byId<HTMLInputElement>("s2-tol");
  if (inputTol && customOptions?.tol !== undefined) {
    inputTol.value = String(customOptions.tol);
  }

  const badgeEstado = byId("badge-simulacion-activa");
  if (badgeEstado) {
    const nombres = [
      "",
      "Detención de emergencia",
      "Deterioro mecánico",
      "Oscilaciones por viento",
      "Reconstrucción de sensores",
    ];
    badgeEstado.innerHTML =
      `<strong>Módulo ${casoId}: ${nombres[casoId]}</strong> · Escenario: <span class="badge ${tipo.toLowerCase()}">${tipo}</span>`;
  }

  renderizarConclusiones(simulacionActual);
  renderizarTablas(simulacionActual);
  renderizarGraficos(simulacionActual);

  return simulacionActual;
}

function renderizarConclusiones(sim: SimulacionCaso): void {
  const primerResumen = sim.ejecuciones[0]?.resumen;
  const interp = primerResumen?.interpretacion;
  if (!interp) return;

  const elMat = byId("conclusion-matematica");
  const elProb = byId("conclusion-problema");
  const elRef = byId("referencia-simulacion");

  if (elMat) elMat.textContent = interp.matematica || "";
  if (elProb) elProb.textContent = interp.problema || "";
  if (elRef) elRef.textContent = primerResumen.referencia || "—";
}

function renderizarTablas(sim: SimulacionCaso): void {
  const contenedor = byId("contenedor-tablas-s2");
  if (!contenedor) return;

  contenedor.innerHTML = sim.ejecuciones.map((ej, idx) => {
    const iteracionesAMostrar = ej.iteraciones
      ? ej.iteraciones.slice(0, 15)
      : [];
    const filas = iteracionesAMostrar.map((it) => `
      <tr>
        <td>${it.numero}</td>
        <td><code class="font-mono text-xs">${JSON.stringify(it.aproximacion)}</code></td>
        <td>${it.residual !== null && it.residual !== undefined ? Number(it.residual).toExponential(3) : "—"}</td>
        <td>${it.error_abs !== null && it.error_abs !== undefined ? Number(it.error_abs).toExponential(3) : "—"}</td>
        <td>${it.error_rel !== null && it.error_rel !== undefined ? (Number(it.error_rel) * 100).toFixed(4) + " %" : "N/A"}</td>
      </tr>
    `).join("");

    const tablaRomberg = ej.tabla_romberg as number[][] | undefined;
    const tablaRombergHTML = Array.isArray(tablaRomberg) && tablaRomberg.length > 0
      ? `<div class="mt-2.5">
           <p class="my-1 text-xs"><strong>Tabla triangular de extrapolación de Richardson (Romberg):</strong></p>
           <div class="overflow-x-auto my-2">
             <table>
               <thead>
                 <tr>
                   <th>Nivel k</th>
                   ${tablaRomberg.map((_, j) => `<th>R(k, ${j})</th>`).join("")}
                 </tr>
               </thead>
               <tbody>
                 ${tablaRomberg.map((fila, k) => `
                   <tr>
                     <td>k = ${k} (n=${2 ** k})</td>
                     ${tablaRomberg.map((_, j) => `<td>${j <= k && fila[j] !== undefined ? Number(fila[j]).toFixed(8) : "—"}</td>`).join("")}
                   </tr>
                 `).join("")}
               </tbody>
             </table>
           </div>
         </div>`
      : "";

    return `
      <details ${idx === 0 ? "open" : ""} class="bg-slate-50/70 border border-slate-200 rounded-xl p-4 mb-3">
        <summary class="cursor-pointer font-bold py-1 text-sm text-azul flex flex-wrap items-center gap-2">
          <span>${ej.metodo}</span>
          <span class="badge ${ej.convergio ? "exito" : "advertencia"}">
            ${ej.convergio ? "Convergió" : "No convergió"}
          </span>
          <small class="text-slate-500 font-normal font-mono text-xs">(Tiempo: ${ej.tiempo_ms.toFixed(2)} ms${ej.tolerancia ? ` | Tol: ${ej.tolerancia}` : ""}${ej.paso ? ` | Paso h: ${ej.paso}` : ""})</small>
        </summary>
        <p class="my-2 text-xs text-slate-600"><strong>Referencia:</strong> <span class="font-mono text-slate-800">${ej.resumen?.referencia || "—"}</span></p>
        <div class="overflow-x-auto rounded-lg border border-slate-200 my-2">
          <table>
            <thead>
              <tr>
                <th>Iter / Paso</th>
                <th>Aproximación</th>
                <th>Residual</th>
                <th>Error Absoluto</th>
                <th>Error Relativo</th>
              </tr>
            </thead>
            <tbody>
              ${filas.length > 0 ? filas : '<tr><td colspan="5">Sin tabla de iteraciones detallada</td></tr>'}
            </tbody>
          </table>
        </div>
        ${tablaRombergHTML}
      </details>
    `;
  }).join("");
}

function renderizarGraficos(sim: SimulacionCaso): void {
  const canvas1 = byId<HTMLCanvasElement>("grafico-escenario");
  const canvas2 = byId<HTMLCanvasElement>("grafico-errores");
  const ChartCtor = window.Chart;
  if (!canvas1 || !canvas2 || !ChartCtor) return;

  const ctx1 = canvas1.getContext("2d");
  const ctx2 = canvas2.getContext("2d");
  if (!ctx1 || !ctx2) return;

  if (chartPrincipal) chartPrincipal.destroy();
  if (chartErrores) chartErrores.destroy();

  let labels: string[] = [];
  let datasets1: Array<Record<string, unknown>> = [];

  if (sim.caso_id === 1) {
    const serie = (sim.graficos.serie_principal || []) as Array<Record<string, number>>;
    const compRk2 = (sim.graficos.comparacion_rk2 || []) as Array<Record<string, number>>;
    labels = serie.map((p) => p.t.toFixed(2));
    datasets1 = [
      {
        label: "Posición x(t) RK4 [m]",
        data: serie.map((p) => p.x_rk4),
        borderColor: "#2563eb",
        backgroundColor: "rgba(37, 99, 235, 0.1)",
        fill: false,
        tension: 0.1,
        yAxisID: "y",
      },
      {
        label: "Posición x(t) RK2 [m]",
        data: compRk2.map((p) => p.x_rk2),
        borderColor: "#9333ea",
        borderDash: [3, 3],
        pointRadius: 0,
        fill: false,
        tension: 0.1,
        yAxisID: "y",
      },
      {
        label: "Velocidad v(t) RK4 [m/s]",
        data: serie.map((p) => p.v_rk4),
        borderColor: "#dc2626",
        borderDash: [5, 4],
        fill: false,
        tension: 0.1,
        yAxisID: "y",
      },
      {
        label: "Aceleración a(t) [m/s²]",
        data: serie.map((p) => p.a_rk4 ?? 0),
        borderColor: "#059669",
        pointRadius: 0,
        fill: false,
        stepped: true,
        yAxisID: "y1",
      },
    ];
  } else if (sim.caso_id === 2) {
    const curva = (sim.graficos.curva_deterioro || []) as Array<Record<string, number>>;
    labels = curva.map((p) => String(p.t));
    datasets1 = [
      {
        label: "Deterioro D(t)",
        data: curva.map((p) => p.D),
        borderColor: "#d97706",
        fill: false,
        tension: 0.2,
      },
      {
        label: `Umbral Crítico (${sim.parametros.D_umbral})`,
        data: curva.map((p) => p.umbral),
        borderColor: "#dc2626",
        borderDash: [6, 4],
        pointRadius: 0,
        fill: false,
      },
    ];
  } else if (sim.caso_id === 3) {
    const rk4 = (sim.graficos.oscilacion_rk4 || []) as Array<Record<string, number>>;
    const rk2 = (sim.graficos.oscilacion_rk2 || []) as Array<Record<string, number>>;
    labels = rk4.map((p) => p.t.toFixed(2));
    datasets1 = [
      {
        label: "Desplazamiento x(t) RK4 [m]",
        data: rk4.map((p) => p.x_rk4),
        borderColor: "#059669",
        fill: false,
        tension: 0.2,
      },
      {
        label: "Desplazamiento x(t) RK2 [m]",
        data: rk2.map((p) => p.x_rk2),
        borderColor: "#9333ea",
        borderDash: [4, 4],
        fill: false,
        tension: 0.2,
      },
    ];
  } else {
    const rec = (sim.graficos.reconstruccion || []) as Array<Record<string, number>>;
    labels = rec.map((p) => p.t.toFixed(2));
    datasets1 = [
      {
        label: "Señal Real",
        data: rec.map((p) => p.real),
        borderColor: "#111827",
        pointRadius: 0,
        fill: false,
      },
      {
        label: "Splines Cúbicos",
        data: rec.map((p) => p.spline),
        borderColor: "#2563eb",
        fill: false,
        tension: 0.1,
      },
      {
        label: "Lagrange",
        data: rec.map((p) => p.lagrange),
        borderColor: "#dc2626",
        borderDash: [6, 4],
        fill: false,
      },
      {
        label: "Newton (Dif. Divididas)",
        data: rec.map((p) => p.newton),
        borderColor: "#16a34a",
        borderDash: [2, 3],
        pointRadius: 3,
        fill: false,
      },
    ];
  }

  const scales1 = sim.caso_id === 1
    ? {
      y: {
        type: "linear",
        position: "left",
        title: { display: true, text: "Posición [m] / Velocidad [m/s]" },
      },
      y1: {
        type: "linear",
        position: "right",
        grid: { drawOnChartArea: false },
        title: { display: true, text: "Aceleración [m/s²]" },
      },
    }
    : undefined;

  const fontChart = { family: "'Plus Jakarta Sans', system-ui, sans-serif", size: 12 };

  chartPrincipal = new ChartCtor(ctx1, {
    type: "line",
    data: { labels, datasets: datasets1 },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      interaction: { mode: "index", intersect: false },
      scales: scales1,
      plugins: {
        legend: {
          position: "bottom",
          labels: { usePointStyle: true, boxWidth: 8, font: fontChart, color: "#334155" },
        },
        title: {
          display: true,
          text: `Gráfico 1: Solución y Escenario (${sim.tipo_escenario})`,
          color: "#0f2942",
          font: { family: "'Plus Jakarta Sans', system-ui, sans-serif", size: 14, weight: "bold" },
          padding: { bottom: 12 },
        },
      },
    },
  });

  const metodosConError = sim.ejecuciones.filter((e) =>
    Array.isArray(e.iteraciones) &&
    e.iteraciones.some((it) => it.error_abs !== null && it.error_abs > 0)
  );

  const colores = [
    "#2563eb",
    "#dc2626",
    "#059669",
    "#d97706",
    "#7c3aed",
    "#0891b2",
  ];

  if (
    metodosConError.length > 0 &&
    metodosConError.some((m) => m.iteraciones.length > 1)
  ) {
    const maxLen = Math.min(
      15,
      Math.max(...metodosConError.map((m) => m.iteraciones.length)),
    );
    const iterLabels = Array.from({ length: maxLen }, (_, i) => `It ${i + 1}`);

    chartErrores = new ChartCtor(ctx2, {
      type: "line",
      data: {
        labels: iterLabels,
        datasets: metodosConError.map((m, idx) => ({
          label: `${m.metodo} (Error Abs.)`,
          data: m.iteraciones.slice(0, maxLen).map((it) => it.error_abs || 1e-16),
          borderColor: colores[idx % colores.length],
          fill: false,
          tension: 0.1,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        interaction: { mode: "index", intersect: false },
        scales: {
          y: {
            type: "logarithmic",
            grid: { color: "#e2e8f0" },
            title: { display: true, text: "Error Absoluto (Escala Log)", font: fontChart, color: "#475569" },
          },
          x: {
            grid: { color: "#f1f5f9" },
          },
        },
        plugins: {
          legend: {
            position: "bottom",
            labels: { usePointStyle: true, boxWidth: 8, font: fontChart, color: "#334155" },
          },
          title: {
            display: true,
            text: "Gráfico 2: Convergencia de Error por Método",
            color: "#0f2942",
            font: { family: "'Plus Jakarta Sans', system-ui, sans-serif", size: 14, weight: "bold" },
            padding: { bottom: 12 },
          },
        },
      },
    });
  } else {
    const barLabels = sim.ejecuciones.map((e) => e.metodo);
    const barData = sim.ejecuciones.map((e) => {
      const err = e.metrica_error?.error_max_reconstruccion ||
        e.metrica_error?.error_abs ||
        0;
      return Math.max(Number(err), 1e-15);
    });

    chartErrores = new ChartCtor(ctx2, {
      type: "bar",
      data: {
        labels: barLabels,
        datasets: [{
          label: "Error Absoluto Máximo",
          data: barData,
          backgroundColor: colores.slice(0, barLabels.length),
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        scales: {
          y: {
            type: "logarithmic",
            grid: { color: "#e2e8f0" },
            title: { display: true, text: "Magnitud del Error (Escala Log)", font: fontChart, color: "#475569" },
          },
          x: {
            grid: { display: false },
          },
        },
        plugins: {
          legend: {
            position: "bottom",
            labels: { usePointStyle: true, boxWidth: 8, font: fontChart, color: "#334155" },
          },
          title: {
            display: true,
            text: "Gráfico 2: Comparativa de Error entre Métodos",
            color: "#0f2942",
            font: { family: "'Plus Jakarta Sans', system-ui, sans-serif", size: 14, weight: "bold" },
            padding: { bottom: 12 },
          },
        },
      },
    });
  }
}

export async function refrescarHistorial(): Promise<void> {
  const tbody = byId("tbody-historial");
  if (!tbody) return;

  try {
    const casoFiltro = byId<HTMLSelectElement>("filtro-hist-caso")?.value || "";
    const tipoFiltro = byId<HTMLSelectElement>("filtro-hist-tipo")?.value || "";
    const filtros: FiltrosHistorial = {};
    if (casoFiltro) filtros.caso_id = casoFiltro;
    if (tipoFiltro) filtros.tipo = tipoFiltro;
    const lista = await PersistenciaAPI.listarHistorial(filtros);
    if (!lista || lista.length === 0) {
      tbody.innerHTML =
        `<tr><td colspan="6" class="text-center text-[#64748b]">No hay simulaciones guardadas aún. Ejecuta una y presiona "Guardar en Base de Datos".</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map((row) => `
      <tr>
        <td><strong>#${row.id}</strong></td>
        <td>${row.caso_nombre || `Módulo ${row.caso_id}`}</td>
        <td><span class="badge ${(row.escenario_tipo || "").toLowerCase()}">${row.escenario_tipo}</span></td>
        <td><small>${row.fecha}</small></td>
        <td><span class="badge ${row.estado === "COMPLETADA" ? "exito" : "advertencia"}">${row.estado}</span></td>
        <td>
          <button class="bg-sky-600 hover:bg-sky-700 text-white border-0 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer shadow-2xs transition-colors" data-relanzar="${row.id}">Recuperar y Verificar</button>
        </td>
      </tr>
    `).join("");

    tbody.querySelectorAll<HTMLButtonElement>("button[data-relanzar]").forEach(
      (btn) => {
        btn.addEventListener("click", async () => {
          const id = Number(btn.dataset.relanzar);
          try {
            btn.disabled = true;
            btn.textContent = "Verificando...";
            const guardada = await PersistenciaAPI.obtenerSimulacion(id);

            const pasoGuardado = guardada.ejecuciones?.find(
              (e) => e.paso !== null && e.paso !== undefined,
            )?.paso ?? undefined;
            const tolGuardada = guardada.ejecuciones?.find(
              (e) => e.tolerancia !== null && e.tolerancia !== undefined,
            )?.tolerancia ?? undefined;
            const metodosGuardados = guardada.ejecuciones?.map((e) => e.metodo);

            const recalculada = ejecutarYRenderizar(
              guardada.caso_id,
              guardada.escenario_tipo,
              guardada.parametros || {},
              {
                h: pasoGuardado ?? undefined,
                tol: tolGuardada ?? undefined,
                metodosSeleccionados: metodosGuardados,
              },
            );

            let maxDiff = 0;
            let todosCoinciden = true;
            let verificados = 0;

            for (const ejG of guardada.ejecuciones || []) {
              const ejR = recalculada.ejecuciones.find(
                (r) => r.metodo === ejG.metodo,
              );
              if (!ejR) {
                todosCoinciden = false;
                continue;
              }
              const arrG = extraerValorNumerico(ejG.resumen?.valor);
              const arrR = extraerValorNumerico(ejR.resumen?.valor);
              const len = Math.min(arrG.length, arrR.length);
              for (let i = 0; i < len; i++) {
                if (Number.isNaN(arrG[i]) && Number.isNaN(arrR[i])) continue;
                const check = PersistenciaAPI.verificarCoincidencia(
                  arrG[i],
                  arrR[i],
                  1e-9,
                );
                verificados++;
                if (Number.isFinite(check.diferencia)) {
                  if (check.diferencia > maxDiff) maxDiff = check.diferencia;
                }
                if (!check.coincide) todosCoinciden = false;
              }
            }

            const v1 = extraerValorNumerico(guardada.ejecuciones?.[0]?.resumen?.valor)[0];
            const v2 = extraerValorNumerico(recalculada.ejecuciones?.[0]?.resumen?.valor)[0];

            const resultadoMsg =
              `Prueba Oficial de Reproducibilidad (Simulación #${id}):\n\n` +
              `• Módulo: ${guardada.caso_nombre}\n` +
              `• Escenario: ${guardada.escenario_tipo}\n` +
              `• Métodos verificados: ${guardada.ejecuciones?.length ?? 0} (${verificados} valores)\n` +
              `• Primer valor guardado: ${v1}\n` +
              `• Primer valor recalculado: ${v2}\n` +
              `• Diferencia máxima global: ${maxDiff.toExponential(4)}\n` +
              `• Criterio de tolerancia (≤ 1e-9): ${todosCoinciden && verificados > 0 ? "CUMPLE (REPRODUCIBLE)" : "NO CUMPLE"}`;

            alert(resultadoMsg);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            alert("Error verificando simulación: " + msg);
          } finally {
            btn.disabled = false;
            btn.textContent = "Recuperar y Verificar";
          }
        });
      },
    );
  } catch (err) {
    console.warn("Error refrescando historial:", err);
  }
}

function compararEscenariosS2(): void {
  const cont = byId("resultado-comparador-s2");
  if (!cont) return;

  const casoId = Number(byId<HTMLSelectElement>("select-caso")?.value || 1);
  const escA = (byId<HTMLSelectElement>("comp-escenario-a")?.value || "NORMAL") as EscenarioTipo;
  const escB = (byId<HTMLSelectElement>("comp-escenario-b")?.value || "ESTRES") as EscenarioTipo;

  const ejecutar = (esc: EscenarioTipo): SimulacionCaso => {
    if (casoId === 1) return CasosEstudio.detencionEmergencia(esc);
    if (casoId === 2) return CasosEstudio.deterioroMecanico(esc);
    if (casoId === 3) return CasosEstudio.oscilacionesViento(esc);
    return CasosEstudio.reconstruccionSensores(esc);
  };

  const simA = ejecutar(escA);
  const simB = ejecutar(escB);

  const filas: Array<[string, string | number, string | number]> = [];
  if (casoId === 1 && simA.resumen_fisico && simB.resumen_fisico) {
    const a = simA.resumen_fisico;
    const b = simB.resumen_fisico;
    filas.push(
      ["Velocidad inicial v₀ (m/s)", Number(simA.parametros.v0), Number(simB.parametros.v0)],
      ["Tiempo de reacción t_r (s)", a.tr.toFixed(2), b.tr.toFixed(2)],
      ["Tiempo total t_total (s)", a.t_total.toFixed(3), b.t_total.toFixed(3)],
      ["Distancia de reacción d_r (m)", a.dr.toFixed(2), b.dr.toFixed(2)],
      ["Distancia de frenado d_f (m)", a.df.toFixed(2), b.df.toFixed(2)],
      ["Distancia total d_total (m)", a.d_total.toFixed(2), b.d_total.toFixed(2)],
      ["Distancia disponible (m)", a.d_disp.toFixed(2), b.d_disp.toFixed(2)],
      ["Margen de seguridad (m)", a.margen.toFixed(2), b.margen.toFixed(2)],
    );
  } else {
    simA.ejecuciones.forEach((ejA, idx) => {
      const ejB = simB.ejecuciones[idx];
      const errA = ejA?.metrica_error?.error_abs;
      const errB = ejB?.metrica_error?.error_abs;
      const valA = extraerValorNumerico(ejA?.resumen?.valor)[0];
      const valB = extraerValorNumerico(ejB?.resumen?.valor)[0];
      filas.push([
        `${ejA.metodo} (Valor / Error Abs.)`,
        `${Number.isFinite(valA) ? valA.toPrecision(5) : "—"} / ${errA !== null && errA !== undefined ? Number(errA).toExponential(2) : "—"}`,
        `${Number.isFinite(valB) ? valB.toPrecision(5) : "—"} / ${errB !== null && errB !== undefined ? Number(errB).toExponential(2) : "—"}`,
      ]);
    });
  }

  cont.innerHTML = `
    <div class="overflow-x-auto my-2">
      <table>
        <thead>
          <tr>
            <th>Indicador / Métrica</th>
            <th>Escenario A (${escA})</th>
            <th>Escenario B (${escB})</th>
          </tr>
        </thead>
        <tbody>
          ${filas.map((f) => `<tr><td><strong>${f[0]}</strong></td><td>${f[1]}</td><td>${f[2]}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}
