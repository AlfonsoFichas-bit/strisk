# SIMTELE-RISK — Métodos Numéricos — Entrega Final (Semana 3)

Sistema web integrado de simulación y análisis numérico de riesgos en transporte por cable (inspirado en Mi Teleférico, La Paz), desarrollado con fines estrictamente académicos y educativos usando datos sintéticos, sin conexión ni control sobre sistemas reales.

## Integrantes del Proyecto

- Choque Sillo Ronald
- Limachi Mamani Ronal
- Quispe Chino Jose Luis
- Velasquez Gonzales Juan Pablo

---

## Cobertura Matemática y Arquitectura (4 Módulos × 3 Escenarios)

El proyecto integra todas las familias numéricas exigidas por la consigna oficial en TypeScript sobre **Deno 2**, con persistencia relacional en **SQLite** y visualización interactiva mediante **Chart.js**.

### 1. Familias de métodos numéricos implementadas

| Familia | Métodos implementados | Archivo fuente | Evidencia / Verificación |
|---|---|---|---|
| **Teoría de errores (transversal)** | Absoluto, Relativo (con guarda `|ref| ≥ 1e-15`), Porcentual, Residual, Sensibilidad | [`ts/numerics/errores.ts`](ts/numerics/errores.ts) | Aplicada transversalmente en los 4 módulos y en calculadora interactiva |
| **Sistemas lineales** | Jacobi, Gauss-Seidel, Factorización LU, Gradiente Conjugado (SPD), `κ∞(A)` | [`ts/numerics/lineales.ts`](ts/numerics/lineales.ts) y [`ts/principal.ts`](ts/principal.ts) | Sistemas `4×4` SPD bien y mal condicionados (Hilbert `H`, matriz `A`, calibración en M2) |
| **Interpolación** | Lagrange, Newton (diferencias divididas), Splines Cúbicos Naturales | [`ts/numerics/interpolacion.ts`](ts/numerics/interpolacion.ts) | Reconstrucción sobre 20 puntos ocultos, curvas superpuestas y `κ∞` de Vandermonde |
| **Raíces** | Bisección, Newton-Raphson, Secante | [`ts/numerics/raices.ts`](ts/numerics/raices.ts) | Instante `v(t)=0` (M1), umbral `D(t)−D_umbral=0` (M2) y cruce en señales (M4) |
| **Integración** | Trapecio compuesto, Simpson 1/3 compuesto, Romberg | [`ts/numerics/integracion.ts`](ts/numerics/integracion.ts) | Distancia de frenado `∫v(t)dt` (M1) y energía acumulada `∫x(t)²dt` (M3) |
| **EDO** | Runge-Kutta 2.º orden (Heun), Runge-Kutta 4.º orden clásico | [`ts/numerics/edo.ts`](ts/numerics/edo.ts) | Cinemática de frenado (M1) y oscilador armónico forzado/libre (M3) |

---

### 2. Matriz de 4 Casos de Estudio × 3 Escenarios (12 Ejecuciones)

Orquestados en [`ts/casos.ts`](ts/casos.ts) y renderizados en [`ts/ui-semana2.ts`](ts/ui-semana2.ts):

1. **Módulo 1 — Detención de emergencia de cabinas:**
   - *Métodos:* EDO (`RK2`, `RK4`) sobre $dx/dt=v,\ dv/dt=-a(v,t)$; raíces (`Bisección`, `Newton-Raphson`, `Secante`) para $v(t)=0$; integración (`Trapecio`, `Simpson 1/3`, `Romberg`) de $v(t)$ en la fase de frenado $[t_r, t_{\text{det}}]$.
   - *NORMAL:* Desaceleración constante ($v_0=10\text{ m/s},\ a_0=1.5\text{ m/s}^2,\ t_r=1\text{ s},\ d_{\text{disp}}=80\text{ m}$) con solución analítica cerrada.
   - *ESTRÉS:* Mayor velocidad y reacción prolongada ($v_0=14\text{ m/s},\ a_0=1.0\text{ m/s}^2,\ t_r=1.5\text{ s}$) con arrastre cuadrático $k_d v^2$ ($k_d=0.015$) y referencia numérica RK4 de paso fino.
   - *MAL CONDICIONADO:* Desaceleración variable $dv/dt = -(a_0 - k v)$ ($a_0=1.5,\ k=0.14,\ v_0=10.7\text{ m/s} \to v_{\text{crit}}=a_0/k \approx 10.714\text{ m/s}$) con solución analítica cerrada y sensibilidad $\partial t_f/\partial v_0 = 1/(a_0-kv_0)$ elevada.

2. **Módulo 2 — Deterioro mecánico y mantenimiento:**
   - *Métodos:* Raíces (`Bisección`, `Newton-Raphson`, `Secante`) para $D(t)-D_{\text{umbral}}=0$ con $D(t)=D_0+\alpha t+\beta t^2$; sistemas lineales `4×4` SPD (`Jacobi`, `Gauss-Seidel`, `LU`, `Gradiente Conjugado`) sobre $Ax^*=b$ con $x^*=[1,1,1,1]$.
   - *NORMAL:* $D_0=0.10,\ \alpha=0.02,\ \beta=0.001,\ D_{\text{umbral}}=0.50$ ($t^*\approx 12.3607$ días) y matriz SPD estrictamente diagonal dominante.
   - *ESTRÉS:* Desgaste acelerado ($D_0=0.15,\ \alpha=0.03,\ \beta=0.0015$) y sistema SPD más exigente pero diagonal dominante.
   - *MAL CONDICIONADO:* $D'(t^*)$ pequeña ($D_0=0.499,\ \alpha=0.0001,\ \beta=10^{-6},\ D_{\text{umbral}}=0.50 \Rightarrow 1/|D'(t^*)|$ elevado) + matriz SPD sin dominancia diagonal ($\kappa_\infty(A)$ elevado), donde Jacobi diverge mientras LU y Gradiente Conjugado resuelven el sistema.

3. **Módulo 3 — Oscilaciones por viento:**
   - *Métodos:* EDO (`RK2`, `RK4`) sobre $x'=v,\ v'=(F(t)-cv-kx)/m$; integración (`Trapecio`, `Simpson 1/3`, `Romberg`) de $x(t)^2$ sobre trayectoria spline $C^2$.
   - *NORMAL:* Vibración libre subamortiguada ($F(t)=0,\ m=100,\ c=20,\ k=400$) con solución analítica cerrada.
   - *ESTRÉS:* Ráfaga resonante sostenida ($\omega_F=\omega_0=2\text{ rad/s},\ F_0=350\text{ N}$).
   - *MAL CONDICIONADO:* Sistema rígido (*stiff*, $k/m=2500$, paso $h=0.035\text{ s}$) donde `RK2` explícito exhibe inestabilidad numérica artificial mientras `RK4` se mantiene estable.

4. **Módulo 4 — Reconstrucción de señales de sensores:**
   - *Métodos:* Interpolación (`Lagrange`, `Newton` por diferencias divididas, `Splines Cúbicos Naturales`), evaluación de $\kappa_\infty(V)$ de Vandermonde y raíces de cruce de umbral sobre el spline.
   - *NORMAL:* Muestreo de $y(t)=\sin(t)$ en $[0,\pi]$ con 7 nodos y 20 puntos ocultos de validación.
   - *ESTRÉS:* $y_i=\sin(t_i)+\varepsilon_i$ con 9 nodos y ruido gaussiano reproducible $\mathcal{N}(0, 0.05^2)$ (semilla fija `12345`).
   - *MAL CONDICIONADO:* Fenómeno de Runge sobre $f(t)=1/(1+25t^2)$ en $[-1,1]$ con 13 nodos equiespaciados: los polinomios globales oscilan fuertemente en los extremos mientras los Splines Cúbicos conservan error bajo.

---

### 3. Visualización, Conclusiones y Persistencia SQLite

- **Dos gráficos por módulo (Chart.js):**
  1. *Solución / Escenario:* curvas de $x(t)$, $v(t)$, $a(t)$, $D(t)$ vs umbral, oscilación o reconstrucción superpuesta de *Señal Real*, *Splines Cúbicos*, *Lagrange* y *Newton*.
  2. *Error / Convergencia:* evolución del error absoluto en escala logarítmica y comparativa entre métodos.
- **Conclusiones diferenciadas:** cada simulación muestra por separado la *Conclusión Matemática y Numérica* y la *Conclusión sobre el Problema Aplicado*, además de la *Conclusión Integradora Global*.
- **Persistencia SQLite con Deno ([`main.ts`](main.ts) y [`db/schema.sql`](db/schema.sql)):**
  - Tablas relacionales con integridad referencial (`ON DELETE CASCADE`): `caso_estudio`, `escenario`, `simulacion`, `ejecucion_metodo`, `iteracion_resultado`, `resultado_resumen`.
  - Endpoints REST: `GET /api/simulaciones`, `POST /api/simulaciones`, `GET /api/simulaciones/:id`.
  - **Prueba de reproducibilidad ($\le 10^{-9}$):** el botón **«Recuperar y Verificar»** carga los parámetros, paso $h$, tolerancia y métodos guardados, relanza el cálculo desde cero y valida coincidencia en todos los métodos dentro de la tolerancia $10^{-9}$ (con respaldo automático en `localStorage` si se abre sin servidor).

---

## Ejemplos de Entrada (para Pruebas y Defensa)

| Módulo | Parámetros de ejemplo (Personalizado / Prueba rápida) | Resultado esperado |
|---|---|---|
| **M1 — Detención** | `x0 = 0`, `v0 = 5 m/s`, `tr = 1 s`, `a = 1 m/s²`, `d_disponible = 20 m` | `dr = 5 m`, `df = 12.5 m`, `d_total = 17.5 m`, `margen = +2.5 m` (seguro) |
| **M2 — Deterioro** | `D0 = 0.10`, `alpha = 0.02`, `beta = 0.001`, `D_umbral = 0.50` | `t* ≈ 12.36068 días`, `D'(t*) ≈ 0.04472` |
| **M3 — Oscilaciones** | `m = 100 kg`, `c = 20 N·s/m`, `k = 400 N/m`, `F0 = 0`, `x0 = 0.5 m`, `h = 0.05 s` | `ω0 = 2 rad/s`, `ζ = 0.05` (subamortiguado) |
| **M4 — Sensores** | `N = 13` nodos, escenario `MAL_CONDICIONADO`, `umbral = 0.5` | Error Lagrange/Newton `≈ 3.657` vs Splines `≈ 0.0024` |

---

## Ejecución del Proyecto con Deno 2

Requisitos: **[Deno 2.x](https://deno.com/)** instalado en el sistema.

Las tareas están definidas en [`deno.json`](deno.json):

### 1. Compilar el bundle del frontend (`dist/app.js`)
```bash
deno task build
```

### 2. Verificar tipos en backend, tests y frontend
```bash
deno task check
```

### 3. Iniciar el servidor web + SQLite
Modo desarrollo (recarga automática):
```bash
deno task dev
```

Modo estándar:
```bash
deno task start
```

Luego abrir en el navegador: **[http://localhost:3000](http://localhost:3000)**.

### 4. Ejecutar pruebas automatizadas
Verifica rutas HTTP, cobertura completa de los 12 escenarios (4 × 3) y persistencia SQLite con reproducibilidad `≤ 1e-9`:
```bash
deno task test
```

Salida esperada:
```text
running 6 tests from ./main_test.ts
GET / devuelve index.html ... ok
GET /dist/app.js devuelve el bundle JS ... ok
GET /api/simulaciones devuelve lista JSON ... ok
Ruta inexistente devuelve 404 ... ok
Cobertura 4x3: los 12 escenarios ejecutan y convergen según lo esperado ... ok
Persistencia SQLite: guardar, recuperar y verificar reproducibilidad <= 1e-9 ... ok

ok | 6 passed | 0 failed
```

---

## Estructura del Repositorio

```text
├── deno.json                  Tareas Deno (start, dev, build, check, test)
├── main.ts                    Servidor HTTP Deno + API REST SQLite (node:sqlite)
├── main_test.ts               Suite de pruebas (HTTP, 12 escenarios y SQLite ≤ 1e-9)
├── index.html                 Interfaz web integrada (Tailwind + Chart.js)
├── db/
│   └── schema.sql             Esquema relacional SQLite (6 tablas + índices + casos base)
├── dist/
│   └── app.js                 Bundle navegador generado desde ts/app.ts
├── docs/
│   ├── Desafio_Integrador_SIMTELE_RISK_Metodos_Numericos.md   Consigna oficial
│   └── simtele-risk-requisitos.md                             Resumen de requisitos
└── ts/
    ├── app.ts                 Punto de entrada del frontend
    ├── types.ts               Tipos e interfaces TypeScript compartidos
    ├── casos.ts               Orquestador de los 4 casos × 3 escenarios
    ├── persistencia.ts        Cliente API REST + fallback localStorage + verificador
    ├── principal.ts           Módulos analíticos S1, errores y sistemas lineales 4×4
    ├── ui-semana2.ts          Controlador UI, gráficos Chart.js, tablas e historial
    └── numerics/
        ├── errores.ts         Teoría de errores transversal y sensibilidad
        ├── lineales.ts        Jacobi, Gauss-Seidel, LU, Gradiente Conjugado SPD y κ∞
        ├── raices.ts          Bisección, Newton-Raphson y Secante
        ├── integracion.ts     Trapecio, Simpson 1/3 y Romberg
        ├── interpolacion.ts   Lagrange, Newton (dif. divididas) y Splines Cúbicos
        └── edo.ts             Runge-Kutta 2.º (Heun) y Runge-Kutta 4.º clásico
```
