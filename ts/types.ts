/// <reference lib="dom" />

export type EscenarioTipo = "NORMAL" | "ESTRES" | "MAL_CONDICIONADO";

export interface MetricaError {
  error_abs?: number | null;
  error_rel?: number | null;
  residual?: number | null;
  error_max_reconstruccion?: number | null;
  kappa_inf?: number;
  [key: string]: unknown;
}

export interface IteracionResultado {
  numero: number;
  aproximacion: Record<string, unknown>;
  residual: number | null;
  error_abs: number | null;
  error_rel: number | null;
}

export interface ResumenMetodo {
  referencia: string;
  valor: unknown;
  metrica_error: MetricaError;
  interpretacion: {
    matematica?: string;
    problema?: string;
    [key: string]: unknown;
  };
}

export interface EjecucionMetodo {
  metodo: string;
  tolerancia?: number | null;
  paso?: number | null;
  max_iter?: number | null;
  convergio: boolean;
  tiempo_ms: number;
  iteraciones: IteracionResultado[];
  resumen: ResumenMetodo;
  metrica_error?: MetricaError;
  tabla_romberg?: number[][];
  datos_grafico?: Record<string, unknown>;
}

export interface SimulacionResultado {
  caso_id: number;
  caso_nombre?: string;
  tipo_escenario: EscenarioTipo;
  parametros: Record<string, unknown>;
  fuente_datos: string;
  referencia_analitica: string;
  conclusion_matematica: string;
  conclusion_problema: string;
  ejecuciones: EjecucionMetodo[];
  datos_graficos?: Record<string, unknown>;
}

export interface HistorialResumenItem {
  id: number;
  fecha: string;
  usuario_equipo: string;
  estado: string;
  escenario_tipo: EscenarioTipo;
  parametros_json: string;
  caso_id: number;
  caso_nombre: string;
}

export interface SimulacionGuardadaDetalle extends HistorialResumenItem {
  parametros: Record<string, unknown>;
  fuente_datos?: string;
  ejecuciones: Array<{
    id?: number;
    metodo: string;
    tolerancia?: number | null;
    paso?: number | null;
    max_iter?: number | null;
    convergio: number | boolean;
    tiempo_ms?: number;
    iteraciones?: IteracionResultado[];
    resumen?: ResumenMetodo | null;
  }>;
}

export interface ChartInstance {
  destroy(): void;
  resize?(): void;
}

export interface ChartConstructor {
  new (
    ctx: CanvasRenderingContext2D | HTMLCanvasElement,
    config: Record<string, unknown>,
  ): ChartInstance;
}

export type JQueryFn = (selector: string | HTMLElement) => {
  fadeIn(duration?: number): void;
  fadeOut(duration?: number): void;
  slideToggle(duration?: number): void;
  hide(): void;
  show(): void;
};

declare global {
  interface Window {
    Chart?: ChartConstructor;
    jQuery?: JQueryFn;
    $?: JQueryFn;
  }
}
