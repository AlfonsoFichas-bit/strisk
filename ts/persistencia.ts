/**
 * SIMTELE-RISK — Persistencia API
 * Conecta con el backend SQLite nativo vía endpoints REST.
 * Si el servidor no está corriendo (p. ej. apertura directa en navegador vía file://),
 * cuenta con fallback a localStorage para que la aplicación nunca se rompa.
 */

import type {
  EscenarioTipo,
  HistorialResumenItem,
  SimulacionGuardadaDetalle,
} from "./types.ts";

export interface GuardarSimulacionPayload {
  caso_id: number;
  tipo_escenario: EscenarioTipo;
  parametros: Record<string, unknown>;
  fuente_datos?: string;
  usuario_equipo?: string;
  estado?: string;
  ejecuciones: unknown[];
}

export interface GuardarSimulacionRespuesta {
  ok: boolean;
  simulacion_id: number;
  modo?: "localStorage" | "sqlite" | "postgres";
}

export interface FiltrosHistorial {
  caso_id?: string;
  tipo?: string;
}

export interface CoincidenciaResultado {
  coincide: boolean;
  diferencia: number;
  tolerancia: number;
}

export const PersistenciaAPI = {
  servidorDisponible: null as boolean | null,
  motorServidor: null as "postgres" | "sqlite" | null,

  async verificarServidor(): Promise<boolean> {
    if (this.servidorDisponible !== null) return this.servidorDisponible;
    try {
      const res = await fetch("/api/health", { method: "GET" });
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; motor?: "postgres" | "sqlite" };
        this.servidorDisponible = Boolean(data.ok);
        this.motorServidor = data.motor ?? null;
      } else {
        const resFallback = await fetch("/api/simulaciones", { method: "GET" });
        this.servidorDisponible = resFallback.ok;
      }
    } catch {
      this.servidorDisponible = false;
    }
    return this.servidorDisponible;
  },

  async guardarSimulacion(
    payload: GuardarSimulacionPayload,
  ): Promise<GuardarSimulacionRespuesta> {
    const hayServidor = await this.verificarServidor();
    if (hayServidor) {
      try {
        const res = await fetch("/api/simulaciones", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(await res.text());
        return (await res.json()) as GuardarSimulacionRespuesta;
      } catch (err) {
        console.warn("Fallo guardado en SQLite, guardando en respaldo local:", err);
      }
    }

    const localDb = JSON.parse(
      localStorage.getItem("simtele_historial_s2") || "[]",
    ) as SimulacionGuardadaDetalle[];
    const nuevoId = localDb.length > 0
      ? Math.max(...localDb.map((s) => s.id)) + 1
      : 1;
    const registro: SimulacionGuardadaDetalle = {
      id: nuevoId,
      caso_id: payload.caso_id,
      caso_nombre: payload.caso_id === 1
        ? "Detención de emergencia"
        : payload.caso_id === 2
        ? "Deterioro mecánico"
        : payload.caso_id === 3
        ? "Oscilaciones por viento"
        : "Reconstrucción de sensores",
      escenario_tipo: payload.tipo_escenario,
      fecha: new Date().toLocaleString(),
      usuario_equipo: payload.usuario_equipo || "Estacion-Local",
      estado: payload.estado || "COMPLETADA",
      parametros: payload.parametros,
      parametros_json: JSON.stringify(payload.parametros),
      fuente_datos: payload.fuente_datos,
      ejecuciones: payload.ejecuciones as SimulacionGuardadaDetalle["ejecuciones"],
    };
    localDb.unshift(registro);
    localStorage.setItem(
      "simtele_historial_s2",
      JSON.stringify(localDb.slice(0, 50)),
    );
    return { ok: true, simulacion_id: nuevoId, modo: "localStorage" };
  },

  async listarHistorial(
    filtros: FiltrosHistorial = {},
  ): Promise<HistorialResumenItem[]> {
    const hayServidor = await this.verificarServidor();
    if (hayServidor) {
      try {
        const params = new URLSearchParams();
        if (filtros.caso_id) params.set("caso_id", filtros.caso_id);
        if (filtros.tipo) params.set("tipo", filtros.tipo);
        const res = await fetch(`/api/simulaciones?${params.toString()}`);
        if (res.ok) return (await res.json()) as HistorialResumenItem[];
      } catch (err) {
        console.warn("Error leyendo historial del servidor:", err);
      }
    }

    let localDb = JSON.parse(
      localStorage.getItem("simtele_historial_s2") || "[]",
    ) as SimulacionGuardadaDetalle[];
    if (filtros.caso_id) {
      localDb = localDb.filter((s) => Number(s.caso_id) === Number(filtros.caso_id));
    }
    if (filtros.tipo) {
      localDb = localDb.filter((s) => s.escenario_tipo === filtros.tipo);
    }
    return localDb.map((s) => ({
      id: s.id,
      fecha: s.fecha,
      usuario_equipo: s.usuario_equipo,
      estado: s.estado,
      escenario_tipo: s.escenario_tipo,
      parametros_json: s.parametros_json,
      caso_id: s.caso_id,
      caso_nombre: s.caso_nombre,
    }));
  },

  async obtenerSimulacion(id: number): Promise<SimulacionGuardadaDetalle> {
    const hayServidor = await this.verificarServidor();
    if (hayServidor) {
      try {
        const res = await fetch(`/api/simulaciones/${id}`);
        if (res.ok) return (await res.json()) as SimulacionGuardadaDetalle;
      } catch (err) {
        console.warn("Error obteniendo simulación del servidor:", err);
      }
    }

    const localDb = JSON.parse(
      localStorage.getItem("simtele_historial_s2") || "[]",
    ) as SimulacionGuardadaDetalle[];
    const encontrada = localDb.find((s) => s.id === Number(id));
    if (!encontrada) throw new Error("Simulación no encontrada en historial");
    return encontrada;
  },

  verificarCoincidencia(
    valorGuardado: unknown,
    valorRecalculado: unknown,
    tolerancia = 1e-9,
  ): CoincidenciaResultado {
    const v1 = Number(valorGuardado);
    const v2 = Number(valorRecalculado);
    if (Number.isNaN(v1) || Number.isNaN(v2)) {
      return { coincide: false, diferencia: NaN, tolerancia };
    }
    const diff = Math.abs(v1 - v2);
    return {
      coincide: diff <= tolerancia,
      diferencia: diff,
      tolerancia,
    };
  },
};
