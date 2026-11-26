/**
 * SIMTELE-RISK — Servidor Deno 2 en TypeScript con SQLite nativo.
 * Sirve el frontend (index.html + dist/) y expone la API REST /api/simulaciones.
 */

import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";

interface IteracionPayload {
  numero: number;
  aproximacion: unknown;
  residual?: number | null;
  error_abs?: number | null;
  error_rel?: number | null;
}

interface ResumenPayload {
  referencia?: string;
  valor?: unknown;
  metrica_error?: unknown;
  interpretacion?: unknown;
}

interface EjecucionPayload {
  metodo: string;
  tolerancia?: number | null;
  paso?: number | null;
  max_iter?: number | null;
  convergio?: boolean;
  tiempo_ms?: number;
  iteraciones?: IteracionPayload[];
  resumen?: ResumenPayload;
}

interface SimulacionPayload {
  caso_id: number;
  tipo_escenario: string;
  parametros: Record<string, unknown>;
  fuente_datos?: string;
  usuario_equipo?: string;
  estado?: string;
  ejecuciones: EjecucionPayload[];
}

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".map": "application/json; charset=utf-8",
};

const DIST_ROOT = resolve("dist");
const ASSETS_ROOT = resolve("assets");

function inicializarDb(): DatabaseSync {
  mkdirSync("db", { recursive: true });
  const database = new DatabaseSync("db/simtele.db");
  const schema = readFileSync("db/schema.sql", "utf-8");
  database.exec(schema);
  return database;
}

const db = inicializarDb();

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

function guardarSimulacion(payload: SimulacionPayload): number {
  const {
    caso_id,
    tipo_escenario,
    parametros,
    fuente_datos,
    usuario_equipo,
    estado,
    ejecuciones,
  } = payload;

  const resEsc = db.prepare(`
    INSERT INTO escenario (caso_id, tipo, parametros_json, fuente_datos)
    VALUES (?, ?, ?, ?)
  `).run(
    caso_id,
    tipo_escenario,
    JSON.stringify(parametros ?? {}),
    fuente_datos || "Sintético / Parámetros supuestos",
  );
  const escenarioId = Number(resEsc.lastInsertRowid);

  const resSim = db.prepare(`
    INSERT INTO simulacion (escenario_id, usuario_equipo, estado)
    VALUES (?, ?, ?)
  `).run(escenarioId, usuario_equipo || "Equipo-SIMTELE", estado || "COMPLETADA");
  const simulacionId = Number(resSim.lastInsertRowid);

  const stmtEjec = db.prepare(`
    INSERT INTO ejecucion_metodo (simulacion_id, metodo, tolerancia, paso, max_iter, convergio, tiempo_ms)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtIter = db.prepare(`
    INSERT INTO iteracion_resultado (ejecucion_id, numero, aproximacion_json, residual, error_abs, error_rel)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const stmtRes = db.prepare(`
    INSERT INTO resultado_resumen (ejecucion_id, referencia, valor_json, metrica_error_json, interpretacion)
    VALUES (?, ?, ?, ?, ?)
  `);

  for (const ej of ejecuciones) {
    const infoEj = stmtEjec.run(
      simulacionId,
      ej.metodo,
      ej.tolerancia ?? null,
      ej.paso ?? null,
      ej.max_iter ?? null,
      ej.convergio ? 1 : 0,
      ej.tiempo_ms ?? 0,
    );
    const ejecucionId = Number(infoEj.lastInsertRowid);

    if (Array.isArray(ej.iteraciones)) {
      for (const it of ej.iteraciones) {
        stmtIter.run(
          ejecucionId,
          it.numero,
          JSON.stringify(it.aproximacion ?? null),
          it.residual ?? null,
          it.error_abs ?? null,
          it.error_rel ?? null,
        );
      }
    }

    if (ej.resumen) {
      stmtRes.run(
        ejecucionId,
        ej.resumen.referencia || "Referencia numérica",
        JSON.stringify(ej.resumen.valor ?? null),
        JSON.stringify(ej.resumen.metrica_error ?? {}),
        JSON.stringify(ej.resumen.interpretacion ?? {}),
      );
    }
  }

  return simulacionId;
}

function servirArchivo(filePath: string): Response {
  const content = readFileSync(filePath);
  const mime = MIME_TYPES[extname(filePath)] || "application/octet-stream";
  return new Response(content, { headers: { "Content-Type": mime } });
}

/** Maneja las peticiones HTTP de la API REST y archivos estáticos del frontend. */
export async function handler(req: Request): Promise<Response> {
  const url = new URL(req.url);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS, status: 204 });
  }

  if (url.pathname === "/api/simulaciones" && req.method === "GET") {
    const casoId = url.searchParams.get("caso_id");
    const tipo = url.searchParams.get("tipo");

    let query = `
      SELECT s.id, s.fecha, s.usuario_equipo, s.estado,
             e.tipo AS escenario_tipo, e.parametros_json,
             c.id AS caso_id, c.nombre AS caso_nombre
      FROM simulacion s
      JOIN escenario e ON s.escenario_id = e.id
      JOIN caso_estudio c ON e.caso_id = c.id
      WHERE 1=1
    `;
    const params: Array<number | string> = [];
    if (casoId) {
      query += " AND c.id = ?";
      params.push(Number(casoId));
    }
    if (tipo) {
      query += " AND e.tipo = ?";
      params.push(tipo);
    }
    query += " ORDER BY s.id DESC LIMIT 100";

    const rows = db.prepare(query).all(...params);
    return jsonResponse(rows);
  }

  if (url.pathname === "/api/simulaciones" && req.method === "POST") {
    try {
      const body = (await req.json()) as SimulacionPayload;
      const simulacionId = guardarSimulacion(body);
      return jsonResponse({ ok: true, simulacion_id: simulacionId, modo: "sqlite" }, 201);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: message }, 400);
    }
  }

  const matchDetalle = url.pathname.match(/^\/api\/simulaciones\/(\d+)$/);
  if (matchDetalle && req.method === "GET") {
    const simId = Number(matchDetalle[1]);
    const sim = db.prepare(`
      SELECT s.*, e.caso_id, e.tipo AS escenario_tipo, e.parametros_json, e.fuente_datos, c.nombre AS caso_nombre
      FROM simulacion s
      JOIN escenario e ON s.escenario_id = e.id
      JOIN caso_estudio c ON e.caso_id = c.id
      WHERE s.id = ?
    `).get(simId) as Record<string, unknown> | undefined;

    if (!sim) {
      return jsonResponse({ error: "Simulación no encontrada" }, 404);
    }

    const ejecuciones = db.prepare(
      `SELECT * FROM ejecucion_metodo WHERE simulacion_id = ?`,
    ).all(simId) as Array<Record<string, unknown>>;

    for (const ej of ejecuciones) {
      const iterRows = db.prepare(`
        SELECT numero, aproximacion_json, residual, error_abs, error_rel
        FROM iteracion_resultado WHERE ejecucion_id = ? ORDER BY numero ASC
      `).all(Number(ej.id)) as Array<Record<string, unknown>>;

      ej.iteraciones = iterRows.map((r) => ({
        ...r,
        aproximacion: JSON.parse(String(r.aproximacion_json)),
      }));

      const res = db.prepare(
        `SELECT * FROM resultado_resumen WHERE ejecucion_id = ?`,
      ).get(Number(ej.id)) as Record<string, unknown> | undefined;

      ej.resumen = res
        ? {
          referencia: res.referencia,
          valor: JSON.parse(String(res.valor_json)),
          metrica_error: JSON.parse(String(res.metrica_error_json)),
          interpretacion: JSON.parse(String(res.interpretacion)),
        }
        : null;
    }

    sim.parametros = JSON.parse(String(sim.parametros_json));
    return jsonResponse({ ...sim, ejecuciones });
  }

  if (url.pathname === "/" || url.pathname === "/index.html") {
    return servirArchivo(resolve("index.html"));
  }

  if (url.pathname === "/favicon.svg") {
    const fav = resolve("favicon.svg");
    if (existsSync(fav) && statSync(fav).isFile()) {
      return servirArchivo(fav);
    }
  }

  if (url.pathname.startsWith("/dist/")) {
    const relPath = url.pathname.slice("/dist/".length);
    const candidate = resolve(DIST_ROOT, relPath);
    if (
      candidate.startsWith(DIST_ROOT + sep) &&
      existsSync(candidate) &&
      statSync(candidate).isFile()
    ) {
      return servirArchivo(candidate);
    }
  }

  if (url.pathname.startsWith("/assets/")) {
    const relPath = url.pathname.slice("/assets/".length);
    const candidate = resolve(ASSETS_ROOT, relPath);
    if (
      candidate.startsWith(ASSETS_ROOT + sep) &&
      existsSync(candidate) &&
      statSync(candidate).isFile()
    ) {
      return servirArchivo(candidate);
    }
  }

  return new Response("Recurso no encontrado", { status: 404 });
}

if (import.meta.main) {
  const port = Number(Deno.env.get("PORT") || "3000");
  Deno.serve({ port }, handler);
  console.log(`[SIMTELE-RISK] Servidor Deno activo en http://localhost:${port}`);
}
