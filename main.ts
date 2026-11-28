/**
 * SIMTELE-RISK — Servidor Deno 2 en TypeScript con persistencia dual (PostgreSQL / Neon o SQLite).
 * Sirve el frontend (index.html + dist/) y expone la API REST /api/simulaciones.
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import {
  getDbMotor,
  guardarSimulacion,
  initDb,
  listarSimulaciones,
  obtenerSimulacion,
  type SimulacionPayload,
} from "./db/db.ts";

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
  ".svg": "image/svg+xml",
  ".map": "application/json; charset=utf-8",
};

const DIST_ROOT = resolve("dist");

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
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

  if (url.pathname === "/api/health" && req.method === "GET") {
    try {
      const motor = await initDb();
      return jsonResponse({ ok: true, motor });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: message }, 500);
    }
  }

  if (url.pathname === "/api/simulaciones" && req.method === "GET") {
    try {
      const casoId = url.searchParams.get("caso_id");
      const tipo = url.searchParams.get("tipo");
      const rows = await listarSimulaciones({ casoId, tipo });
      return jsonResponse(rows);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: message }, 500);
    }
  }

  if (url.pathname === "/api/simulaciones" && req.method === "POST") {
    try {
      const body = (await req.json()) as SimulacionPayload;
      const { id, motor } = await guardarSimulacion(body);
      return jsonResponse({ ok: true, simulacion_id: id, modo: motor }, 201);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: message }, 400);
    }
  }

  const matchDetalle = url.pathname.match(/^\/api\/simulaciones\/(\d+)$/);
  if (matchDetalle && req.method === "GET") {
    try {
      const simId = Number(matchDetalle[1]);
      const sim = await obtenerSimulacion(simId);
      if (!sim) {
        return jsonResponse({ error: "Simulación no encontrada" }, 404);
      }
      return jsonResponse(sim);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      return jsonResponse({ ok: false, error: message }, 500);
    }
  }

  if (url.pathname === "/" || url.pathname === "/index.html") {
    return servirArchivo(resolve("index.html"));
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

  return new Response("Recurso no encontrado", { status: 404 });
}

if (import.meta.main) {
  const port = Number(Deno.env.get("PORT") || "3000");
  const motor = await initDb();
  const labelMotor = motor === "postgres"
    ? "PostgreSQL (Neon / DATABASE_URL)"
    : "SQLite local (db/simtele.db)";
  Deno.serve({ port }, handler);
  console.log(
    `[SIMTELE-RISK] Servidor Deno activo en http://localhost:${port} · BD: ${labelMotor} (motor=${getDbMotor()})`,
  );
}
