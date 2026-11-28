/**
 * SIMTELE-RISK — Capa de acceso a datos dual (PostgreSQL / Neon y SQLite local).
 * - Si existe DATABASE_URL (o POSTGRES_URL) en entorno o archivo .env, usa PostgreSQL.
 * - En caso contrario, usa SQLite nativo en db/simtele.db como respaldo local.
 */

import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import postgres from "postgres";

export type DbMotor = "postgres" | "sqlite";

export interface IteracionPayload {
  numero: number;
  aproximacion: unknown;
  residual?: number | null;
  error_abs?: number | null;
  error_rel?: number | null;
}

export interface ResumenPayload {
  referencia?: string;
  valor?: unknown;
  metrica_error?: unknown;
  interpretacion?: unknown;
}

export interface EjecucionPayload {
  metodo: string;
  tolerancia?: number | null;
  paso?: number | null;
  max_iter?: number | null;
  convergio?: boolean;
  tiempo_ms?: number;
  iteraciones?: IteracionPayload[];
  resumen?: ResumenPayload;
}

export interface SimulacionPayload {
  caso_id: number;
  tipo_escenario: string;
  parametros: Record<string, unknown>;
  fuente_datos?: string;
  usuario_equipo?: string;
  estado?: string;
  ejecuciones: EjecucionPayload[];
}

export interface FiltrosSimulacion {
  casoId?: string | null;
  tipo?: string | null;
}

let envCargado = false;
function cargarEnvSiExiste(): void {
  if (envCargado) return;
  envCargado = true;
  if (!existsSync(".env")) return;
  const contenido = readFileSync(".env", "utf-8");
  for (const rawLine of contenido.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (key && !Deno.env.get(key) && val !== "") {
      Deno.env.set(key, val);
    }
  }
}

function getDatabaseUrl(): string {
  cargarEnvSiExiste();
  return (Deno.env.get("DATABASE_URL") || Deno.env.get("POSTGRES_URL") || "")
    .trim();
}

export function getDbMotor(): DbMotor {
  return getDatabaseUrl() ? "postgres" : "sqlite";
}

/* =========================== PostgreSQL (Neon) =========================== */

type PgClient = ReturnType<typeof postgres>;
let pgClient: PgClient | null = null;
let pgInitPromise: Promise<PgClient> | null = null;

function esHostLocal(url: string): boolean {
  return /@(localhost|127\.0\.0\.1)(:|\/|$)/i.test(url);
}

async function getPg(): Promise<PgClient> {
  if (pgInitPromise) return await pgInitPromise;

  pgInitPromise = (async () => {
    const url = getDatabaseUrl();
    const needsSsl = !url.includes("sslmode=") && !esHostLocal(url);
    const client = postgres(url, {
      max: 5,
      idle_timeout: 20,
      ...(needsSsl ? { ssl: "require" } : {}),
    });
    await client.file("db/schema.postgres.sql");
    pgClient = client;
    return client;
  })();

  try {
    return await pgInitPromise;
  } catch (err) {
    pgInitPromise = null;
    throw err;
  }
}

async function guardarSimulacionPg(payload: SimulacionPayload): Promise<number> {
  const sql = await getPg();
  const {
    caso_id,
    tipo_escenario,
    parametros,
    fuente_datos,
    usuario_equipo,
    estado,
    ejecuciones,
  } = payload;

  return await sql.begin(async (tx) => {
    const [esc] = await tx<{ id: number }[]>`
      INSERT INTO escenario (caso_id, tipo, parametros_json, fuente_datos)
      VALUES (
        ${caso_id},
        ${tipo_escenario},
        ${JSON.stringify(parametros ?? {})},
        ${fuente_datos || "Sintético / Parámetros supuestos"}
      )
      RETURNING id
    `;

    const [sim] = await tx<{ id: number }[]>`
      INSERT INTO simulacion (escenario_id, usuario_equipo, estado)
      VALUES (
        ${esc.id},
        ${usuario_equipo || "Equipo-SIMTELE"},
        ${estado || "COMPLETADA"}
      )
      RETURNING id
    `;

    for (const ej of ejecuciones) {
      const [ejRow] = await tx<{ id: number }[]>`
        INSERT INTO ejecucion_metodo (
          simulacion_id, metodo, tolerancia, paso, max_iter, convergio, tiempo_ms
        )
        VALUES (
          ${sim.id},
          ${ej.metodo},
          ${ej.tolerancia ?? null},
          ${ej.paso ?? null},
          ${ej.max_iter ?? null},
          ${Boolean(ej.convergio)},
          ${ej.tiempo_ms ?? 0}
        )
        RETURNING id
      `;

      if (Array.isArray(ej.iteraciones) && ej.iteraciones.length > 0) {
        const iterRows = ej.iteraciones.map((it) => ({
          ejecucion_id: ejRow.id,
          numero: it.numero,
          aproximacion_json: JSON.stringify(it.aproximacion ?? null),
          residual: it.residual ?? null,
          error_abs: it.error_abs ?? null,
          error_rel: it.error_rel ?? null,
        }));
        // Insertar en lotes para respetar el límite de parámetros de PostgreSQL
        for (let i = 0; i < iterRows.length; i += 500) {
          const chunk = iterRows.slice(i, i + 500);
          await tx`INSERT INTO iteracion_resultado ${tx(chunk)}`;
        }
      }

      if (ej.resumen) {
        await tx`
          INSERT INTO resultado_resumen (
            ejecucion_id, referencia, valor_json, metrica_error_json, interpretacion
          )
          VALUES (
            ${ejRow.id},
            ${ej.resumen.referencia || "Referencia numérica"},
            ${JSON.stringify(ej.resumen.valor ?? null)},
            ${JSON.stringify(ej.resumen.metrica_error ?? {})},
            ${JSON.stringify(ej.resumen.interpretacion ?? {})}
          )
        `;
      }
    }

    return sim.id;
  });
}

async function listarSimulacionesPg(
  filtros: FiltrosSimulacion,
): Promise<Array<Record<string, unknown>>> {
  const sql = await getPg();
  const filtroCaso = filtros.casoId
    ? sql`AND c.id = ${Number(filtros.casoId)}`
    : sql``;
  const filtroTipo = filtros.tipo
    ? sql`AND e.tipo = ${filtros.tipo}`
    : sql``;

  const rows = await sql`
    SELECT s.id, s.fecha, s.usuario_equipo, s.estado,
           e.tipo AS escenario_tipo, e.parametros_json,
           c.id AS caso_id, c.nombre AS caso_nombre
    FROM simulacion s
    JOIN escenario e ON s.escenario_id = e.id
    JOIN caso_estudio c ON e.caso_id = c.id
    WHERE 1=1
      ${filtroCaso}
      ${filtroTipo}
    ORDER BY s.id DESC
    LIMIT 100
  `;
  return rows.map((r) => ({ ...r }));
}

async function obtenerSimulacionPg(
  simId: number,
): Promise<Record<string, unknown> | null> {
  const sql = await getPg();
  const [sim] = await sql<Array<Record<string, unknown>>>`
    SELECT s.*, e.caso_id, e.tipo AS escenario_tipo, e.parametros_json,
           e.fuente_datos, c.nombre AS caso_nombre
    FROM simulacion s
    JOIN escenario e ON s.escenario_id = e.id
    JOIN caso_estudio c ON e.caso_id = c.id
    WHERE s.id = ${simId}
  `;
  if (!sim) return null;

  const ejecuciones = await sql<Array<Record<string, unknown>>>`
    SELECT * FROM ejecucion_metodo WHERE simulacion_id = ${simId} ORDER BY id ASC
  `;

  if (ejecuciones.length > 0) {
    const ejIds = ejecuciones.map((e) => Number(e.id));
    const allIters = await sql<Array<Record<string, unknown>>>`
      SELECT ejecucion_id, numero, aproximacion_json, residual, error_abs, error_rel
      FROM iteracion_resultado
      WHERE ejecucion_id IN ${sql(ejIds)}
      ORDER BY numero ASC
    `;
    const allResumenes = await sql<Array<Record<string, unknown>>>`
      SELECT * FROM resultado_resumen
      WHERE ejecucion_id IN ${sql(ejIds)}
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

  return {
    ...sim,
    parametros: JSON.parse(String(sim.parametros_json)),
    ejecuciones,
  };
}

/* ============================ SQLite (Local) ============================= */

let sqliteDb: DatabaseSync | null = null;

function getSqlite(): DatabaseSync {
  if (sqliteDb) return sqliteDb;
  mkdirSync("db", { recursive: true });
  const database = new DatabaseSync("db/simtele.db");
  const schema = readFileSync("db/schema.sql", "utf-8");
  database.exec(schema);
  sqliteDb = database;
  return database;
}

function guardarSimulacionSqlite(payload: SimulacionPayload): number {
  const db = getSqlite();
  const {
    caso_id,
    tipo_escenario,
    parametros,
    fuente_datos,
    usuario_equipo,
    estado,
    ejecuciones,
  } = payload;

  db.exec("BEGIN");
  try {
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

    db.exec("COMMIT");
    return simulacionId;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function listarSimulacionesSqlite(
  filtros: FiltrosSimulacion,
): Array<Record<string, unknown>> {
  const db = getSqlite();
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
  if (filtros.casoId) {
    query += " AND c.id = ?";
    params.push(Number(filtros.casoId));
  }
  if (filtros.tipo) {
    query += " AND e.tipo = ?";
    params.push(filtros.tipo);
  }
  query += " ORDER BY s.id DESC LIMIT 100";

  return db.prepare(query).all(...params) as Array<Record<string, unknown>>;
}

function obtenerSimulacionSqlite(
  simId: number,
): Record<string, unknown> | null {
  const db = getSqlite();
  const sim = db.prepare(`
    SELECT s.*, e.caso_id, e.tipo AS escenario_tipo, e.parametros_json, e.fuente_datos, c.nombre AS caso_nombre
    FROM simulacion s
    JOIN escenario e ON s.escenario_id = e.id
    JOIN caso_estudio c ON e.caso_id = c.id
    WHERE s.id = ?
  `).get(simId) as Record<string, unknown> | undefined;

  if (!sim) return null;

  const ejecuciones = db.prepare(
    `SELECT * FROM ejecucion_metodo WHERE simulacion_id = ? ORDER BY id ASC`,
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

  return {
    ...sim,
    parametros: JSON.parse(String(sim.parametros_json)),
    ejecuciones,
  };
}

/* =========================== API Pública Unificada ======================= */

export async function initDb(): Promise<DbMotor> {
  const motor = getDbMotor();
  if (motor === "postgres") {
    await getPg();
  } else {
    getSqlite();
  }
  return motor;
}

export async function guardarSimulacion(
  payload: SimulacionPayload,
): Promise<{ id: number; motor: DbMotor }> {
  const motor = getDbMotor();
  const id = motor === "postgres"
    ? await guardarSimulacionPg(payload)
    : guardarSimulacionSqlite(payload);
  return { id, motor };
}

export async function listarSimulaciones(
  filtros: FiltrosSimulacion = {},
): Promise<Array<Record<string, unknown>>> {
  return getDbMotor() === "postgres"
    ? await listarSimulacionesPg(filtros)
    : listarSimulacionesSqlite(filtros);
}

export async function obtenerSimulacion(
  simId: number,
): Promise<Record<string, unknown> | null> {
  return getDbMotor() === "postgres"
    ? await obtenerSimulacionPg(simId)
    : obtenerSimulacionSqlite(simId);
}

export async function closeDb(): Promise<void> {
  if (pgClient) {
    await pgClient.end();
    pgClient = null;
    pgInitPromise = null;
  }
  if (sqliteDb) {
    sqliteDb.close();
    sqliteDb = null;
  }
}
