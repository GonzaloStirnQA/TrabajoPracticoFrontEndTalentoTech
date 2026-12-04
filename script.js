"use strict";

/* =========================================================
   Lo de Liam - script.js
   - Fetch de productos desde una API REST (JSON)
   - Filtro por categoría y buscador de productos
   - Modo oscuro (se recuerda con localStorage)
   - Carrito de compras con localStorage
   - Validación del formulario de contacto + envío a Formspree
   ========================================================= */

// Si más adelante querés usar una API pública, cambiá solo esta URL.
const API_URL = "productos.json";
const CARRITO_KEY = "lodeliam_carrito";
const TEMA_KEY = "lodeliam_tema";
const MAX_CANTIDAD = 99;

let productos = [];
let filtroCategoria = "Todos";
let textoBusqueda = "";
let carrito = cargarCarrito();

const $ = (selector) => document.querySelector(selector);

/* ---------- Utilidades ---------- */

function formatearPrecio(valor) {
  return valor.toLocaleString("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  });
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

// Quita tildes y mayúsculas para que "limon" encuentre "Limón".
function normalizarTexto(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function mismoId(a, b) {
  return String(a) === String(b);
}

/* ---------- Productos (Fetch API) ---------- */

// Acepta nuestro JSON y también el formato de APIs públicas (title, price, thumbnail...).
function normalizarProducto(p) {
  const nombre = p.nombre ?? p.title ?? "Producto";
  return {
    id: p.id,
    nombre,
    categoria: p.categoria ?? p.category ?? "",
    descripcion: p.descripcion ?? p.description ?? "",
    precio: Number(p.precio ?? p.price),
    imagen: p.imagen ?? p.image ?? p.thumbnail ?? "",
    alt: p.alt ?? `Imagen de ${nombre}`,
  };
}

async function cargarProductos() {
  const estado = $("#productos-estado");
  estado.className = "productos__estado";
  estado.textContent = "Cargando productos...";

  try {
    const respuesta = await fetch(API_URL);
    if (!respuesta.ok) {
      throw new Error(`Error HTTP ${respuesta.status}`);
    }
    const datos = await respuesta.json();
    const lista = Array.isArray(datos) ? datos : datos.products;
    productos = lista.map(normalizarProducto);

    estado.textContent = "";
    renderFiltros();
    $("#productos-herramientas").hidden = false;
    renderProductos();
  } catch (error) {
    console.error("No se pudieron cargar los productos:", error);
    estado.innerHTML =
      '<span class="text-danger">No pudimos cargar los productos. </span>' +
      '<button type="button" class="btn btn-outline-secondary btn-sm" id="btn-reintentar">Reintentar</button>';
    $("#btn-reintentar").addEventListener("click", cargarProductos);
  }
}

function productosFiltrados() {
  const busqueda = normalizarTexto(textoBusqueda);
  return productos.filter((p) => {
    const coincideCategoria = filtroCategoria === "Todos" || p.categoria === filtroCategoria;
    const coincideTexto =
      !busqueda || normalizarTexto(`${p.nombre} ${p.descripcion} ${p.categoria}`).includes(busqueda);
    return coincideCategoria && coincideTexto;
  });
}

function renderFiltros() {
  const categorias = ["Todos", ...new Set(productos.map((p) => p.categoria).filter(Boolean))];
  $("#filtros-categorias").innerHTML = categorias
    .map(
      (cat) => `
      <button type="button" class="filtro${cat === filtroCategoria ? " is-active" : ""}"
              data-categoria="${escapar(cat)}" aria-pressed="${cat === filtroCategoria}">${escapar(cat)}</button>`
    )
    .join("");
}

function marcarFiltroActivo() {
  document.querySelectorAll("#filtros-categorias .filtro").forEach((boton) => {
    const activo = boton.dataset.categoria === filtroCategoria;
    boton.classList.toggle("is-active", activo);
    boton.setAttribute("aria-pressed", String(activo));
  });
}

function renderProductos() {
  const lista = productosFiltrados();
  const contenedor = $("#lista-productos");
  const resultado = $("#productos-resultado");

  if (lista.length === 0) {
    resultado.textContent = "No encontramos productos con esos filtros.";
    contenedor.innerHTML = `
      <p class="productos__vacio">
        No encontramos productos con esos filtros.
        <button type="button" class="btn btn-outline-secondary btn-sm ms-2" id="btn-limpiar">Limpiar filtros</button>
      </p>`;
    return;
  }

  resultado.textContent = `Mostrando ${lista.length} ${lista.length === 1 ? "producto" : "productos"}`;
  contenedor.innerHTML = lista
    .map(
      (p) => `
      <article class="producto">
        <img src="${escapar(p.imagen)}" alt="${escapar(p.alt)}" loading="lazy">
        <div class="producto__body">
          <span class="producto__tag">${escapar(p.categoria)}</span>
          <h3>${escapar(p.nombre)}</h3>
          <p>${escapar(p.descripcion)}</p>
          <p class="producto__precio">${formatearPrecio(p.precio)}</p>
          <button type="button" class="btn btn-liam btn-sm" data-id="${escapar(p.id)}"
                  aria-label="Agregar ${escapar(p.nombre)} al carrito">Agregar al carrito</button>
        </div>
      </article>`
    )
    .join("");
}

$("#filtros-categorias").addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-categoria]");
  if (!boton) return;
  filtroCategoria = boton.dataset.categoria;
  marcarFiltroActivo();
  renderProductos();
});

$("#buscador").addEventListener("input", (evento) => {
  textoBusqueda = evento.target.value;
  renderProductos();
});

$("#lista-productos").addEventListener("click", (evento) => {
  if (evento.target.closest("#btn-limpiar")) {
    filtroCategoria = "Todos";
    textoBusqueda = "";
    $("#buscador").value = "";
    marcarFiltroActivo();
    renderProductos();
    return;
  }

  const boton = evento.target.closest("button[data-id]");
  if (boton) {
    agregarAlCarrito(boton.dataset.id);
  }
});

/* ---------- Carrito (localStorage) ---------- */

function cargarCarrito() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CARRITO_KEY));
    if (!Array.isArray(guardado)) return [];
    return guardado.filter(
      (item) =>
        item &&
        Number.isFinite(item.precio) &&
        Number.isInteger(item.cantidad) &&
        item.cantidad > 0
    );
  } catch (error) {
    return [];
  }
}

function guardarCarrito() {
  try {
    localStorage.setItem(CARRITO_KEY, JSON.stringify(carrito));
  } catch (error) {
    console.warn("No se pudo guardar el carrito:", error);
  }
}

function actualizarCarrito() {
  guardarCarrito();
  renderCarrito();
}

function agregarAlCarrito(id) {
  const producto = productos.find((p) => mismoId(p.id, id));
  if (!producto) return;

  const existente = carrito.find((item) => mismoId(item.id, id));
  if (existente) {
    existente.cantidad = Math.min(existente.cantidad + 1, MAX_CANTIDAD);
  } else {
    carrito.push({
      id: producto.id,
      nombre: producto.nombre,
      precio: producto.precio,
      imagen: producto.imagen,
      alt: producto.alt,
      cantidad: 1,
    });
  }

  actualizarCarrito();
  mostrarToast(`"${producto.nombre}" se agregó al carrito`);
}

function cambiarCantidad(id, cantidad) {
  const item = carrito.find((i) => mismoId(i.id, id));
  if (!item) return;

  const nueva = Math.floor(Number(cantidad));
  if (Number.isFinite(nueva) && nueva >= 1) {
    item.cantidad = Math.min(nueva, MAX_CANTIDAD);
  }
  actualizarCarrito();
}

function eliminarDelCarrito(id) {
  carrito = carrito.filter((item) => !mismoId(item.id, id));
  actualizarCarrito();
}

function vaciarCarrito() {
  carrito = [];
  actualizarCarrito();
}

function renderCarrito() {
  const cantidadTotal = carrito.reduce((suma, i) => suma + i.cantidad, 0);
  const total = carrito.reduce((suma, i) => suma + i.precio * i.cantidad, 0);

  $("#carrito-contador").textContent = cantidadTotal;
  $("#carrito-total").textContent = formatearPrecio(total);
  $("#carrito-vacio").hidden = carrito.length > 0;
  $("#btn-comprar").disabled = carrito.length === 0;
  $("#btn-vaciar").disabled = carrito.length === 0;

  $("#carrito-lista").innerHTML = carrito
    .map(
      (item) => `
      <li class="carrito-item">
        <img src="${escapar(item.imagen)}" alt="${escapar(item.alt || item.nombre)}">
        <div>
          <p class="carrito-item__nombre">${escapar(item.nombre)}</p>
          <p class="carrito-item__precio">${formatearPrecio(item.precio)} c/u</p>
          <div class="carrito-cantidad" role="group" aria-label="Cantidad de ${escapar(item.nombre)}">
            <button type="button" class="btn btn-outline-secondary btn-sm" data-accion="restar"
                    data-id="${escapar(item.id)}" aria-label="Restar una unidad de ${escapar(item.nombre)}"
                    ${item.cantidad <= 1 ? "disabled" : ""}>−</button>
            <input type="number" class="form-control form-control-sm" min="1" max="${MAX_CANTIDAD}"
                   value="${item.cantidad}" data-accion="cantidad" data-id="${escapar(item.id)}"
                   aria-label="Cantidad de ${escapar(item.nombre)}">
            <button type="button" class="btn btn-outline-secondary btn-sm" data-accion="sumar"
                    data-id="${escapar(item.id)}" aria-label="Sumar una unidad de ${escapar(item.nombre)}">+</button>
          </div>
        </div>
        <div class="carrito-item__lado">
          <strong>${formatearPrecio(item.precio * item.cantidad)}</strong>
          <button type="button" class="btn btn-link btn-sm text-danger p-0" data-accion="eliminar"
                  data-id="${escapar(item.id)}" aria-label="Eliminar ${escapar(item.nombre)} del carrito">Eliminar</button>
        </div>
      </li>`
    )
    .join("");
}

$("#carrito-lista").addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-accion]");
  if (!boton) return;

  const { accion, id } = boton.dataset;
  const item = carrito.find((i) => mismoId(i.id, id));
  if (!item) return;

  if (accion === "sumar") cambiarCantidad(id, item.cantidad + 1);
  if (accion === "restar") cambiarCantidad(id, item.cantidad - 1);
  if (accion === "eliminar") {
    eliminarDelCarrito(id);
    mostrarToast(`"${item.nombre}" se quitó del carrito`);
    return;
  }

  // Devuelve el foco al botón para poder seguir con el teclado.
  const nuevo = $(`#carrito-lista button[data-accion="${accion}"][data-id="${CSS.escape(String(id))}"]`);
  if (nuevo) nuevo.focus();
});

$("#carrito-lista").addEventListener("change", (evento) => {
  if (evento.target.matches('input[data-accion="cantidad"]')) {
    cambiarCantidad(evento.target.dataset.id, evento.target.value);
  }
});

$("#btn-vaciar").addEventListener("click", () => {
  vaciarCarrito();
  mostrarToast("Carrito vaciado");
});

$("#btn-comprar").addEventListener("click", () => {
  if (carrito.length === 0) return;

  const unidades = carrito.reduce((suma, i) => suma + i.cantidad, 0);
  const total = carrito.reduce((suma, i) => suma + i.precio * i.cantidad, 0);
  $("#modal-compra-detalle").textContent =
    `Compraste ${unidades} ${unidades === 1 ? "producto" : "productos"} por un total de ${formatearPrecio(total)}.`;

  vaciarCarrito();

  const panel = $("#carrito");
  const modal = bootstrap.Modal.getOrCreateInstance($("#modal-compra"));
  panel.addEventListener("hidden.bs.offcanvas", () => modal.show(), { once: true });
  bootstrap.Offcanvas.getOrCreateInstance(panel).hide();
});

function mostrarToast(mensaje) {
  if (typeof bootstrap === "undefined") return;
  $("#toast-texto").textContent = mensaje;
  bootstrap.Toast.getOrCreateInstance($("#toast-carrito"), { delay: 2500 }).show();
}

/* ---------- Modo oscuro ---------- */

function aplicarTema(tema, guardar) {
  const oscuro = tema === "dark";
  document.documentElement.setAttribute("data-bs-theme", tema);
  $("#btn-tema").setAttribute("aria-pressed", String(oscuro));
  $("#btn-tema-icono").textContent = oscuro ? "☀" : "☾";

  if (guardar) {
    try {
      localStorage.setItem(TEMA_KEY, tema);
    } catch (error) {
      console.warn("No se pudo guardar el tema:", error);
    }
  }
}

$("#btn-tema").addEventListener("click", () => {
  const actual = document.documentElement.getAttribute("data-bs-theme");
  aplicarTema(actual === "dark" ? "light" : "dark", true);
});

/* ---------- Menú: cerrar al tocar una opción (celular) ---------- */

document.querySelectorAll(".navbar-nav .nav-link").forEach((enlace) => {
  enlace.addEventListener("click", () => {
    const menu = $("#menu-principal");
    if (menu.classList.contains("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
  });
});

/* ---------- Formulario de contacto ---------- */

const form = $("#form-contacto");

const reglas = {
  nombre: (valor) => valor.trim().length >= 2,
  email: (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim()),
  mensaje: (valor) => valor.trim().length >= 10,
};

function marcarCampo(campo, esValido) {
  campo.classList.toggle("is-invalid", !esValido);
  campo.setAttribute("aria-invalid", String(!esValido));
}

function validarFormulario() {
  let esValido = true;
  let primerInvalido = null;

  Object.entries(reglas).forEach(([nombre, regla]) => {
    const campo = form.elements[nombre];
    const campoValido = regla(campo.value);
    marcarCampo(campo, campoValido);
    if (!campoValido && !primerInvalido) primerInvalido = campo;
    esValido = esValido && campoValido;
  });

  if (primerInvalido) primerInvalido.focus();
  return esValido;
}

// Al corregir un campo, se limpia el error en el momento.
Object.entries(reglas).forEach(([nombre, regla]) => {
  form.elements[nombre].addEventListener("input", (evento) => {
    if (evento.target.classList.contains("is-invalid") && regla(evento.target.value)) {
      marcarCampo(evento.target, true);
    }
  });
});

function mostrarEstadoFormulario(tipo, mensaje) {
  const estado = $("#form-estado");
  estado.className = `alert alert-${tipo} mt-3 mb-0`;
  estado.textContent = mensaje;
}

form.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  if (!validarFormulario()) return;

  const boton = $("#form-boton");
  boton.disabled = true;
  boton.textContent = "Enviando...";

  try {
    const respuesta = await fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    if (!respuesta.ok) throw new Error(`Error HTTP ${respuesta.status}`);

    mostrarEstadoFormulario("success", "¡Gracias! Recibimos tu mensaje y te vamos a responder pronto.");
    form.reset();
    Object.keys(reglas).forEach((nombre) => marcarCampo(form.elements[nombre], true));
  } catch (error) {
    console.error("Error al enviar el formulario:", error);
    mostrarEstadoFormulario("danger", "No pudimos enviar tu mensaje. Probá de nuevo en unos minutos.");
  } finally {
    boton.disabled = false;
    boton.textContent = "Enviar mensaje";
  }
});

/* ---------- Inicio ---------- */

aplicarTema(document.documentElement.getAttribute("data-bs-theme") === "dark" ? "dark" : "light", false);
renderCarrito();
cargarProductos();
