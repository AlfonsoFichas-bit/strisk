import { assert, assertEquals } from "@std/assert";
import { closeDb } from "./db/db.ts";
import { handler } from "./main.ts";
import { CasosEstudio } from "./ts/casos.ts";
import type { EscenarioTipo } from "./ts/types.ts";

Deno.test("GET / devuelve index.html", async () => {
  const res = await handler(new Request("http://localhost:3000/"));
  assertEquals(res.status, 200);
  const html = await res.text();
  assertEquals(html.includes("SIMTELE-RISK"), true);
});

Deno.test("GET /dist/app.js devuelve el bundle JS", async () => {
  const res = await handler(new Request("http://localhost:3000/dist/app.js"));
  assertEquals(res.status, 200);
  const contentType = res.headers.get("content-type") ?? "";
  assertEquals(contentType.includes("application/javascript"), true);
});

Deno.test("GET /api/simulaciones devuelve lista JSON", async () => {
  const res = await handler(new Request("http://localhost:3000/api/simulaciones"));
  assertEquals(res.status, 200);
  const data = await res.json();
  assertEquals(Array.isArray(data), true);
});

Deno.test("Ruta inexistente devuelve 404", async () => {
  const res = await handler(new Request("http://localhost:3000/no-existe"));
  assertEquals(res.status, 404);
});

Deno.test("Cobertura 4x3: los 12 escenarios ejecutan y convergen según lo esperado", () => {
  const escenarios: EscenarioTipo[] = ["NORMAL", "ESTRES", "MAL_CONDICIONADO"];

  for (const esc of escenarios) {
    const r1 = CasosEstudio.detencionEmergencia(esc);
    assertEquals(r1.ejecuciones.length, 8);
    for (const ej of r1.ejecuciones) {
      assert(ej.convergio, `M1 ${esc} - ${ej.metodo} no convergió`);
    }

    const r2 = CasosEstudio.deterioroMecanico(esc);
    assertEquals(r2.ejecuciones.length, 7);
    for (const ej of r2.ejecuciones) {
      if (esc !== "MAL_CONDICIONADO") {
        assert(ej.convergio, `M2 ${esc} - ${ej.metodo} no convergió`);
      } else if (ej.metodo === "Factorización LU" || ej.metodo === "Gradiente Conjugado (SPD)") {
        assert(ej.convergio, `M2 ${esc} - ${ej.metodo} debería resolver SPD`);
      }
    }

    const r3 = CasosEstudio.oscilacionesViento(esc);
    assertEquals(r3.ejecuciones.length, 5);
    for (const ej of r3.ejecuciones) {
      assert(ej.convergio, `M3 ${esc} - ${ej.metodo} no convergió`);
    }

    const r4 = CasosEstudio.reconstruccionSensores(esc);
    assertEquals(r4.ejecuciones.length, 6);
    for (const ej of r4.ejecuciones) {
      assert(ej.convergio, `M4 ${esc} - ${ej.metodo} no convergió`);
    }
  }
});

Deno.test("GET /api/health reporta el motor de base de datos activo", async () => {
  const res = await handler(new Request("http://localhost:3000/api/health"));
  assertEquals(res.status, 200);
  const data = (await res.json()) as { ok: boolean; motor: string };
  assertEquals(data.ok, true);
  assert(data.motor === "postgres" || data.motor === "sqlite");
});

Deno.test("Persistencia: guardar, recuperar y verificar reproducibilidad <= 1e-9", async () => {
  try {
    const sim = CasosEstudio.deterioroMecanico("NORMAL");
    const postRes = await handler(
      new Request("http://localhost:3000/api/simulaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sim),
      }),
    );
    assertEquals(postRes.status, 201);
    const postData = (await postRes.json()) as { ok: boolean; simulacion_id: number };
    assertEquals(postData.ok, true);

    const getRes = await handler(
      new Request(`http://localhost:3000/api/simulaciones/${postData.simulacion_id}`),
    );
    assertEquals(getRes.status, 200);
    const guardada = (await getRes.json()) as {
      caso_id: number;
      escenario_tipo: EscenarioTipo;
      parametros: Record<string, unknown>;
      ejecuciones: Array<{ metodo: string; resumen?: { valor?: unknown } }>;
    };

    const recalculada = CasosEstudio.deterioroMecanico(
      guardada.escenario_tipo,
      guardada.parametros,
    );
    const vGuardado = Number(guardada.ejecuciones[0].resumen?.valor);
    const vRecalc = Number(recalculada.ejecuciones[0].resumen.valor);
    assert(Math.abs(vGuardado - vRecalc) <= 1e-9);
  } finally {
    await closeDb();
  }
});
