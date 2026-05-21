/* ═══════════════════════════════════════════════════════════════
   GENERADOR DE IP / SUBNETEO – script.js  v3.0
   Unidad Educativa Hispano América

   FLUJO:
   1. Seleccionar clase (A/B/C)  → habilita botón "Confirmar Clase"
   2. Confirmar Clase            → bloquea clases, habilita ingreso de IP
   3. Ingresar IP manualmente    → habilita botón "Validar"
   4. Validar IP                 → bloquea octetos, habilita "Generar"
   5. Generar subredes           → muestra tabla
   6. Limpiar                    → reinicia todo desde el paso 1
═══════════════════════════════════════════════════════════════ */

"use strict";

// ─────────────────────────────────────────────
// ESTADO GLOBAL
// ─────────────────────────────────────────────
let claseSeleccionada  = null;   // "A" | "B" | "C"  (null = sin seleccionar)
let claseConfirmada    = false;  // true tras presionar "Confirmar Clase"
let ipValidada         = false;  // true tras validación exitosa

// Rangos y parámetros de cada clase
const RANGOS = {
  A: { inicio: "1.0.0.0",   fin: "126.255.255.255", bitsRed: 8,  mascaraDefault: "255.0.0.0",     primerMin: 1,   primerMax: 126 },
  B: { inicio: "128.0.0.0", fin: "191.255.255.255", bitsRed: 16, mascaraDefault: "255.255.0.0",   primerMin: 128, primerMax: 191 },
  C: { inicio: "192.0.0.0", fin: "223.255.255.255", bitsRed: 24, mascaraDefault: "255.255.255.0", primerMin: 192, primerMax: 223 },
};

// ─────────────────────────────────────────────
// INICIALIZACIÓN
// ─────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  generarParticulas();
  estadoInicial();
  registrarEventosInput();
  reiniciarIconos();
});

function reiniciarIconos() {
  if (typeof lucide !== "undefined") lucide.createIcons();
}

// ─────────────────────────────────────────────
// ESTADO INICIAL – todo bloqueado hasta seleccionar clase
// ─────────────────────────────────────────────
function estadoInicial() {
  claseSeleccionada = null;
  claseConfirmada   = false;
  ipValidada        = false;

  // Botones de clase: todos activos (seleccionables), sin ninguno marcado
  document.querySelectorAll(".btn-class").forEach(btn => {
    btn.classList.remove("active");
    btn.disabled = false;
  });

  // Botón confirmar: deshabilitado y texto neutro
  const btnConf = document.getElementById("btnConfirmarClase");
  btnConf.disabled = true;
  btnConf.classList.remove("confirmada");
  document.getElementById("btnConfirmarClaseText").textContent = "Seleccione una clase";

  // Rangos vacíos
  document.getElementById("rangoStart").value = "";
  document.getElementById("rangoEnd").value   = "";

  // Octetos: vacíos y deshabilitados (se habilitan al confirmar clase)
  desbloquearOctetos(); // primero limpiar clase locked
  bloquearOctetos();    // luego bloquear para esperar confirmación

  // Botones de acción
  document.querySelector(".btn-validar").disabled = true;
  document.querySelector(".btn-generar").disabled = true;
  document.querySelector(".btn-limpiar").disabled = false;

  // Resumen
  document.getElementById("resIP").textContent    = "—";
  document.getElementById("resHosts").textContent = "—";
  document.getElementById("resSalto").textContent = "—";

  setStatus("Seleccione una clase de IP para comenzar.", "info");
}

// ─────────────────────────────────────────────
// PARTÍCULAS DE FONDO
// ─────────────────────────────────────────────
function generarParticulas() {
  const container = document.getElementById("particles");
  for (let i = 0; i < 28; i++) {
    const p = document.createElement("div");
    p.className = "particle";
    const size = Math.random() * 3 + 1;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}vw; bottom:-10px;
      animation-duration:${Math.random() * 14 + 10}s;
      animation-delay:${Math.random() * 12}s;
      opacity:0;
    `;
    container.appendChild(p);
  }
}

// ─────────────────────────────────────────────
// EVENTOS DE INPUT
// ─────────────────────────────────────────────
function registrarEventosInput() {
  ["ip1","ip2","ip3","ip4"].forEach(id => {
    document.getElementById(id).addEventListener("input", () => {
      document.getElementById(id).classList.remove("octet-error");
      ipValidada = false;
      actualizarBtnValidar();
      actualizarBtnGenerar();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const active = document.activeElement;
    if (active && active.classList.contains("ip-octet")) validarIP();
    if (active && active.id === "cantidadIP") generarIPs();
  });
}

// ─────────────────────────────────────────────
// PASO 1 – SELECCIÓN DE CLASE
// ─────────────────────────────────────────────
function selectClass(clase) {
  // Si la clase ya fue confirmada, ignorar clic
  if (claseConfirmada) return;

  claseSeleccionada = clase;
  ipValidada = false;

  // Marcar botón activo (sin bloquear aún)
  document.querySelectorAll(".btn-class").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.class === clase);
    btn.disabled = false; // todos siguen habilitados hasta confirmar
  });

  // Mostrar rango
  const r = RANGOS[clase];
  document.getElementById("rangoStart").value = r.inicio;
  document.getElementById("rangoEnd").value   = r.fin;

  // Habilitar botón de confirmación
  const btnConf = document.getElementById("btnConfirmarClase");
  btnConf.disabled = false;
  btnConf.classList.remove("confirmada");
  document.getElementById("btnConfirmarClaseText").textContent = `Confirmar Clase ${clase}`;

  setStatus(`Clase ${clase} seleccionada – Presione "Confirmar Clase ${clase}" para continuar.`, "info");
}

// ─────────────────────────────────────────────
// PASO 2 – CONFIRMAR CLASE
// ─────────────────────────────────────────────
function confirmarClase() {
  if (!claseSeleccionada || claseConfirmada) return;

  claseConfirmada = true;

  // Bloquear los 3 botones de clase
  document.querySelectorAll(".btn-class").forEach(btn => {
    btn.disabled = true;
  });

  // Actualizar botón confirmar: estado "confirmada"
  const btnConf = document.getElementById("btnConfirmarClase");
  btnConf.disabled = true;
  btnConf.classList.add("confirmada");
  document.getElementById("btnConfirmarClaseText").textContent = `✔ Clase ${claseSeleccionada} confirmada`;

  // Habilitar campos de IP (vacíos, el usuario escribe todo)
  desbloquearOctetos();
  ["ip1","ip2","ip3","ip4"].forEach(id => {
    document.getElementById(id).value = "";
    document.getElementById(id).classList.remove("octet-error");
  });

  // Habilitar Validar según octetos
  actualizarBtnValidar();

  const r = RANGOS[claseSeleccionada];
  setStatus(`Clase ${claseSeleccionada} confirmada (${r.mascaraDefault}) – Ingrese la dirección IP manualmente.`, "ok");

  // Foco al primer octeto
  document.getElementById("ip1").focus();

  reiniciarIconos();
}

// ─────────────────────────────────────────────
// ACTUALIZAR ESTADO DE BOTONES
// ─────────────────────────────────────────────
function actualizarBtnValidar() {
  const octetos    = ["ip1","ip2","ip3","ip4"].map(id => document.getElementById(id).value.trim());
  const todosLlenos = octetos.every(o => o !== "");
  document.querySelector(".btn-validar").disabled = !(claseConfirmada && todosLlenos && !ipValidada);
}

function actualizarBtnGenerar() {
  document.querySelector(".btn-generar").disabled = !ipValidada;
}

// ─────────────────────────────────────────────
// AUTO-TAB ENTRE OCTETOS
// ─────────────────────────────────────────────
function autoTab(currentInput, nextId) {
  currentInput.value = currentInput.value.replace(/[^0-9]/g, "");
  const val = parseInt(currentInput.value);
  if (currentInput.value.length === 3 || (currentInput.value.length >= 2 && val > 25)) {
    const next = document.getElementById(nextId);
    if (next) next.focus();
  }
}

// ─────────────────────────────────────────────
// HELPERS OCTETOS
// ─────────────────────────────────────────────
function bloquearOctetos() {
  ["ip1","ip2","ip3","ip4"].forEach(id => {
    const el = document.getElementById(id);
    el.disabled = true;
    el.classList.add("octet-locked");
  });
}

function desbloquearOctetos() {
  ["ip1","ip2","ip3","ip4"].forEach(id => {
    const el = document.getElementById(id);
    el.disabled = false;
    el.classList.remove("octet-locked", "octet-error");
  });
}

function marcarOctetoError(indice) {
  const ids = ["ip1","ip2","ip3","ip4"];
  const el  = document.getElementById(ids[indice]);
  el.classList.add("octet-error");
  el.focus();
  el.select();
}

function limpiarErroresOctetos() {
  ["ip1","ip2","ip3","ip4"].forEach(id =>
    document.getElementById(id).classList.remove("octet-error")
  );
}

function obtenerOctetos() {
  return ["ip1","ip2","ip3","ip4"].map(id => document.getElementById(id).value.trim());
}

// ─────────────────────────────────────────────
// PASO 3 – VALIDACIÓN DE IP
// ─────────────────────────────────────────────
function validarIP() {
  if (!claseConfirmada) return false;

  limpiarErroresOctetos();
  ipValidada = false;

  const octetos = obtenerOctetos();

  // 1. Todos completos
  for (let i = 0; i < 4; i++) {
    if (octetos[i] === "") {
      marcarOctetoError(i);
      setStatus(`⚠ El octeto ${i + 1} está vacío. Complete todos los campos.`, "err");
      actualizarBtnValidar();
      actualizarBtnGenerar();
      return false;
    }
  }

  // 2. Rango 0–255
  const nums = octetos.map(Number);
  for (let i = 0; i < 4; i++) {
    if (!/^\d+$/.test(octetos[i]) || isNaN(nums[i]) || nums[i] < 0 || nums[i] > 255) {
      marcarOctetoError(i);
      setStatus(`⚠ El octeto ${i + 1} tiene un valor inválido (debe ser 0–255).`, "err");
      actualizarBtnValidar();
      actualizarBtnGenerar();
      return false;
    }
  }

  // 3. IPs especiales
  if (nums.every(n => n === 0)) {
    marcarOctetoError(0);
    setStatus("⚠ La dirección 0.0.0.0 no es válida.", "err");
    actualizarBtnValidar(); actualizarBtnGenerar(); return false;
  }
  if (nums.every(n => n === 255)) {
    marcarOctetoError(0);
    setStatus("⚠ La dirección 255.255.255.255 es de broadcast y no es válida.", "err");
    actualizarBtnValidar(); actualizarBtnGenerar(); return false;
  }
  if (nums[0] === 127) {
    marcarOctetoError(0);
    setStatus("⚠ El rango 127.x.x.x es de loopback y no se puede usar.", "err");
    actualizarBtnValidar(); actualizarBtnGenerar(); return false;
  }

  // 4. Pertenece a la clase confirmada
  const r = RANGOS[claseSeleccionada];
  if (nums[0] < r.primerMin || nums[0] > r.primerMax) {
    marcarOctetoError(0);
    setStatus(
      `⚠ La IP no pertenece a Clase ${claseSeleccionada}. ` +
      `El primer octeto debe estar entre ${r.primerMin} y ${r.primerMax} ` +
      `(valor ingresado: ${nums[0]}).`,
      "err"
    );
    actualizarBtnValidar(); actualizarBtnGenerar(); return false;
  }

  // ✔ Válida → bloquear octetos
  ipValidada = true;
  bloquearOctetos();

  const ipStr = nums.join(".");
  setStatus(`✔ IP ${ipStr} válida – Clase ${claseSeleccionada} – Máscara: ${r.mascaraDefault}`, "ok");

  actualizarBtnValidar();
  actualizarBtnGenerar();
  document.getElementById("cantidadIP").focus();
  return true;
}

// ─────────────────────────────────────────────
// CÁLCULOS DE SUBNETEO
// ─────────────────────────────────────────────
function calcularParametrosClase() {
  const r       = RANGOS[claseSeleccionada];
  const bitsHost = 32 - r.bitsRed;
  const salto    = Math.pow(2, bitsHost);
  const hostsReales = salto - 2;
  const maskInt  = (0xFFFFFFFF << bitsHost) >>> 0;
  const mascara  = intToIP(maskInt);
  return { mascara, hostsReales, salto };
}

function ipToInt(ip) {
  const p = ip.split(".").map(Number);
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

function intToIP(n) {
  return [(n>>>24)&0xFF, (n>>>16)&0xFF, (n>>>8)&0xFF, n&0xFF].join(".");
}

// ─────────────────────────────────────────────
// PASO 4 – GENERAR SUBREDES
// ─────────────────────────────────────────────
function generarIPs() {
  if (!ipValidada) {
    setStatus("⚠ Primero valide la dirección IP.", "err");
    return;
  }

  const cantInput = document.getElementById("cantidadIP").value.trim();
  const cantidad  = parseInt(cantInput);

  if (!cantInput || isNaN(cantidad) || cantidad < 1) {
    setStatus("⚠ Ingrese cuántas subredes desea generar (mínimo 1).", "err");
    return;
  }
  if (cantidad > 5000) {
    setStatus("⚠ Por rendimiento, el máximo permitido es 5000 subredes.", "err");
    return;
  }

  const { mascara, hostsReales, salto } = calcularParametrosClase();
  const octetos = obtenerOctetos().map(Number);
  const ipBase  = octetos.join(".");

  const maskInt = ipToInt(mascara);
  const ipInt   = ipToInt(ipBase);
  const redInt  = (ipInt & maskInt) >>> 0;

  document.getElementById("resIP").textContent    = ipBase;
  document.getElementById("resHosts").textContent = hostsReales.toLocaleString() + " hosts/subred";
  document.getElementById("resSalto").textContent = salto;

  animarProgressBar();

  const cuerpo = document.getElementById("resultsBody");
  cuerpo.innerHTML = "";

  for (let i = 0; i < cantidad; i++) {
    const redActualInt = (redInt + i * salto) >>> 0;
    if (i > 0 && redActualInt <= redInt) break; // desbordamiento

    const dirRed    = intToIP(redActualInt);
    const primeraIP = intToIP(redActualInt + 1);
    const ultimaIP  = intToIP(redActualInt + salto - 2);
    const broadcast = intToIP(redActualInt + salto - 1);

    const tr = document.createElement("tr");
    tr.style.animationDelay = `${Math.min(i * 18, 500)}ms`;
    tr.innerHTML = `
      <td><span class="row-num">${i + 1}</span></td>
      <td class="cell-ip">${dirRed}</td>
      <td class="cell-mask">${mascara}</td>
      <td class="cell-first">${primeraIP}</td>
      <td class="cell-last">${ultimaIP}</td>
      <td class="cell-bc">${broadcast}</td>
    `;
    cuerpo.appendChild(tr);
  }

  reiniciarIconos();
  setStatus(
    `✔ ${cantidad} subred(es) generadas – Máscara: ${mascara} – Salto de red: ${salto}`,
    "ok"
  );
}

// ─────────────────────────────────────────────
// LIMPIAR TODO – reinicia desde el paso 1
// ─────────────────────────────────────────────
function limpiarTodo() {
  document.getElementById("cantidadIP").value = "";
  document.getElementById("progressBar").style.width = "0%";
  document.getElementById("resultsBody").innerHTML = `
    <tr class="empty-row">
      <td colspan="6">
        <i data-lucide="inbox"></i>
        <span>Configure los parámetros y presione <strong>Generar</strong></span>
      </td>
    </tr>`;

  reiniciarIconos();
  estadoInicial(); // vuelve al paso 1
}

// ─────────────────────────────────────────────
// HELPERS UI
// ─────────────────────────────────────────────
function setStatus(msg, type = "info") {
  const el = document.getElementById("statusMsg");
  el.textContent = msg;
  el.className   = `status-msg ${type}`;
}

function animarProgressBar() {
  const bar = document.getElementById("progressBar");
  bar.style.width = "0%";
  let pct = 0;
  const iv = setInterval(() => {
    pct += 5;
    bar.style.width = pct + "%";
    if (pct >= 100) {
      clearInterval(iv);
      setTimeout(() => { bar.style.width = "0%"; }, 700);
    }
  }, 14);
}
