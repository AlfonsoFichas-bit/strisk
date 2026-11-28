/**
 * SIMTELE-RISK — Cloudflare Worker (Deno + Wrangler + Neon PostgreSQL)
 * Atiende /api/* contra Neon (@neondatabase/serverless) y delega los archivos estáticos a ASSETS.
 */

import { neon, Pool } from "@neondatabase/serverless";

interface WorkerFetcher {
  fetch(input: Request | string, init?: RequestInit): Promise<Response>;
}

interface WorkerEnv {
  DATABASE_URL: string;
  ASSETS: WorkerFetcher;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
  });
}

async function guardarSimulacionNeon(
  databaseUrl: string,
  payload: SimulacionPayload,
  ctx: WorkerExecutionContext,
): Promise<number> {
  const pool = new Pool({ connectionString: databaseUrl, max: 1 });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const escRes = await client.query<{ id: number }>(
      `INSERT INTO escenario (caso_id, tipo, parametros_json, fuente_datos)
       VALUES ($1, $2, $3, $4)
       RETURNING id`,
      [
        payload.caso_id,
        payload.tipo_escenario,
        JSON.stringify(payload.parametros ?? {}),
        payload.fuente_datos || "Sintético / Parámetros supuestos",
      ],
    );
    const escenarioId = escRes.rows[0].id;

    const simRes = await client.query<{ id: number }>(
      `INSERT INTO simulacion (escenario_id, usuario_equipo, estado)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [
        escenarioId,
        payload.usuario_equipo || "Equipo-SIMTELE",
        payload.estado || "COMPLETADA",
      ],
    );
    const simulacionId = simRes.rows[0].id;

    for (const ej of payload.ejecuciones) {
      const ejRes = await client.query<{ id: number }>(
        `INSERT INTO ejecucion_metodo (
           simulacion_id, metodo, tolerancia, paso, max_iter, convergio, tiempo_ms
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          simulacionId,
          ej.metodo,
          ej.tolerancia ?? null,
          ej.paso ?? null,
          ej.max_iter ?? null,
          Boolean(ej.convergio),
          ej.tiempo_ms ?? 0,
        ],
      );
      const ejecucionId = ejRes.rows[0].id;

      if (Array.isArray(ej.iteraciones) && ej.iteraciones.length > 0) {
        for (let i = 0; i < ej.iteraciones.length; i += 500) {
          const chunk = ej.iteraciones.slice(i, i + 500);
          const values: unknown[] = [];
          const placeholders = chunk.map((it, idx) => {
            const base = idx * 6;
            values.push(
              ejecucionId,
              it.numero,
              JSON.stringify(it.aproximacion ?? null),
              it.residual ?? null,
              it.error_abs ?? null,
              it.error_rel ?? null,
            );
            return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6})`;
          });
          await client.query(
            `INSERT INTO iteracion_resultado (
               ejecucion_id, numero, aproximacion_json, residual, error_abs, error_rel
             ) VALUES ${placeholders.join(", ")}`,
            values,
          );
        }
      }

      if (ej.resumen) {
        await client.query(
          `INSERT INTO resultado_resumen (
             ejecucion_id, referencia, valor_json, metrica_error_json, interpretacion
           ) VALUES ($1, $2, $3, $4, $5)`,
          [
            ejecucionId,
            ej.resumen.referencia || "Referencia numérica",
            JSON.stringify(ej.resumen.valor ?? null),
            JSON.stringify(ej.resumen.metrica_error ?? {}),
            JSON.stringify(ej.resumen.interpretacion ?? {}),
          ],
        );
      }
    }

    await client.query("COMMIT");
    return simulacionId;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    ctx.waitUntil(pool.end());
  }
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    ctx: WorkerExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, { headers: CORS_HEADERS, status: 204 });
    }

    if (url.pathname.startsWith("/api/")) {
      if (!env.DATABASE_URL) {
        return jsonResponse(
          {
            ok: false,
            error:
              "Falta configurar DATABASE_URL en Cloudflare (deno task cf-secret o wrangler secret put DATABASE_URL)",
          },
          500,
        );
      }

      if (url.pathname === "/api/health" && request.method === "GET") {
        try {
          const sql = neon(env.DATABASE_URL);
          await sql`SELECT 1`;
          return jsonResponse({ ok: true, motor: "postgres" });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return jsonResponse({ ok: false, error: message }, 500);
        }
      }

      if (url.pathname === "/api/simulaciones" && request.method === "GET") {
        try {
          const casoId = url.searchParams.get("caso_id");
          const tipo = url.searchParams.get("tipo");
          const sql = neon(env.DATABASE_URL);

          const conditions = ["1=1"];
          const params: unknown[] = [];
          if (casoId) {
            params.push(Number(casoId));
            conditions.push(`c.id = $${params.length}`);
          }
          if (tipo) {
            params.push(tipo);
            conditions.push(`e.tipo = $${params.length}`);
          }

          const query = `
            SELECT s.id, s.fecha, s.usuario_equipo, s.estado,
                   e.tipo AS escenario_tipo, e.parametros_json,
                   c.id AS caso_id, c.nombre AS caso_nombre
            FROM simulacion s
            JOIN escenario e ON s.escenario_id = e.id
            JOIN caso_estudio c ON e.caso_id = c.id
            WHERE ${conditions.join(" AND ")}
            ORDER BY s.id DESC
            LIMIT 100
          `;
          const rows = await sql.query(query, params);
          return jsonResponse(rows);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return jsonResponse({ ok: false, error: message }, 500);
        }
      }

      if (url.pathname === "/api/simulaciones" && request.method === "POST") {
        try {
          const body = (await request.json()) as SimulacionPayload;
          const simulacionId = await guardarSimulacionNeon(
            env.DATABASE_URL,
            body,
            ctx,
          );
          return jsonResponse(
            { ok: true, simulacion_id: simulacionId, modo: "postgres" },
            201,
          );
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return jsonResponse({ ok: false, error: message }, 400);
        }
      }

      const matchDetalle = url.pathname.match(/^\/api\/simulaciones\/(\d+)$/);
      if (matchDetalle && request.method === "GET") {
        try {
          const simId = Number(matchDetalle[1]);
          const sql = neon(env.DATABASE_URL);

          const simRows = await sql`
            SELECT s.*, e.caso_id, e.tipo AS escenario_tipo, e.parametros_json,
                   e.fuente_datos, c.nombre AS caso_nombre
            FROM simulacion s
            JOIN escenario e ON s.escenario_id = e.id
            JOIN caso_estudio c ON e.caso_id = c.id
            WHERE s.id = ${simId}
          `;
          if (!simRows || simRows.length === 0) {
            return jsonResponse({ error: "Simulación no encontrada" }, 404);
          }
          const sim = { ...simRows[0] } as Record<string, unknown>;

          const ejecuciones = (await sql`
            SELECT * FROM ejecucion_metodo
            WHERE simulacion_id = ${simId}
            ORDER BY id ASC
          `).map((r) => ({ ...r })) as Array<Record<string, unknown>>;

          if (ejecuciones.length > 0) {
            const ejIds = ejecuciones.map((e) => Number(e.id));
            const allIters = await sql`
              SELECT ejecucion_id, numero, aproximacion_json, residual, error_abs, error_rel
              FROM iteracion_resultado
              WHERE ejecucion_id = ANY(${ejIds}::int[])
              ORDER BY numero ASC
            `;
            const allResumenes = await sql`
              SELECT * FROM resultado_resumen
              WHERE ejecucion_id = ANY(${ejIds}::int[])
            `;

            const itersByEj = new Map<number, Array<Record<string, unknown>>>();
            for (const r of allIters) {
              const key = Number(r.ejecucion_id);
              const list = itersByEj.get(key) || [];
              list.push({
                numero: r.numero,
                aproximacion_json: r.aproximacion_json,
                residual: r.residual,
                error_abs: r.error_abs,
                error_rel: r.error_rel,
                aproximacion: JSON.parse(String(r.aproximacion_json)),
              });
              itersByEj.set(key, list);
            }

            const resByEj = new Map<number, Record<string, unknown>>();
            for (const r of allResumenes) {
              resByEj.set(Number(r.ejecucion_id), r);
            }

            for (const ej of ejecuciones) {
              const ejId = Number(ej.id);
              ej.iteraciones = itersByEj.get(ejId) || [];
              const res = resByEj.get(ejId);
              ej.resumen = res
                ? {
                  referencia: res.referencia,
                  valor: JSON.parse(String(res.valor_json)),
                  metrica_error: JSON.parse(String(res.metrica_error_json)),
                  interpretacion: JSON.parse(String(res.interpretacion)),
                }
                : null;
            }
          }

          sim.parametros = JSON.parse(String(sim.parametros_json));
          return jsonResponse({ ...sim, ejecuciones });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          return jsonResponse({ ok: false, error: message }, 500);
        }
      }

      return jsonResponse({ error: "Endpoint no encontrado" }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
