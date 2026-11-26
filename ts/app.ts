import { initPrincipal } from "./principal.ts";
import { inicializarPanelSemana2 } from "./ui-semana2.ts";

function boot(): void {
  initPrincipal();
  inicializarPanelSemana2();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
