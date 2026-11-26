// ts/principal.ts
var $ = (id) => document.getElementById(id);
var NOTA_CLS = "text-[13px] text-gris bg-[#f8f8f8] p-2.5 border-l-[3px] border-[#9aa8b5] my-2";
var HIST_ITEM_CLS = "border border-borde rounded-md p-2.5 my-2 bg-white";
var BTN_SEC_CLS = "bg-[#566574] hover:bg-azul text-white border-0 px-3 py-1.5 rounded-[5px] text-xs font-bold cursor-pointer mr-1.5 mt-1.5";
function numero(id) {
  const el = $(id);
  const v = Number(el?.value);
  return Number.isFinite(v) ? v : NaN;
}
function setVal(id, value) {
  const el = $(id);
  if (el) el.value = String(value);
}
function fmt(x, decimales = 8) {
  if (x === null || x === void 0) return "\u2014";
  if (Number.isNaN(x)) return "\u2014";
  if (!Number.isFinite(x)) return x > 0 ? "\u221E" : "\u2212\u221E";
  if (Math.abs(x) < 1e-15) x = 0;
  return Number(x).toFixed(decimales);
}
function fmtSig(x, digitos = 6) {
  if (x === null || x === void 0) return "\u2014";
  if (Number.isNaN(x)) return "\u2014";
  if (!Number.isFinite(x)) return x > 0 ? "\u221E" : "\u2212\u221E";
  if (Math.abs(x) < 1e-15) x = 0;
  return Number(x).toPrecision(digitos);
}
function fmtPct(x, digitos = 4) {
  if (Number.isNaN(x) || !Number.isFinite(x)) return "\u2014";
  return `${fmtSig(x * 100, digitos)} %`;
}
function esc(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c] || c);
}
function tablaHTML(headers, rows, clase = "") {
  return `<div class="overflow-x-auto my-3 ${clase}"><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function matrizAumentadaHTML(A, b) {
  if (!A || !A.length) return "";
  const headers = [
    "i",
    ...A[0].map((_, j) => `j${j + 1}`),
    "b"
  ];
  const rows = A.map((fila, i) => [
    i + 1,
    ...fila.map((v) => fmtSig(v, 6)),
    fmtSig(b[i], 8)
  ]);
  return tablaHTML(headers, rows);
}
function mostrarPanel(id) {
  const el = $(id);
  if (el) el.classList.remove("oculto");
}
function ocultarPanel(id) {
  const el = $(id);
  if (el) el.classList.add("oculto");
}
function validarNumero(valor, nombre, opciones = {}) {
  const { min = null, max = null, entero = false } = opciones;
  if (!Number.isFinite(valor)) return `${nombre} debe ser un n\xFAmero finito.`;
  if (entero && !Number.isInteger(valor)) return `${nombre} debe ser entero.`;
  if (min !== null && valor < min) return `${nombre} debe ser \u2265 ${min}.`;
  if (max !== null && valor > max) return `${nombre} debe ser \u2264 ${max}.`;
  return null;
}
function mensajeError(texto) {
  return `<p class="badge error">${esc(texto)}</p>`;
}
function leerLocal(clave) {
  try {
    return localStorage.getItem(clave);
  } catch {
    return null;
  }
}
function guardarLocal(clave, valor) {
  try {
    localStorage.setItem(clave, valor);
    return true;
  } catch {
    return false;
  }
}
function borrarLocal(clave) {
  try {
    localStorage.removeItem(clave);
  } catch {
  }
}
function ceros(n, m = n) {
  return Array.from({
    length: n
  }, () => Array(m).fill(0));
}
function identidad(n) {
  return Array.from({
    length: n
  }, (_, i) => Array.from({
    length: n
  }, (_2, j) => i === j ? 1 : 0));
}
function clonarMatriz(M) {
  return M.map((fila) => fila.slice());
}
function multiplicarMatrizVector(M, v) {
  return M.map((fila) => fila.reduce((s, aij, j) => s + aij * v[j], 0));
}
function multiplicarMatrices(A, B) {
  const n = A.length;
  const m = B[0].length;
  const p = B.length;
  const C = ceros(n, m);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let k = 0; k < p; k++) s += A[i][k] * B[k][j];
      C[i][j] = s;
    }
  }
  return C;
}
function transpuesta(M) {
  return M[0].map((_, j) => M.map((fila) => fila[j]));
}
function normaInf(v) {
  return Math.max(...v.map((x) => Math.abs(x)));
}
function normaInfMat(M) {
  return Math.max(...M.map((fila) => fila.reduce((s, x) => s + Math.abs(x), 0)));
}
function residual(A, b, x) {
  return b.map((bi, i) => bi - A[i].reduce((s, aij, j) => s + aij * x[j], 0));
}
function errorAbsMax(x, ref) {
  return Math.max(...x.map((v, i) => Math.abs(v - ref[i])));
}
function errorRelMax(x, ref) {
  return Math.max(...x.map((v, i) => Math.abs(v - ref[i]) / Math.max(Math.abs(ref[i]), 1e-300)));
}
function inversaMatriz(M) {
  const n = M.length;
  const aug = M.map((fila, i) => [
    ...fila,
    ...Array.from({
      length: n
    }, (_, j) => i === j ? 1 : 0)
  ]);
  for (let c = 0; c < n; c++) {
    let pivote = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(aug[r][c]) > Math.abs(aug[pivote][c])) pivote = r;
    }
    if (Math.abs(aug[pivote][c]) < 1e-14) return null;
    [aug[c], aug[pivote]] = [
      aug[pivote],
      aug[c]
    ];
    const div = aug[c][c];
    for (let j = 0; j < 2 * n; j++) aug[c][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = aug[r][c];
      if (Math.abs(factor) < 1e-300) continue;
      for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[c][j];
    }
  }
  return aug.map((fila) => fila.slice(n));
}
function condicionInf(M) {
  const inv = inversaMatriz(M);
  if (!inv) return Infinity;
  return normaInfMat(M) * normaInfMat(inv);
}
function autovaloresSimetrica(S) {
  const n = S.length;
  const A = clonarMatriz(S);
  for (let barrido = 0; barrido < 100; barrido++) {
    let fuera = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) fuera += A[i][j] * A[i][j];
    }
    if (fuera < 1e-26) break;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-18) continue;
        const theta = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
        const c = 1 / Math.sqrt(t * t + 1);
        const s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k][p];
          const akq = A[k][q];
          A[k][p] = c * akp - s * akq;
          A[k][q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p][k];
          const aqk = A[q][k];
          A[p][k] = c * apk - s * aqk;
          A[q][k] = s * apk + c * aqk;
        }
      }
    }
  }
  return A.map((fila, i) => fila[i]);
}
function condicion2(M) {
  const S = multiplicarMatrices(transpuesta(M), M);
  const autovalores = autovaloresSimetrica(S).sort((a, b) => a - b);
  const maximo = autovalores[autovalores.length - 1];
  const minimo = autovalores[0];
  if (!(minimo > 0) || !Number.isFinite(maximo)) return Infinity;
  return Math.sqrt(maximo / minimo);
}
function interpretarCondicion(kappa) {
  if (!Number.isFinite(kappa)) return "singular o no calculable";
  if (kappa < 100) return "bien condicionada";
  if (kappa < 1e6) return "moderadamente mal condicionada";
  return "severamente mal condicionada";
}
function esSimetrica(M, tol = 1e-12) {
  for (let i = 0; i < M.length; i++) {
    for (let j = i + 1; j < M.length; j++) {
      if (Math.abs(M[i][j] - M[j][i]) > tol) return false;
    }
  }
  return true;
}
function esDiagonalDominante(M) {
  return M.every((fila, i) => {
    const suma = fila.reduce((s, x, j) => j === i ? s : s + Math.abs(x), 0);
    return Math.abs(fila[i]) > suma;
  });
}
function esSPD(M, tol = 1e-12) {
  const n = M.length;
  const L = ceros(n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > tol)) return false;
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return true;
}
function jacobi(A, b, tol, maxIter) {
  const n = b.length;
  let x = Array(n).fill(0);
  const historial = [];
  let estado = "no convergi\xF3";
  let iteraciones = 0;
  for (let it = 1; it <= maxIter; it++) {
    iteraciones = it;
    const xn = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let suma = 0;
      for (let j = 0; j < n; j++) if (j !== i) suma += A[i][j] * x[j];
      xn[i] = (b[i] - suma) / A[i][i];
    }
    x = xn;
    const res = normaInf(residual(A, b, x));
    historial.push({
      iteracion: it,
      x: x.slice(),
      residual: res
    });
    if (!Number.isFinite(res) || res > 1e12) {
      estado = "divergi\xF3";
      break;
    }
    if (res < tol) {
      estado = "convergi\xF3";
      break;
    }
  }
  return {
    metodo: "Jacobi",
    x,
    iteraciones,
    residual: normaInf(residual(A, b, x)),
    historial,
    estado
  };
}
function gaussSeidel(A, b, tol, maxIter) {
  const n = b.length;
  const x = Array(n).fill(0);
  const historial = [];
  let estado = "no convergi\xF3";
  let iteraciones = 0;
  for (let it = 1; it <= maxIter; it++) {
    iteraciones = it;
    for (let i = 0; i < n; i++) {
      let suma = 0;
      for (let j = 0; j < n; j++) if (j !== i) suma += A[i][j] * x[j];
      x[i] = (b[i] - suma) / A[i][i];
    }
    const res = normaInf(residual(A, b, x));
    historial.push({
      iteracion: it,
      x: x.slice(),
      residual: res
    });
    if (!Number.isFinite(res) || res > 1e12) {
      estado = "divergi\xF3";
      break;
    }
    if (res < tol) {
      estado = "convergi\xF3";
      break;
    }
  }
  return {
    metodo: "Gauss-Seidel",
    x,
    iteraciones,
    residual: normaInf(residual(A, b, x)),
    historial,
    estado
  };
}
function gradienteConjugado(A, b, tol, maxIter) {
  const n = b.length;
  let x = Array(n).fill(0);
  let r = residual(A, b, x);
  let p = r.slice();
  let rr = r.reduce((s, v) => s + v * v, 0);
  const historial = [];
  let estado = "no convergi\xF3";
  let iteraciones = 0;
  for (let it = 1; it <= maxIter; it++) {
    iteraciones = it;
    const Ap = multiplicarMatrizVector(A, p);
    const den = p.reduce((s, v, i) => s + v * Ap[i], 0);
    if (!(den > 0)) {
      estado = "fall\xF3: matriz no SPD o direcci\xF3n nula";
      break;
    }
    const alfa = rr / den;
    x = x.map((v, i) => v + alfa * p[i]);
    r = r.map((v, i) => v - alfa * Ap[i]);
    const rrNuevo = r.reduce((s, v) => s + v * v, 0);
    const res = normaInf(r);
    historial.push({
      iteracion: it,
      x: x.slice(),
      residual: res
    });
    if (res < tol || rrNuevo === 0) {
      estado = "convergi\xF3";
      break;
    }
    const beta = rrNuevo / rr;
    p = r.map((v, i) => v + beta * p[i]);
    rr = rrNuevo;
  }
  return {
    metodo: "Gradiente conjugado",
    x,
    iteraciones,
    residual: normaInf(residual(A, b, x)),
    historial,
    estado
  };
}
function luSolve(A, b) {
  const n = A.length;
  const L = identidad(n);
  const U = clonarMatriz(A);
  let singular = false;
  for (let k = 0; k < n; k++) {
    if (Math.abs(U[k][k]) < 1e-14) {
      singular = true;
      break;
    }
    for (let i = k + 1; i < n; i++) {
      const factor = U[i][k] / U[k][k];
      L[i][k] = factor;
      for (let j = k; j < n; j++) U[i][j] -= factor * U[k][j];
    }
  }
  if (singular) return null;
  const y = Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
    y[i] = s;
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j];
    x[i] = s / U[i][i];
  }
  return {
    metodo: "LU",
    x,
    L,
    U,
    iteraciones: 1,
    estado: "directo",
    residual: normaInf(residual(A, b, x))
  };
}
function crearHilbert(n = 4) {
  return Array.from({
    length: n
  }, (_, i) => Array.from({
    length: n
  }, (_2, j) => 1 / (i + j + 1)));
}
function crearSistema(clave) {
  if (clave === "H") {
    const A2 = crearHilbert(4);
    const xRef2 = [
      1,
      1,
      1,
      1
    ];
    const b2 = multiplicarMatrizVector(A2, xRef2);
    return {
      clave,
      nombre: "H \u2014 Hilbert 4\xD74 SPD mal condicionada",
      A: A2,
      b: b2,
      xRef: xRef2,
      descripcion: "Matriz de Hilbert de orden 4. Es sim\xE9trica y definida positiva, pero su n\xFAmero de condici\xF3n crece muy r\xE1pido con el orden."
    };
  }
  const A = [
    [
      10,
      -1,
      2,
      0
    ],
    [
      -1,
      11,
      -1,
      3
    ],
    [
      2,
      -1,
      10,
      -1
    ],
    [
      0,
      3,
      -1,
      8
    ]
  ];
  const xRef = [
    1,
    2,
    3,
    4
  ];
  const b = multiplicarMatrizVector(A, xRef);
  return {
    clave: "A",
    nombre: "A \u2014 SPD bien condicionada",
    A,
    b,
    xRef,
    descripcion: "Matriz sim\xE9trica, definida positiva y estrictamente diagonal dominante. Soluci\xF3n de referencia x* = [1, 2, 3, 4]."
  };
}
function propiedadesSistema(sis) {
  return {
    simetrica: esSimetrica(sis.A),
    diagonalDominante: esDiagonalDominante(sis.A),
    spd: esSPD(sis.A),
    kappaInf: condicionInf(sis.A),
    kappa2: condicion2(sis.A)
  };
}
function renderSistemaActual() {
  const clave = $("matriz-sistema")?.value || "A";
  const sis = crearSistema(clave);
  const props = propiedadesSistema(sis);
  const filas = [
    [
      "Matriz",
      esc(sis.nombre)
    ],
    [
      "Tama\xF1o",
      `${sis.A.length} \xD7 ${sis.A.length}`
    ],
    [
      "Sim\xE9trica",
      props.simetrica ? "s\xED" : "no"
    ],
    [
      "Diagonal dominante",
      props.diagonalDominante ? "s\xED" : "no"
    ],
    [
      "Definida positiva",
      props.spd ? "s\xED" : "no"
    ],
    [
      "\u03BA\u221E(A)",
      fmtSig(props.kappaInf, 8)
    ],
    [
      "\u03BA\u2082(A)",
      fmtSig(props.kappa2, 8)
    ],
    [
      "Interpretaci\xF3n",
      interpretarCondicion(props.kappaInf)
    ],
    [
      "Soluci\xF3n de referencia",
      `x* = [${sis.xRef.join(" ; ")}]`
    ]
  ];
  const el = $("sistema-actual");
  if (el) {
    el.innerHTML = `<p>${esc(sis.descripcion)}</p>` + tablaHTML([
      "Propiedad",
      "Valor"
    ], filas) + `<p class="${NOTA_CLS}">Vector b = A\xB7x*: [${sis.b.map((v) => fmtSig(v, 8)).join(" ; ")}]</p>` + matrizAumentadaHTML(sis.A, sis.b);
  }
  return sis;
}
function filaResultadoSistema(res, sis) {
  const { x, iteraciones, residual: resInf, estado, metodo } = res;
  const eAbs = errorAbsMax(x, sis.xRef);
  const eRel = errorRelMax(x, sis.xRef);
  const clase = estado === "convergi\xF3" || estado === "directo" ? "badge ok" : "badge error";
  const vecX = `<span class="mono">[${x.map((v) => fmtSig(v, 4)).join(" ; ")}]</span>`;
  return [
    metodo,
    vecX,
    iteraciones,
    fmtSig(resInf, 4),
    fmtSig(eAbs, 4),
    fmtPct(eRel, 3),
    `<span class="${clase}">${esc(estado)}</span>`
  ];
}
function filasIteraciones(resultados, sis) {
  const filas = [];
  resultados.forEach((res) => {
    if (!res) return;
    if (!res.historial || res.historial.length === 0) {
      if (res.metodo === "LU") {
        filas.push([
          "LU (directo)",
          "\u2014",
          fmtSig(res.residual, 6),
          fmtSig(errorAbsMax(res.x, sis.xRef), 6),
          fmtSig(errorRelMax(res.x, sis.xRef), 6)
        ]);
      }
      return;
    }
    const h = res.historial;
    const indices = /* @__PURE__ */ new Set();
    h.slice(0, 5).forEach((_, i) => indices.add(i));
    const inicioUltimos = Math.max(0, h.length - 5);
    h.slice(inicioUltimos).forEach((_, i) => indices.add(inicioUltimos + i));
    const ordenados = [
      ...indices
    ].sort((a, b) => a - b);
    let anterior = -1;
    ordenados.forEach((idx) => {
      if (idx - anterior > 1) {
        filas.push([
          res.metodo,
          "\u2026",
          "\u2026",
          "\u2026",
          "\u2026"
        ]);
      }
      const paso = h[idx];
      filas.push([
        res.metodo,
        paso.iteracion,
        fmtSig(paso.residual, 6),
        fmtSig(errorAbsMax(paso.x, sis.xRef), 6),
        fmtSig(errorRelMax(paso.x, sis.xRef), 6)
      ]);
      anterior = idx;
    });
  });
  return filas;
}
function renderLU(res) {
  const el = $("factores-lu");
  if (!el) return;
  if (!res || !res.L || !res.U) {
    el.innerHTML = mensajeError("La factorizaci\xF3n LU no pudo completarse: apareci\xF3 un pivote nulo. Se requerir\xEDa pivoteo.");
    return;
  }
  el.innerHTML = `<p><strong>L</strong> (triangular inferior con diagonal unitaria)</p>` + tablaHTML([
    "i",
    "j1",
    "j2",
    "j3",
    "j4"
  ], res.L.map((fila, i) => [
    i + 1,
    ...fila.map((v) => fmtSig(v, 8))
  ])) + `<p><strong>U</strong> (triangular superior)</p>` + tablaHTML([
    "i",
    "j1",
    "j2",
    "j3",
    "j4"
  ], res.U.map((fila, i) => [
    i + 1,
    ...fila.map((v) => fmtSig(v, 8))
  ])) + `<p class="${NOTA_CLS}">Se usa LU sin pivoteo. En estas matrices los pivotes son no nulos; para una matriz general habr\xEDa que a\xF1adir pivoteo parcial.</p>`;
}
function renderDiagnostico(sis, props) {
  const notas = [];
  if (sis.clave === "A") {
    notas.push("Jacobi y Gauss-Seidel convergen por la dominancia diagonal estricta. El gradiente conjugado es aplicable porque la matriz es SPD.");
  } else {
    notas.push("La matriz de Hilbert es SPD pero no es diagonalmente dominante. Jacobi puede divergir, Gauss-Seidel converge muy lentamente y el gradiente conjugado puede perder precisi\xF3n por el mal condicionamiento.");
  }
  const el = $("diagnostico-sistemas");
  if (el) {
    el.innerHTML = tablaHTML([
      "Indicador",
      "Valor"
    ], [
      [
        "\u03BA\u221E(A) = ||A||\u221E\xB7||A\u207B\xB9||\u221E",
        fmtSig(props.kappaInf, 8)
      ],
      [
        "\u03BA\u2082(A) = \u03C3_max/\u03C3_min",
        fmtSig(props.kappa2, 8)
      ],
      [
        "Interpretaci\xF3n",
        interpretarCondicion(props.kappaInf)
      ],
      [
        "Sim\xE9trica",
        props.simetrica ? "s\xED" : "no"
      ],
      [
        "Diagonal dominante",
        props.diagonalDominante ? "s\xED" : "no"
      ],
      [
        "Definida positiva",
        props.spd ? "s\xED" : "no"
      ]
    ]) + `<p class="${NOTA_CLS}">${esc(notas.join(" "))}</p>`;
  }
}
var ultimaEjecucionSistemas = null;
var ultimaPerturbacionSistemas = null;
function resolverSistemas() {
  const sis = renderSistemaActual();
  const tol = numero("tolerancia");
  const maxIter = numero("max-iter");
  const errorTol = validarNumero(tol, "La tolerancia", {
    min: 1e-12
  });
  const errorIter = validarNumero(maxIter, "El m\xE1ximo de iteraciones", {
    min: 1,
    entero: true
  });
  const tablaSis = $("tabla-sistemas");
  if (errorTol || errorIter) {
    if (tablaSis) {
      tablaSis.innerHTML = `<tr><td colspan="11">${mensajeError(errorTol || errorIter || "")}</td></tr>`;
    }
    return;
  }
  const resultados = [
    jacobi(sis.A, sis.b, tol, maxIter),
    gaussSeidel(sis.A, sis.b, tol, maxIter),
    luSolve(sis.A, sis.b),
    gradienteConjugado(sis.A, sis.b, tol, maxIter)
  ];
  const filas = resultados.map((res) => {
    if (!res) {
      return [
        "LU",
        "\u2014",
        "\u2014",
        "\u2014",
        "\u2014",
        "\u2014",
        '<span class="badge error">pivote nulo</span>'
      ];
    }
    return filaResultadoSistema(res, sis);
  });
  const filaReferencia = [
    "Referencia x*",
    `<span class="mono">[${sis.xRef.map((v) => fmtSig(v, 4)).join(" ; ")}]</span>`,
    "\u2014",
    "0",
    "0",
    "0\xA0%",
    '<span class="badge ok">referencia</span>'
  ];
  if (tablaSis) {
    tablaSis.innerHTML = [
      filaReferencia,
      ...filas
    ].map((fila) => `<tr>${fila.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
  }
  const tablaIter = $("tabla-iteraciones-sistemas");
  if (tablaIter) {
    tablaIter.innerHTML = filasIteraciones(resultados, sis).map((fila) => `<tr>${fila.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="5">No hay iteraciones registradas.</td></tr>`;
  }
  renderLU(resultados[2]);
  const props = propiedadesSistema(sis);
  renderDiagnostico(sis, props);
  ultimaEjecucionSistemas = {
    fecha: (/* @__PURE__ */ new Date()).toLocaleString("es-BO"),
    matriz: sis.clave,
    nombre: sis.nombre,
    tolerancia: tol,
    maxIter,
    kappaInf: props.kappaInf,
    kappa2: props.kappa2,
    metodos: resultados.filter((r) => r !== null).map((res) => ({
      metodo: res.metodo,
      x: res.x,
      iteraciones: res.iteraciones,
      residual: res.residual,
      errorAbs: errorAbsMax(res.x, sis.xRef),
      errorRel: errorRelMax(res.x, sis.xRef),
      errorPct: 100 * errorRelMax(res.x, sis.xRef),
      estado: res.estado
    }))
  };
  ultimaPerturbacionSistemas = null;
  const resGuardado = $("resultado-guardado-sistemas");
  if (resGuardado) {
    resGuardado.textContent = "La ejecuci\xF3n est\xE1 lista. Puedes guardarla en el historial.";
  }
  const resPert = $("resultado-perturbacion");
  if (resPert) resPert.innerHTML = "";
}
function perturbarSistemas() {
  const sis = crearSistema($("matriz-sistema")?.value || "A");
  const resPert = $("resultado-perturbacion");
  if (!resPert) return;
  const base = luSolve(sis.A, sis.b);
  if (!base) {
    resPert.innerHTML = mensajeError("No se pudo resolver el sistema base con LU.");
    return;
  }
  const bPert = sis.b.map((v, i) => v * (1 + (i % 2 === 0 ? 0.01 : -0.01)));
  const pert = luSolve(sis.A, bPert);
  if (!pert) {
    resPert.innerHTML = mensajeError("No se pudo resolver el sistema perturbado con LU.");
    return;
  }
  const dx = normaInf(pert.x.map((v, i) => v - base.x[i]));
  const xNorma = Math.max(normaInf(base.x), 1e-300);
  const db = normaInf(bPert.map((v, i) => v - sis.b[i]));
  const bNorma = Math.max(normaInf(sis.b), 1e-300);
  const cambioRelX = dx / xNorma;
  const cambioRelB = db / bNorma;
  const amplificacion = cambioRelX / cambioRelB;
  const kappaInf = condicionInf(sis.A);
  ultimaPerturbacionSistemas = {
    matriz: sis.clave,
    bPert,
    xBase: base.x,
    xPert: pert.x,
    cambioRelB,
    cambioRelX,
    amplificacion,
    kappaInf
  };
  resPert.innerHTML = `<h4 class="font-bold text-azul mt-3 mb-2">Prueba de perturbaci\xF3n de b (\xB11 % alternado)</h4>` + tablaHTML([
    "Indicador",
    "Valor"
  ], [
    [
      "||\u03B4b||\u221E / ||b||\u221E",
      fmtSig(cambioRelB, 6)
    ],
    [
      "||\u03B4x||\u221E / ||x||\u221E",
      fmtSig(cambioRelX, 6)
    ],
    [
      "Amplificaci\xF3n observada (cambio rel. x / cambio rel. b)",
      fmtSig(amplificacion, 6)
    ],
    [
      "\u03BA\u221E(A) (cota de la amplificaci\xF3n)",
      fmtSig(kappaInf, 6)
    ],
    [
      "Cota de ||\u03B4x||/||x||: \u03BA\u221E\xB7(||\u03B4b||/||b||)",
      fmtSig(kappaInf * cambioRelB, 6)
    ],
    [
      "Error abs. m\xE1x. de x perturbada vs x*",
      fmtSig(errorAbsMax(pert.x, sis.xRef), 6)
    ],
    [
      "Error rel. m\xE1x. de x perturbada vs x*",
      fmtSig(errorRelMax(pert.x, sis.xRef), 6)
    ]
  ]) + `<p class="${NOTA_CLS}">La comparaci\xF3n entre la amplificaci\xF3n observada y \u03BA\u221E(A) muestra por qu\xE9 el n\xFAmero de condici\xF3n describe la sensibilidad del sistema. En la matriz A el efecto es peque\xF1o; en Hilbert es mucho mayor.</p>` + tablaHTML([
    "i",
    "b original",
    "b perturbada",
    "x original",
    "x perturbada"
  ], sis.b.map((v, i) => [
    i + 1,
    fmtSig(v, 8),
    fmtSig(bPert[i], 8),
    fmtSig(base.x[i], 8),
    fmtSig(pert.x[i], 8)
  ]));
}
var CLAVE_HISTORIAL_SISTEMAS = "simtele_historial_sistemas";
function leerHistorialSistemas() {
  try {
    const datos = JSON.parse(leerLocal(CLAVE_HISTORIAL_SISTEMAS) || "[]");
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}
function guardarHistorialSistemas() {
  const resEl = $("resultado-guardado-sistemas");
  if (!ultimaEjecucionSistemas) {
    if (resEl) {
      resEl.innerHTML = mensajeError("Primero ejecuta los m\xE9todos para poder guardar la ejecuci\xF3n.");
    }
    return;
  }
  const historial = leerHistorialSistemas();
  const registro = {
    ...ultimaEjecucionSistemas,
    perturbacion: ultimaPerturbacionSistemas
  };
  historial.unshift(registro);
  const guardado = guardarLocal(CLAVE_HISTORIAL_SISTEMAS, JSON.stringify(historial.slice(0, 10)));
  if (resEl) {
    resEl.innerHTML = guardado ? `<p class="badge ok">Ejecuci\xF3n guardada. Puedes recuperarla desde el historial inferior.</p>` : mensajeError("No se pudo guardar: el almacenamiento local no est\xE1 disponible.");
  }
  renderHistorialSistemas();
}
function renderHistorialSistemas() {
  const cont = $("historial-sistemas");
  if (!cont) return;
  const historial = leerHistorialSistemas();
  if (historial.length === 0) {
    cont.innerHTML = "Todav\xEDa no hay ejecuciones de sistemas lineales guardadas.";
    return;
  }
  cont.innerHTML = historial.map((h, i) => {
    const metodos = (h.metodos || []).map((m) => `${m.metodo}: ${m.iteraciones} it, error ${fmtSig(m.errorRel, 3)}`).join(" \xB7 ");
    return `<div class="${HIST_ITEM_CLS}">
        <div><strong>${esc(h.fecha)}</strong> \xB7 Matriz ${esc(h.matriz)} \xB7 tol ${fmtSig(h.tolerancia, 3)} \xB7 m\xE1x ${h.maxIter}</div>
        <div class="${NOTA_CLS}">${esc(metodos)} \xB7 \u03BA\u221E ${fmtSig(h.kappaInf, 6)} \xB7 \u03BA\u2082 ${fmtSig(h.kappa2, 6)}</div>
        <button class="${BTN_SEC_CLS}" data-cargar-sistema="${i}">Cargar y repetir</button>
        <button class="${BTN_SEC_CLS}" data-eliminar-sistema="${i}">Eliminar</button>
      </div>`;
  }).join("");
  cont.querySelectorAll("[data-cargar-sistema]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = leerHistorialSistemas()[Number(btn.dataset.cargarSistema)];
      if (!h) return;
      setVal("matriz-sistema", h.matriz);
      setVal("tolerancia", h.tolerancia);
      setVal("max-iter", h.maxIter);
      resolverSistemas();
      $("sistemas")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  });
  cont.querySelectorAll("[data-eliminar-sistema]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.eliminarSistema);
      const arr = leerHistorialSistemas();
      arr.splice(idx, 1);
      guardarLocal(CLAVE_HISTORIAL_SISTEMAS, JSON.stringify(arr));
      renderHistorialSistemas();
    });
  });
}
function limpiarHistorialSistemas() {
  borrarLocal(CLAVE_HISTORIAL_SISTEMAS);
  renderHistorialSistemas();
  const resEl = $("resultado-guardado-sistemas");
  if (resEl) resEl.textContent = "Historial de sistemas lineales eliminado.";
}
var ESCENARIOS_DETENCION = {
  normal: {
    x0: 0,
    v0: 10,
    tr: 1,
    a: 1.5,
    disponible: 80
  },
  estres: {
    x0: 0,
    v0: 14,
    tr: 1.5,
    a: 1,
    disponible: 120
  }
};
var MAL_DETENCION = {
  a0: 1.5,
  k: 0.14,
  v0: 10.7,
  tr: 1,
  disponible: 500
};
function calcularDetencion({ x0, v0, tr, a, disponible }) {
  const errores = [
    validarNumero(x0, "x\u2080"),
    validarNumero(v0, "v\u2080", {
      min: 0
    }),
    validarNumero(tr, "t_r", {
      min: 0
    }),
    validarNumero(a, "a", {
      min: 1e-12
    }),
    validarNumero(disponible, "d_disponible", {
      min: 1e-12
    })
  ].filter(Boolean);
  if (errores.length) return {
    error: errores.join(" ")
  };
  const tf = v0 / a;
  const tTotal = tr + tf;
  const dr = v0 * tr;
  const df = v0 * v0 / (2 * a);
  const dTotal = dr + df;
  const xFinal = x0 + dTotal;
  const margen = disponible - dTotal;
  const derivadas = {
    d_v0: tr + v0 / a,
    d_a: -(v0 * v0) / (2 * a * a),
    d_tr: v0,
    t_v0: 1 / a,
    t_a: -(v0 / (a * a)),
    t_tr: 1
  };
  const elasticidad = (p, derivada) => dTotal !== 0 && p !== 0 ? p / dTotal * derivada : NaN;
  return {
    x0,
    v0,
    tr,
    a,
    disponible,
    tf,
    tTotal,
    dr,
    df,
    dTotal,
    xFinal,
    margen,
    seDetiene: margen >= 0,
    derivadas,
    elasticidades: {
      v0: elasticidad(v0, derivadas.d_v0),
      a: elasticidad(a, derivadas.d_a),
      tr: elasticidad(tr, derivadas.d_tr)
    }
  };
}
function calcularDetencionVariable({ a0, k, v0, tr, disponible }) {
  const errores = [
    validarNumero(a0, "a\u2080", {
      min: 1e-12
    }),
    validarNumero(k, "k", {
      min: 1e-12
    }),
    validarNumero(v0, "v\u2080", {
      min: 0
    }),
    validarNumero(tr, "t_r", {
      min: 0
    }),
    validarNumero(disponible, "d_disponible", {
      min: 1e-12
    })
  ].filter((x) => Boolean(x));
  const vc = a0 / k;
  if (!errores.length && !(v0 < vc)) {
    errores.push(`Para el modelo variable se requiere v\u2080 < a\u2080/k = ${fmtSig(vc, 8)} m/s; si v\u2080 se acerca o supera ese valor, la desaceleraci\xF3n neta no frena la cabina.`);
  }
  if (errores.length) return {
    error: errores.join(" ")
  };
  const gap = a0 - k * v0;
  const tf = v0 === 0 ? 0 : 1 / k * Math.log(vc / (vc - v0));
  const df = vc * tf - v0 / k;
  const dr = v0 * tr;
  const dTotal = dr + df;
  const tTotal = tr + tf;
  const margen = disponible - dTotal;
  const derivadas = {
    t_v0: gap > 0 ? 1 / gap : Infinity,
    d_v0: tr + (gap > 0 ? v0 / gap : Infinity),
    t_tr: 1,
    d_tr: v0
  };
  return {
    a0,
    k,
    v0,
    tr,
    disponible,
    vc,
    gap,
    tf,
    tTotal,
    dr,
    df,
    dTotal,
    xFinal: dTotal,
    margen,
    seDetiene: margen >= 0,
    derivadas,
    elasticidades: {
      v0: dTotal !== 0 ? v0 / dTotal * derivadas.d_v0 : NaN,
      tr: dTotal !== 0 ? tr / dTotal * derivadas.d_tr : NaN
    },
    condicionTiempo: gap > 0 ? 1 / gap : Infinity
  };
}
function cargarEscenarioDetencion() {
  const clave = $("escenario-detencion")?.value || "normal";
  if (clave === "personalizado") return;
  const p = ESCENARIOS_DETENCION[clave];
  if (!p) return;
  setVal("det-x0", p.x0);
  setVal("det-v0", p.v0);
  setVal("det-tr", p.tr);
  setVal("det-a", p.a);
  setVal("det-disponible", p.disponible);
}
function etiquetaDetencion(p) {
  for (const [clave, q] of Object.entries(ESCENARIOS_DETENCION)) {
    const iguales = Math.abs(p.x0 - q.x0) < 1e-12 && Math.abs(p.v0 - q.v0) < 1e-12 && Math.abs(p.tr - q.tr) < 1e-12 && Math.abs(p.a - q.a) < 1e-12 && Math.abs(p.disponible - q.disponible) < 1e-12;
    if (iguales) return clave.toUpperCase();
  }
  return "PERSONALIZADO";
}
function estadoDetencion(res) {
  return res.seDetiene ? `<span class="badge ok">Se detiene: margen ${fmt(res.margen, 4)} m</span>` : `<span class="badge error">No alcanza: d\xE9ficit ${fmt(-res.margen, 4)} m</span>`;
}
function tablaDetencion(res) {
  return tablaHTML([
    "Indicador",
    "Valor"
  ], [
    [
      "Tiempo de reacci\xF3n t_r",
      `${fmt(res.tr, 6)} s`
    ],
    [
      "Tiempo de frenado t_f = v\u2080/a",
      `${fmt(res.tf, 6)} s`
    ],
    [
      "Tiempo total",
      `${fmt(res.tTotal, 6)} s`
    ],
    [
      "Distancia de reacci\xF3n d_r = v\u2080t_r",
      `${fmt(res.dr, 6)} m`
    ],
    [
      "Distancia de frenado d_f = v\u2080\xB2/(2a)",
      `${fmt(res.df, 6)} m`
    ],
    [
      "Distancia total",
      `${fmt(res.dTotal, 6)} m`
    ],
    [
      "Posici\xF3n final x_final",
      `${fmt(res.xFinal, 6)} m`
    ],
    [
      "Distancia disponible",
      `${fmt(res.disponible, 6)} m`
    ],
    [
      "Margen",
      `${fmt(res.margen, 6)} m`
    ],
    [
      "Estado",
      estadoDetencion(res)
    ]
  ]);
}
function tablaSensibilidadDetencion(res) {
  const filas = [
    [
      "v\u2080",
      fmtSig(res.derivadas.d_v0, 8),
      fmtSig(res.elasticidades.v0, 6),
      `${fmtSig(res.dTotal * res.elasticidades.v0 * 0.01, 6)} m`
    ],
    [
      "a",
      fmtSig(res.derivadas.d_a, 8),
      fmtSig(res.elasticidades.a, 6),
      `${fmtSig(res.dTotal * res.elasticidades.a * 0.01, 6)} m`
    ],
    [
      "t_r",
      fmtSig(res.derivadas.d_tr, 8),
      fmtSig(res.elasticidades.tr, 6),
      `${fmtSig(res.dTotal * res.elasticidades.tr * 0.01, 6)} m`
    ]
  ];
  return tablaHTML([
    "Par\xE1metro",
    "\u2202d_total/\u2202p",
    "Elasticidad S_p",
    "Cambio de d_total ante +1 %"
  ], filas);
}
function interpretacionDetencion(res, etiqueta) {
  const partes = [];
  partes.push(`El tiempo total es ${fmt(res.tTotal, 4)} s y la distancia total es ${fmt(res.dTotal, 4)} m.`);
  if (res.seDetiene) {
    partes.push(`La cabina se detiene con un margen de ${fmt(res.margen, 4)} m antes del l\xEDmite disponible.`);
  } else {
    partes.push(`La cabina no alcanza a detenerse: el d\xE9ficit es ${fmt(-res.margen, 4)} m. En un caso real esto obligar\xEDa a reducir velocidad, aumentar la desaceleraci\xF3n o ampliar la distancia de protecci\xF3n.`);
  }
  if (etiqueta === "MAL") {
    partes.push("El subexperimento MAL usa desaceleraci\xF3n variable, no constante. Su objetivo es mostrar que una peque\xF1a variaci\xF3n de v\u2080 cerca de a\u2080/k produce un cambio grande en el tiempo de detenci\xF3n; no es un escenario de riesgo f\xEDsico adicional.");
  } else {
    const sV = res.elasticidades.v0;
    partes.push(`La elasticidad de la distancia respecto de v\u2080 es ${fmtSig(sV, 5)}: un aumento del 1 % en v\u2080 cambia la distancia total aproximadamente en ${fmtSig(sV, 5)} %. La distancia depende del cuadrado de la velocidad, por eso este efecto es el m\xE1s importante.`);
  }
  return partes.join(" ");
}
function renderResultadosDetencion(res, etiqueta) {
  const contRes = $("modulo-1-resultados-contenido");
  const contInt = $("modulo-1-interpretacion-contenido");
  if (contRes) {
    contRes.innerHTML = `<p><strong>${esc(etiqueta)}</strong></p>` + tablaDetencion(res) + (etiqueta === "MAL" ? "" : tablaSensibilidadDetencion(res));
  }
  if (contInt) {
    contInt.innerHTML = `<p>${esc(interpretacionDetencion(res, etiqueta))}</p>`;
  }
  mostrarPanel("modulo-1-resultados");
  mostrarPanel("modulo-1-interpretacion");
}
function calcularDetencionUI() {
  const datos = {
    x0: numero("det-x0"),
    v0: numero("det-v0"),
    tr: numero("det-tr"),
    a: numero("det-a"),
    disponible: numero("det-disponible")
  };
  const res = calcularDetencion(datos);
  const resEl = $("resultado-detencion");
  if ("error" in res && res.error) {
    if (resEl) resEl.innerHTML = mensajeError(res.error);
    return;
  }
  const ok = res;
  const etiqueta = etiquetaDetencion(datos);
  if (resEl) {
    resEl.innerHTML = `<p><strong>Escenario ${etiqueta}</strong></p>` + tablaDetencion(ok) + `<p class="${NOTA_CLS}">${esc(interpretacionDetencion(ok, etiqueta))}</p>`;
  }
  renderResultadosDetencion(ok, etiqueta);
}
function compararDetencionUI() {
  const normal = calcularDetencion(ESCENARIOS_DETENCION.normal);
  const estres = calcularDetencion(ESCENARIOS_DETENCION.estres);
  const mal = calcularDetencionVariable(MAL_DETENCION);
  const filas = [
    [
      "NORMAL",
      "a constante",
      `${fmt(normal.tf, 4)} s`,
      `${fmt(normal.tTotal, 4)} s`,
      `${fmt(normal.dTotal, 4)} m`,
      `${fmt(normal.disponible, 4)} m`,
      `${fmt(normal.margen, 4)} m`,
      estadoDetencion(normal)
    ],
    [
      "ESTR\xC9S",
      "a constante",
      `${fmt(estres.tf, 4)} s`,
      `${fmt(estres.tTotal, 4)} s`,
      `${fmt(estres.dTotal, 4)} m`,
      `${fmt(estres.disponible, 4)} m`,
      `${fmt(estres.margen, 4)} m`,
      estadoDetencion(estres)
    ],
    [
      "MAL",
      "a(v)=a\u2080\u2212kv",
      `${fmt(mal.tf, 4)} s`,
      `${fmt(mal.tTotal, 4)} s`,
      `${fmt(mal.dTotal, 4)} m`,
      `${fmt(mal.disponible, 4)} m`,
      `${fmt(mal.margen, 4)} m`,
      estadoDetencion(mal)
    ]
  ];
  const compEl = $("comparacion-detencion");
  if (compEl) {
    compEl.innerHTML = `<h3 class="text-[17px] font-bold text-azul mt-4 mb-2">Comparaci\xF3n de escenarios</h3>` + tablaHTML([
      "Escenario",
      "Modelo",
      "t_f",
      "t_total",
      "d_total",
      "Disponible",
      "Margen",
      "Estado"
    ], filas) + `<p class="${NOTA_CLS}">Los escenarios NORMAL y ESTR\xC9S usan frenado constante. MAL es un subexperimento de sensibilidad con desaceleraci\xF3n variable; no debe interpretarse como una condici\xF3n operativa real.</p>`;
  }
}
function restablecerEjemploDetencionUI() {
  setVal("escenario-detencion", "personalizado");
  setVal("det-x0", 0);
  setVal("det-v0", 5);
  setVal("det-tr", 1);
  setVal("det-a", 1);
  setVal("det-disponible", 20);
  calcularDetencionUI();
}
function analizarImpactoDetencionUI() {
  const baseParams = {
    x0: numero("det-x0"),
    v0: numero("det-v0"),
    tr: numero("det-tr"),
    a: numero("det-a"),
    disponible: numero("det-disponible")
  };
  const base = calcularDetencion(baseParams);
  const resEl = $("resultado-impacto-detencion");
  if (!resEl) return;
  if ("error" in base && base.error) {
    resEl.innerHTML = mensajeError(base.error);
    return;
  }
  const baseOk = base;
  const variantes = [
    {
      nombre: "Caso base",
      params: baseParams
    },
    {
      nombre: "+20 % en velocidad inicial (v\u2080)",
      params: {
        ...baseParams,
        v0: baseParams.v0 * 1.2
      }
    },
    {
      nombre: "Duplicar tiempo de reacci\xF3n (2\xD7 t_r)",
      params: {
        ...baseParams,
        tr: baseParams.tr * 2
      }
    },
    {
      nombre: "\u221230 % en desaceleraci\xF3n (a)",
      params: {
        ...baseParams,
        a: baseParams.a * 0.7
      }
    }
  ];
  let mayorVariacion = null;
  const filas = variantes.map((v, idx) => {
    const res = calcularDetencion(v.params);
    const delta = res.dTotal - baseOk.dTotal;
    const deltaPct = baseOk.dTotal > 0 ? delta / baseOk.dTotal * 100 : 0;
    if (idx > 0 && (!mayorVariacion || delta > mayorVariacion.delta)) {
      mayorVariacion = {
        nombre: v.nombre,
        delta,
        deltaPct
      };
    }
    return [
      v.nombre,
      `${fmt(res.dr, 2)} m`,
      `${fmt(res.df, 2)} m`,
      `${fmt(res.dTotal, 2)} m`,
      `${idx === 0 ? "\u2014" : "+" + fmt(delta, 2) + " m"}`,
      `${idx === 0 ? "\u2014" : "+" + fmt(deltaPct, 2) + " %"}`,
      `${fmt(res.margen, 2)} m`,
      estadoDetencion(res)
    ];
  });
  resEl.innerHTML = `<h3 class="text-[17px] font-bold text-azul mt-4 mb-2">An\xE1lisis integrador de impacto en la distancia total</h3>` + tablaHTML([
    "Variaci\xF3n",
    "d_r",
    "d_f",
    "d_total",
    "\u0394 d_total",
    "\u0394 %",
    "Margen",
    "Estado"
  ], filas) + (mayorVariacion ? `<p class="${NOTA_CLS}"><strong>Mayor impacto:</strong> ${esc(mayorVariacion.nombre)} incrementa la distancia total en <strong>+${fmt(mayorVariacion.delta, 2)} m (+${fmt(mayorVariacion.deltaPct, 2)} %)</strong>.</p>` : "");
}
function calcularMalUI() {
  const datos = {
    a0: numero("mal-a0"),
    k: numero("mal-k"),
    v0: numero("mal-v0"),
    tr: numero("mal-tr"),
    disponible: numero("mal-disponible")
  };
  const res = calcularDetencionVariable(datos);
  const resEl = $("resultado-mal-detencion");
  if ("error" in res && res.error) {
    if (resEl) resEl.innerHTML = mensajeError(res.error);
    return;
  }
  const ok = res;
  const comparacion = 1 / 1.5;
  if (resEl) {
    resEl.innerHTML = `<p><strong>Subexperimento MAL CONDICIONADO</strong></p>` + tablaHTML([
      "Indicador",
      "Valor"
    ], [
      [
        "Velocidad cr\xEDtica a\u2080/k",
        `${fmt(ok.vc, 8)} m/s`
      ],
      [
        "Margen din\xE1mico a\u2080 \u2212 kv\u2080",
        fmtSig(ok.gap, 8)
      ],
      [
        "Tiempo de frenado t_f",
        `${fmt(ok.tf, 8)} s`
      ],
      [
        "Tiempo total",
        `${fmt(ok.tTotal, 8)} s`
      ],
      [
        "Distancia de frenado d_f",
        `${fmt(ok.df, 8)} m`
      ],
      [
        "Distancia total",
        `${fmt(ok.dTotal, 8)} m`
      ],
      [
        "Margen disponible",
        `${fmt(ok.margen, 8)} m`
      ],
      [
        "\u2202t_f/\u2202v\u2080 = 1/(a\u2080\u2212kv\u2080)",
        fmtSig(ok.derivadas.t_v0, 8)
      ],
      [
        "\u2202d_total/\u2202v\u2080",
        fmtSig(ok.derivadas.d_v0, 8)
      ],
      [
        "Elasticidad de d_total respecto de v\u2080",
        fmtSig(ok.elasticidades.v0, 6)
      ],
      [
        "Condici\xF3n absoluta del tiempo 1/gap",
        fmtSig(ok.condicionTiempo, 6)
      ],
      [
        "Comparaci\xF3n con 1/a del modelo constante",
        `${fmtSig((ok.condicionTiempo || 0) / comparacion, 6)} \xD7`
      ]
    ]) + `<p class="${NOTA_CLS}">Como v\u2080 \u2192 a\u2080/k, el denominador a\u2080\u2212kv\u2080 \u2192 0 y la derivada \u2202t_f/\u2202v\u2080 crece sin l\xEDmite. Por eso el tiempo de detenci\xF3n se vuelve extremadamente sensible a v\u2080. La distancia disponible de ${fmt(ok.disponible, 0)} m se eligi\xF3 para que el ejemplo no termine en colisi\xF3n y se pueda comparar el margen.</p>`;
  }
  renderResultadosDetencion(ok, "MAL");
}
var ESCENARIOS_DETERIORO = {
  normal: {
    d0: 0.1,
    alpha: 0.02,
    beta: 1e-3,
    umbral: 0.5
  },
  estres: {
    d0: 0.15,
    alpha: 0.03,
    beta: 15e-4,
    umbral: 0.5
  },
  mal: {
    d0: 0.499,
    alpha: 1e-4,
    beta: 1e-6,
    umbral: 0.5
  }
};
function resolverCuadratica(d0, alpha, beta, umbral) {
  if (![
    d0,
    alpha,
    beta,
    umbral
  ].every(Number.isFinite)) {
    return {
      error: "Todos los par\xE1metros deben ser n\xFAmeros finitos."
    };
  }
  if (beta < 0) return {
    error: "\u03B2 debe ser \u2265 0."
  };
  if (alpha < 0) return {
    error: "\u03B1 debe ser \u2265 0."
  };
  if (umbral < 0) return {
    error: "El umbral debe ser \u2265 0."
  };
  if (d0 > umbral) {
    const derivada2 = alpha;
    return {
      t: 0,
      raiz1: 0,
      raiz2: null,
      discriminante: null,
      derivada: derivada2,
      condicion: derivada2 > 0 ? 1 / derivada2 : Infinity,
      residual: d0 - umbral,
      yaSuperado: true
    };
  }
  if (beta === 0) {
    if (alpha === 0) {
      if (d0 === umbral) {
        return {
          t: 0,
          raiz1: 0,
          raiz2: null,
          discriminante: null,
          derivada: 0,
          condicion: Infinity,
          residual: 0,
          yaSuperado: true
        };
      }
      return {
        error: "Con \u03B1=0 y \u03B2=0 el indicador no cambia; no hay un instante de cruce \xFAnico."
      };
    }
    const t2 = (umbral - d0) / alpha;
    return {
      t: t2,
      raiz1: t2,
      raiz2: null,
      discriminante: null,
      derivada: alpha,
      condicion: 1 / alpha,
      residual: 0,
      yaSuperado: false
    };
  }
  const discriminante = alpha * alpha - 4 * beta * (d0 - umbral);
  if (discriminante < -1e-15) {
    return {
      error: `El discriminante es negativo (${fmtSig(discriminante, 6)}); el modelo cuadr\xE1tico no cruza el umbral con esos par\xE1metros.`
    };
  }
  const raiz = Math.sqrt(Math.max(0, discriminante));
  const r1 = (-alpha - raiz) / (2 * beta);
  const r2 = (-alpha + raiz) / (2 * beta);
  const candidatas = [
    r1,
    r2
  ].filter((t2) => t2 >= -1e-12);
  if (candidatas.length === 0) {
    return {
      error: "No existe una ra\xEDz no negativa f\xEDsicamente admisible."
    };
  }
  const t = Math.max(0, Math.min(...candidatas));
  const derivada = alpha + 2 * beta * t;
  return {
    t,
    raiz1: r1,
    raiz2: r2,
    discriminante,
    derivada,
    condicion: Math.abs(derivada) > 0 ? 1 / Math.abs(derivada) : Infinity,
    residual: d0 + alpha * t + beta * t * t - umbral,
    yaSuperado: false
  };
}
function calcularRaizDeterioro(d0, alpha, beta, umbral) {
  const res = resolverCuadratica(d0, alpha, beta, umbral);
  return "error" in res ? null : res.t;
}
function pasoDiferencia(p) {
  if (p === 0) return 1e-6;
  return Math.max(Math.abs(p) * 1e-3, 1e-9);
}
function derivadaCentral(funcion, p, h) {
  const tp = funcion(p + h);
  const tm = funcion(p - h);
  if (tp !== null && tm !== null) return (tp - tm) / (2 * h);
  const t0 = funcion(p);
  if (t0 === null) return NaN;
  if (p - h < 0) {
    const tpH = funcion(p + h);
    if (tpH === null) return NaN;
    return (tpH - t0) / h;
  }
  const tmH = funcion(p - h);
  if (tmH === null) return NaN;
  return (t0 - tmH) / h;
}
function sensibilidadParametros(d0, alpha, beta, umbral) {
  const base = resolverCuadratica(d0, alpha, beta, umbral);
  if ("error" in base) return {
    error: base.error
  };
  const t = base.t;
  const derivada = base.derivada;
  const d = Math.abs(derivada) > 0 ? derivada : NaN;
  const hAlpha = pasoDiferencia(alpha);
  const hBeta = pasoDiferencia(beta);
  const hUmbral = pasoDiferencia(umbral);
  const numAlpha = derivadaCentral((p) => calcularRaizDeterioro(d0, p, beta, umbral), alpha, hAlpha);
  const numBeta = derivadaCentral((p) => calcularRaizDeterioro(d0, alpha, p, umbral), beta, hBeta);
  const numUmbral = derivadaCentral((p) => calcularRaizDeterioro(d0, alpha, beta, p), umbral, hUmbral);
  const anaAlpha = Number.isFinite(d) && d !== 0 ? -t / d : Infinity;
  const anaBeta = Number.isFinite(d) && d !== 0 ? -(t * t) / d : Infinity;
  const anaUmbral = Number.isFinite(d) && d !== 0 ? 1 / d : Infinity;
  return {
    base,
    t,
    derivada,
    condicion: base.condicion,
    numAlpha,
    numBeta,
    numUmbral,
    anaAlpha,
    anaBeta,
    anaUmbral,
    hAlpha,
    hBeta,
    hUmbral,
    S_alpha: alpha !== 0 && t !== 0 ? alpha / t * anaAlpha : NaN,
    S_beta: beta !== 0 && t !== 0 ? beta / t * anaBeta : NaN,
    S_umbral: umbral !== 0 && t !== 0 ? umbral / t * anaUmbral : NaN
  };
}
function calcularMantenimiento(d0, alpha, beta, umbral, tm, reduccion) {
  const base = resolverCuadratica(d0, alpha, beta, umbral);
  if ("error" in base) return {
    error: base.error
  };
  if (!Number.isFinite(tm) || tm < 0) return {
    error: "t_m debe ser \u2265 0."
  };
  if (!Number.isFinite(reduccion) || reduccion < 0) {
    return {
      error: "La reducci\xF3n r debe ser \u2265 0."
    };
  }
  const dAntes = d0 + alpha * tm + beta * tm * tm;
  const dDespues = dAntes - reduccion;
  const desde = resolverCuadratica(dDespues, alpha, beta, umbral);
  if ("error" in desde) return {
    error: desde.error
  };
  if (tm >= base.t) {
    return {
      base,
      tm,
      reduccion,
      dAntes,
      dDespues,
      s: 0,
      tTotal: base.t,
      retraso: 0,
      posterior: true,
      derivadaNueva: desde.derivada,
      condicionNueva: desde.condicion
    };
  }
  const s = dDespues >= umbral ? 0 : desde.t;
  const tTotal = tm + s;
  const retraso = tTotal - base.t;
  return {
    base,
    tm,
    reduccion,
    dAntes,
    dDespues,
    s,
    tTotal,
    retraso,
    posterior: false,
    derivadaNueva: desde.derivada,
    condicionNueva: desde.condicion
  };
}
function cargarEscenarioDeterioroUI() {
  const clave = $("escenario-deterioro")?.value || "normal";
  const p = ESCENARIOS_DETERIORO[clave];
  const estadoEl = $("estado-escenario-deterioro");
  if (!p) {
    if (estadoEl) estadoEl.textContent = "Par\xE1metros personalizados";
    return;
  }
  setVal("der-d0", p.d0);
  setVal("der-alpha", p.alpha);
  setVal("der-beta", p.beta);
  setVal("der-umbral", p.umbral);
  if (estadoEl) {
    estadoEl.textContent = `Par\xE1metros del escenario ${clave.toUpperCase()}`;
  }
}
function etiquetaDeterioro(d0, alpha, beta, umbral) {
  for (const [clave, p] of Object.entries(ESCENARIOS_DETERIORO)) {
    const iguales = Math.abs(p.d0 - d0) < 1e-12 && Math.abs(p.alpha - alpha) < 1e-15 && Math.abs(p.beta - beta) < 1e-15 && Math.abs(p.umbral - umbral) < 1e-12;
    if (iguales) return clave.toUpperCase();
  }
  return "PERSONALIZADO";
}
function leerParametrosDeterioro() {
  return {
    d0: numero("der-d0"),
    alpha: numero("der-alpha"),
    beta: numero("der-beta"),
    umbral: numero("der-umbral")
  };
}
function actualizarEtiquetaDeterioro() {
  const p = leerParametrosDeterioro();
  const etiqueta = etiquetaDeterioro(p.d0, p.alpha, p.beta, p.umbral);
  const el = $("estado-escenario-deterioro");
  if (el) {
    el.textContent = etiqueta === "PERSONALIZADO" ? "Par\xE1metros personalizados" : `Par\xE1metros del escenario ${etiqueta}`;
  }
}
var ultimoDeterioro = null;
function tablaResultadoDeterioro(res, etiqueta) {
  const filas = [
    [
      "Escenario",
      etiqueta
    ],
    [
      "D\u2080",
      fmtSig(res.d0, 8)
    ],
    [
      "\u03B1",
      fmtSig(res.alpha, 8)
    ],
    [
      "\u03B2",
      fmtSig(res.beta, 8)
    ],
    [
      "Umbral",
      fmtSig(res.umbral, 8)
    ],
    [
      "t*",
      `${fmt(res.t, 8)} d\xEDas`
    ],
    [
      "D(t*)",
      fmtSig(res.d0 + res.alpha * res.t + res.beta * res.t * res.t, 10)
    ],
    [
      "Residual D(t*) \u2212 umbral",
      fmtSig(res.residual, 6)
    ],
    [
      "D\u2032(t*) = \u03B1 + 2\u03B2t*",
      fmtSig(res.derivada, 8)
    ],
    [
      "1/|D\u2032(t*)| (condici\xF3n absoluta)",
      fmtSig(res.condicion, 8)
    ]
  ];
  if (res.yaSuperado) {
    filas.push([
      "Observaci\xF3n",
      "El umbral ya estaba superado en t=0."
    ]);
  }
  return tablaHTML([
    "Indicador",
    "Valor"
  ], filas);
}
function interpretacionDeterioro(res, etiqueta) {
  if (etiqueta === "MAL") {
    return `En el escenario MAL, t* = ${fmt(res.t, 6)} d\xEDas y D\u2032(t*) = ${fmtSig(res.derivada, 6)}. La derivada es peque\xF1a porque \u03B1 y \u03B2 son muy peque\xF1os, no porque D\u2080 est\xE9 cerca del umbral. La condici\xF3n absoluta 1/|D\u2032| = ${fmtSig(res.condicion, 6)} indica que un cambio absoluto de 0,001 en el umbral desplaza t* aproximadamente ${fmtSig(res.condicion * 1e-3, 4)} d\xEDas. Las elasticidades relativas pueden ser moderadas; por eso conviene distinguir entre sensibilidad absoluta y relativa.`;
  }
  return `La ra\xEDz positiva es t* = ${fmt(res.t, 6)} d\xEDas. La derivada D\u2032(t*) = ${fmtSig(res.derivada, 6)} mide cu\xE1nto cambia el indicador por d\xEDa en el cruce; su inverso, ${fmtSig(res.condicion, 6)}, es la condici\xF3n absoluta de la ra\xEDz. El residual confirma que la soluci\xF3n satisface la ecuaci\xF3n.`;
}
function renderResultadosDeterioro(res, etiqueta) {
  const contRes = $("modulo-2-resultados-contenido");
  const contInt = $("modulo-2-interpretacion-contenido");
  if (contRes) contRes.innerHTML = tablaResultadoDeterioro(res, etiqueta);
  if (contInt) {
    contInt.innerHTML = `<p>${esc(interpretacionDeterioro(res, etiqueta))}</p>`;
  }
  mostrarPanel("modulo-2-resultados");
  mostrarPanel("modulo-2-interpretacion");
}
function calcularDeterioroUI() {
  ultimoDeterioro = null;
  const p = leerParametrosDeterioro();
  const errores = [
    validarNumero(p.d0, "D\u2080", {
      min: 0
    }),
    validarNumero(p.alpha, "\u03B1", {
      min: 0
    }),
    validarNumero(p.beta, "\u03B2", {
      min: 0
    }),
    validarNumero(p.umbral, "El umbral", {
      min: 0
    })
  ].filter((x) => Boolean(x));
  const resEl = $("resultado-deterioro");
  if (errores.length) {
    if (resEl) resEl.innerHTML = mensajeError(errores.join(" "));
    return;
  }
  const res = resolverCuadratica(p.d0, p.alpha, p.beta, p.umbral);
  if ("error" in res) {
    if (resEl) resEl.innerHTML = mensajeError(res.error);
    return;
  }
  const etiqueta = etiquetaDeterioro(p.d0, p.alpha, p.beta, p.umbral);
  const completo = {
    ...p,
    ...res,
    etiqueta,
    fecha: (/* @__PURE__ */ new Date()).toLocaleString("es-BO")
  };
  if (resEl) {
    resEl.innerHTML = tablaResultadoDeterioro(completo, etiqueta) + `<p class="${NOTA_CLS}">${esc(interpretacionDeterioro(completo, etiqueta))}</p>`;
  }
  ultimoDeterioro = completo;
  renderResultadosDeterioro(completo, etiqueta);
  const sensEl = $("resultado-sensibilidad");
  const mantEl = $("resultado-mantenimiento");
  if (sensEl) {
    sensEl.textContent = "Presiona \xABAnalizar sensibilidad\xBB para estimar derivadas, elasticidades y condici\xF3n de la ra\xEDz.";
  }
  if (mantEl) {
    mantEl.textContent = "Introduce el instante y la reducci\xF3n para comparar con el caso sin mantenimiento.";
  }
}
function analizarSensibilidadUI() {
  const p = leerParametrosDeterioro();
  const res = sensibilidadParametros(p.d0, p.alpha, p.beta, p.umbral);
  const resEl = $("resultado-sensibilidad");
  if (!resEl) return;
  if ("error" in res) {
    resEl.innerHTML = mensajeError(res.error || "Error de c\xE1lculo.");
    return;
  }
  const ok = res;
  const filas = [
    [
      "\u03B1",
      fmtSig(ok.numAlpha, 8),
      fmtSig(ok.anaAlpha, 8),
      fmtSig(ok.S_alpha, 6),
      `\u03B5 = ${fmtSig(ok.hAlpha, 4)} (${fmtSig(ok.hAlpha / (p.alpha || 1) * 100, 4)} %)`
    ],
    [
      "\u03B2",
      fmtSig(ok.numBeta, 8),
      fmtSig(ok.anaBeta, 8),
      fmtSig(ok.S_beta, 6),
      `\u03B5 = ${fmtSig(ok.hBeta, 4)} (${fmtSig(ok.hBeta / (p.beta || 1) * 100, 4)} %)`
    ],
    [
      "Umbral",
      fmtSig(ok.numUmbral, 8),
      fmtSig(ok.anaUmbral, 8),
      fmtSig(ok.S_umbral, 6),
      `\u03B5 = ${fmtSig(ok.hUmbral, 4)}`
    ]
  ];
  let nota = `La ra\xEDz es t* = ${fmt(ok.t, 8)} d\xEDas y D\u2032(t*) = ${fmtSig(ok.derivada, 8)}. La condici\xF3n absoluta es 1/|D\u2032| = ${fmtSig(ok.condicion, 8)}.`;
  if (ok.condicion > 100) {
    nota += ` Un cambio de 0,001 en el umbral produce un cambio aproximado de ${fmtSig(ok.condicion * 1e-3, 6)} d\xEDas en t*. Esta es la amplificaci\xF3n que justifica la etiqueta MAL CONDICIONADO.`;
  }
  resEl.innerHTML = `<h4 class="font-bold text-azul mt-0 mb-2">Sensibilidad de t*</h4>` + tablaHTML([
    "Par\xE1metro p",
    "\u2202t*/\u2202p num\xE9rica",
    "\u2202t*/\u2202p anal\xEDtica",
    "Elasticidad S_p",
    "Paso usado"
  ], filas) + `<p class="${NOTA_CLS}">${esc(nota)}</p>`;
}
function compararDeterioroUI() {
  const filas = Object.entries(ESCENARIOS_DETERIORO).map(([clave, p]) => {
    const r = resolverCuadratica(p.d0, p.alpha, p.beta, p.umbral);
    const s = sensibilidadParametros(p.d0, p.alpha, p.beta, p.umbral);
    const rErr = "error" in r;
    const sErr = "error" in s;
    return [
      clave.toUpperCase(),
      fmtSig(p.d0, 4),
      fmtSig(p.alpha, 4),
      fmtSig(p.beta, 4),
      fmtSig(p.umbral, 4),
      rErr ? "\u2014" : fmt(r.t, 6),
      rErr ? "\u2014" : fmtSig(r.derivada, 6),
      rErr ? "\u2014" : fmtSig(r.condicion, 6),
      sErr ? "\u2014" : fmtSig(s.S_alpha, 5),
      sErr ? "\u2014" : fmtSig(s.S_beta, 5),
      rErr ? "\u2014" : fmtSig(r.residual, 4)
    ];
  });
  const el = $("comparacion-deterioro");
  if (el) {
    el.innerHTML = `<h3 class="text-[17px] font-bold text-azul mt-4 mb-2">Comparaci\xF3n de los tres escenarios</h3>` + tablaHTML([
      "Escenario",
      "D\u2080",
      "\u03B1",
      "\u03B2",
      "Umbral",
      "t*",
      "D\u2032(t*)",
      "1/|D\u2032|",
      "S_\u03B1",
      "S_\u03B2",
      "Residual"
    ], filas) + `<p class="${NOTA_CLS}">El escenario MAL tiene una condici\xF3n absoluta mucho mayor, pero sus elasticidades relativas no son necesariamente grandes. Esto ocurre porque \u03B1 y \u03B2 son peque\xF1os: la funci\xF3n D(t) es muy plana cerca del cruce y peque\xF1as variaciones absolutas del umbral producen cambios grandes en t*.</p>`;
  }
}
function calcularMantenimientoUI() {
  const p = leerParametrosDeterioro();
  const tm = numero("der-tm");
  const reduccion = numero("der-reduccion");
  const res = calcularMantenimiento(p.d0, p.alpha, p.beta, p.umbral, tm, reduccion);
  const resEl = $("resultado-mantenimiento");
  if (!resEl) return;
  if ("error" in res) {
    resEl.innerHTML = mensajeError(res.error || "Error de c\xE1lculo.");
    return;
  }
  const ok = res;
  const estado = ok.posterior ? "El mantenimiento se realiza despu\xE9s del cruce del umbral; no evita la inspecci\xF3n, solo reduce el indicador posterior." : ok.retraso > 0 ? "El mantenimiento retrasa el cruce del umbral." : "El mantenimiento no retrasa el cruce en este caso.";
  resEl.innerHTML = `<h4 class="font-bold text-azul mt-0 mb-2">Comparaci\xF3n con y sin mantenimiento</h4>` + tablaHTML([
    "Indicador",
    "Valor"
  ], [
    [
      "t* sin mantenimiento",
      `${fmt(ok.base.t, 6)} d\xEDas`
    ],
    [
      "Instante de mantenimiento t_m",
      `${fmt(ok.tm, 6)} d\xEDas`
    ],
    [
      "D(t_m) antes del mantenimiento",
      fmtSig(ok.dAntes, 8)
    ],
    [
      "D(t_m) despu\xE9s de la reducci\xF3n r",
      fmtSig(ok.dDespues, 8)
    ],
    [
      "Tiempo adicional s desde t_m",
      `${fmt(ok.s, 6)} d\xEDas`
    ],
    [
      "t_total con mantenimiento",
      `${fmt(ok.tTotal, 6)} d\xEDas`
    ],
    [
      "Retraso del cruce t_total \u2212 t*",
      `${fmt(ok.retraso, 6)} d\xEDas`
    ],
    [
      "D\u2032 en el nuevo cruce",
      fmtSig(ok.derivadaNueva, 8)
    ],
    [
      "Condici\xF3n 1/|D\u2032| en el nuevo cruce",
      fmtSig(ok.condicionNueva, 8)
    ]
  ]) + `<p class="${NOTA_CLS}">${esc(estado)}</p>`;
}
var CLAVE_HISTORIAL_DETERIORO = "simtele_historial_deterioro";
function leerHistorialDeterioro() {
  try {
    const datos = JSON.parse(leerLocal(CLAVE_HISTORIAL_DETERIORO) || "[]");
    return Array.isArray(datos) ? datos : [];
  } catch {
    return [];
  }
}
function guardarHistorialDeterioroUI() {
  if (!ultimoDeterioro) {
    alert("Primero ejecuta un escenario de deterioro.");
    return;
  }
  const arr = leerHistorialDeterioro();
  arr.unshift({
    fecha: ultimoDeterioro.fecha || (/* @__PURE__ */ new Date()).toLocaleString("es-BO"),
    escenario: ultimoDeterioro.etiqueta || "PERSONALIZADO",
    d0: ultimoDeterioro.d0,
    alpha: ultimoDeterioro.alpha,
    beta: ultimoDeterioro.beta,
    umbral: ultimoDeterioro.umbral,
    raiz: ultimoDeterioro.t,
    derivada: ultimoDeterioro.derivada,
    condicion: ultimoDeterioro.condicion,
    residual: ultimoDeterioro.residual
  });
  guardarLocal(CLAVE_HISTORIAL_DETERIORO, JSON.stringify(arr.slice(0, 20)));
  renderHistorialDeterioro();
}
function renderHistorialDeterioro() {
  const cont = $("historial");
  if (!cont) return;
  const arr = leerHistorialDeterioro();
  if (arr.length === 0) {
    cont.innerHTML = "Todav\xEDa no hay registros de deterioro guardados.";
    return;
  }
  cont.innerHTML = arr.map((h, i) => `<div class="${HIST_ITEM_CLS}">
        <div><strong>${esc(h.fecha)}</strong> \xB7 ${esc(h.escenario)} \xB7 t* = ${fmt(h.raiz, 6)} d\xEDas</div>
        <div class="${NOTA_CLS}">D\u2080=${fmtSig(h.d0, 4)} \xB7 \u03B1=${fmtSig(h.alpha, 4)} \xB7 \u03B2=${fmtSig(h.beta, 4)} \xB7 umbral=${fmtSig(h.umbral, 4)} \xB7 1/|D\u2032|=${fmtSig(h.condicion, 4)}</div>
        <button class="${BTN_SEC_CLS}" data-cargar-deterioro="${i}">Cargar</button>
        <button class="${BTN_SEC_CLS}" data-eliminar-deterioro="${i}">Eliminar</button>
      </div>`).join("");
  cont.querySelectorAll("[data-cargar-deterioro]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const h = leerHistorialDeterioro()[Number(btn.dataset.cargarDeterioro)];
      if (!h) return;
      setVal("der-d0", h.d0);
      setVal("der-alpha", h.alpha);
      setVal("der-beta", h.beta);
      setVal("der-umbral", h.umbral);
      setVal("escenario-deterioro", "personalizado");
      const estEl = $("estado-escenario-deterioro");
      if (estEl) estEl.textContent = "Par\xE1metros recuperados del historial";
      calcularDeterioroUI();
      $("modulo-deterioro")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    });
  });
  cont.querySelectorAll("[data-eliminar-deterioro]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.eliminarDeterioro);
      const lista = leerHistorialDeterioro();
      lista.splice(idx, 1);
      guardarLocal(CLAVE_HISTORIAL_DETERIORO, JSON.stringify(lista));
      renderHistorialDeterioro();
    });
  });
}
function limpiarHistorialDeterioro() {
  borrarLocal(CLAVE_HISTORIAL_DETERIORO);
  renderHistorialDeterioro();
}
var ESCENARIOS_OSCILACIONES = {
  normal: {
    m: 1e3,
    c: 500,
    k: 2e4,
    f0: 1e3,
    w: 2,
    x0: 0.05,
    v0: 0
  },
  estres: {
    m: 1200,
    c: 300,
    k: 15e3,
    f0: 1800,
    w: 3.2,
    x0: 0.12,
    v0: 0.05
  },
  mal: {
    m: 1e3,
    c: 150,
    k: 2e4,
    f0: 1e3,
    w: 4.4,
    x0: 0.05,
    v0: 0
  }
};
function amplitudForzada(p, w = p.w) {
  const den = Math.sqrt(Math.pow(p.k - p.m * w * w, 2) + Math.pow(p.c * w, 2));
  return den > 0 ? p.f0 / den : Infinity;
}
function analizarOscilaciones(p) {
  const errores = [
    validarNumero(p.m, "La masa m", {
      min: 1e-12
    }),
    validarNumero(p.c, "El amortiguamiento c", {
      min: 0
    }),
    validarNumero(p.k, "La rigidez k", {
      min: 1e-12
    }),
    validarNumero(p.f0, "La fuerza F\u2080", {
      min: 0
    }),
    validarNumero(p.w, "La frecuencia \u03C9", {
      min: 0
    }),
    validarNumero(p.x0, "La posici\xF3n inicial x\u2080"),
    validarNumero(p.v0, "La velocidad inicial v\u2080")
  ].filter(Boolean);
  if (errores.length) return {
    error: errores.join(" ")
  };
  const omega0 = Math.sqrt(p.k / p.m);
  const zeta = p.c / (2 * Math.sqrt(p.k * p.m));
  let regimen;
  let omegaD = NaN;
  let C1;
  let C2;
  let xLibre;
  let vLibre;
  if (zeta < 1) {
    regimen = "subamortiguado";
    omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    C1 = p.x0;
    C2 = (p.v0 + zeta * omega0 * p.x0) / omegaD;
    xLibre = (t) => Math.exp(-zeta * omega0 * t) * (C1 * Math.cos(omegaD * t) + C2 * Math.sin(omegaD * t));
    vLibre = (t) => Math.exp(-zeta * omega0 * t) * ((-zeta * omega0 * C1 + omegaD * C2) * Math.cos(omegaD * t) + (-zeta * omega0 * C2 - omegaD * C1) * Math.sin(omegaD * t));
  } else if (Math.abs(zeta - 1) < 1e-12) {
    regimen = "cr\xEDtico";
    omegaD = 0;
    C1 = p.x0;
    C2 = p.v0 + omega0 * p.x0;
    xLibre = (t) => Math.exp(-omega0 * t) * (C1 + C2 * t);
    vLibre = (t) => Math.exp(-omega0 * t) * (C2 - omega0 * (C1 + C2 * t));
  } else {
    regimen = "sobreamortiguado";
    const raiz = omega0 * Math.sqrt(zeta * zeta - 1);
    const r1 = -zeta * omega0 + raiz;
    const r2 = -zeta * omega0 - raiz;
    C1 = (p.v0 - r2 * p.x0) / (r1 - r2);
    C2 = p.x0 - C1;
    xLibre = (t) => C1 * Math.exp(r1 * t) + C2 * Math.exp(r2 * t);
    vLibre = (t) => C1 * r1 * Math.exp(r1 * t) + C2 * r2 * Math.exp(r2 * t);
  }
  const X = amplitudForzada(p);
  const fase = Math.atan2(p.c * p.w, p.k - p.m * p.w * p.w);
  const razon = p.w / omega0;
  const envolvente = Number.isFinite(C1) && Number.isFinite(C2) ? Math.sqrt(C1 * C1 + C2 * C2) : NaN;
  const hW = Math.max(Math.abs(p.w) * 1e-4, 1e-8);
  const hC = Math.max(Math.abs(p.c) * 1e-4, 1e-8);
  const dXdw = (amplitudForzada(p, p.w + hW) - amplitudForzada(p, p.w - hW)) / (2 * hW);
  const dXdc = (amplitudForzada({
    ...p,
    c: p.c + hC
  }) - amplitudForzada({
    ...p,
    c: Math.max(0, p.c - hC)
  })) / (p.c - hC >= 0 ? 2 * hC : hC);
  return {
    ...p,
    omega0,
    zeta,
    regimen,
    omegaD,
    C1,
    C2,
    envolvente,
    X,
    fase,
    razon,
    dXdw,
    dXdc,
    S_w: X !== 0 ? p.w / X * dXdw : NaN,
    S_c: X !== 0 && p.c !== 0 ? p.c / X * dXdc : NaN,
    xLibre,
    vLibre
  };
}
function cargarEscenarioOscilacionesUI() {
  const clave = $("escenario-oscilaciones")?.value || "normal";
  const p = ESCENARIOS_OSCILACIONES[clave];
  if (!p) return;
  setVal("osc-m", p.m);
  setVal("osc-c", p.c);
  setVal("osc-k", p.k);
  setVal("osc-f0", p.f0);
  setVal("osc-w", p.w);
  setVal("osc-x0", p.x0);
  setVal("osc-v0", p.v0);
}
function renderTablaEscenariosOscilaciones() {
  const filas = Object.entries(ESCENARIOS_OSCILACIONES).map(([clave, p]) => {
    const r = analizarOscilaciones(p);
    const err = "error" in r;
    return [
      clave.toUpperCase(),
      fmtSig(p.m, 5),
      fmtSig(p.c, 5),
      fmtSig(p.k, 5),
      fmtSig(p.f0, 5),
      fmtSig(p.w, 5),
      err ? "\u2014" : fmtSig(r.omega0, 5),
      err ? "\u2014" : fmtSig(r.zeta, 5),
      err ? "\u2014" : r.regimen,
      err ? "\u2014" : fmtSig(r.X, 5),
      err ? "\u2014" : fmtSig(r.razon, 5),
      err ? "\u2014" : fmtSig(Math.abs(r.dXdw), 5)
    ];
  });
  const el = $("tabla-escenarios-oscilaciones");
  if (el) {
    el.innerHTML = tablaHTML([
      "Escenario",
      "m (kg)",
      "c (N\xB7s/m)",
      "k (N/m)",
      "F\u2080 (N)",
      "\u03C9 (rad/s)",
      "\u03C9\u2080",
      "\u03B6",
      "R\xE9gimen",
      "X forzada (m)",
      "\u03C9/\u03C9\u2080",
      "|dX/d\u03C9|"
    ], filas) + `<p class="${NOTA_CLS}">El escenario MAL combina amortiguamiento bajo con una frecuencia de excitaci\xF3n cercana a \u03C9\u2080 para estudiar la cercan\xEDa a resonancia. La simulaci\xF3n temporal forzada con RK2/RK4 se implementa en S2; aqu\xED se reporta la referencia anal\xEDtica de r\xE9gimen permanente y la sensibilidad de la amplitud.</p>`;
  }
}
function interpretacionOscilaciones(r, etiqueta) {
  const base = `La frecuencia natural es \u03C9\u2080 = ${fmtSig(r.omega0, 6)} rad/s y la raz\xF3n de amortiguamiento \u03B6 = ${fmtSig(r.zeta, 6)}, por lo que el r\xE9gimen es ${r.regimen}. La amplitud forzada de r\xE9gimen permanente es X = ${fmtSig(r.X, 6)} m, con \u03C9/\u03C9\u2080 = ${fmtSig(r.razon, 6)}.`;
  if (etiqueta === "MAL") {
    return `${base} Al estar en \u03C9 \u2248 \u03C9\u2080, la amplitud es mucho mayor que en NORMAL y la sensibilidad |dX/d\u03C9| = ${fmtSig(Math.abs(r.dXdw), 6)} tambi\xE9n aumenta. Esto ilustra un problema mal condicionado en la pr\xE1ctica: peque\xF1as variaciones de la frecuencia de excitaci\xF3n producen cambios grandes en la respuesta. No implica que la estructura real falle; es un modelo acad\xE9mico.`;
  }
  return `${base} La sensibilidad |dX/d\u03C9| = ${fmtSig(Math.abs(r.dXdw), 6)} m/(rad/s) permite comparar escenarios. Cuanto m\xE1s cerca de la resonancia, mayor es la respuesta y m\xE1s sensible resulta a la frecuencia de excitaci\xF3n.`;
}
function calcularOscilacionesUI() {
  const clave = $("escenario-oscilaciones")?.value || "normal";
  const p = ESCENARIOS_OSCILACIONES[clave];
  if (!p) return;
  cargarEscenarioOscilacionesUI();
  const r = analizarOscilaciones(p);
  const contRes = $("modulo-3-resultados-contenido");
  if ("error" in r && r.error) {
    if (contRes) contRes.innerHTML = mensajeError(r.error);
    mostrarPanel("modulo-3-resultados");
    return;
  }
  const ok = r;
  const etiqueta = clave.toUpperCase();
  const tiempos = [
    0,
    1,
    2,
    5
  ];
  const filasTiempo = tiempos.map((t) => [
    fmt(t, 2),
    fmtSig(ok.xLibre(t), 8),
    fmtSig(ok.vLibre(t), 8)
  ]);
  if (contRes) {
    contRes.innerHTML = `<p><strong>Escenario ${etiqueta}</strong></p>` + tablaHTML([
      "Indicador",
      "Valor"
    ], [
      [
        "\u03C9\u2080 = \u221A(k/m)",
        `${fmtSig(ok.omega0, 8)} rad/s`
      ],
      [
        "\u03B6 = c/(2\u221A(km))",
        fmtSig(ok.zeta, 8)
      ],
      [
        "R\xE9gimen",
        ok.regimen
      ],
      [
        "\u03C9_d = \u03C9\u2080\u221A(1\u2212\u03B6\xB2)",
        Number.isFinite(ok.omegaD) ? `${fmtSig(ok.omegaD, 8)} rad/s` : "\u2014"
      ],
      [
        "C\u2081",
        fmtSig(ok.C1, 8)
      ],
      [
        "C\u2082",
        fmtSig(ok.C2, 8)
      ],
      [
        "Envolvente \u221A(C\u2081\xB2+C\u2082\xB2)",
        `${fmtSig(ok.envolvente, 8)} m`
      ],
      [
        "Amplitud forzada X",
        `${fmtSig(ok.X, 8)} m`
      ],
      [
        "Fase \u03C6",
        `${fmtSig(ok.fase, 8)} rad`
      ],
      [
        "Raz\xF3n \u03C9/\u03C9\u2080",
        fmtSig(ok.razon, 8)
      ],
      [
        "dX/d\u03C9",
        `${fmtSig(ok.dXdw, 8)} m/(rad/s)`
      ],
      [
        "Elasticidad S_\u03C9",
        fmtSig(ok.S_w, 6)
      ]
    ]) + `<h4 class="font-bold text-azul mt-3 mb-1">Vibraci\xF3n libre de referencia</h4>` + tablaHTML([
      "t (s)",
      "x_libre(t) (m)",
      "v_libre(t) (m/s)"
    ], filasTiempo) + `<p class="${NOTA_CLS}">${esc(interpretacionOscilaciones(ok, etiqueta))}</p>`;
  }
  const contInt = $("modulo-3-interpretacion-contenido");
  if (contInt) {
    contInt.innerHTML = `<p>${esc(interpretacionOscilaciones(ok, etiqueta))}</p><p class="${NOTA_CLS}">La referencia libre usa F(t)=0. La respuesta forzada de r\xE9gimen permanente se calcula con X = F\u2080/\u221A((k\u2212m\u03C9\xB2)\xB2+(c\u03C9)\xB2). La simulaci\xF3n num\xE9rica de la EDO completa corresponde a S2.</p>`;
  }
  mostrarPanel("modulo-3-resultados");
  mostrarPanel("modulo-3-interpretacion");
}
var ESCENARIOS_SENSORES = {
  normal: {
    nodos: [
      0,
      0.5,
      1,
      1.5,
      2
    ],
    sigma: 0,
    semilla: null,
    ocultos: [
      0.25,
      0.75,
      1.25,
      1.75
    ],
    umbral: 0.8,
    descripcion: "Nodos equiespaciados, sin ruido. Sirve como referencia de reconstrucci\xF3n."
  },
  estres: {
    nodos: [
      0,
      0.5,
      1,
      1.5,
      2
    ],
    sigma: 0.05,
    semilla: 12345,
    ocultos: [
      0.25,
      0.75,
      1.25,
      1.75
    ],
    umbral: 0.8,
    descripcion: "Nodos equiespaciados con ruido aditivo N(0, 0.05\xB2). El ruido se genera en S2 con semilla fija."
  },
  mal: {
    nodos: [
      0,
      0.01,
      0.02,
      0.03,
      2
    ],
    sigma: 0,
    semilla: null,
    ocultos: [
      5e-3,
      0.015,
      0.025,
      1
    ],
    umbral: 0.8,
    descripcion: "Nodos agrupados cerca de 0 y un nodo lejano en 2. La matriz de Vandermonde queda severamente mal condicionada."
  }
};
function matrizVandermonde(nodos) {
  return nodos.map((t) => nodos.map((_, j) => Math.pow(t, j)));
}
function crucesUmbral(umbral) {
  if (umbral < -1 || umbral > 1) return [];
  const u = Math.asin(umbral);
  const candidatos = [];
  for (let k = -2; k <= 2; k++) {
    candidatos.push(u + 2 * Math.PI * k);
    candidatos.push(Math.PI - u + 2 * Math.PI * k);
  }
  return [
    ...new Set(candidatos.map((t) => Number(t.toFixed(12))))
  ].filter((t) => t >= 0 && t <= 2).sort((a, b) => a - b);
}
function analizarSensores(p) {
  const V = matrizVandermonde(p.nodos);
  const kappaInf = condicionInf(V);
  const kappa2 = condicion2(V);
  const y = p.nodos.map((t) => Math.sin(t));
  const cruces = crucesUmbral(p.umbral);
  return {
    ...p,
    V,
    kappaInf,
    kappa2,
    y,
    cruces
  };
}
function cargarEscenarioSensoresUI() {
  const clave = $("escenario-sensores")?.value || "normal";
  const p = ESCENARIOS_SENSORES[clave];
  if (!p) return null;
  return {
    clave,
    ...p
  };
}
function renderTablaEscenariosSensores() {
  const filas = Object.entries(ESCENARIOS_SENSORES).map(([clave, p]) => {
    const r = analizarSensores(p);
    return [
      clave.toUpperCase(),
      `[${p.nodos.join(", ")}]`,
      p.sigma === 0 ? "0" : fmtSig(p.sigma, 4),
      p.semilla === null ? "\u2014" : p.semilla,
      `[${p.ocultos.join(", ")}]`,
      fmtSig(r.kappaInf, 6),
      fmtSig(r.kappa2, 6),
      interpretarCondicion(r.kappaInf)
    ];
  });
  const el = $("tabla-escenarios-sensores");
  if (el) {
    el.innerHTML = tablaHTML([
      "Escenario",
      "Nodos t_i",
      "\u03C3",
      "Semilla",
      "Puntos ocultos",
      "\u03BA\u221E(V)",
      "\u03BA\u2082(V)",
      "Interpretaci\xF3n"
    ], filas) + `<p class="${NOTA_CLS}">La interpolaci\xF3n de Lagrange, Newton y splines se implementa en S2. En S1 se define el muestreo, el ruido y el condicionamiento de la matriz de Vandermonde que determina la estabilidad del ajuste polinomial.</p>`;
  }
}
function renderSensoresUI(mostrar) {
  const escenario = cargarEscenarioSensoresUI();
  if (!escenario) return;
  renderTablaEscenariosSensores();
  const r = analizarSensores(escenario);
  const tabCont = $("tabla-sensores-contenedor");
  if (tabCont) {
    tabCont.innerHTML = tablaHTML([
      "i",
      "t_i (s)",
      "y_i = sen(t_i)",
      "Ruido declarado"
    ], r.nodos.map((t, i) => [
      i + 1,
      fmtSig(t, 6),
      fmtSig(r.y[i], 8),
      r.sigma === 0 ? "sin ruido" : `\u03B5_i ~ N(0, ${fmtSig(r.sigma, 4)}\xB2)`
    ])) + `<p class="${NOTA_CLS}">${esc(r.descripcion)}</p>`;
  }
  const filasCruces = r.cruces.map((t) => [
    fmt(t, 8),
    fmtSig(Math.sin(t), 8),
    "Bisecci\xF3n, Newton-Raphson o secante (S2)"
  ]);
  const condEl = $("condicion-sensores");
  if (condEl) {
    condEl.innerHTML = tablaHTML([
      "Indicador",
      "Valor"
    ], [
      [
        "\u03BA\u221E(V) = ||V||\u221E\xB7||V\u207B\xB9||\u221E",
        fmtSig(r.kappaInf, 8)
      ],
      [
        "\u03BA\u2082(V)",
        fmtSig(r.kappa2, 8)
      ],
      [
        "Interpretaci\xF3n",
        interpretarCondicion(r.kappaInf)
      ],
      [
        "Nodos",
        `[${r.nodos.join(", ")}]`
      ],
      [
        "Puntos ocultos",
        `[${r.ocultos.join(", ")}]`
      ]
    ]) + (filasCruces.length ? `<h4 class="font-bold text-azul mt-3 mb-1">Cruces de umbral y(t)=${fmtSig(r.umbral, 4)}</h4>` + tablaHTML([
      "t de cruce (s)",
      "y(t)",
      "M\xE9todo previsto"
    ], filasCruces) : `<p class="${NOTA_CLS}">La se\xF1al no cruza el umbral dentro de [0, 2].</p>`);
  }
  if (mostrar) {
    const etiqueta = escenario.clave.toUpperCase();
    const contRes = $("modulo-4-resultados-contenido");
    if (contRes) {
      contRes.innerHTML = `<p><strong>Escenario ${etiqueta}</strong></p>` + tablaHTML([
        "Indicador",
        "Valor"
      ], [
        [
          "Nodos",
          `[${r.nodos.join(", ")}]`
        ],
        [
          "\u03C3 del ruido",
          r.sigma === 0 ? "0" : fmtSig(r.sigma, 6)
        ],
        [
          "Semilla",
          r.semilla === null ? "\u2014" : r.semilla
        ],
        [
          "\u03BA\u221E(V)",
          fmtSig(r.kappaInf, 8)
        ],
        [
          "\u03BA\u2082(V)",
          fmtSig(r.kappa2, 8)
        ],
        [
          "Interpretaci\xF3n",
          interpretarCondicion(r.kappaInf)
        ],
        [
          "Puntos ocultos",
          `[${r.ocultos.join(", ")}]`
        ],
        [
          "Umbral",
          fmtSig(r.umbral, 4)
        ],
        [
          "Cruces en [0,2]",
          r.cruces.length ? r.cruces.map((t) => fmt(t, 6)).join(", ") : "ninguno"
        ]
      ]) + `<p class="${NOTA_CLS}">${esc(r.descripcion)}</p>`;
    }
    const interpretacion = r.kappaInf > 1e6 ? `La matriz de Vandermonde tiene \u03BA\u221E = ${fmtSig(r.kappaInf, 6)}, un valor muy alto. Esto significa que peque\xF1os cambios en las mediciones o en los nodos pueden producir cambios grandes en los coeficientes del polinomio de interpolaci\xF3n. Es el ejemplo de mal condicionamiento del m\xF3dulo.` : `La matriz de Vandermonde tiene \u03BA\u221E = ${fmtSig(r.kappaInf, 6)}. El condicionamiento es moderado; la reconstrucci\xF3n polinomial es m\xE1s estable que con nodos agrupados.`;
    const contInt = $("modulo-4-interpretacion-contenido");
    if (contInt) {
      contInt.innerHTML = `<p>${esc(interpretacion)}</p><p class="${NOTA_CLS}">En S2 se comparar\xE1n Lagrange, Newton y splines c\xFAbicos en los puntos ocultos, y se resolver\xE1n los cruces de umbral con bisecci\xF3n, Newton-Raphson y secante. El ruido de ESTR\xC9S se generar\xE1 con la semilla indicada para que el experimento sea reproducible.</p>`;
    }
    mostrarPanel("modulo-4-resultados");
    mostrarPanel("modulo-4-interpretacion");
  }
}
function calcularErrorUI() {
  const ref = numero("error-ref");
  const aprox = numero("error-aprox");
  const resEl = $("resultado-error");
  if (!resEl) return;
  if (!Number.isFinite(ref) || !Number.isFinite(aprox)) {
    resEl.innerHTML = mensajeError("El valor de referencia y el aproximado deben ser n\xFAmeros finitos.");
    return;
  }
  const absoluto = Math.abs(ref - aprox);
  const tieneRelativo = ref !== 0;
  const relativo = tieneRelativo ? absoluto / Math.abs(ref) : 0;
  const porcentual = tieneRelativo ? 100 * relativo : 0;
  resEl.innerHTML = tablaHTML([
    "M\xE9trica",
    "Valor"
  ], [
    [
      "Error absoluto |V_r \u2212 V_a|",
      fmtSig(absoluto, 8)
    ],
    [
      "Error relativo",
      tieneRelativo ? fmtSig(relativo, 8) : "no definido (V_r = 0)"
    ],
    [
      "Error porcentual",
      tieneRelativo ? `${fmtSig(porcentual, 6)} %` : "no definido (V_r = 0)"
    ]
  ]) + `<p class="${NOTA_CLS}">Cuando la referencia es cero solo se reporta el error absoluto; el error relativo y el porcentual no est\xE1n definidos.</p>`;
}
function configurarNavegacion() {
  const tarjetas = document.querySelectorAll(".tarjeta");
  const modulos = document.querySelectorAll(".modulo");
  tarjetas.forEach((btn) => {
    btn.addEventListener("click", () => {
      tarjetas.forEach((b) => b.classList.remove("activa"));
      btn.classList.add("activa");
      const destino = `modulo-${btn.dataset.modulo}`;
      modulos.forEach((m) => m.classList.toggle("oculto", m.id !== destino));
      const el = $(destino);
      if (el && el.scrollIntoView) {
        el.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }
    });
  });
}
function initPrincipal() {
  configurarNavegacion();
  cargarEscenarioDetencion();
  $("escenario-detencion")?.addEventListener("change", () => {
    cargarEscenarioDetencion();
    ocultarPanel("modulo-1-resultados");
    ocultarPanel("modulo-1-interpretacion");
    const r = $("resultado-detencion");
    if (r) r.textContent = "Introduce los par\xE1metros y ejecuta el escenario.";
  });
  $("calcular-detencion")?.addEventListener("click", calcularDetencionUI);
  $("restablecer-ejemplo-detencion")?.addEventListener("click", restablecerEjemploDetencionUI);
  $("comparar-detencion")?.addEventListener("click", compararDetencionUI);
  $("impacto-detencion")?.addEventListener("click", analizarImpactoDetencionUI);
  $("calcular-mal-detencion")?.addEventListener("click", calcularMalUI);
  cargarEscenarioDeterioroUI();
  $("escenario-deterioro")?.addEventListener("change", () => {
    cargarEscenarioDeterioroUI();
    ocultarPanel("modulo-2-resultados");
    ocultarPanel("modulo-2-interpretacion");
    const rd = $("resultado-deterioro");
    const rs = $("resultado-sensibilidad");
    const rm = $("resultado-mantenimiento");
    if (rd) rd.textContent = "Selecciona un escenario y ejec\xFAtalo.";
    if (rs) {
      rs.textContent = "Presiona \xABAnalizar sensibilidad\xBB para estimar derivadas, elasticidades y condici\xF3n de la ra\xEDz.";
    }
    if (rm) {
      rm.textContent = "Introduce el instante y la reducci\xF3n para comparar con el caso sin mantenimiento.";
    }
  });
  [
    "der-d0",
    "der-alpha",
    "der-beta",
    "der-umbral"
  ].forEach((id) => {
    $(id)?.addEventListener("input", actualizarEtiquetaDeterioro);
  });
  $("calcular-deterioro")?.addEventListener("click", calcularDeterioroUI);
  $("analizar-sensibilidad")?.addEventListener("click", analizarSensibilidadUI);
  $("comparar-deterioro")?.addEventListener("click", compararDeterioroUI);
  $("calcular-mantenimiento")?.addEventListener("click", calcularMantenimientoUI);
  $("guardar-historial")?.addEventListener("click", guardarHistorialDeterioroUI);
  $("limpiar-historial-deterioro")?.addEventListener("click", limpiarHistorialDeterioro);
  cargarEscenarioOscilacionesUI();
  renderTablaEscenariosOscilaciones();
  $("escenario-oscilaciones")?.addEventListener("change", () => {
    cargarEscenarioOscilacionesUI();
    renderTablaEscenariosOscilaciones();
    ocultarPanel("modulo-3-resultados");
    ocultarPanel("modulo-3-interpretacion");
  });
  $("calcular-oscilaciones")?.addEventListener("click", calcularOscilacionesUI);
  renderSensoresUI(false);
  $("escenario-sensores")?.addEventListener("change", () => {
    renderSensoresUI(false);
    ocultarPanel("modulo-4-resultados");
    ocultarPanel("modulo-4-interpretacion");
  });
  $("calcular-sensores")?.addEventListener("click", () => renderSensoresUI(true));
  renderSistemaActual();
  $("matriz-sistema")?.addEventListener("change", () => {
    renderSistemaActual();
    ultimaEjecucionSistemas = null;
    const ts = $("tabla-sistemas");
    const ti = $("tabla-iteraciones-sistemas");
    const ds = $("diagnostico-sistemas");
    const rp = $("resultado-perturbacion");
    const fl = $("factores-lu");
    const rg = $("resultado-guardado-sistemas");
    if (ts) {
      ts.innerHTML = '<tr><td colspan="11">Presiona el bot\xF3n para ejecutar los m\xE9todos.</td></tr>';
    }
    if (ti) {
      ti.innerHTML = '<tr><td colspan="5">Ejecuta los m\xE9todos para ver la convergencia.</td></tr>';
    }
    if (ds) ds.innerHTML = "";
    if (rp) rp.innerHTML = "";
    if (fl) fl.textContent = "La factorizaci\xF3n se muestra despu\xE9s de ejecutar.";
    if (rg) {
      rg.textContent = "La \xFAltima ejecuci\xF3n todav\xEDa no se ha guardado.";
    }
  });
  $("resolver-sistemas")?.addEventListener("click", resolverSistemas);
  $("perturbar-sistemas")?.addEventListener("click", perturbarSistemas);
  $("guardar-sistemas")?.addEventListener("click", guardarHistorialSistemas);
  $("limpiar-historial-sistemas")?.addEventListener("click", limpiarHistorialSistemas);
  renderHistorialSistemas();
  $("calcular-error")?.addEventListener("click", calcularErrorUI);
  renderHistorialDeterioro();
}

// ts/numerics/errores.ts
var Errores = {
  errorAbsoluto(aprox, ref) {
    if (aprox === null || ref === null || aprox === void 0 || ref === void 0) {
      return null;
    }
    return Math.abs(aprox - ref);
  },
  errorRelativo(aprox, ref) {
    if (aprox === null || ref === null || aprox === void 0 || ref === void 0) {
      return null;
    }
    const den = Math.abs(ref);
    if (den < 1e-15) return null;
    return Math.abs(aprox - ref) / den;
  },
  errorPorcentual(aprox, ref) {
    const rel = this.errorRelativo(aprox, ref);
    return rel !== null ? rel * 100 : null;
  },
  residual(f, x) {
    try {
      const val = f(x);
      return Array.isArray(val) ? Math.max(...val.map((v) => Math.abs(v))) : Math.abs(val);
    } catch {
      return null;
    }
  },
  sensibilidad(y1, y2, x1, x2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    if (Math.abs(dx) < 1e-15 || Math.abs(y1) < 1e-15) return 0;
    return dy / dx * (x1 / y1);
  }
};

// ts/numerics/raices.ts
var Raices = {
  biseccion(f, a0, b0, { tol = 1e-7, maxIter = 100, refAnalitica = null } = {}) {
    const t0 = performance.now();
    let a = a0;
    let b = b0;
    let fa = f(a);
    const fb = f(b);
    const iteraciones = [];
    let convergio = false;
    let m = a;
    if (fa * fb > 0) {
      return {
        metodo: "Bisecci\xF3n",
        raiz: NaN,
        valor: NaN,
        tolerancia: tol,
        max_iter: maxIter,
        convergio: false,
        iteraciones: [],
        metrica_error: {
          error_abs: null,
          error_rel: null,
          residual: null
        },
        mensaje: "No hay cambio de signo en el intervalo [a, b]",
        tiempo_ms: performance.now() - t0
      };
    }
    for (let k = 1; k <= maxIter; k++) {
      m = (a + b) / 2;
      const fm = f(m);
      const residual2 = Math.abs(fm);
      const errAbs = refAnalitica !== null ? Errores.errorAbsoluto(m, refAnalitica) : (b - a) / 2;
      const errRel = refAnalitica !== null ? Errores.errorRelativo(m, refAnalitica) : null;
      iteraciones.push({
        numero: k,
        aproximacion: {
          x: m,
          a,
          b
        },
        residual: residual2,
        error_abs: errAbs,
        error_rel: errRel
      });
      if (residual2 <= tol || (b - a) / 2 <= tol) {
        convergio = true;
        break;
      }
      if (fa * fm <= 0) {
        b = m;
      } else {
        a = m;
        fa = fm;
      }
    }
    const ultimoErrAbs = refAnalitica !== null ? Errores.errorAbsoluto(m, refAnalitica) : (b - a) / 2;
    const ultimoErrRel = refAnalitica !== null ? Errores.errorRelativo(m, refAnalitica) : null;
    return {
      metodo: "Bisecci\xF3n",
      raiz: m,
      valor: m,
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      iteraciones,
      metrica_error: {
        error_abs: ultimoErrAbs,
        error_rel: ultimoErrRel,
        residual: Math.abs(f(m))
      },
      tiempo_ms: performance.now() - t0
    };
  },
  newtonRaphson(f, df, x0, { tol = 1e-9, maxIter = 100, refAnalitica = null } = {}) {
    const t0 = performance.now();
    let x = x0;
    const iteraciones = [];
    let convergio = false;
    for (let k = 1; k <= maxIter; k++) {
      const fx = f(x);
      const dfx = df(x);
      const residual2 = Math.abs(fx);
      const errAbs = refAnalitica !== null ? Errores.errorAbsoluto(x, refAnalitica) : null;
      const errRel = refAnalitica !== null ? Errores.errorRelativo(x, refAnalitica) : null;
      iteraciones.push({
        numero: k,
        aproximacion: {
          x
        },
        residual: residual2,
        error_abs: errAbs,
        error_rel: errRel
      });
      if (residual2 <= tol) {
        convergio = true;
        break;
      }
      if (Math.abs(dfx) < 1e-14) {
        break;
      }
      const xNext = x - fx / dfx;
      if (Math.abs(xNext - x) <= tol) {
        x = xNext;
        convergio = true;
        break;
      }
      x = xNext;
    }
    const ultimoErrAbs = refAnalitica !== null ? Errores.errorAbsoluto(x, refAnalitica) : null;
    const ultimoErrRel = refAnalitica !== null ? Errores.errorRelativo(x, refAnalitica) : null;
    return {
      metodo: "Newton-Raphson",
      raiz: x,
      valor: x,
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      iteraciones,
      metrica_error: {
        error_abs: ultimoErrAbs,
        error_rel: ultimoErrRel,
        residual: Math.abs(f(x))
      },
      tiempo_ms: performance.now() - t0
    };
  },
  secante(f, x0, x1, { tol = 1e-9, maxIter = 100, refAnalitica = null } = {}) {
    const t0 = performance.now();
    let p0 = x0;
    let p1 = x1;
    let f0 = f(p0);
    let f1 = f(p1);
    const iteraciones = [];
    let convergio = false;
    let p = p1;
    for (let k = 1; k <= maxIter; k++) {
      const denom = f1 - f0;
      if (Math.abs(denom) < 1e-14) {
        break;
      }
      p = p1 - f1 * (p1 - p0) / denom;
      const fp = f(p);
      const residual2 = Math.abs(fp);
      const errAbs = refAnalitica !== null ? Errores.errorAbsoluto(p, refAnalitica) : null;
      const errRel = refAnalitica !== null ? Errores.errorRelativo(p, refAnalitica) : null;
      iteraciones.push({
        numero: k,
        aproximacion: {
          x: p
        },
        residual: residual2,
        error_abs: errAbs,
        error_rel: errRel
      });
      if (residual2 <= tol || Math.abs(p - p1) <= tol) {
        convergio = true;
        break;
      }
      p0 = p1;
      f0 = f1;
      p1 = p;
      f1 = fp;
    }
    const ultimoErrAbs = refAnalitica !== null ? Errores.errorAbsoluto(p, refAnalitica) : null;
    const ultimoErrRel = refAnalitica !== null ? Errores.errorRelativo(p, refAnalitica) : null;
    return {
      metodo: "Secante",
      raiz: p,
      valor: p,
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      iteraciones,
      metrica_error: {
        error_abs: ultimoErrAbs,
        error_rel: ultimoErrRel,
        residual: Math.abs(f(p))
      },
      tiempo_ms: performance.now() - t0
    };
  }
};

// ts/numerics/interpolacion.ts
var Interpolacion = {
  lagrange(xs, ys, evalPts = [], { refsAnaliticas = null } = {}) {
    const t0 = performance.now();
    const n = xs.length;
    const evaluar = (x) => {
      let suma = 0;
      for (let i = 0; i < n; i++) {
        let li = 1;
        for (let j = 0; j < n; j++) {
          if (i !== j) {
            const denom = xs[i] - xs[j];
            li *= (x - xs[j]) / (Math.abs(denom) < 1e-15 ? 1e-15 : denom);
          }
        }
        suma += ys[i] * li;
      }
      return suma;
    };
    const predicciones = evalPts.map(evaluar);
    const iteraciones = evalPts.map((t, idx) => {
      const pred = predicciones[idx];
      const ref = refsAnaliticas ? refsAnaliticas[idx] : null;
      const errAbs = ref !== null ? Errores.errorAbsoluto(pred, ref) : null;
      const errRel = ref !== null ? Errores.errorRelativo(pred, ref) : null;
      return {
        numero: idx + 1,
        aproximacion: {
          t,
          prediccion: pred,
          ref
        },
        residual: errAbs,
        error_abs: errAbs,
        error_rel: errRel
      };
    });
    const maxErr = refsAnaliticas ? Math.max(...predicciones.map((p, i) => Math.abs(p - refsAnaliticas[i]))) : null;
    return {
      metodo: "Lagrange",
      nodos: n,
      evaluar,
      predicciones,
      convergio: true,
      iteraciones,
      metrica_error: {
        error_max_reconstruccion: maxErr,
        error_abs: maxErr
      },
      tiempo_ms: performance.now() - t0
    };
  },
  newton(xs, ys, evalPts = [], { refsAnaliticas = null } = {}) {
    const t0 = performance.now();
    const n = xs.length;
    const dd = Array.from({
      length: n
    }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) dd[i][0] = ys[i];
    for (let j = 1; j < n; j++) {
      for (let i = 0; i < n - j; i++) {
        const denom = xs[i + j] - xs[i];
        dd[i][j] = (dd[i + 1][j - 1] - dd[i][j - 1]) / (Math.abs(denom) < 1e-15 ? 1e-15 : denom);
      }
    }
    const coefs = dd[0];
    const evaluar = (x) => {
      let resultado = coefs[n - 1];
      for (let i = n - 2; i >= 0; i--) {
        resultado = coefs[i] + (x - xs[i]) * resultado;
      }
      return resultado;
    };
    const predicciones = evalPts.map(evaluar);
    const iteraciones = evalPts.map((t, idx) => {
      const pred = predicciones[idx];
      const ref = refsAnaliticas ? refsAnaliticas[idx] : null;
      const errAbs = ref !== null ? Errores.errorAbsoluto(pred, ref) : null;
      const errRel = ref !== null ? Errores.errorRelativo(pred, ref) : null;
      return {
        numero: idx + 1,
        aproximacion: {
          t,
          prediccion: pred,
          ref
        },
        residual: errAbs,
        error_abs: errAbs,
        error_rel: errRel
      };
    });
    const maxErr = refsAnaliticas ? Math.max(...predicciones.map((p, i) => Math.abs(p - refsAnaliticas[i]))) : null;
    return {
      metodo: "Newton (Diferencias Divididas)",
      nodos: n,
      coeficientes: coefs,
      tabla_dd: dd,
      evaluar,
      predicciones,
      convergio: true,
      iteraciones,
      metrica_error: {
        error_max_reconstruccion: maxErr,
        error_abs: maxErr
      },
      tiempo_ms: performance.now() - t0
    };
  },
  splinesCubicos(xs, ys, evalPts = [], { refsAnaliticas = null } = {}) {
    const t0 = performance.now();
    const n = xs.length - 1;
    const h = [];
    for (let i = 0; i < n; i++) {
      h.push(xs[i + 1] - xs[i]);
    }
    const alpha = Array(n).fill(0);
    for (let i = 1; i < n; i++) {
      alpha[i] = 3 / h[i] * (ys[i + 1] - ys[i]) - 3 / h[i - 1] * (ys[i] - ys[i - 1]);
    }
    const l = Array(n + 1).fill(0);
    const mu = Array(n + 1).fill(0);
    const z = Array(n + 1).fill(0);
    l[0] = 1;
    mu[0] = 0;
    z[0] = 0;
    for (let i = 1; i < n; i++) {
      l[i] = 2 * (xs[i + 1] - xs[i - 1]) - h[i - 1] * mu[i - 1];
      mu[i] = h[i] / l[i];
      z[i] = (alpha[i] - h[i - 1] * z[i - 1]) / l[i];
    }
    l[n] = 1;
    z[n] = 0;
    const c = Array(n + 1).fill(0);
    const b = Array(n).fill(0);
    const d = Array(n).fill(0);
    const a = ys.slice(0, n);
    c[n] = 0;
    for (let j = n - 1; j >= 0; j--) {
      c[j] = z[j] - mu[j] * c[j + 1];
      b[j] = (ys[j + 1] - ys[j]) / h[j] - h[j] * (c[j + 1] + 2 * c[j]) / 3;
      d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
    }
    const evaluar = (x) => {
      let j = 0;
      if (x <= xs[0]) j = 0;
      else if (x >= xs[n]) j = n - 1;
      else {
        for (let i = 0; i < n; i++) {
          if (x >= xs[i] && x <= xs[i + 1]) {
            j = i;
            break;
          }
        }
      }
      const dx = x - xs[j];
      return a[j] + b[j] * dx + c[j] * dx * dx + d[j] * dx * dx * dx;
    };
    const predicciones = evalPts.map(evaluar);
    const iteraciones = evalPts.map((t, idx) => {
      const pred = predicciones[idx];
      const ref = refsAnaliticas ? refsAnaliticas[idx] : null;
      const errAbs = ref !== null ? Errores.errorAbsoluto(pred, ref) : null;
      const errRel = ref !== null ? Errores.errorRelativo(pred, ref) : null;
      return {
        numero: idx + 1,
        aproximacion: {
          t,
          prediccion: pred,
          ref
        },
        residual: errAbs,
        error_abs: errAbs,
        error_rel: errRel
      };
    });
    const maxErr = refsAnaliticas ? Math.max(...predicciones.map((p, i) => Math.abs(p - refsAnaliticas[i]))) : null;
    return {
      metodo: "Splines C\xFAbicos",
      nodos: xs.length,
      coeficientes: {
        a,
        b,
        c,
        d
      },
      evaluar,
      predicciones,
      convergio: true,
      iteraciones,
      metrica_error: {
        error_max_reconstruccion: maxErr,
        error_abs: maxErr
      },
      tiempo_ms: performance.now() - t0
    };
  }
};

// ts/numerics/integracion.ts
var Integracion = {
  trapecioCompuesto(f, a, b, n = 100, { refAnalitica = null } = {}) {
    const t0 = performance.now();
    const h = (b - a) / n;
    let sum = 0.5 * (f(a) + f(b));
    for (let i = 1; i < n; i++) {
      sum += f(a + i * h);
    }
    const valor = sum * h;
    const subNiveles = [
      Math.max(2, Math.floor(n / 8)),
      Math.max(4, Math.floor(n / 4)),
      Math.max(8, Math.floor(n / 2)),
      n
    ];
    const iteraciones = subNiveles.map((subN, idx) => {
      const stepH = (b - a) / subN;
      let s = 0.5 * (f(a) + f(b));
      for (let j = 1; j < subN; j++) s += f(a + j * stepH);
      const aprox = s * stepH;
      const errAbs2 = refAnalitica !== null ? Errores.errorAbsoluto(aprox, refAnalitica) : null;
      const errRel2 = refAnalitica !== null ? Errores.errorRelativo(aprox, refAnalitica) : null;
      return {
        numero: idx + 1,
        aproximacion: {
          valor: aprox,
          subintervalos: subN,
          paso: stepH
        },
        residual: errAbs2,
        error_abs: errAbs2,
        error_rel: errRel2
      };
    });
    const errAbs = refAnalitica !== null ? Errores.errorAbsoluto(valor, refAnalitica) : null;
    const errRel = refAnalitica !== null ? Errores.errorRelativo(valor, refAnalitica) : null;
    return {
      metodo: "Trapecio Compuesto",
      valor,
      paso: h,
      subintervalos: n,
      convergio: true,
      iteraciones,
      metrica_error: {
        error_abs: errAbs,
        error_rel: errRel
      },
      tiempo_ms: performance.now() - t0
    };
  },
  simpson13Compuesto(f, a, b, n = 100, { refAnalitica = null } = {}) {
    const t0 = performance.now();
    const sub = n % 2 === 0 ? n : n + 1;
    const h = (b - a) / sub;
    let sum = f(a) + f(b);
    for (let i = 1; i < sub; i++) {
      sum += (i % 2 === 1 ? 4 : 2) * f(a + i * h);
    }
    const valor = h / 3 * sum;
    const subNiveles = [
      Math.max(2, Math.floor(sub / 4)),
      Math.max(4, Math.floor(sub / 2)),
      sub
    ];
    const iteraciones = subNiveles.map((m, idx) => {
      const actualM = m % 2 === 0 ? m : m + 1;
      const stepH = (b - a) / actualM;
      let s = f(a) + f(b);
      for (let j = 1; j < actualM; j++) {
        s += (j % 2 === 1 ? 4 : 2) * f(a + j * stepH);
      }
      const aprox = stepH / 3 * s;
      const errAbs2 = refAnalitica !== null ? Errores.errorAbsoluto(aprox, refAnalitica) : null;
      const errRel2 = refAnalitica !== null ? Errores.errorRelativo(aprox, refAnalitica) : null;
      return {
        numero: idx + 1,
        aproximacion: {
          valor: aprox,
          subintervalos: actualM,
          paso: stepH
        },
        residual: errAbs2,
        error_abs: errAbs2,
        error_rel: errRel2
      };
    });
    const errAbs = refAnalitica !== null ? Errores.errorAbsoluto(valor, refAnalitica) : null;
    const errRel = refAnalitica !== null ? Errores.errorRelativo(valor, refAnalitica) : null;
    return {
      metodo: "Simpson 1/3 Compuesto",
      valor,
      paso: h,
      subintervalos: sub,
      convergio: true,
      iteraciones,
      metrica_error: {
        error_abs: errAbs,
        error_rel: errRel
      },
      tiempo_ms: performance.now() - t0
    };
  },
  romberg(f, a, b, { tol = 1e-10, maxNivel = 7, refAnalitica = null } = {}) {
    const t0 = performance.now();
    const R = [];
    const iteraciones = [];
    let convergio = false;
    const h0 = b - a;
    R.push([
      0.5 * h0 * (f(a) + f(b))
    ]);
    let ultimoValor = R[0][0];
    for (let k = 1; k < maxNivel; k++) {
      R.push([]);
      const sub = 2 ** k;
      const h = (b - a) / sub;
      let sumaPuntosMedios = 0;
      for (let i = 1; i < sub; i += 2) {
        sumaPuntosMedios += f(a + i * h);
      }
      R[k][0] = 0.5 * R[k - 1][0] + h * sumaPuntosMedios;
      for (let j = 1; j <= k; j++) {
        const factor = 4 ** j;
        R[k][j] = (factor * R[k][j - 1] - R[k - 1][j - 1]) / (factor - 1);
      }
      ultimoValor = R[k][k];
      const residual2 = Math.abs(R[k][k] - R[k - 1][k - 1]);
      const errAbs2 = refAnalitica !== null ? Errores.errorAbsoluto(ultimoValor, refAnalitica) : residual2;
      const errRel2 = refAnalitica !== null ? Errores.errorRelativo(ultimoValor, refAnalitica) : null;
      iteraciones.push({
        numero: k,
        aproximacion: {
          valor: ultimoValor,
          nivel: k,
          subintervalos: sub
        },
        residual: residual2,
        error_abs: errAbs2,
        error_rel: errRel2
      });
      if (residual2 <= tol) {
        convergio = true;
        break;
      }
    }
    const errAbs = refAnalitica !== null ? Errores.errorAbsoluto(ultimoValor, refAnalitica) : null;
    const errRel = refAnalitica !== null ? Errores.errorRelativo(ultimoValor, refAnalitica) : null;
    return {
      metodo: "Romberg",
      valor: ultimoValor,
      tolerancia: tol,
      tabla_romberg: R,
      convergio,
      iteraciones,
      metrica_error: {
        error_abs: errAbs,
        error_rel: errRel
      },
      tiempo_ms: performance.now() - t0
    };
  }
};

// ts/numerics/edo.ts
function vecAdd(u, v) {
  return u.map((val, i) => val + v[i]);
}
function vecScale(u, s) {
  return u.map((val) => val * s);
}
function toVec(y) {
  return Array.isArray(y) ? y : [
    y
  ];
}
var EDO = {
  rk2Heun(F, t0, Y0, tMax, h, { refAnaliticaFn = null, stopCondition = null } = {}) {
    const startMs = performance.now();
    let t = t0;
    let Y = toVec(Y0);
    const trayectoria = [];
    const iteraciones = [];
    const numPasos = Math.max(1, Math.round((tMax - t0) / h));
    const stepH = (tMax - t0) / numPasos;
    const refIni = refAnaliticaFn ? toVec(refAnaliticaFn(t)) : null;
    const errIni = refIni ? Math.max(...Y.map((v, i) => Math.abs(v - refIni[i]))) : null;
    trayectoria.push({
      t,
      Y: [
        ...Y
      ],
      error_abs: errIni
    });
    let maxErrorAbs = errIni || 0;
    for (let k = 1; k <= numPasos; k++) {
      const prevT = t;
      const prevY = Y;
      const k1 = toVec(F(t, Y));
      const YPredictor = vecAdd(Y, vecScale(k1, stepH));
      const k2 = toVec(F(t + stepH, YPredictor));
      let YNext = vecAdd(Y, vecScale(vecAdd(k1, k2), stepH / 2));
      let tNext = t0 + k * stepH;
      let detenido = false;
      if (stopCondition && stopCondition(tNext, YNext)) {
        detenido = true;
        if (prevY.length > 1 && prevY[1] > 0 && YNext[1] <= 0) {
          const alpha = Math.min(1, Math.max(0, prevY[1] / (prevY[1] - YNext[1])));
          tNext = prevT + alpha * stepH;
          YNext = prevY.map((v, i) => i === 1 ? 0 : v + alpha * (YNext[i] - v));
        }
      }
      Y = YNext;
      t = tNext;
      let errAbs = null;
      let errRel = null;
      if (refAnaliticaFn) {
        const ref = toVec(refAnaliticaFn(t));
        errAbs = Math.max(...Y.map((v, i) => Math.abs(v - ref[i])));
        errRel = Math.max(...Y.map((v, i) => Errores.errorRelativo(v, ref[i]) || 0));
        if (errAbs > maxErrorAbs) maxErrorAbs = errAbs;
      }
      trayectoria.push({
        t,
        Y: [
          ...Y
        ],
        error_abs: errAbs
      });
      if (detenido || k <= 10 || k >= numPasos - 10 || k % Math.max(1, Math.floor(numPasos / 20)) === 0) {
        iteraciones.push({
          numero: k,
          aproximacion: {
            t: Number(t.toFixed(4)),
            Y: Y.map((v) => Number(v.toFixed(6)))
          },
          residual: errAbs,
          error_abs: errAbs,
          error_rel: errRel
        });
      }
      if (detenido) break;
    }
    return {
      metodo: "Runge-Kutta 2\xBA Orden (Heun)",
      paso: stepH,
      t0,
      tMax,
      t_final: t,
      estado_final: Y,
      trayectoria,
      iteraciones,
      convergio: true,
      metrica_error: {
        error_abs: maxErrorAbs
      },
      tiempo_ms: performance.now() - startMs
    };
  },
  rk4Clasico(F, t0, Y0, tMax, h, { refAnaliticaFn = null, stopCondition = null } = {}) {
    const startMs = performance.now();
    let t = t0;
    let Y = toVec(Y0);
    const trayectoria = [];
    const iteraciones = [];
    const numPasos = Math.max(1, Math.round((tMax - t0) / h));
    const stepH = (tMax - t0) / numPasos;
    const refIni = refAnaliticaFn ? toVec(refAnaliticaFn(t)) : null;
    const errIni = refIni ? Math.max(...Y.map((v, i) => Math.abs(v - refIni[i]))) : null;
    trayectoria.push({
      t,
      Y: [
        ...Y
      ],
      error_abs: errIni
    });
    let maxErrorAbs = errIni || 0;
    for (let k = 1; k <= numPasos; k++) {
      const prevT = t;
      const prevY = Y;
      const k1 = toVec(F(t, Y));
      const k2 = toVec(F(t + stepH / 2, vecAdd(Y, vecScale(k1, stepH / 2))));
      const k3 = toVec(F(t + stepH / 2, vecAdd(Y, vecScale(k2, stepH / 2))));
      const k4 = toVec(F(t + stepH, vecAdd(Y, vecScale(k3, stepH))));
      const kSuma = vecAdd(vecAdd(k1, vecScale(k2, 2)), vecAdd(vecScale(k3, 2), k4));
      let YNext = vecAdd(Y, vecScale(kSuma, stepH / 6));
      let tNext = t0 + k * stepH;
      let detenido = false;
      if (stopCondition && stopCondition(tNext, YNext)) {
        detenido = true;
        if (prevY.length > 1 && prevY[1] > 0 && YNext[1] <= 0) {
          const alpha = Math.min(1, Math.max(0, prevY[1] / (prevY[1] - YNext[1])));
          tNext = prevT + alpha * stepH;
          YNext = prevY.map((v, i) => i === 1 ? 0 : v + alpha * (YNext[i] - v));
        }
      }
      Y = YNext;
      t = tNext;
      let errAbs = null;
      let errRel = null;
      if (refAnaliticaFn) {
        const ref = toVec(refAnaliticaFn(t));
        errAbs = Math.max(...Y.map((v, i) => Math.abs(v - ref[i])));
        errRel = Math.max(...Y.map((v, i) => Errores.errorRelativo(v, ref[i]) || 0));
        if (errAbs > maxErrorAbs) maxErrorAbs = errAbs;
      }
      trayectoria.push({
        t,
        Y: [
          ...Y
        ],
        error_abs: errAbs
      });
      if (detenido || k <= 10 || k >= numPasos - 10 || k % Math.max(1, Math.floor(numPasos / 20)) === 0) {
        iteraciones.push({
          numero: k,
          aproximacion: {
            t: Number(t.toFixed(4)),
            Y: Y.map((v) => Number(v.toFixed(6)))
          },
          residual: errAbs,
          error_abs: errAbs,
          error_rel: errRel
        });
      }
      if (detenido) break;
    }
    return {
      metodo: "Runge-Kutta 4\xBA Orden Cl\xE1sico",
      paso: stepH,
      t0,
      tMax,
      t_final: t,
      estado_final: Y,
      trayectoria,
      iteraciones,
      convergio: true,
      metrica_error: {
        error_abs: maxErrorAbs
      },
      tiempo_ms: performance.now() - startMs
    };
  }
};

// ts/numerics/lineales.ts
function normaInfinito(v) {
  return v.length === 0 ? 0 : Math.max(...v.map((x) => Math.abs(x)));
}
function normaInfinitoMatriz(M) {
  return M.length === 0 ? 0 : Math.max(...M.map((fila) => fila.reduce((s, x) => s + Math.abs(x), 0)));
}
function residualLineal(A, x, b) {
  return normaInfinito(b.map((bi, i) => bi - A[i].reduce((s, aij, j) => s + aij * x[j], 0)));
}
function esSimetrica2(M, tol = 1e-12) {
  for (let i = 0; i < M.length; i++) {
    for (let j = i + 1; j < M.length; j++) {
      if (Math.abs(M[i][j] - M[j][i]) > tol) return false;
    }
  }
  return true;
}
function esSPD2(M, tol = 1e-12) {
  if (!esSimetrica2(M, tol)) return false;
  const n = M.length;
  const L = Array.from({
    length: n
  }, () => Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = M[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (!(s > tol)) return false;
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return true;
}
function inversaMatriz2(M) {
  const n = M.length;
  const aug = M.map((fila, i) => [
    ...fila,
    ...Array.from({
      length: n
    }, (_, j) => i === j ? 1 : 0)
  ]);
  for (let c = 0; c < n; c++) {
    let pivote = c;
    for (let r = c + 1; r < n; r++) {
      if (Math.abs(aug[r][c]) > Math.abs(aug[pivote][c])) pivote = r;
    }
    if (Math.abs(aug[pivote][c]) < 1e-15) return null;
    [aug[c], aug[pivote]] = [
      aug[pivote],
      aug[c]
    ];
    const div = aug[c][c];
    for (let j = 0; j < 2 * n; j++) aug[c][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const factor = aug[r][c];
      if (Math.abs(factor) < 1e-300) continue;
      for (let j = 0; j < 2 * n; j++) aug[r][j] -= factor * aug[c][j];
    }
  }
  return aug.map((fila) => fila.slice(n));
}
function condicionInf2(M) {
  const inv = inversaMatriz2(M);
  if (!inv) return Infinity;
  return normaInfinitoMatriz(M) * normaInfinitoMatriz(inv);
}
function calcularMetricasPaso(A, x, b, xRef) {
  const res = residualLineal(A, x, b);
  const errAbs = xRef ? Math.max(...x.map((xi, i) => Math.abs(xi - xRef[i]))) : res;
  const errRel = xRef ? Math.max(...x.map((xi, i) => Errores.errorRelativo(xi, xRef[i]) ?? 0)) : null;
  return {
    residual: res,
    errAbs,
    errRel
  };
}
var SistemasLineales = {
  jacobi(A, b, { tol = 1e-8, maxIter = 200, xRef = null } = {}) {
    const t0 = performance.now();
    const n = b.length;
    let x = Array(n).fill(0);
    const iteraciones = [];
    let convergio = false;
    const kappa = condicionInf2(A);
    for (let k = 1; k <= maxIter; k++) {
      const xNext = x.map((_, i) => {
        const suma = A[i].reduce((s, aij, j) => j !== i ? s + aij * x[j] : s, 0);
        return (b[i] - suma) / A[i][i];
      });
      const { residual: residual2, errAbs, errRel } = calcularMetricasPaso(A, xNext, b, xRef);
      if (k <= 15 || residual2 <= tol || k === maxIter || !Number.isFinite(residual2) || residual2 > 1e12) {
        iteraciones.push({
          numero: k,
          aproximacion: {
            x: xNext.map((v) => Number(v.toFixed(6)))
          },
          residual: residual2,
          error_abs: errAbs,
          error_rel: errRel
        });
      }
      x = xNext;
      if (!Number.isFinite(residual2) || residual2 > 1e12) break;
      if (residual2 <= tol) {
        convergio = true;
        break;
      }
    }
    const ultima = iteraciones[iteraciones.length - 1];
    return {
      metodo: "Jacobi",
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      solucion: x,
      valor: x,
      iteraciones,
      metrica_error: {
        error_abs: ultima?.error_abs ?? 0,
        error_rel: ultima?.error_rel ?? null,
        residual: ultima?.residual ?? null,
        kappa_inf: kappa
      },
      tiempo_ms: performance.now() - t0
    };
  },
  gaussSeidel(A, b, { tol = 1e-8, maxIter = 200, xRef = null } = {}) {
    const t0 = performance.now();
    const n = b.length;
    const x = Array(n).fill(0);
    const iteraciones = [];
    let convergio = false;
    const kappa = condicionInf2(A);
    for (let k = 1; k <= maxIter; k++) {
      for (let i = 0; i < n; i++) {
        let suma = 0;
        for (let j = 0; j < n; j++) {
          if (j !== i) suma += A[i][j] * x[j];
        }
        x[i] = (b[i] - suma) / A[i][i];
      }
      const { residual: residual2, errAbs, errRel } = calcularMetricasPaso(A, x, b, xRef);
      if (k <= 15 || residual2 <= tol || k === maxIter || !Number.isFinite(residual2) || residual2 > 1e12) {
        iteraciones.push({
          numero: k,
          aproximacion: {
            x: x.map((v) => Number(v.toFixed(6)))
          },
          residual: residual2,
          error_abs: errAbs,
          error_rel: errRel
        });
      }
      if (!Number.isFinite(residual2) || residual2 > 1e12) break;
      if (residual2 <= tol) {
        convergio = true;
        break;
      }
    }
    const ultima = iteraciones[iteraciones.length - 1];
    return {
      metodo: "Gauss-Seidel",
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      solucion: [
        ...x
      ],
      valor: [
        ...x
      ],
      iteraciones,
      metrica_error: {
        error_abs: ultima?.error_abs ?? 0,
        error_rel: ultima?.error_rel ?? null,
        residual: ultima?.residual ?? null,
        kappa_inf: kappa
      },
      tiempo_ms: performance.now() - t0
    };
  },
  luDirecto(A, b, { xRef = null } = {}) {
    const t0 = performance.now();
    const n = b.length;
    const kappa = condicionInf2(A);
    const L = Array.from({
      length: n
    }, (_, i) => Array.from({
      length: n
    }, (_2, j) => i === j ? 1 : 0));
    const U = Array.from({
      length: n
    }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let k = i; k < n; k++) {
        let suma = 0;
        for (let j = 0; j < i; j++) suma += L[i][j] * U[j][k];
        U[i][k] = A[i][k] - suma;
      }
      for (let k = i + 1; k < n; k++) {
        let suma = 0;
        for (let j = 0; j < i; j++) suma += L[k][j] * U[j][i];
        L[k][i] = (A[k][i] - suma) / (Math.abs(U[i][i]) > 1e-15 ? U[i][i] : 1e-15);
      }
    }
    const y = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let suma = 0;
      for (let j = 0; j < i; j++) suma += L[i][j] * y[j];
      y[i] = b[i] - suma;
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let suma = 0;
      for (let j = i + 1; j < n; j++) suma += U[i][j] * x[j];
      x[i] = (y[i] - suma) / (Math.abs(U[i][i]) > 1e-15 ? U[i][i] : 1e-15);
    }
    const { residual: residual2, errAbs, errRel } = calcularMetricasPaso(A, x, b, xRef);
    return {
      metodo: "Factorizaci\xF3n LU",
      tolerancia: null,
      max_iter: 1,
      convergio: Number.isFinite(errAbs),
      solucion: x,
      valor: x,
      iteraciones: [
        {
          numero: 1,
          aproximacion: {
            x: x.map((v) => Number(v.toFixed(6)))
          },
          residual: residual2,
          error_abs: errAbs,
          error_rel: errRel
        }
      ],
      metrica_error: {
        error_abs: errAbs,
        error_rel: errRel,
        residual: residual2,
        kappa_inf: kappa
      },
      tiempo_ms: performance.now() - t0
    };
  },
  gradienteConjugadoSPD(A, b, { tol = 1e-8, maxIter = 200, xRef = null } = {}) {
    const t0 = performance.now();
    const n = b.length;
    const kappa = condicionInf2(A);
    if (!esSPD2(A)) {
      return {
        metodo: "Gradiente Conjugado (SPD)",
        tolerancia: tol,
        max_iter: maxIter,
        convergio: false,
        solucion: Array(n).fill(NaN),
        valor: Array(n).fill(NaN),
        iteraciones: [],
        metrica_error: {
          error_abs: null,
          residual: null,
          kappa_inf: kappa
        },
        tiempo_ms: performance.now() - t0
      };
    }
    let x = Array(n).fill(0);
    const multMatVec = (M, v) => M.map((row) => row.reduce((acc, val, j) => acc + val * v[j], 0));
    const dot = (u, v) => u.reduce((acc, val, i) => acc + val * v[i], 0);
    let r = b.map((bi, i) => bi - multMatVec(A, x)[i]);
    let p = [
      ...r
    ];
    let rsOld = dot(r, r);
    const iteraciones = [];
    let convergio = false;
    for (let k = 1; k <= maxIter; k++) {
      const Ap = multMatVec(A, p);
      const pAp = dot(p, Ap);
      if (!(pAp > 1e-18)) break;
      const alpha = rsOld / pAp;
      x = x.map((xi, i) => xi + alpha * p[i]);
      r = r.map((ri, i) => ri - alpha * Ap[i]);
      const rsNew = dot(r, r);
      const resEuclid = Math.sqrt(rsNew);
      const { residual: residual2, errAbs, errRel } = calcularMetricasPaso(A, x, b, xRef);
      iteraciones.push({
        numero: k,
        aproximacion: {
          x: x.map((v) => Number(v.toFixed(6)))
        },
        residual: residual2,
        error_abs: errAbs,
        error_rel: errRel
      });
      if (resEuclid <= tol || residual2 <= tol) {
        convergio = true;
        break;
      }
      p = r.map((ri, i) => ri + rsNew / rsOld * p[i]);
      rsOld = rsNew;
    }
    const ultima = iteraciones[iteraciones.length - 1];
    return {
      metodo: "Gradiente Conjugado (SPD)",
      tolerancia: tol,
      max_iter: maxIter,
      convergio,
      solucion: x,
      valor: x,
      iteraciones,
      metrica_error: {
        error_abs: ultima?.error_abs ?? 0,
        error_rel: ultima?.error_rel ?? null,
        residual: ultima?.residual ?? null,
        kappa_inf: kappa
      },
      tiempo_ms: performance.now() - t0
    };
  }
};

// ts/casos.ts
function filtrarMetodos(todos, seleccionados) {
  if (!Array.isArray(seleccionados) || seleccionados.length === 0) return todos;
  const nombresDisponibles = new Set(todos.map((m) => m.metodo));
  const aplicaAlModulo = seleccionados.some((s) => nombresDisponibles.has(s));
  if (!aplicaAlModulo) return todos;
  return todos.filter((m) => seleccionados.includes(m.metodo));
}
function ruidoGaussianoReproducible(cantidad, sigma, semilla) {
  if (sigma <= 0) return Array(cantidad).fill(0);
  let state = semilla >>> 0;
  const nextRand = () => {
    state = 1664525 * state + 1013904223 >>> 0;
    return Math.max(state / 4294967296, 1e-12);
  };
  const ruidos = [];
  for (let i = 0; i < cantidad; i += 2) {
    const u1 = nextRand();
    const u2 = nextRand();
    const mag = sigma * Math.sqrt(-2 * Math.log(u1));
    ruidos.push(mag * Math.cos(2 * Math.PI * u2));
    if (i + 1 < cantidad) ruidos.push(mag * Math.sin(2 * Math.PI * u2));
  }
  return ruidos;
}
var CasosEstudio = {
  detencionEmergencia(tipo = "NORMAL", customParams = {}, options = {}) {
    const presets = {
      NORMAL: {
        x0: 0,
        v0: 10,
        tr: 1,
        a0: 1.5,
        kDrag: 0,
        kLin: 0,
        h: 0.1,
        tMax: 15,
        d_disp: 80,
        fuente: "Anal\xEDtico: reacci\xF3n t_r + desaceleraci\xF3n constante a\u2080"
      },
      ESTRES: {
        x0: 0,
        v0: 14,
        tr: 1.5,
        a0: 1,
        kDrag: 0.015,
        kLin: 0,
        h: 0.25,
        tMax: 20,
        d_disp: 120,
        fuente: "Sint\xE9tico: mayor v\u2080, reacci\xF3n prolongada, menor a\u2080 y arrastre cuadr\xE1tico k_d\xB7v\xB2"
      },
      MAL_CONDICIONADO: {
        x0: 0,
        v0: 10.7,
        tr: 1,
        a0: 1.5,
        kDrag: 0,
        kLin: 0.14,
        h: 0.1,
        tMax: 55,
        d_disp: 500,
        fuente: "Subexperimento anal\xEDtico: dv/dt = \u2212(a\u2080 \u2212 k\xB7v) con v\u2080 \u2192 v_crit = a\u2080/k \u2248 10.714 m/s"
      }
    };
    const p = {
      ...presets[tipo],
      ...customParams
    };
    if (options.h !== void 0 && Number.isFinite(options.h) && options.h > 0) {
      p.h = options.h;
    }
    const tol = options.tol !== void 0 && Number.isFinite(options.tol) && options.tol > 0 ? options.tol : 1e-7;
    const esConstante = p.kDrag === 0 && p.kLin === 0;
    const esVariableLineal = p.kLin > 0 && p.kDrag === 0 && p.v0 < p.a0 / p.kLin;
    const dr = p.v0 * p.tr;
    const vc = p.kLin > 0 ? p.a0 / p.kLin : Infinity;
    let tfRef = null;
    let dfRef = null;
    if (esConstante) {
      tfRef = p.v0 / Math.max(p.a0, 1e-12);
      dfRef = p.v0 * p.v0 / (2 * Math.max(p.a0, 1e-12));
    } else if (esVariableLineal) {
      tfRef = p.v0 === 0 ? 0 : 1 / p.kLin * Math.log(vc / (vc - p.v0));
      dfRef = vc * tfRef - p.v0 / p.kLin;
    }
    const tTotalRef = tfRef !== null ? p.tr + tfRef : null;
    const dTotalRef = dfRef !== null ? dr + dfRef : null;
    const tMax = Math.max(p.tMax, tTotalRef !== null ? tTotalRef * 1.15 + 1 : p.tr + p.v0 / Math.max(p.a0, 0.2) * 1.5 + 2);
    const accel = (v) => {
      const vp = Math.max(v, 0);
      if (esVariableLineal) return Math.max(p.a0 - p.kLin * vp, 1e-12);
      return p.a0 + p.kDrag * vp * vp;
    };
    const F = (_t, [_x, v]) => [
      Math.max(v, 0),
      v > 0 ? -accel(v) : 0
    ];
    const stopEnCero = (_t, Y) => Y[1] <= 0;
    let refAnaliticaFn = null;
    if (esConstante && tfRef !== null && dTotalRef !== null) {
      refAnaliticaFn = (t) => {
        if (t <= p.tr) return [
          p.x0 + p.v0 * t,
          p.v0
        ];
        const tb = t - p.tr;
        return tb <= tfRef ? [
          p.x0 + dr + p.v0 * tb - 0.5 * p.a0 * tb * tb,
          p.v0 - p.a0 * tb
        ] : [
          p.x0 + dTotalRef,
          0
        ];
      };
    } else if (esVariableLineal && tfRef !== null && dTotalRef !== null) {
      refAnaliticaFn = (t) => {
        if (t <= p.tr) return [
          p.x0 + p.v0 * t,
          p.v0
        ];
        const tb = t - p.tr;
        if (tb > tfRef) return [
          p.x0 + dTotalRef,
          0
        ];
        const expKt = Math.exp(p.kLin * tb);
        const v = vc + (p.v0 - vc) * expKt;
        const x = p.x0 + dr + vc * tb + (p.v0 - vc) / p.kLin * (expKt - 1);
        return [
          x,
          v
        ];
      };
    }
    const xInicioFrenado = p.x0 + dr;
    const rk2 = EDO.rk2Heun(F, p.tr, [
      xInicioFrenado,
      p.v0
    ], tMax, p.h, {
      refAnaliticaFn,
      stopCondition: stopEnCero
    });
    const rk4 = EDO.rk4Clasico(F, p.tr, [
      xInicioFrenado,
      p.v0
    ], tMax, p.h, {
      refAnaliticaFn,
      stopCondition: stopEnCero
    });
    let refNumericaTStop = null;
    let refNumericaDf = null;
    if (!refAnaliticaFn) {
      const hFino = Math.min(5e-3, p.h / 20);
      const rk4Fino = EDO.rk4Clasico(F, p.tr, [
        xInicioFrenado,
        p.v0
      ], tMax, hFino, {
        stopCondition: stopEnCero
      });
      refNumericaTStop = rk4Fino.t_final;
      refNumericaDf = rk4Fino.estado_final[0] - xInicioFrenado;
    }
    let vFn;
    let dvFn;
    let semillaNewton;
    let secX0;
    let secX1;
    if (esConstante) {
      vFn = (t) => t <= p.tr ? p.v0 : p.v0 - p.a0 * (t - p.tr);
      dvFn = (t) => t < p.tr ? 0 : -p.a0;
      semillaNewton = p.tr + 1;
      secX0 = p.tr + 0.5;
      secX1 = p.tr + 2;
    } else if (esVariableLineal) {
      vFn = (t) => {
        if (t <= p.tr) return p.v0;
        return vc + (p.v0 - vc) * Math.exp(p.kLin * (t - p.tr));
      };
      dvFn = (t) => {
        if (t < p.tr) return 0;
        return p.kLin * (p.v0 - vc) * Math.exp(p.kLin * (t - p.tr));
      };
      semillaNewton = p.tr + (tfRef ?? 10) * 0.85;
      secX0 = p.tr + (tfRef ?? 10) * 0.8;
      secX1 = p.tr + (tfRef ?? 10) * 0.95;
    } else {
      const tray = rk4.trayectoria;
      const ts = [];
      const vs = [];
      for (const pt of tray) {
        if (ts.length === 0 || pt.t - ts[ts.length - 1] > 1e-9) {
          ts.push(pt.t);
          vs.push(pt.Y[1]);
        }
      }
      const splV = Interpolacion.splinesCubicos(ts, vs);
      const tFin = ts[ts.length - 1];
      const vFin = vs[vs.length - 1];
      const pendFin = -accel(Math.max(vFin, 0));
      vFn = (t) => {
        if (t <= p.tr) return p.v0;
        if (t <= tFin) return splV.evaluar(t);
        return vFin + pendFin * (t - tFin);
      };
      dvFn = (t) => {
        if (t < p.tr) return 0;
        if (t > tFin) return pendFin;
        const eps = 1e-5;
        const tL = Math.max(p.tr, t - eps);
        const tR = Math.min(tFin, t + eps);
        return (splV.evaluar(tR) - splV.evaluar(tL)) / Math.max(tR - tL, 1e-9);
      };
      semillaNewton = Math.max(p.tr + 0.5, tFin * 0.85);
      secX0 = Math.max(p.tr + 0.2, tFin * 0.7);
      secX1 = Math.max(secX0 + 0.2, tFin * 0.9);
    }
    const refRaiz = tTotalRef ?? refNumericaTStop;
    const bis = Raices.biseccion(vFn, p.tr, tMax, {
      tol,
      refAnalitica: refRaiz
    });
    const newt = Raices.newtonRaphson(vFn, dvFn, semillaNewton, {
      tol,
      refAnalitica: refRaiz
    });
    const sec = Raices.secante(vFn, secX0, secX1, {
      tol,
      refAnalitica: refRaiz
    });
    const tLim = bis.convergio ? bis.raiz : refRaiz ?? rk4.t_final ?? tMax;
    const refIntegralFrenado = dfRef ?? refNumericaDf;
    const vFrenadoPos = (t) => Math.max(vFn(t), 0);
    const trap = Integracion.trapecioCompuesto(vFrenadoPos, p.tr, tLim, 64, {
      refAnalitica: refIntegralFrenado
    });
    const simp = Integracion.simpson13Compuesto(vFrenadoPos, p.tr, tLim, 64, {
      refAnalitica: refIntegralFrenado
    });
    const romb = Integracion.romberg(vFrenadoPos, p.tr, tLim, {
      tol: esConstante || esVariableLineal ? Math.min(tol, 1e-8) : Math.max(tol, 1e-5),
      maxNivel: 10,
      refAnalitica: refIntegralFrenado
    });
    const distFrenadoCalculada = simp.valor;
    const distTotalCalculada = dr + distFrenadoCalculada;
    const margen = p.d_disp - distTotalCalculada;
    const sens = Errores.sensibilidad(dTotalRef ?? distTotalCalculada, dr * 1.01 + (p.v0 * 1.01) ** 2 / (2 * Math.max(p.a0, 1e-6)), p.v0, p.v0 * 1.01);
    const reaccionPts = [];
    if (p.tr > 0) {
      const pasosR = Math.max(1, Math.round(p.tr / p.h));
      for (let i = 0; i < pasosR; i++) {
        const ti = i * p.tr / pasosR;
        reaccionPts.push({
          t: ti,
          x: p.x0 + p.v0 * ti,
          v: p.v0,
          a: 0
        });
      }
    }
    const seriePrincipal = [
      ...reaccionPts.map((pt) => ({
        t: pt.t,
        x_rk4: pt.x,
        v_rk4: pt.v,
        a_rk4: pt.a
      })),
      ...rk4.trayectoria.map((pt) => ({
        t: pt.t,
        x_rk4: pt.Y[0],
        v_rk4: pt.Y[1],
        a_rk4: pt.Y[1] > 0 ? -accel(pt.Y[1]) : 0
      }))
    ];
    const serieRk2 = [
      ...reaccionPts.map((pt) => ({
        t: pt.t,
        x_rk2: pt.x,
        v_rk2: pt.v
      })),
      ...rk2.trayectoria.map((pt) => ({
        t: pt.t,
        x_rk2: pt.Y[0],
        v_rk2: pt.Y[1]
      }))
    ];
    const todasEjecuciones = [
      rk2,
      rk4,
      bis,
      newt,
      sec,
      trap,
      simp,
      romb
    ];
    const filtradas = filtrarMetodos(todasEjecuciones, options.metodosSeleccionados);
    const refTexto = refAnaliticaFn ? `Anal\xEDtica: t_total=${tTotalRef?.toFixed(4)}\xA0s, d_f=${dfRef?.toFixed(4)}\xA0m, d_total=${dTotalRef?.toFixed(4)}\xA0m` : `Referencia num\xE9rica RK4 paso fino (h=${Math.min(5e-3, p.h / 20).toFixed(4)}): t_total\u2248${refNumericaTStop?.toFixed(4)}\xA0s, d_f\u2248${refNumericaDf?.toFixed(4)}\xA0m`;
    const gapVar = esVariableLineal ? p.a0 - p.kLin * p.v0 : null;
    return {
      caso_id: 1,
      tipo_escenario: tipo,
      parametros: p,
      paso_usado: p.h,
      tol_usada: tol,
      resumen_fisico: {
        tr: p.tr,
        tf: Math.max(0, tLim - p.tr),
        t_total: tLim,
        dr,
        df: distFrenadoCalculada,
        d_total: distTotalCalculada,
        d_disp: p.d_disp,
        margen
      },
      fuente_datos: p.fuente,
      graficos: {
        serie_principal: seriePrincipal,
        comparacion_rk2: serieRk2
      },
      ejecuciones: filtradas.map((m) => ({
        ...m,
        resumen: {
          referencia: refTexto,
          valor: m.estado_final ?? m.raiz ?? m.valor,
          metrica_error: m.metrica_error || {
            sensibilidad: sens
          },
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO" ? `En dv/dt = \u2212(a\u2080 \u2212 k\xB7v), cuando v\u2080 = ${p.v0}\xA0m/s se acerca a a\u2080/k = ${vc.toFixed(3)}\xA0m/s, el margen a\u2080 \u2212 k\xB7v\u2080 = ${gapVar?.toFixed(4)} tiende a 0 y la sensibilidad \u2202t_f/\u2202v\u2080 = 1/(a\u2080\u2212k\xB7v\u2080) = ${(1 / Math.max(gapVar || 1e-6, 1e-6)).toFixed(1)}\xA0s/(m/s) crece exponencialmente. RK4, ra\xEDces e integraci\xF3n coinciden con la soluci\xF3n anal\xEDtica cerrada.` : "RK4 y Romberg alcanzan convergencia de alto orden O(h\u2074) sobre la etapa de frenado, mientras Bisecci\xF3n, Newton-Raphson y Secante convergen al mismo instante v(t)=0.",
            problema: `Etapa de reacci\xF3n: ${dr.toFixed(2)}\xA0m en ${p.tr.toFixed(2)}\xA0s. Etapa de frenado: ${distFrenadoCalculada.toFixed(2)}\xA0m en ${(tLim - p.tr).toFixed(2)}\xA0s. Distancia total: ${distTotalCalculada.toFixed(2)}\xA0m en ${tLim.toFixed(2)}\xA0s frente a ${p.d_disp}\xA0m disponibles (margen: ${margen.toFixed(2)}\xA0m). ${margen < 0 ? "ALERTA DE SEGURIDAD: la cabina sobrepasa la v\xEDa disponible." : "Operaci\xF3n segura con margen de frenado adecuado."}`
          }
        }
      }))
    };
  },
  deterioroMecanico(tipo = "NORMAL", customParams = {}, options = {}) {
    const presets = {
      NORMAL: {
        D0: 0.1,
        alpha: 0.02,
        beta: 1e-3,
        D_umbral: 0.5,
        epsSPD: 3.5,
        fuente: "Anal\xEDtico: D(t)=D\u2080+\u03B1t+\u03B2t\xB2 y matriz SPD estrictamente diagonal dominante"
      },
      ESTRES: {
        D0: 0.15,
        alpha: 0.03,
        beta: 15e-4,
        D_umbral: 0.5,
        epsSPD: 2.5,
        fuente: "Sint\xE9tico: desgaste acelerado y matriz SPD m\xE1s exigente (diagonal dominante)"
      },
      MAL_CONDICIONADO: {
        D0: 0.499,
        alpha: 1e-4,
        beta: 1e-6,
        D_umbral: 0.5,
        epsSPD: 1e-4,
        fuente: "Subexperimento: D\u2032(t*) peque\xF1a (condici\xF3n 1/|D\u2032| elevada) + matriz SPD sin dominancia diagonal (\u03BA elevado)"
      }
    };
    const p = {
      ...presets[tipo],
      ...customParams
    };
    const tol = options.tol !== void 0 && Number.isFinite(options.tol) && options.tol > 0 ? options.tol : 1e-8;
    const f = (t) => p.D0 + p.alpha * t + p.beta * t * t - p.D_umbral;
    const df = (t) => p.alpha + 2 * p.beta * t;
    let tRef = null;
    if (p.beta === 0) {
      tRef = p.alpha > 0 ? (p.D_umbral - p.D0) / p.alpha : null;
    } else {
      const disc = p.alpha * p.alpha - 4 * p.beta * (p.D0 - p.D_umbral);
      if (disc >= 0) {
        const r1 = (-p.alpha - Math.sqrt(disc)) / (2 * p.beta);
        const r2 = (-p.alpha + Math.sqrt(disc)) / (2 * p.beta);
        const pos = [
          r1,
          r2
        ].filter((r) => r >= 0);
        tRef = pos.length > 0 ? Math.min(...pos) : null;
      }
    }
    const bLim = tRef && tRef > 0 ? Math.max(50, Math.ceil(tRef * 2)) : 50;
    const semilla = tRef && tRef > 0 ? Math.max(1, tRef * 0.7) : 10;
    const bis = Raices.biseccion(f, 0, bLim, {
      tol,
      refAnalitica: tRef
    });
    const newt = Raices.newtonRaphson(f, df, semilla, {
      tol,
      refAnalitica: tRef
    });
    const sec = Raices.secante(f, 1, Math.min(bLim, Math.max(5, semilla * 1.3)), {
      tol,
      refAnalitica: tRef
    });
    const A = Array.from({
      length: 4
    }, (_, i) => Array.from({
      length: 4
    }, (_2, j) => i === j ? 1 + p.epsSPD : 1));
    const xExacta = [
      1,
      1,
      1,
      1
    ];
    const b = A.map((row) => row.reduce((s, v, j) => s + v * xExacta[j], 0));
    const kappaReal = condicionInf2(A);
    const jac = SistemasLineales.jacobi(A, b, {
      tol,
      xRef: xExacta,
      maxIter: 300
    });
    const gs = SistemasLineales.gaussSeidel(A, b, {
      tol,
      xRef: xExacta,
      maxIter: 300
    });
    const lu = SistemasLineales.luDirecto(A, b, {
      xRef: xExacta
    });
    const gc = SistemasLineales.gradienteConjugadoSPD(A, b, {
      tol,
      xRef: xExacta,
      maxIter: 500
    });
    const tMaxGrafico = tRef && tRef > 0 ? Math.min(200, Math.ceil(tRef * 1.3)) : 30;
    const curva = Array.from({
      length: 31
    }, (_, i) => {
      const t = Number((i * tMaxGrafico / 30).toFixed(2));
      return {
        t,
        D: p.D0 + p.alpha * t + p.beta * t * t,
        umbral: p.D_umbral
      };
    });
    const derivRaiz = tRef !== null ? Math.abs(df(tRef)) : 0;
    const condRaiz = derivRaiz > 0 ? 1 / derivRaiz : Infinity;
    const metodos = filtrarMetodos([
      bis,
      newt,
      sec,
      jac,
      gs,
      lu,
      gc
    ], options.metodosSeleccionados);
    return {
      caso_id: 2,
      tipo_escenario: tipo,
      parametros: p,
      tol_usada: tol,
      fuente_datos: p.fuente,
      graficos: {
        curva_deterioro: curva
      },
      ejecuciones: metodos.map((m) => ({
        ...m,
        resumen: {
          referencia: tRef !== null ? `t*=${tRef.toFixed(6)}\xA0d\xEDas (1/|D\u2032|=${condRaiz.toFixed(2)}), x*=[1;1;1;1], \u03BA\u221E(A)=${kappaReal.toExponential(2)}` : "Sin ra\xEDz real positiva; x*=[1;1;1;1]",
          valor: m.raiz ?? m.solucion,
          metrica_error: {
            ...m.metrica_error,
            kappa_inf: kappaReal
          },
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO" ? `D\u2032(t*) = ${derivRaiz.toExponential(3)} produce condici\xF3n absoluta 1/|D\u2032| \u2248 ${condRaiz.toFixed(1)}\xA0d\xEDas por unidad de umbral. En el sistema SPD 4\xD74 (\u03BA\u221E(A) = ${kappaReal.toExponential(2)}), al perderse la dominancia diagonal Jacobi diverge y Gauss-Seidel se ralentiza, mientras Gradiente Conjugado y LU resuelven el sistema SPD.` : `Newton-Raphson y Secante convergen r\xE1pidamente a t* = ${tRef?.toFixed(6) ?? "\u2014"}\xA0d\xEDas. En el sistema SPD bien condicionado (\u03BA\u221E(A) = ${kappaReal.toFixed(2)}), los cuatro m\xE9todos (Jacobi, Gauss-Seidel, LU y Gradiente Conjugado) convergen a x*=[1;1;1;1].`,
            problema: tRef !== null ? `El indicador de desgaste alcanza el umbral D=${p.D_umbral} en t* \u2248 ${tRef.toFixed(2)}\xA0d\xEDas. Retrasar el mantenimiento m\xE1s all\xE1 de este punto incrementa la exposici\xF3n operativa; se recomienda inspecci\xF3n preventiva antes de t \u2248 ${(tRef * 0.8).toFixed(2)}\xA0d\xEDas.` : "El nivel de desgaste no alcanza el umbral de mantenimiento en el horizonte evaluado."
          }
        }
      }))
    };
  },
  oscilacionesViento(tipo = "NORMAL", customParams = {}, options = {}) {
    const presets = {
      NORMAL: {
        m: 100,
        c: 20,
        k: 400,
        F0: 0,
        omegaF: 0,
        x0: 0.5,
        v0: 0,
        h: 0.05,
        tMax: 10,
        fuente: "Anal\xEDtico: vibraci\xF3n libre subamortiguada F(t)=0"
      },
      ESTRES: {
        m: 100,
        c: 10,
        k: 400,
        F0: 350,
        omegaF: 2,
        x0: 0.1,
        v0: 0,
        h: 0.05,
        tMax: 25,
        fuente: "Sint\xE9tico: r\xE1faga resonante \u03C9_F = \u03C9\u2080 = 2 rad/s"
      },
      MAL_CONDICIONADO: {
        m: 1,
        c: 5,
        k: 2500,
        F0: 0,
        omegaF: 0,
        x0: 1,
        v0: 0,
        h: 0.035,
        tMax: 2,
        fuente: "Subexperimento: sistema r\xEDgido (stiff) k/m=2500 con paso h=0.035 s"
      }
    };
    const p = {
      ...presets[tipo],
      ...customParams
    };
    if (options.h !== void 0 && Number.isFinite(options.h) && options.h > 0) {
      p.h = options.h;
    }
    const tol = options.tol !== void 0 && Number.isFinite(options.tol) && options.tol > 0 ? options.tol : 1e-7;
    const F = (t, [x, v]) => {
      const fExt = p.F0 * Math.sin(p.omegaF * t);
      return [
        v,
        (fExt - p.c * v - p.k * x) / p.m
      ];
    };
    const w0 = Math.sqrt(p.k / p.m);
    const zeta = p.c / (2 * Math.sqrt(p.k * p.m));
    const wd = zeta < 1 ? w0 * Math.sqrt(1 - zeta * zeta) : 0;
    const refAnaliticaFn = p.F0 === 0 && zeta < 1 ? (t) => {
      const env = Math.exp(-zeta * w0 * t);
      const C1 = p.x0;
      const C2 = (p.v0 + zeta * w0 * p.x0) / (wd || 1);
      const cosW = Math.cos(wd * t);
      const sinW = Math.sin(wd * t);
      const x = env * (C1 * cosW + C2 * sinW);
      const v = env * ((-zeta * w0 * C1 + wd * C2) * cosW + (-zeta * w0 * C2 - wd * C1) * sinW);
      return [
        x,
        v
      ];
    } : null;
    const rk2 = EDO.rk2Heun(F, 0, [
      p.x0,
      p.v0
    ], p.tMax, p.h, {
      refAnaliticaFn
    });
    const rk4 = EDO.rk4Clasico(F, 0, [
      p.x0,
      p.v0
    ], p.tMax, p.h, {
      refAnaliticaFn
    });
    const tsOsc = rk4.trayectoria.map((pt) => pt.t);
    const xsOsc = rk4.trayectoria.map((pt) => pt.Y[0]);
    const splX = Interpolacion.splinesCubicos(tsOsc, xsOsc);
    const x2Fn = (t) => splX.evaluar(t) ** 2;
    let refIntegral;
    if (refAnaliticaFn) {
      refIntegral = Integracion.simpson13Compuesto((t) => refAnaliticaFn(t)[0] ** 2, 0, p.tMax, 2e3).valor;
    } else {
      const hFino = Math.min(5e-3, p.h / 10);
      const rk4Fino = EDO.rk4Clasico(F, 0, [
        p.x0,
        p.v0
      ], p.tMax, hFino);
      const splFino = Interpolacion.splinesCubicos(rk4Fino.trayectoria.map((pt) => pt.t), rk4Fino.trayectoria.map((pt) => pt.Y[0]));
      refIntegral = Integracion.simpson13Compuesto((t) => splFino.evaluar(t) ** 2, 0, p.tMax, 2e3).valor;
    }
    const trap = Integracion.trapecioCompuesto(x2Fn, 0, p.tMax, 200, {
      refAnalitica: refIntegral
    });
    const simp = Integracion.simpson13Compuesto(x2Fn, 0, p.tMax, 200, {
      refAnalitica: refIntegral
    });
    const romb = Integracion.romberg(x2Fn, 0, p.tMax, {
      tol: Math.max(tol, Math.max(1, Math.abs(refIntegral)) * 1e-5),
      maxNivel: 11,
      refAnalitica: refIntegral
    });
    const ampMax = Math.max(...rk4.trayectoria.map((pt) => Math.abs(pt.Y[0])));
    const metodos = filtrarMetodos([
      rk2,
      rk4,
      trap,
      simp,
      romb
    ], options.metodosSeleccionados);
    return {
      caso_id: 3,
      tipo_escenario: tipo,
      parametros: p,
      paso_usado: p.h,
      tol_usada: tol,
      fuente_datos: p.fuente,
      graficos: {
        oscilacion_rk4: rk4.trayectoria.map((pt) => ({
          t: pt.t,
          x_rk4: pt.Y[0],
          v_rk4: pt.Y[1]
        })),
        oscilacion_rk2: rk2.trayectoria.map((pt) => ({
          t: pt.t,
          x_rk2: pt.Y[0],
          v_rk2: pt.Y[1]
        }))
      },
      ejecuciones: metodos.map((m) => ({
        ...m,
        resumen: {
          referencia: refAnaliticaFn ? `Anal\xEDtica subamortiguada: \u03C9\u2080=${w0.toFixed(2)}\xA0rad/s, \u03B6=${zeta.toFixed(3)}, \u222Bx\xB2dt\u2248${refIntegral.toFixed(5)}` : `Referencia num\xE9rica RK4 paso fino: \u222Bx\xB2dt\u2248${refIntegral.toFixed(4)}\xA0m\xB2\xB7s`,
          valor: Array.isArray(m.estado_final) ? m.estado_final[0] : m.valor,
          metrica_error: m.metrica_error,
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO" ? `En r\xE9gimen r\xEDgido (\u03C9\u2080=${w0.toFixed(1)}\xA0rad/s, h\xB7\u03C9\u2080=${(p.h * w0).toFixed(2)}), el m\xE9todo expl\xEDcito RK2 excede su regi\xF3n de estabilidad y diverge, mientras RK4 permanece estable y la cuadratura sobre la trayectoria spline converge.` : "RK4 modela el oscilador con error de fase de orden O(h\u2074) frente a RK2 O(h\xB2); Trapecio, Simpson 1/3 y Romberg convergen consistentemente al valor de \u222Bx(t)\xB2 dt.",
            problema: `Amplitud m\xE1xima de oscilaci\xF3n: ${ampMax.toFixed(3)}\xA0m; \xEDndice acumulado de vibraci\xF3n \u222Bx\xB2dt \u2248 ${simp.valor.toFixed(4)}\xA0m\xB2\xB7s. ${ampMax > 0.8 ? "RIESGO ESTRUCTURAL: la cercan\xEDa a resonancia o amplitud exige reducir la velocidad del cable ante viento sostenido." : "Oscilaci\xF3n tolerable dentro del perfil estructural."}`
          }
        }
      }))
    };
  },
  reconstruccionSensores(tipo = "NORMAL", customParams = {}, options = {}) {
    const presets = {
      NORMAL: {
        nNodos: 7,
        a: 0,
        b: Math.PI,
        fnTipo: "sin",
        sigma: 0,
        semilla: null,
        umbral: 0.85,
        fuente: "Anal\xEDtico: muestreo de y(t)=sin(t) sin ruido con 20 puntos ocultos"
      },
      ESTRES: {
        nNodos: 9,
        a: 0,
        b: Math.PI,
        fnTipo: "sin",
        sigma: 0.05,
        semilla: 12345,
        umbral: 0.85,
        fuente: "Sint\xE9tico: se\xF1al y(t)=sin(t)+\u03B5_i con ruido gaussiano N(0, 0.05\xB2) reproducible (semilla 12345)"
      },
      MAL_CONDICIONADO: {
        nNodos: 13,
        a: -1,
        b: 1,
        fnTipo: "runge",
        sigma: 0,
        semilla: null,
        umbral: 0.5,
        fuente: "Subexperimento: Fen\xF3meno de Runge f(t)=1/(1+25t\xB2) en nodos equiespaciados"
      }
    };
    const p = {
      ...presets[tipo],
      ...customParams
    };
    const tol = options.tol !== void 0 && Number.isFinite(options.tol) && options.tol > 0 ? options.tol : 1e-7;
    const fReal = (t) => p.fnTipo === "sin" ? Math.sin(t) : 1 / (1 + 25 * t * t);
    const xs = Array.from({
      length: p.nNodos
    }, (_, i) => p.a + i * (p.b - p.a) / (p.nNodos - 1));
    const ruidos = p.sigma > 0 && p.semilla !== null ? ruidoGaussianoReproducible(xs.length, p.sigma, p.semilla) : Array(xs.length).fill(0);
    const ys = xs.map((t, i) => fReal(t) + ruidos[i]);
    const V = xs.map((t) => xs.map((_, j) => Math.pow(t, j)));
    const kappaV = condicionInf2(V);
    const puntosOcultos = Array.from({
      length: 20
    }, (_, i) => p.a + (i + 0.5) * (p.b - p.a) / 20);
    const refsOcultos = puntosOcultos.map(fReal);
    const lag = Interpolacion.lagrange(xs, ys, puntosOcultos, {
      refsAnaliticas: refsOcultos
    });
    const newt = Interpolacion.newton(xs, ys, puntosOcultos, {
      refsAnaliticas: refsOcultos
    });
    const spl = Interpolacion.splinesCubicos(xs, ys, puntosOcultos, {
      refsAnaliticas: refsOcultos
    });
    const maxErr = (preds) => Math.max(...preds.map((v, i) => Math.abs(v - refsOcultos[i])));
    const errLag = maxErr(lag.predicciones);
    const errNewt = maxErr(newt.predicciones);
    const errSpl = maxErr(spl.predicciones);
    const fUmbral = (t) => spl.evaluar(t) - p.umbral;
    const dfUmbral = (t) => {
      const eps = 1e-5;
      const tL = Math.max(p.a, t - eps);
      const tR = Math.min(p.b, t + eps);
      return (spl.evaluar(tR) - spl.evaluar(tL)) / Math.max(tR - tL, 1e-9);
    };
    let subA = p.a;
    let subB = p.b;
    const nScan = 200;
    let fPrev = fUmbral(subA);
    for (let i = 1; i <= nScan; i++) {
      const tCur = p.a + i * (p.b - p.a) / nScan;
      const fCur = fUmbral(tCur);
      if (fPrev * fCur <= 0) {
        subA = p.a + (i - 1) * (p.b - p.a) / nScan;
        subB = tCur;
        break;
      }
      fPrev = fCur;
    }
    const refCruceAnalitico = p.fnTipo === "sin" && Math.abs(p.umbral) <= 1 ? Math.asin(p.umbral) : p.fnTipo === "runge" && p.umbral > 0 && p.umbral <= 1 ? -Math.sqrt((1 / p.umbral - 1) / 25) : null;
    const cruceBis = Raices.biseccion(fUmbral, subA, subB, {
      tol,
      refAnalitica: refCruceAnalitico
    });
    const cruceNewt = Raices.newtonRaphson(fUmbral, dfUmbral, (subA + subB) / 2, {
      tol,
      refAnalitica: refCruceAnalitico
    });
    const cruceSec = Raices.secante(fUmbral, subA, subB, {
      tol,
      refAnalitica: refCruceAnalitico
    });
    const metodosBase = [
      {
        ...lag,
        metrica_error: {
          error_max_reconstruccion: errLag,
          error_abs: errLag,
          kappa_inf: kappaV
        }
      },
      {
        ...newt,
        metrica_error: {
          error_max_reconstruccion: errNewt,
          error_abs: errNewt,
          kappa_inf: kappaV
        }
      },
      {
        ...spl,
        metrica_error: {
          error_max_reconstruccion: errSpl,
          error_abs: errSpl,
          kappa_inf: kappaV
        }
      },
      cruceBis,
      cruceNewt,
      cruceSec
    ];
    const metodos = filtrarMetodos(metodosBase, options.metodosSeleccionados);
    return {
      caso_id: 4,
      tipo_escenario: tipo,
      parametros: p,
      tol_usada: tol,
      fuente_datos: p.fuente,
      graficos: {
        reconstruccion: puntosOcultos.map((t, i) => ({
          t,
          real: refsOcultos[i],
          lagrange: lag.predicciones[i],
          newton: newt.predicciones[i],
          spline: spl.predicciones[i]
        })),
        errores_comparacion: [
          {
            metodo: "Lagrange",
            error_max: errLag
          },
          {
            metodo: "Newton",
            error_max: errNewt
          },
          {
            metodo: "Splines C\xFAbicos",
            error_max: errSpl
          }
        ]
      },
      ejecuciones: metodos.map((m) => ({
        ...m,
        resumen: {
          referencia: `Se\xF1al sint\xE9tica ${p.fnTipo} en [${p.a}, ${p.b.toFixed(2)}] \xB7 \u03BA\u221E(V)=${kappaV.toExponential(2)}`,
          valor: m.raiz ?? {
            error_max: m.metrica_error?.error_max_reconstruccion
          },
          metrica_error: m.metrica_error,
          interpretacion: {
            matematica: tipo === "MAL_CONDICIONADO" ? `Fen\xF3meno de Runge demostrado: polinomios globales de grado ${p.nNodos - 1} (\u03BA\u221E(V)=${kappaV.toExponential(2)}) oscilan fuertemente en los extremos (error m\xE1x = ${errLag.toFixed(3)}), mientras los Splines C\xFAbicos se mantienen estables (error m\xE1x = ${errSpl.toFixed(4)}).` : tipo === "ESTRES" ? `Ante ruido gaussiano \u03C3=${p.sigma}, los polinomios globales amplifican la perturbaci\xF3n entre nodos (error m\xE1x = ${errLag.toFixed(4)}), mientras Splines C\xFAbicos acota la distorsi\xF3n local (error m\xE1x = ${errSpl.toFixed(4)}).` : "Lagrange y Newton coinciden algebraicamente (diferencia solo por redondeo en punto flotante); Splines C\xFAbicos garantiza suavidad C\xB2 por tramos.",
            problema: `Reconstrucci\xF3n de telemetr\xEDa de sensores: Splines C\xFAbicos es el m\xE9todo recomendado para mitigar p\xE9rdida de paquetes${cruceBis.convergio ? `; cruce del umbral (${p.umbral}) sobre la se\xF1al reconstruida detectado en t \u2248 ${cruceBis.raiz.toFixed(4)}\xA0s.` : " (sin cruce de umbral en el intervalo)."}`
          }
        }
      }))
    };
  }
};

// ts/persistencia.ts
var PersistenciaAPI = {
  servidorDisponible: null,
  async verificarServidor() {
    if (this.servidorDisponible !== null) return this.servidorDisponible;
    try {
      const res = await fetch("/api/simulaciones", {
        method: "GET"
      });
      this.servidorDisponible = res.ok;
    } catch {
      this.servidorDisponible = false;
    }
    return this.servidorDisponible;
  },
  async guardarSimulacion(payload) {
    const hayServidor = await this.verificarServidor();
    if (hayServidor) {
      try {
        const res = await fetch("/api/simulaciones", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error(await res.text());
        return await res.json();
      } catch (err) {
        console.warn("Fallo guardado en SQLite, guardando en respaldo local:", err);
      }
    }
    const localDb = JSON.parse(localStorage.getItem("simtele_historial_s2") || "[]");
    const nuevoId = localDb.length > 0 ? Math.max(...localDb.map((s) => s.id)) + 1 : 1;
    const registro = {
      id: nuevoId,
      caso_id: payload.caso_id,
      caso_nombre: payload.caso_id === 1 ? "Detenci\xF3n de emergencia" : payload.caso_id === 2 ? "Deterioro mec\xE1nico" : payload.caso_id === 3 ? "Oscilaciones por viento" : "Reconstrucci\xF3n de sensores",
      escenario_tipo: payload.tipo_escenario,
      fecha: (/* @__PURE__ */ new Date()).toLocaleString(),
      usuario_equipo: payload.usuario_equipo || "Estacion-Local",
      estado: payload.estado || "COMPLETADA",
      parametros: payload.parametros,
      parametros_json: JSON.stringify(payload.parametros),
      fuente_datos: payload.fuente_datos,
      ejecuciones: payload.ejecuciones
    };
    localDb.unshift(registro);
    localStorage.setItem("simtele_historial_s2", JSON.stringify(localDb.slice(0, 50)));
    return {
      ok: true,
      simulacion_id: nuevoId,
      modo: "localStorage"
    };
  },
  async listarHistorial(filtros = {}) {
    const hayServidor = await this.verificarServidor();
    if (hayServidor) {
      try {
        const params = new URLSearchParams();
        if (filtros.caso_id) params.set("caso_id", filtros.caso_id);
        if (filtros.tipo) params.set("tipo", filtros.tipo);
        const res = await fetch(`/api/simulaciones?${params.toString()}`);
        if (res.ok) return await res.json();
      } catch (err) {
        console.warn("Error leyendo historial del servidor:", err);
      }
    }
    let localDb = JSON.parse(localStorage.getItem("simtele_historial_s2") || "[]");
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
      caso_nombre: s.caso_nombre
    }));
  },
  async obtenerSimulacion(id) {
    const hayServidor = await this.verificarServidor();
    if (hayServidor) {
      try {
        const res = await fetch(`/api/simulaciones/${id}`);
        if (res.ok) return await res.json();
      } catch (err) {
        console.warn("Error obteniendo simulaci\xF3n del servidor:", err);
      }
    }
    const localDb = JSON.parse(localStorage.getItem("simtele_historial_s2") || "[]");
    const encontrada = localDb.find((s) => s.id === Number(id));
    if (!encontrada) throw new Error("Simulaci\xF3n no encontrada en historial");
    return encontrada;
  },
  verificarCoincidencia(valorGuardado, valorRecalculado, tolerancia = 1e-9) {
    const v1 = Number(valorGuardado);
    const v2 = Number(valorRecalculado);
    if (Number.isNaN(v1) || Number.isNaN(v2)) {
      return {
        coincide: false,
        diferencia: NaN,
        tolerancia
      };
    }
    const diff = Math.abs(v1 - v2);
    return {
      coincide: diff <= tolerancia,
      diferencia: diff,
      tolerancia
    };
  }
};

// ts/ui-semana2.ts
var chartPrincipal = null;
var chartErrores = null;
var simulacionActual = null;
var pasoEditadoManualmente = false;
var oscEditadoManualmente = false;
function byId(id) {
  return document.getElementById(id);
}
function animarPanelSuave(el) {
  if (!el) return;
  const jq = window.jQuery || window.$;
  if (jq) {
    jq(el).hide();
    jq(el).fadeIn(180);
  }
}
function parseEscenarioFromSelect(raw) {
  const esc2 = (raw || "NORMAL").toUpperCase();
  if (esc2.includes("MAL")) return "MAL_CONDICIONADO";
  if (esc2.includes("ESTRES")) return "ESTRES";
  return "NORMAL";
}
function extraerValorNumerico(val) {
  if (typeof val === "number") return [
    val
  ];
  if (Array.isArray(val)) return val.map(Number);
  if (val && typeof val === "object") {
    const obj = val;
    if (obj.error_max !== void 0) return [
      Number(obj.error_max)
    ];
    if (obj.x !== void 0) return [
      Number(obj.x)
    ];
  }
  return [
    Number(val)
  ];
}
function mostrarBannerEstado(id, mensajeHTML, tipo = "info") {
  const el = byId(id);
  if (!el) return;
  el.className = `sim-banner sim-banner--${tipo}`;
  el.innerHTML = mensajeHTML;
  el.hidden = false;
  animarPanelSuave(el);
}
function sincronizarVisibilidadModulo(casoId) {
  for (let i = 1; i <= 4; i++) {
    const tab = byId(`tab-sim-mod-${i}`);
    const params = byId(`params-mod-${i}`);
    const info = byId(`info-mod-${i}`);
    const analisis = byId(`analisis-s1-mod-${i}`);
    const activo = i === casoId;
    if (tab) {
      tab.setAttribute("aria-selected", String(activo));
    }
    if (params) {
      params.hidden = !activo;
      if (activo) animarPanelSuave(params);
    }
    if (info) {
      info.hidden = !activo;
    }
    if (analisis) {
      analisis.hidden = !activo;
    }
  }
}
function sincronizarSubpanelM1(tipo) {
  const bloqueConst = byId("m1-campos-constante");
  const bloqueMal = byId("m1-campos-mal");
  const esMal = tipo === "MAL_CONDICIONADO";
  if (bloqueConst) bloqueConst.hidden = esMal;
  if (bloqueMal) bloqueMal.hidden = !esMal;
}
function cargarPresetsEnInputs(casoId, tipo) {
  const setInput = (id, val) => {
    const el = byId(id);
    if (el) el.value = String(val);
  };
  if (casoId === 1) {
    sincronizarSubpanelM1(tipo);
    const selS1 = byId("escenario-detencion");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO" ? "mal" : tipo === "ESTRES" ? "estres" : "normal";
    }
    if (tipo === "NORMAL") {
      setInput("det-x0", 0);
      setInput("det-v0", 10);
      setInput("det-tr", 1);
      setInput("det-a", 1.5);
      setInput("det-disponible", 80);
    } else if (tipo === "ESTRES") {
      setInput("det-x0", 0);
      setInput("det-v0", 14);
      setInput("det-tr", 1.5);
      setInput("det-a", 1);
      setInput("det-disponible", 120);
    } else {
      setInput("mal-a0", 1.5);
      setInput("mal-k", 0.14);
      setInput("mal-v0", 10.7);
      setInput("mal-tr", 1);
      setInput("mal-disponible", 500);
    }
  } else if (casoId === 2) {
    const selS1 = byId("escenario-deterioro");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO" ? "mal" : tipo === "ESTRES" ? "estres" : "normal";
      selS1.dispatchEvent(new Event("change"));
    }
    if (tipo === "NORMAL") {
      setInput("der-d0", 0.1);
      setInput("der-alpha", 0.02);
      setInput("der-beta", 1e-3);
      setInput("der-umbral", 0.5);
    } else if (tipo === "ESTRES") {
      setInput("der-d0", 0.15);
      setInput("der-alpha", 0.03);
      setInput("der-beta", 15e-4);
      setInput("der-umbral", 0.5);
    } else {
      setInput("der-d0", 0.499);
      setInput("der-alpha", 1e-4);
      setInput("der-beta", 1e-6);
      setInput("der-umbral", 0.5);
    }
  } else if (casoId === 3) {
    oscEditadoManualmente = false;
    const selS1 = byId("escenario-oscilaciones");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO" ? "mal" : tipo === "ESTRES" ? "estres" : "normal";
    }
    if (tipo === "NORMAL") {
      setInput("osc-m", 100);
      setInput("osc-c", 20);
      setInput("osc-k", 400);
      setInput("osc-f0", 0);
      setInput("osc-w", 0);
      setInput("osc-x0", 0.5);
      setInput("osc-v0", 0);
    } else if (tipo === "ESTRES") {
      setInput("osc-m", 100);
      setInput("osc-c", 10);
      setInput("osc-k", 400);
      setInput("osc-f0", 350);
      setInput("osc-w", 2);
      setInput("osc-x0", 0.1);
      setInput("osc-v0", 0);
    } else {
      setInput("osc-m", 1);
      setInput("osc-c", 5);
      setInput("osc-k", 2500);
      setInput("osc-f0", 0);
      setInput("osc-w", 0);
      setInput("osc-x0", 1);
      setInput("osc-v0", 0);
    }
  } else if (casoId === 4) {
    const selS1 = byId("escenario-sensores");
    if (selS1) {
      selS1.value = tipo === "MAL_CONDICIONADO" ? "mal" : tipo === "ESTRES" ? "estres" : "normal";
      selS1.dispatchEvent(new Event("change"));
    }
    if (tipo === "NORMAL") {
      setInput("sen-nodos", 7);
      setInput("sen-umbral", 0.85);
    } else if (tipo === "ESTRES") {
      setInput("sen-nodos", 9);
      setInput("sen-umbral", 0.85);
    } else {
      setInput("sen-nodos", 13);
      setInput("sen-umbral", 0.5);
    }
  }
}
function restaurarParametrosEnInputs(casoId, tipo, params) {
  cargarPresetsEnInputs(casoId, tipo);
  const setIf = (id, key) => {
    if (params[key] !== void 0 && params[key] !== null) {
      const el = byId(id);
      if (el) el.value = String(params[key]);
    }
  };
  if (casoId === 1) {
    if (tipo === "MAL_CONDICIONADO") {
      setIf("mal-a0", "a0");
      setIf("mal-k", "kLin");
      setIf("mal-v0", "v0");
      setIf("mal-tr", "tr");
      setIf("mal-disponible", "d_disp");
    } else {
      setIf("det-x0", "x0");
      setIf("det-v0", "v0");
      setIf("det-tr", "tr");
      setIf("det-a", "a0");
      setIf("det-disponible", "d_disp");
    }
  } else if (casoId === 2) {
    setIf("der-d0", "D0");
    setIf("der-alpha", "alpha");
    setIf("der-beta", "beta");
    setIf("der-umbral", "D_umbral");
  } else if (casoId === 3) {
    setIf("osc-m", "m");
    setIf("osc-c", "c");
    setIf("osc-k", "k");
    setIf("osc-f0", "F0");
    setIf("osc-w", "omegaF");
    setIf("osc-x0", "x0");
    setIf("osc-v0", "v0");
  } else if (casoId === 4) {
    setIf("sen-nodos", "nNodos");
    setIf("sen-umbral", "umbral");
  }
}
function leerParamsModuloActivo(casoId, tipo) {
  if (casoId === 1) {
    if (tipo === "MAL_CONDICIONADO") {
      const a02 = Number(byId("mal-a0")?.value);
      const kLin = Number(byId("mal-k")?.value);
      const v02 = Number(byId("mal-v0")?.value);
      const tr2 = Number(byId("mal-tr")?.value);
      const d_disp2 = Number(byId("mal-disponible")?.value);
      if (![
        a02,
        kLin,
        v02,
        tr2,
        d_disp2
      ].every(Number.isFinite) || a02 <= 0 || kLin <= 0 || v02 < 0 || v02 >= a02 / kLin || tr2 < 0 || d_disp2 <= 0) {
        return {
          ok: false,
          error: "Revisa los par\xE1metros del subexperimento MAL: a\u2080 > 0, k > 0, 0 \u2264 v\u2080 < a\u2080/k, t_r \u2265 0 y d_disponible > 0."
        };
      }
      return {
        ok: true,
        params: {
          a0: a02,
          kLin,
          kDrag: 0,
          v0: v02,
          tr: tr2,
          d_disp: d_disp2
        }
      };
    }
    const x0 = Number(byId("det-x0")?.value);
    const v0 = Number(byId("det-v0")?.value);
    const tr = Number(byId("det-tr")?.value);
    const a0 = Number(byId("det-a")?.value);
    const d_disp = Number(byId("det-disponible")?.value);
    if (![
      x0,
      v0,
      tr,
      a0,
      d_disp
    ].every(Number.isFinite) || v0 < 0 || tr < 0 || a0 <= 0 || d_disp <= 0) {
      return {
        ok: false,
        error: "Revisa los par\xE1metros del M\xF3dulo 1: v\u2080 \u2265 0, t_r \u2265 0, a\u2080 > 0 y d_disponible > 0."
      };
    }
    return {
      ok: true,
      params: {
        x0,
        v0,
        tr,
        a0,
        d_disp
      }
    };
  }
  if (casoId === 2) {
    const D0 = Number(byId("der-d0")?.value);
    const alpha = Number(byId("der-alpha")?.value);
    const beta = Number(byId("der-beta")?.value);
    const D_umbral = Number(byId("der-umbral")?.value);
    if (![
      D0,
      alpha,
      beta,
      D_umbral
    ].every(Number.isFinite) || D0 < 0 || alpha < 0 || beta < 0 || D_umbral <= 0) {
      return {
        ok: false,
        error: "Revisa los par\xE1metros del M\xF3dulo 2: D\u2080 \u2265 0, \u03B1 \u2265 0, \u03B2 \u2265 0 y D_umbral > 0."
      };
    }
    return {
      ok: true,
      params: {
        D0,
        alpha,
        beta,
        D_umbral
      }
    };
  }
  if (casoId === 3) {
    const m = Number(byId("osc-m")?.value);
    const c = Number(byId("osc-c")?.value);
    const k = Number(byId("osc-k")?.value);
    const F0 = Number(byId("osc-f0")?.value);
    const omegaF = Number(byId("osc-w")?.value);
    const x0 = Number(byId("osc-x0")?.value);
    const v0 = Number(byId("osc-v0")?.value);
    if (![
      m,
      c,
      k,
      F0,
      omegaF,
      x0,
      v0
    ].every(Number.isFinite) || m <= 0 || c < 0 || k <= 0 || F0 < 0 || omegaF < 0) {
      return {
        ok: false,
        error: "Revisa los par\xE1metros del M\xF3dulo 3: m > 0, c \u2265 0, k > 0, F\u2080 \u2265 0 y \u03C9 \u2265 0."
      };
    }
    return {
      ok: true,
      params: oscEditadoManualmente ? {
        m,
        c,
        k,
        F0,
        omegaF,
        x0,
        v0
      } : {}
    };
  }
  const nNodos = Number(byId("sen-nodos")?.value);
  const umbral = Number(byId("sen-umbral")?.value);
  if (!Number.isInteger(nNodos) || nNodos < 3 || nNodos > 25 || !Number.isFinite(umbral)) {
    return {
      ok: false,
      error: "Revisa los par\xE1metros del M\xF3dulo 4: Nodos N entero entre 3 y 25, y umbral num\xE9rico."
    };
  }
  return {
    ok: true,
    params: {
      nNodos,
      umbral
    }
  };
}
function inicializarPanelSemana2() {
  const btnEjecutar = byId("btn-ejecutar-s2");
  const btnGuardar = byId("btn-guardar-s2");
  const btnHistorial = byId("btn-cargar-historial");
  const selectCaso = byId("select-caso");
  const selectEscenario = byId("select-escenario");
  const inputPaso = byId("s2-paso");
  inputPaso?.addEventListener("input", () => {
    pasoEditadoManualmente = true;
  });
  [
    "osc-m",
    "osc-c",
    "osc-k",
    "osc-f0",
    "osc-w",
    "osc-x0",
    "osc-v0"
  ].forEach((id) => {
    byId(id)?.addEventListener("input", () => {
      oscEditadoManualmente = true;
    });
  });
  for (let i = 1; i <= 4; i++) {
    byId(`tab-sim-mod-${i}`)?.addEventListener("click", () => {
      pasoEditadoManualmente = false;
      if (selectCaso) selectCaso.value = String(i);
      const tipo = selectEscenario?.value || "NORMAL";
      sincronizarVisibilidadModulo(i);
      cargarPresetsEnInputs(i, tipo);
      ejecutarYRenderizar(i, tipo);
    });
  }
  document.querySelectorAll("[data-cargar-modulo]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const casoId = Number(btn.dataset.cargarModulo || 1);
      pasoEditadoManualmente = false;
      if (selectCaso) selectCaso.value = String(casoId);
      const tipo = selectEscenario?.value || "NORMAL";
      sincronizarVisibilidadModulo(casoId);
      cargarPresetsEnInputs(casoId, tipo);
      ejecutarYRenderizar(casoId, tipo);
      byId("simulador")?.scrollIntoView({
        behavior: "smooth"
      });
    });
  });
  selectCaso?.addEventListener("change", () => {
    pasoEditadoManualmente = false;
    const casoId = Number(selectCaso.value || 1);
    const tipo = selectEscenario?.value || "NORMAL";
    sincronizarVisibilidadModulo(casoId);
    cargarPresetsEnInputs(casoId, tipo);
    ejecutarYRenderizar(casoId, tipo);
  });
  selectEscenario?.addEventListener("change", () => {
    pasoEditadoManualmente = false;
    const casoId = Number(selectCaso?.value || 1);
    const tipo = selectEscenario.value || "NORMAL";
    cargarPresetsEnInputs(casoId, tipo);
    ejecutarYRenderizar(casoId, tipo);
  });
  const btnOpciones = byId("btn-toggle-opciones");
  const panelOpciones = byId("panel-opciones-num");
  if (btnOpciones && panelOpciones) {
    btnOpciones.addEventListener("click", () => {
      const expanded = btnOpciones.getAttribute("aria-expanded") === "true";
      btnOpciones.setAttribute("aria-expanded", String(!expanded));
      const jq = window.jQuery || window.$;
      if (jq) {
        if (panelOpciones.hidden) {
          panelOpciones.hidden = false;
          jq(panelOpciones).hide();
        }
        jq(panelOpciones).slideToggle(180);
      } else {
        panelOpciones.hidden = expanded;
      }
    });
  }
  btnEjecutar?.addEventListener("click", () => {
    const casoId = Number(selectCaso?.value || 1);
    const tipo = selectEscenario?.value || "NORMAL";
    const lectura = leerParamsModuloActivo(casoId, tipo);
    if (!lectura.ok) {
      mostrarBannerEstado("banner-simulador", lectura.error, "error");
      return;
    }
    const banner = byId("banner-simulador");
    if (banner) banner.hidden = true;
    ejecutarYRenderizar(casoId, tipo, lectura.params);
  });
  btnGuardar?.addEventListener("click", async () => {
    if (!simulacionActual) {
      mostrarBannerEstado("banner-simulador", "Primero ejecuta una simulaci\xF3n antes de guardarla.", "error");
      return;
    }
    btnGuardar.disabled = true;
    const textoPrev = btnGuardar.textContent;
    btnGuardar.textContent = "Guardando...";
    try {
      const resp = await PersistenciaAPI.guardarSimulacion(simulacionActual);
      const modo = resp.modo === "localStorage" ? "Almacenamiento local (offline)" : "SQLite (db/simtele.db)";
      mostrarBannerEstado("banner-simulador", `Simulaci\xF3n guardada con \xE9xito: <strong>#${resp.simulacion_id}</strong> en ${modo}.`, "ok");
      await refrescarHistorial();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      mostrarBannerEstado("banner-simulador", `Error al guardar simulaci\xF3n: ${msg}`, "error");
    } finally {
      btnGuardar.disabled = false;
      btnGuardar.textContent = textoPrev || "Guardar en SQLite";
    }
  });
  btnHistorial?.addEventListener("click", () => {
    void refrescarHistorial();
  });
  byId("btn-filtrar-historial")?.addEventListener("click", () => {
    void refrescarHistorial();
  });
  byId("btn-imprimir-s2")?.addEventListener("click", () => window.print());
  byId("btn-comparar-s2")?.addEventListener("click", compararEscenariosS2);
  byId("tab-res-comparar")?.addEventListener("click", () => {
    compararEscenariosS2();
  });
  byId("tab-res-graficos")?.addEventListener("click", () => {
    setTimeout(() => {
      chartPrincipal?.resize?.();
      chartErrores?.resize?.();
    }, 50);
  });
  window.addEventListener("resize", () => {
    chartPrincipal?.resize?.();
    chartErrores?.resize?.();
  }, {
    passive: true
  });
  configurarNavActiva();
  conectarBotonesModulos();
  sincronizarVisibilidadModulo(1);
  cargarPresetsEnInputs(1, "NORMAL");
  void refrescarHistorial();
  ejecutarYRenderizar(1, "NORMAL");
}
function configurarNavActiva() {
  const navLinks = Array.from(document.querySelectorAll("header.nav .nav__link[href^='#']"));
  if (!navLinks.length) return;
  const mapSec = /* @__PURE__ */ new Map();
  for (const link of navLinks) {
    const id = (link.getAttribute("href") || "").slice(1);
    const sec = id ? document.getElementById(id) : null;
    if (sec) mapSec.set(sec, link);
  }
  if (!mapSec.size) return;
  const marcar = (activo) => {
    for (const l of navLinks) {
      if (l === activo) l.setAttribute("aria-current", "page");
      else l.removeAttribute("aria-current");
    }
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible.length) {
        const link = mapSec.get(visible[0].target) || null;
        if (link) marcar(link);
      }
    }, {
      threshold: [
        0.25,
        0.55
      ]
    });
    mapSec.forEach((_, sec) => io.observe(sec));
  }
  window.addEventListener("scroll", () => {
    const y = window.scrollY + window.innerHeight * 0.35;
    let chosen = null;
    mapSec.forEach((link, sec) => {
      const top = sec.offsetTop;
      if (y >= top) chosen = link;
    });
    marcar(chosen);
  }, {
    passive: true
  });
}
function leerOpcionesS2() {
  const h = Number(byId("s2-paso")?.value);
  const tol = Number(byId("s2-tol")?.value);
  const checkboxes = document.querySelectorAll('#s2-filtro-metodos input[type="checkbox"]');
  const metodosSeleccionados = Array.from(checkboxes).filter((cb) => cb.checked).map((cb) => cb.value);
  return {
    h: pasoEditadoManualmente && Number.isFinite(h) && h > 0 ? h : void 0,
    tol: Number.isFinite(tol) && tol > 0 ? tol : void 0,
    metodosSeleccionados: metodosSeleccionados.length > 0 && metodosSeleccionados.length < checkboxes.length ? metodosSeleccionados : void 0
  };
}
function conectarBotonesModulos() {
  const selSensores = byId("escenario-sensores");
  selSensores?.addEventListener("change", () => {
    const tipo = parseEscenarioFromSelect(selSensores.value);
    cargarPresetsEnInputs(4, tipo);
  });
}
function ejecutarYRenderizar(casoId, tipo, customParams = {}, customOptions = null) {
  const selCaso = byId("select-caso");
  const selEsc = byId("select-escenario");
  if (selCaso) selCaso.value = String(casoId);
  if (selEsc) selEsc.value = tipo;
  sincronizarVisibilidadModulo(casoId);
  if (casoId === 1) sincronizarSubpanelM1(tipo);
  const opts = customOptions || leerOpcionesS2();
  const mapaCasos = {
    1: () => CasosEstudio.detencionEmergencia(tipo, customParams, opts),
    2: () => CasosEstudio.deterioroMecanico(tipo, customParams, opts),
    3: () => CasosEstudio.oscilacionesViento(tipo, customParams, opts),
    4: () => CasosEstudio.reconstruccionSensores(tipo, customParams, opts)
  };
  simulacionActual = (mapaCasos[casoId] || mapaCasos[1])();
  const inputPaso = byId("s2-paso");
  if (inputPaso && simulacionActual.paso_usado !== void 0) {
    inputPaso.value = String(simulacionActual.paso_usado);
  }
  const inputTol = byId("s2-tol");
  if (inputTol && customOptions?.tol !== void 0) {
    inputTol.value = String(customOptions.tol);
  }
  const badgeEstado = byId("badge-simulacion-activa");
  if (badgeEstado) {
    const nombres = [
      "",
      "Detenci\xF3n de emergencia",
      "Deterioro mec\xE1nico",
      "Oscilaciones por viento",
      "Reconstrucci\xF3n de sensores"
    ];
    badgeEstado.innerHTML = `<strong>M\xF3dulo ${casoId}: ${nombres[casoId]}</strong> \xB7 <span class="sim-chip sim-chip--${tipo.toLowerCase()}">${tipo}</span>`;
  }
  renderizarConclusiones(simulacionActual);
  renderizarTablas(simulacionActual);
  renderizarGraficos(simulacionActual);
  compararEscenariosS2();
  return simulacionActual;
}
function renderizarConclusiones(sim) {
  const primerResumen = sim.ejecuciones[0]?.resumen;
  const interp = primerResumen?.interpretacion;
  if (!interp) return;
  const elMat = byId("conclusion-matematica");
  const elProb = byId("conclusion-problema");
  const elRef = byId("referencia-simulacion");
  if (elMat) elMat.textContent = interp.matematica || "";
  if (elProb) elProb.textContent = interp.problema || "";
  if (elRef) elRef.textContent = primerResumen.referencia || "\u2014";
}
function formatearAproximacion(aprox) {
  const entries = Object.entries(aprox || {});
  if (entries.length === 0) return "\u2014";
  return entries.map(([k, v]) => {
    if (typeof v === "number" && Number.isFinite(v)) {
      const numStr = Math.abs(v) > 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5) ? v.toExponential(4) : Number(v.toPrecision(6)).toString();
      return `<span class="aprox-par"><b>${k}</b>=${numStr}</span>`;
    }
    return `<span class="aprox-par"><b>${k}</b>=${String(v)}</span>`;
  }).join(" ");
}
function renderizarTablas(sim) {
  const contenedor = byId("contenedor-tablas-s2");
  if (!contenedor) return;
  contenedor.innerHTML = sim.ejecuciones.map((ej, idx) => {
    const iteracionesAMostrar = ej.iteraciones ? ej.iteraciones.slice(0, 15) : [];
    const filas = iteracionesAMostrar.map((it) => `
      <tr>
        <td class="mono">${it.numero}</td>
        <td><div class="aprox-celda mono">${formatearAproximacion(it.aproximacion)}</div></td>
        <td class="mono">${it.residual !== null && it.residual !== void 0 ? Number(it.residual).toExponential(3) : "\u2014"}</td>
        <td class="mono">${it.error_abs !== null && it.error_abs !== void 0 ? Number(it.error_abs).toExponential(3) : "\u2014"}</td>
        <td class="mono">${it.error_rel !== null && it.error_rel !== void 0 ? (Number(it.error_rel) * 100).toFixed(4) + " %" : "N/A"}</td>
      </tr>
    `).join("");
    const tablaRomberg = ej.tabla_romberg;
    const tablaRombergHTML = Array.isArray(tablaRomberg) && tablaRomberg.length > 0 ? `<div class="sim-romberg">
           <p class="t-small"><strong>Tabla triangular de extrapolaci\xF3n de Richardson (Romberg):</strong></p>
           <div class="tabla-scroll">
             <table class="sim-table">
               <thead>
                 <tr>
                   <th>Nivel k</th>
                   ${tablaRomberg.map((_, j) => `<th>R(k, ${j})</th>`).join("")}
                 </tr>
               </thead>
               <tbody>
                 ${tablaRomberg.map((fila, k) => `
                   <tr>
                     <td>k = ${k} (n=${2 ** k})</td>
                     ${tablaRomberg.map((_, j) => `<td>${j <= k && fila[j] !== void 0 ? Number(fila[j]).toFixed(8) : "\u2014"}</td>`).join("")}
                   </tr>
                 `).join("")}
               </tbody>
             </table>
           </div>
         </div>` : "";
    return `
      <details ${idx === 0 ? "open" : ""} class="sim-method-card">
        <summary>
          <span>${ej.metodo}</span>
          <span class="sim-chip ${ej.convergio ? "sim-chip--ok" : "sim-chip--warn"}">
            ${ej.convergio ? "Convergi\xF3" : "No convergi\xF3"}
          </span>
          <small class="muted">Tiempo: ${ej.tiempo_ms.toFixed(2)} ms${ej.tolerancia ? ` \xB7 Tol: ${ej.tolerancia}` : ""}${ej.paso ? ` \xB7 h: ${ej.paso}` : ""}</small>
        </summary>
        <p class="t-small muted"><strong>Referencia:</strong> ${ej.resumen?.referencia || "\u2014"}</p>
        <div class="tabla-scroll">
          <table class="sim-table">
            <thead>
              <tr>
                <th>Iter / Paso</th>
                <th>Aproximaci\xF3n</th>
                <th>Residual</th>
                <th>Error Absoluto</th>
                <th>Error Relativo</th>
              </tr>
            </thead>
            <tbody>
              ${filas.length > 0 ? filas : '<tr><td colspan="5">Sin tabla de iteraciones detallada</td></tr>'}
            </tbody>
          </table>
        </div>
        ${tablaRombergHTML}
      </details>
    `;
  }).join("");
}
function renderizarGraficos(sim) {
  const canvas1 = byId("grafico-escenario");
  const canvas2 = byId("grafico-errores");
  const ChartCtor = window.Chart;
  if (!canvas1 || !canvas2 || !ChartCtor) return;
  const ctx1 = canvas1.getContext("2d");
  const ctx2 = canvas2.getContext("2d");
  if (!ctx1 || !ctx2) return;
  if (chartPrincipal) chartPrincipal.destroy();
  if (chartErrores) chartErrores.destroy();
  let labels = [];
  let datasets1 = [];
  if (sim.caso_id === 1) {
    const serie = sim.graficos.serie_principal || [];
    const compRk2 = sim.graficos.comparacion_rk2 || [];
    labels = serie.map((p) => p.t.toFixed(2));
    datasets1 = [
      {
        label: "Posici\xF3n x(t) RK4 [m]",
        data: serie.map((p) => p.x_rk4),
        borderColor: "#1d4ed8",
        fill: false,
        tension: 0.1,
        yAxisID: "y"
      },
      {
        label: "Posici\xF3n x(t) RK2 [m]",
        data: compRk2.map((p) => p.x_rk2),
        borderColor: "#0f766e",
        borderDash: [
          3,
          3
        ],
        pointRadius: 0,
        fill: false,
        tension: 0.1,
        yAxisID: "y"
      },
      {
        label: "Velocidad v(t) RK4 [m/s]",
        data: serie.map((p) => p.v_rk4),
        borderColor: "#dc2626",
        borderDash: [
          5,
          4
        ],
        fill: false,
        tension: 0.1,
        yAxisID: "y"
      },
      {
        label: "Aceleraci\xF3n a(t) [m/s\xB2]",
        data: serie.map((p) => p.a_rk4 ?? 0),
        borderColor: "#059669",
        pointRadius: 0,
        fill: false,
        stepped: true,
        yAxisID: "y1"
      }
    ];
  } else if (sim.caso_id === 2) {
    const curva = sim.graficos.curva_deterioro || [];
    labels = curva.map((p) => String(p.t));
    datasets1 = [
      {
        label: "Deterioro D(t)",
        data: curva.map((p) => p.D),
        borderColor: "#d97706",
        fill: false,
        tension: 0.2
      },
      {
        label: `Umbral Cr\xEDtico (${sim.parametros.D_umbral})`,
        data: curva.map((p) => p.umbral),
        borderColor: "#dc2626",
        borderDash: [
          6,
          4
        ],
        pointRadius: 0,
        fill: false
      }
    ];
  } else if (sim.caso_id === 3) {
    const rk4 = sim.graficos.oscilacion_rk4 || [];
    const rk2 = sim.graficos.oscilacion_rk2 || [];
    labels = rk4.map((p) => p.t.toFixed(2));
    datasets1 = [
      {
        label: "Desplazamiento x(t) RK4 [m]",
        data: rk4.map((p) => p.x_rk4),
        borderColor: "#059669",
        fill: false,
        tension: 0.2
      },
      {
        label: "Desplazamiento x(t) RK2 [m]",
        data: rk2.map((p) => p.x_rk2),
        borderColor: "#0f766e",
        borderDash: [
          4,
          4
        ],
        fill: false,
        tension: 0.2
      }
    ];
  } else {
    const rec = sim.graficos.reconstruccion || [];
    labels = rec.map((p) => p.t.toFixed(2));
    datasets1 = [
      {
        label: "Se\xF1al Real",
        data: rec.map((p) => p.real),
        borderColor: "#111827",
        pointRadius: 0,
        fill: false
      },
      {
        label: "Splines C\xFAbicos",
        data: rec.map((p) => p.spline),
        borderColor: "#1d4ed8",
        fill: false,
        tension: 0.1
      },
      {
        label: "Lagrange",
        data: rec.map((p) => p.lagrange),
        borderColor: "#dc2626",
        borderDash: [
          6,
          4
        ],
        fill: false
      },
      {
        label: "Newton (Dif. Divididas)",
        data: rec.map((p) => p.newton),
        borderColor: "#059669",
        borderDash: [
          2,
          3
        ],
        pointRadius: 3,
        fill: false
      }
    ];
  }
  const scales1 = sim.caso_id === 1 ? {
    y: {
      type: "linear",
      position: "left",
      title: {
        display: true,
        text: "Posici\xF3n [m] / Velocidad [m/s]"
      }
    },
    y1: {
      type: "linear",
      position: "right",
      grid: {
        drawOnChartArea: false
      },
      title: {
        display: true,
        text: "Aceleraci\xF3n [m/s\xB2]"
      }
    }
  } : void 0;
  chartPrincipal = new ChartCtor(ctx1, {
    type: "line",
    data: {
      labels,
      datasets: datasets1
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: scales1,
      plugins: {
        legend: {
          labels: {
            boxWidth: 10,
            padding: 8,
            font: {
              size: 11
            }
          }
        },
        title: {
          display: true,
          text: `Soluci\xF3n y escenario (${sim.tipo_escenario})`
        }
      }
    }
  });
  const metodosConError = sim.ejecuciones.filter((e) => Array.isArray(e.iteraciones) && e.iteraciones.some((it) => it.error_abs !== null && it.error_abs > 0));
  const colores = [
    "#1d4ed8",
    "#dc2626",
    "#059669",
    "#d97706",
    "#0f766e",
    "#0891b2"
  ];
  if (metodosConError.length > 0 && metodosConError.some((m) => m.iteraciones.length > 1)) {
    const maxLen = Math.min(15, Math.max(...metodosConError.map((m) => m.iteraciones.length)));
    const iterLabels = Array.from({
      length: maxLen
    }, (_, i) => `It ${i + 1}`);
    chartErrores = new ChartCtor(ctx2, {
      type: "line",
      data: {
        labels: iterLabels,
        datasets: metodosConError.map((m, idx) => ({
          label: `${m.metodo}`,
          data: m.iteraciones.slice(0, maxLen).map((it) => it.error_abs || 1e-16),
          borderColor: colores[idx % colores.length],
          fill: false,
          tension: 0.1
        }))
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            type: "logarithmic",
            title: {
              display: true,
              text: "Error Absoluto (Log)"
            }
          }
        },
        plugins: {
          legend: {
            labels: {
              boxWidth: 10,
              padding: 8,
              font: {
                size: 11
              }
            }
          },
          title: {
            display: true,
            text: "Convergencia de error por m\xE9todo"
          }
        }
      }
    });
  } else {
    const barLabels = sim.ejecuciones.map((e) => e.metodo);
    const barData = sim.ejecuciones.map((e) => {
      const err = e.metrica_error?.error_max_reconstruccion || e.metrica_error?.error_abs || 0;
      return Math.max(Number(err), 1e-15);
    });
    chartErrores = new ChartCtor(ctx2, {
      type: "bar",
      data: {
        labels: barLabels,
        datasets: [
          {
            label: "Error Absoluto M\xE1ximo",
            data: barData,
            backgroundColor: colores.slice(0, barLabels.length)
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            type: "logarithmic",
            title: {
              display: true,
              text: "Magnitud del Error (Log)"
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: "Comparativa de error entre m\xE9todos"
          }
        }
      }
    });
  }
}
async function refrescarHistorial() {
  const tbody = byId("tbody-historial");
  if (!tbody) return;
  try {
    const casoFiltro = byId("filtro-hist-caso")?.value || "";
    const tipoFiltro = byId("filtro-hist-tipo")?.value || "";
    const filtros = {};
    if (casoFiltro) filtros.caso_id = casoFiltro;
    if (tipoFiltro) filtros.tipo = tipoFiltro;
    const lista = await PersistenciaAPI.listarHistorial(filtros);
    if (!lista || lista.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="muted">No hay simulaciones guardadas a\xFAn. Ejecuta una simulaci\xF3n y presiona \xABGuardar en SQLite\xBB.</td></tr>`;
      return;
    }
    tbody.innerHTML = lista.map((row) => `
      <tr>
        <td><strong>#${row.id}</strong></td>
        <td>${row.caso_nombre || `M\xF3dulo ${row.caso_id}`}</td>
        <td><span class="sim-chip sim-chip--${(row.escenario_tipo || "").toLowerCase()}">${row.escenario_tipo}</span></td>
        <td><small>${row.fecha}</small></td>
        <td><span class="sim-chip ${row.estado === "COMPLETADA" ? "sim-chip--ok" : "sim-chip--warn"}">${row.estado}</span></td>
        <td>
          <button class="btn btn--secondary sim-btn-sm" type="button" data-relanzar="${row.id}">Recuperar y verificar</button>
        </td>
      </tr>
    `).join("");
    tbody.querySelectorAll("button[data-relanzar]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.relanzar);
        try {
          btn.disabled = true;
          btn.textContent = "Verificando...";
          const guardada = await PersistenciaAPI.obtenerSimulacion(id);
          const pasoGuardado = guardada.ejecuciones?.find((e) => e.paso !== null && e.paso !== void 0)?.paso ?? void 0;
          const tolGuardada = guardada.ejecuciones?.find((e) => e.tolerancia !== null && e.tolerancia !== void 0)?.tolerancia ?? void 0;
          const metodosGuardados = guardada.ejecuciones?.map((e) => e.metodo);
          restaurarParametrosEnInputs(guardada.caso_id, guardada.escenario_tipo, guardada.parametros || {});
          const recalculada = ejecutarYRenderizar(guardada.caso_id, guardada.escenario_tipo, guardada.parametros || {}, {
            h: pasoGuardado ?? void 0,
            tol: tolGuardada ?? void 0,
            metodosSeleccionados: metodosGuardados
          });
          let maxDiff = 0;
          let todosCoinciden = true;
          let verificados = 0;
          for (const ejG of guardada.ejecuciones || []) {
            const ejR = recalculada.ejecuciones.find((r) => r.metodo === ejG.metodo);
            if (!ejR) {
              todosCoinciden = false;
              continue;
            }
            const arrG = extraerValorNumerico(ejG.resumen?.valor);
            const arrR = extraerValorNumerico(ejR.resumen?.valor);
            const len = Math.min(arrG.length, arrR.length);
            for (let i = 0; i < len; i++) {
              if (Number.isNaN(arrG[i]) && Number.isNaN(arrR[i])) continue;
              const check = PersistenciaAPI.verificarCoincidencia(arrG[i], arrR[i], 1e-9);
              verificados++;
              if (Number.isFinite(check.diferencia)) {
                if (check.diferencia > maxDiff) maxDiff = check.diferencia;
              }
              if (!check.coincide) todosCoinciden = false;
            }
          }
          const cumple = todosCoinciden && verificados > 0;
          const resumenHTML = `<strong>Simulaci\xF3n #${id} recuperada (${guardada.caso_nombre} \xB7 ${guardada.escenario_tipo}):</strong> Verificados ${verificados} valores en ${guardada.ejecuciones?.length ?? 0} m\xE9todos. Diferencia m\xE1xima: <code class="mono">${maxDiff.toExponential(3)}</code> \u2014 <strong>${cumple ? "CUMPLE REPRODUCIBILIDAD (\u2264 10\u207B\u2079)" : "REVISAR TOLERANCIA"}</strong>. <a class="link" href="#simulador">Ver gr\xE1ficos y par\xE1metros restaurados</a>`;
          mostrarBannerEstado("banner-reproducibilidad", resumenHTML, cumple ? "ok" : "error");
          mostrarBannerEstado("banner-simulador", resumenHTML, cumple ? "ok" : "error");
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          mostrarBannerEstado("banner-reproducibilidad", `Error verificando simulaci\xF3n #${id}: ${msg}`, "error");
        } finally {
          btn.disabled = false;
          btn.textContent = "Recuperar y verificar";
        }
      });
    });
  } catch (err) {
    console.warn("Error refrescando historial:", err);
  }
}
function compararEscenariosS2() {
  const cont = byId("resultado-comparador-s2");
  if (!cont) return;
  const casoId = Number(byId("select-caso")?.value || 1);
  const escA = byId("comp-escenario-a")?.value || "NORMAL";
  const escB = byId("comp-escenario-b")?.value || "ESTRES";
  const ejecutar = (esc2) => {
    if (casoId === 1) return CasosEstudio.detencionEmergencia(esc2);
    if (casoId === 2) return CasosEstudio.deterioroMecanico(esc2);
    if (casoId === 3) return CasosEstudio.oscilacionesViento(esc2);
    return CasosEstudio.reconstruccionSensores(esc2);
  };
  const simA = ejecutar(escA);
  const simB = ejecutar(escB);
  const filas = [];
  if (casoId === 1 && simA.resumen_fisico && simB.resumen_fisico) {
    const a = simA.resumen_fisico;
    const b = simB.resumen_fisico;
    filas.push([
      "Velocidad inicial v\u2080 (m/s)",
      Number(simA.parametros.v0),
      Number(simB.parametros.v0)
    ], [
      "Tiempo de reacci\xF3n t_r (s)",
      a.tr.toFixed(2),
      b.tr.toFixed(2)
    ], [
      "Tiempo total t_total (s)",
      a.t_total.toFixed(3),
      b.t_total.toFixed(3)
    ], [
      "Distancia de reacci\xF3n d_r (m)",
      a.dr.toFixed(2),
      b.dr.toFixed(2)
    ], [
      "Distancia de frenado d_f (m)",
      a.df.toFixed(2),
      b.df.toFixed(2)
    ], [
      "Distancia total d_total (m)",
      a.d_total.toFixed(2),
      b.d_total.toFixed(2)
    ], [
      "Distancia disponible (m)",
      a.d_disp.toFixed(2),
      b.d_disp.toFixed(2)
    ], [
      "Margen de seguridad (m)",
      a.margen.toFixed(2),
      b.margen.toFixed(2)
    ]);
  } else {
    simA.ejecuciones.forEach((ejA, idx) => {
      const ejB = simB.ejecuciones[idx];
      const errA = ejA?.metrica_error?.error_abs;
      const errB = ejB?.metrica_error?.error_abs;
      const valA = extraerValorNumerico(ejA?.resumen?.valor)[0];
      const valB = extraerValorNumerico(ejB?.resumen?.valor)[0];
      filas.push([
        `${ejA.metodo} (Valor / Error Abs.)`,
        `${Number.isFinite(valA) ? valA.toPrecision(5) : "\u2014"} / ${errA !== null && errA !== void 0 ? Number(errA).toExponential(2) : "\u2014"}`,
        `${Number.isFinite(valB) ? valB.toPrecision(5) : "\u2014"} / ${errB !== null && errB !== void 0 ? Number(errB).toExponential(2) : "\u2014"}`
      ]);
    });
  }
  cont.innerHTML = `
    <div class="tabla-scroll">
      <table class="sim-table">
        <thead>
          <tr>
            <th>Indicador / M\xE9trica</th>
            <th>Escenario A (${escA})</th>
            <th>Escenario B (${escB})</th>
          </tr>
        </thead>
        <tbody>
          ${filas.map((f) => `<tr><td><strong>${f[0]}</strong></td><td>${f[1]}</td><td>${f[2]}</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
  `;
}

// ts/app.ts
function boot() {
  initPrincipal();
  inicializarPanelSemana2();
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
