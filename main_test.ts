import { assertEquals } from "@std/assert";
import { handler } from "./main.ts";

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
