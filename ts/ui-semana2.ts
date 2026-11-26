/**
 * SIMTELE-RISK — Controlador de UI Unificada, Gráficos y Persistencia
 * Orquesta los 4 módulos × 3 escenarios dentro de una consola única e intuitiva,
 * renderiza los gráficos interactivos (Chart.js), las tablas de iteraciones/errores,
 * las conclusiones diferenciadas y la persistencia SQLite con verificación <= 1e-9.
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
let oscEditadoManualmente = false;

function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function animarPanelSuave(el: HTMLElement | null): void {
  if (!el) return;
  const jq = window.jQuery || window.$;
  if (jq) {
    jq(el).hide();
    jq(el).fadeIn(180);
  }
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

function mostrarBannerEstado(
  id: string,
  mensajeHTML: string,
  tipo: "ok" | "error" | "info" = "info",
): void {
  const el = byId(id);
  if (!el) return;
  el.className = `sim-banner sim-banner--${tipo}`;
  el.innerHTML = mensajeHTML;
  el.hidden = false;
  animarPanelSuave(el);
}

function sincronizarVisibilidadModulo(casoId: number): void {
  for (let i = 1; i <= 4; i++) {
    const tab = byId(`tab-sim-mod-${i}`);
    const params = byId(`params-mod-${i}`);
    const info = byId(`info-mod-${i}`);
    const analisis = byId(`analisis-s1-mod-${i}`);
    const activo = i === casoId;

    if (tab) {
      tab.setAttribute("aria-selected", String(activo));
    }
    if (params) {
      params.hidden = !activo;
      if (activo) animarPanelSuave(params);
    }
    if (info) {
      info.hidden = !activo;
    }
    if (analisis) {
      analisis.hidden = !activo;
    }
  }
}

function sincronizarSubpanelM1(tipo: EscenarioTipo): void {
  const bloqueConst = byId("m1-campos-constante");
  const bloqueMal = byId("m1-campos-mal");
  const esMal = tipo === "MAL_CONDICIONADO";
  if (bloqueConst) bloqueConst.hidden = esMal;
  if (bloqueMal) bloqueMal.hidden = !esMal;
}

function cargarPresetsEnInputs(casoId: number, tipo: EscenarioTipo): void {
  const setInput = (id: string, val: number | string): void => {
    const el = byId<HTMLInputElement>(id);
    if (el) el.value = String(val);
  };

  if (casoId === 1) {
    sincronizarSubpanelM1(tipo);
    const selS1 = byId<HTMLSelectElement>("escenario-detencion");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO"
        ? "mal"
        : tipo === "ESTRES"
        ? "estres"
        : "normal";
    }
    if (tipo === "NORMAL") {
      setInput("det-x0", 0);
      setInput("det-v0", 10);
      setInput("det-tr", 1);
      setInput("det-a", 1.5);
      setInput("det-disponible", 80);
    } else if (tipo === "ESTRES") {
      setInput("det-x0", 0);
      setInput("det-v0", 14);
      setInput("det-tr", 1.5);
      setInput("det-a", 1.0);
      setInput("det-disponible", 120);
    } else {
      setInput("mal-a0", 1.5);
      setInput("mal-k", 0.14);
      setInput("mal-v0", 10.7);
      setInput("mal-tr", 1.0);
      setInput("mal-disponible", 500);
    }
  } else if (casoId === 2) {
    const selS1 = byId<HTMLSelectElement>("escenario-deterioro");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO"
        ? "mal"
        : tipo === "ESTRES"
        ? "estres"
        : "normal";
      selS1.dispatchEvent(new Event("change"));
    }
    if (tipo === "NORMAL") {
      setInput("der-d0", 0.10);
      setInput("der-alpha", 0.02);
      setInput("der-beta", 0.001);
      setInput("der-umbral", 0.50);
    } else if (tipo === "ESTRES") {
      setInput("der-d0", 0.15);
      setInput("der-alpha", 0.03);
      setInput("der-beta", 0.0015);
      setInput("der-umbral", 0.50);
    } else {
      setInput("der-d0", 0.499);
      setInput("der-alpha", 0.0001);
      setInput("der-beta", 0.000001);
      setInput("der-umbral", 0.50);
    }
  } else if (casoId === 3) {
    oscEditadoManualmente = false;
    const selS1 = byId<HTMLSelectElement>("escenario-oscilaciones");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO"
        ? "mal"
        : tipo === "ESTRES"
        ? "estres"
        : "normal";
    }
    if (tipo === "NORMAL") {
      setInput("osc-m", 100);
      setInput("osc-c", 20);
      setInput("osc-k", 400);
      setInput("osc-f0", 0);
      setInput("osc-w", 0);
      setInput("osc-x0", 0.5);
      setInput("osc-v0", 0);
    } else if (tipo === "ESTRES") {
      setInput("osc-m", 100);
      setInput("osc-c", 10);
      setInput("osc-k", 400);
      setInput("osc-f0", 350);
      setInput("osc-w", 2.0);
      setInput("osc-x0", 0.1);
      setInput("osc-v0", 0);
    } else {
      setInput("osc-m", 1);
      setInput("osc-c", 5);
      setInput("osc-k", 2500);
      setInput("osc-f0", 0);
      setInput("osc-w", 0);
      setInput("osc-x0", 1.0);
      setInput("osc-v0", 0);
    }
  } else if (casoId === 4) {
    const selS1 = byId<HTMLSelectElement>("escenario-sensores");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO"
        ? "mal"
        : tipo === "ESTRES"
        ? "estres"
        : "normal";
      selS1.dispatchEvent(new Event("change"));
    }
    if (tipo === "NORMAL") {
      setInput("sen-nodos", 7);
      setInput("sen-umbral", 0.85);
    } else if (tipo === "ESTRES") {
      setInput("sen-nodos", 9);
      setInput("sen-umbral", 0.85);
    } else {
      setInput("sen-nodos", 13);
      setInput("sen-umbral", 0.5);
    }
  }
}

function restaurarParametrosEnInputs(
  casoId: number,
  tipo: EscenarioTipo,
  params: Record<string, unknown>,
): void {
  cargarPresetsEnInputs(casoId, tipo);
  const setIf = (id: string, key: string): void => {
    if (params[key] !== undefined && params[key] !== null) {
      const el = byId<HTMLInputElement>(id);
      if (el) el.value = String(params[key]);
    }
  };
  if (casoId === 1) {
    if (tipo === "MAL_CONDICIONADO") {
      setIf("mal-a0", "a0");
      setIf("mal-k", "kLin");
      setIf("mal-v0", "v0");
      setIf("mal-tr", "tr");
      setIf("mal-disponible", "d_disp");
    } else {
      setIf("det-x0", "x0");
      setIf("det-v0", "v0");
      setIf("det-tr", "tr");
      setIf("det-a", "a0");
      setIf("det-disponible", "d_disp");
    }
  } else if (casoId === 2) {
    setIf("der-d0", "D0");
    setIf("der-alpha", "alpha");
    setIf("der-beta", "beta");
    setIf("der-umbral", "D_umbral");
  } else if (casoId === 3) {
    setIf("osc-m", "m");
    setIf("osc-c", "c");
    setIf("osc-k", "k");
    setIf("osc-f0", "F0");
    setIf("osc-w", "omegaF");
    setIf("osc-x0", "x0");
    setIf("osc-v0", "v0");
  } else if (casoId === 4) {
    setIf("sen-nodos", "nNodos");
    setIf("sen-umbral", "umbral");
  }
}

function leerParamsModuloActivo(
  casoId: number,
  tipo: EscenarioTipo,
): { ok: true; params: Record<string, unknown> } | { ok: false; error: string } {
  if (casoId === 1) {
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
        return {
          ok: false,
          error:
            "Revisa los parámetros del subexperimento MAL: a₀ > 0, k > 0, 0 ≤ v₀ < a₀/k, t_r ≥ 0 y d_disponible > 0.",
        };
      }
      return { ok: true, params: { a0, kLin, kDrag: 0, v0, tr, d_disp } };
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
      return {
        ok: false,
        error:
          "Revisa los parámetros del Módulo 1: v₀ ≥ 0, t_r ≥ 0, a₀ > 0 y d_disponible > 0.",
      };
    }
    return { ok: true, params: { x0, v0, tr, a0, d_disp } };
  }

  if (casoId === 2) {
    const D0 = Number(byId<HTMLInputElement>("der-d0")?.value);
    const alpha = Number(byId<HTMLInputElement>("der-alpha")?.value);
    const beta = Number(byId<HTMLInputElement>("der-beta")?.value);
    const D_umbral = Number(byId<HTMLInputElement>("der-umbral")?.value);
    if (
      ![D0, alpha, beta, D_umbral].every(Number.isFinite) ||
      D0 < 0 ||
      alpha < 0 ||
      beta < 0 ||
      D_umbral <= 0
    ) {
      return {
        ok: false,
        error:
          "Revisa los parámetros del Módulo 2: D₀ ≥ 0, α ≥ 0, β ≥ 0 y D_umbral > 0.",
      };
    }
    return { ok: true, params: { D0, alpha, beta, D_umbral } };
  }

  if (casoId === 3) {
    const m = Number(byId<HTMLInputElement>("osc-m")?.value);
    const c = Number(byId<HTMLInputElement>("osc-c")?.value);
    const k = Number(byId<HTMLInputElement>("osc-k")?.value);
    const F0 = Number(byId<HTMLInputElement>("osc-f0")?.value);
    const omegaF = Number(byId<HTMLInputElement>("osc-w")?.value);
    const x0 = Number(byId<HTMLInputElement>("osc-x0")?.value);
    const v0 = Number(byId<HTMLInputElement>("osc-v0")?.value);
    if (
      ![m, c, k, F0, omegaF, x0, v0].every(Number.isFinite) ||
      m <= 0 ||
      c < 0 ||
      k <= 0 ||
      F0 < 0 ||
      omegaF < 0
    ) {
      return {
        ok: false,
        error:
          "Revisa los parámetros del Módulo 3: m > 0, c ≥ 0, k > 0, F₀ ≥ 0 y ω ≥ 0.",
      };
    }
    return { ok: true, params: oscEditadoManualmente ? { m, c, k, F0, omegaF, x0, v0 } : {} };
  }

  const nNodos = Number(byId<HTMLInputElement>("sen-nodos")?.value);
  const umbral = Number(byId<HTMLInputElement>("sen-umbral")?.value);
  if (
    !Number.isInteger(nNodos) ||
    nNodos < 3 ||
    nNodos > 25 ||
    !Number.isFinite(umbral)
  ) {
    return {
      ok: false,
      error:
        "Revisa los parámetros del Módulo 4: Nodos N entero entre 3 y 25, y umbral numérico.",
    };
  }
  return { ok: true, params: { nNodos, umbral } };
}

export function inicializarPanelSemana2(): void {
  const btnEjecutar = byId<HTMLButtonElement>("btn-ejecutar-s2");
  const btnGuardar = byId<HTMLButtonElement>("btn-guardar-s2");
  const btnHistorial = byId<HTMLButtonElement>("btn-cargar-historial");
  const selectCaso = byId<HTMLSelectElement>("select-caso");
  const selectEscenario = byId<HTMLSelectElement>("select-escenario");
  const inputPaso = byId<HTMLInputElement>("s2-paso");

  inputPaso?.addEventListener("input", () => {
    pasoEditadoManualmente = true;
  });

  ["osc-m", "osc-c", "osc-k", "osc-f0", "osc-w", "osc-x0", "osc-v0"].forEach(
    (id) => {
      byId(id)?.addEventListener("input", () => {
        oscEditadoManualmente = true;
      });
    },
  );

  // Pestañas de los 4 módulos en la cabecera del simulador
  for (let i = 1; i <= 4; i++) {
    byId(`tab-sim-mod-${i}`)?.addEventListener("click", () => {
      pasoEditadoManualmente = false;
      if (selectCaso) selectCaso.value = String(i);
      const tipo = (selectEscenario?.value || "NORMAL") as EscenarioTipo;
      sincronizarVisibilidadModulo(i);
      cargarPresetsEnInputs(i, tipo);
      ejecutarYRenderizar(i, tipo);
    });
  }

  // Tarjetas de #modelos que saltan al simulador con ese módulo cargado
  document.querySelectorAll<HTMLElement>("[data-cargar-modulo]").forEach(
    (btn) => {
      btn.addEventListener("click", () => {
        const casoId = Number(btn.dataset.cargarModulo || 1);
        pasoEditadoManualmente = false;
        if (selectCaso) selectCaso.value = String(casoId);
        const tipo = (selectEscenario?.value || "NORMAL") as EscenarioTipo;
        sincronizarVisibilidadModulo(casoId);
        cargarPresetsEnInputs(casoId, tipo);
        ejecutarYRenderizar(casoId, tipo);
        byId("simulador")?.scrollIntoView({ behavior: "smooth" });
      });
    },
  );

  selectCaso?.addEventListener("change", () => {
    pasoEditadoManualmente = false;
    const casoId = Number(selectCaso.value || 1);
    const tipo = (selectEscenario?.value || "NORMAL") as EscenarioTipo;
    sincronizarVisibilidadModulo(casoId);
    cargarPresetsEnInputs(casoId, tipo);
    ejecutarYRenderizar(casoId, tipo);
  });

  selectEscenario?.addEventListener("change", () => {
    pasoEditadoManualmente = false;
    const casoId = Number(selectCaso?.value || 1);
    const tipo = (selectEscenario.value || "NORMAL") as EscenarioTipo;
    cargarPresetsEnInputs(casoId, tipo);
    ejecutarYRenderizar(casoId, tipo);
  });

  // Toggle opciones numéricas con jQuery si está disponible
  const btnOpciones = byId("btn-toggle-opciones");
  const panelOpciones = byId("panel-opciones-num");
  if (btnOpciones && panelOpciones) {
    btnOpciones.addEventListener("click", () => {
      const expanded = btnOpciones.getAttribute("aria-expanded") === "true";
      btnOpciones.setAttribute("aria-expanded", String(!expanded));
      const jq = window.jQuery || window.$;
      if (jq) {
        if (panelOpciones.hidden) {
          panelOpciones.hidden = false;
          jq(panelOpciones).hide();
        }
        jq(panelOpciones).slideToggle(180);
      } else {
        panelOpciones.hidden = expanded;
      }
    });
  }

  btnEjecutar?.addEventListener("click", () => {
    const casoId = Number(selectCaso?.value || 1);
    const tipo = (selectEscenario?.value || "NORMAL") as EscenarioTipo;
    const lectura = leerParamsModuloActivo(casoId, tipo);
    if (!lectura.ok) {
      mostrarBannerEstado("banner-simulador", lectura.error, "error");
      return;
    }
    const banner = byId("banner-simulador");
    if (banner) banner.hidden = true;
    ejecutarYRenderizar(casoId, tipo, lectura.params);
  });

  btnGuardar?.addEventListener("click", async () => {
    if (!simulacionActual) {
      mostrarBannerEstado(
        "banner-simulador",
        "Primero ejecuta una simulación antes de guardarla.",
        "error",
      );
      return;
    }
    btnGuardar.disabled = true;
    const textoPrev = btnGuardar.textContent;
    btnGuardar.textContent = "Guardando...";
    try {
      const resp = await PersistenciaAPI.guardarSimulacion(simulacionActual);
      const modo = resp.modo === "localStorage"
        ? "Almacenamiento local (offline)"
        : "SQLite (db/simtele.db)";
      mostrarBannerEstado(
        "banner-simulador",
        `Simulación guardada con éxito: <strong>#${resp.simulacion_id}</strong> en ${modo}.`,
        "ok",
      );
      await refrescarHistorial();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      mostrarBannerEstado(
        "banner-simulador",
        `Error al guardar simulación: ${msg}`,
        "error",
      );
    } finally {
      btnGuardar.disabled = false;
      btnGuardar.textContent = textoPrev || "Guardar en SQLite";
    }
  });

  btnHistorial?.addEventListener("click", () => {
    void refrescarHistorial();
  });

  byId("btn-filtrar-historial")?.addEventListener("click", () => {
    void refrescarHistorial();
  });

  byId("btn-imprimir-s2")?.addEventListener("click", () => window.print());
  byId("btn-comparar-s2")?.addEventListener("click", compararEscenariosS2);

  // Al cambiar de pestaña en los resultados, actualizar comparador o redimensionar gráficos
  byId("tab-res-comparar")?.addEventListener("click", () => {
    compararEscenariosS2();
  });
  byId("tab-res-graficos")?.addEventListener("click", () => {
    setTimeout(() => {
      chartPrincipal?.resize?.();
      chartErrores?.resize?.();
    }, 50);
  });

  window.addEventListener("resize", () => {
    chartPrincipal?.resize?.();
    chartErrores?.resize?.();
  }, { passive: true });

  configurarNavActiva();
  conectarBotonesModulos();
  sincronizarVisibilidadModulo(1);
  cargarPresetsEnInputs(1, "NORMAL");
  void refrescarHistorial();
  ejecutarYRenderizar(1, "NORMAL");
}

function configurarNavActiva(): void {
  const navLinks = Array.from(
    document.querySelectorAll<HTMLAnchorElement>("header.nav .nav__link[href^='#']"),
  );
  if (!navLinks.length) return;

  const mapSec = new Map<HTMLElement, HTMLAnchorElement>();
  for (const link of navLinks) {
    const id = (link.getAttribute("href") || "").slice(1);
    const sec = id ? document.getElementById(id) : null;
    if (sec) mapSec.set(sec, link);
  }
  if (!mapSec.size) return;

  const marcar = (activo: HTMLAnchorElement | null): void => {
    for (const l of navLinks) {
      if (l === activo) l.setAttribute("aria-current", "page");
      else l.removeAttribute("aria-current");
    }
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length) {
          const link = mapSec.get(visible[0].target as HTMLElement) || null;
          if (link) marcar(link);
        }
      },
      { threshold: [0.25, 0.55] },
    );
    mapSec.forEach((_, sec) => io.observe(sec));
  }

  window.addEventListener("scroll", () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let chosen: HTMLAnchorElement | null = null;
    mapSec.forEach((link, sec) => {
      const top = sec.offsetTop;
      if (y >= top) chosen = link;
    });
    marcar(chosen);
  }, { passive: true });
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

function conectarBotonesModulos(): void {
  const selSensores = byId<HTMLSelectElement>("escenario-sensores");
  selSensores?.addEventListener("change", () => {
    const tipo = parseEscenarioFromSelect(selSensores.value);
    cargarPresetsEnInputs(4, tipo);
  });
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
  sincronizarVisibilidadModulo(casoId);
  if (casoId === 1) sincronizarSubpanelM1(tipo);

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
      `<strong>Módulo ${casoId}: ${nombres[casoId]}</strong> · <span class="sim-chip sim-chip--${tipo.toLowerCase()}">${tipo}</span>`;
  }

  renderizarConclusiones(simulacionActual);
  renderizarTablas(simulacionActual);
  renderizarGraficos(simulacionActual);
  compararEscenariosS2();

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

function formatearAproximacion(aprox: Record<string, unknown>): string {
  const entries = Object.entries(aprox || {});
  if (entries.length === 0) return "—";
  return entries.map(([k, v]) => {
    if (typeof v === "number" && Number.isFinite(v)) {
      const numStr = Math.abs(v) > 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5)
        ? v.toExponential(4)
        : Number(v.toPrecision(6)).toString();
      return `<span class="aprox-par"><b>${k}</b>=${numStr}</span>`;
    }
    return `<span class="aprox-par"><b>${k}</b>=${String(v)}</span>`;
  }).join(" ");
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
        <td class="mono">${it.numero}</td>
        <td><div class="aprox-celda mono">${formatearAproximacion(it.aproximacion)}</div></td>
        <td class="mono">${it.residual !== null && it.residual !== undefined ? Number(it.residual).toExponential(3) : "—"}</td>
        <td class="mono">${it.error_abs !== null && it.error_abs !== undefined ? Number(it.error_abs).toExponential(3) : "—"}</td>
        <td class="mono">${it.error_rel !== null && it.error_rel !== undefined ? (Number(it.error_rel) * 100).toFixed(4) + " %" : "N/A"}</td>
      </tr>
    `).join("");

    const tablaRomberg = ej.tabla_romberg as number[][] | undefined;
    const tablaRombergHTML = Array.isArray(tablaRomberg) && tablaRomberg.length > 0
      ? `<div class="sim-romberg">
           <p class="t-small"><strong>Tabla triangular de extrapolación de Richardson (Romberg):</strong></p>
           <div class="tabla-scroll">
             <table class="sim-table">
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
      <details ${idx === 0 ? "open" : ""} class="sim-method-card">
        <summary>
          <span>${ej.metodo}</span>
          <span class="sim-chip ${ej.convergio ? "sim-chip--ok" : "sim-chip--warn"}">
            ${ej.convergio ? "Convergió" : "No convergió"}
          </span>
          <small class="muted">Tiempo: ${ej.tiempo_ms.toFixed(2)} ms${ej.tolerancia ? ` · Tol: ${ej.tolerancia}` : ""}${ej.paso ? ` · h: ${ej.paso}` : ""}</small>
        </summary>
        <p class="t-small muted"><strong>Referencia:</strong> ${ej.resumen?.referencia || "—"}</p>
        <div class="tabla-scroll">
          <table class="sim-table">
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
        borderColor: "#1d4ed8",
        fill: false,
        tension: 0.1,
        yAxisID: "y",
      },
      {
        label: "Posición x(t) RK2 [m]",
        data: compRk2.map((p) => p.x_rk2),
        borderColor: "#0f766e",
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
        borderColor: "#0f766e",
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
        borderColor: "#1d4ed8",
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
        borderColor: "#059669",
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

  chartPrincipal = new ChartCtor(ctx1, {
    type: "line",
    data: { labels, datasets: datasets1 },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: scales1,
      plugins: {
        legend: {
          labels: { boxWidth: 10, padding: 8, font: { size: 11 } },
        },
        title: {
          display: true,
          text: `Solución y escenario (${sim.tipo_escenario})`,
        },
      },
    },
  });

  const metodosConError = sim.ejecuciones.filter((e) =>
    Array.isArray(e.iteraciones) &&
    e.iteraciones.some((it) => it.error_abs !== null && it.error_abs > 0)
  );

  const colores = [
    "#1d4ed8",
    "#dc2626",
    "#059669",
    "#d97706",
    "#0f766e",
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
          label: `${m.metodo}`,
          data: m.iteraciones.slice(0, maxLen).map((it) => it.error_abs || 1e-16),
          borderColor: colores[idx % colores.length],
          fill: false,
          tension: 0.1,
        })),
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            type: "logarithmic",
            title: { display: true, text: "Error Absoluto (Log)" },
          },
        },
        plugins: {
          legend: {
            labels: { boxWidth: 10, padding: 8, font: { size: 11 } },
          },
          title: {
            display: true,
            text: "Convergencia de error por método",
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
        maintainAspectRatio: false,
        scales: {
          y: {
            type: "logarithmic",
            title: { display: true, text: "Magnitud del Error (Log)" },
          },
        },
        plugins: {
          title: {
            display: true,
            text: "Comparativa de error entre métodos",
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
        `<tr><td colspan="6" class="muted">No hay simulaciones guardadas aún. Ejecuta una simulación y presiona «Guardar en SQLite».</td></tr>`;
      return;
    }

    tbody.innerHTML = lista.map((row) => `
      <tr>
        <td><strong>#${row.id}</strong></td>
        <td>${row.caso_nombre || `Módulo ${row.caso_id}`}</td>
        <td><span class="sim-chip sim-chip--${(row.escenario_tipo || "").toLowerCase()}">${row.escenario_tipo}</span></td>
        <td><small>${row.fecha}</small></td>
        <td><span class="sim-chip ${row.estado === "COMPLETADA" ? "sim-chip--ok" : "sim-chip--warn"}">${row.estado}</span></td>
        <td>
          <button class="btn btn--secondary sim-btn-sm" type="button" data-relanzar="${row.id}">Recuperar y verificar</button>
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

            restaurarParametrosEnInputs(
              guardada.caso_id,
              guardada.escenario_tipo,
              guardada.parametros || {},
            );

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

            const cumple = todosCoinciden && verificados > 0;
            const resumenHTML =
              `<strong>Simulación #${id} recuperada (${guardada.caso_nombre} · ${guardada.escenario_tipo}):</strong> ` +
              `Verificados ${verificados} valores en ${guardada.ejecuciones?.length ?? 0} métodos. ` +
              `Diferencia máxima: <code class="mono">${maxDiff.toExponential(3)}</code> ` +
              `— <strong>${cumple ? "CUMPLE REPRODUCIBILIDAD (≤ 10⁻⁹)" : "REVISAR TOLERANCIA"}</strong>. ` +
              `<a class="link" href="#simulador">Ver gráficos y parámetros restaurados</a>`;

            mostrarBannerEstado(
              "banner-reproducibilidad",
              resumenHTML,
              cumple ? "ok" : "error",
            );
            mostrarBannerEstado("banner-simulador", resumenHTML, cumple ? "ok" : "error");
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            mostrarBannerEstado(
              "banner-reproducibilidad",
              `Error verificando simulación #${id}: ${msg}`,
              "error",
            );
          } finally {
            btn.disabled = false;
            btn.textContent = "Recuperar y verificar";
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
    <div class="tabla-scroll">
      <table class="sim-table">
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
