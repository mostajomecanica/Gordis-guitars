/* BACK TO THE GUITARS · tienda, filtro y carrito (no hace falta tocar este archivo) */
(function () {
  var P = [], porId = {};
  var CATS = ["Guitarras", "Bajos", "Amplificadores", "Pedales y efectos", "Accesorios", "Micrófonos", "Audio y estudio", "Otros"];
  var ESTADOS = ["Nuevo", "Usado", "Vintage", "Consignación", "Outlet", "Discontinuado"];
  var f = { cat: "", est: "", q: "", orden: "rel" };
  var carrito = {};
  try { carrito = JSON.parse(localStorage.getItem("bttg-carrito") || "{}") || {}; } catch (e) { carrito = {}; }
  function guardar() { try { localStorage.setItem("bttg-carrito", JSON.stringify(carrito)); } catch (e) {} }
  function $(s) { return document.querySelector(s); }
  function sinAcentos(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function contar(fn) { return P.filter(fn).length; }

  // ---------- filtro ----------
  function opciones(sel, valores, campo, todas) {
    var html = '<option value="">' + todas + " (" + P.length + ")</option>";
    valores.forEach(function (v) {
      var n = contar(function (p) { return p[campo] === v; });
      if (n) html += '<option value="' + esc(v) + '">' + esc(v) + " (" + n + ")</option>";
    });
    sel.innerHTML = html;
  }
  function armarFiltro() {
    var extra = P.map(function (p) { return p.categoria; }).filter(function (c, i, a) { return c && CATS.indexOf(c) < 0 && a.indexOf(c) === i; });
    opciones($("[data-categoria]"), CATS.concat(extra), "categoria", "Todas");
    opciones($("[data-estado-f]"), ESTADOS, "estado", "Todos");
    // Si el producto elegido ya no existe en la lista, se vuelve a "Todas"
    $("[data-categoria]").value = f.cat; if ($("[data-categoria]").value !== f.cat) f.cat = "";
    $("[data-estado-f]").value = f.est; if ($("[data-estado-f]").value !== f.est) f.est = "";
  }

  function pintarMoneda() {
    var caja = $("[data-moneda-box]");
    caja.hidden = !hayDolar();
    var modo = monedaVista();
    document.querySelectorAll("[data-mon]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.mon === modo); });
    var nota = "";
    if (hayDolar()) {
      var dolar = "$ " + Number(valorDolar()).toLocaleString("es-AR");
      nota = modo === "original"
        ? "Cada producto figura en la moneda en que se publicó. Dólar de referencia: " + dolar + "."
        : "Precios convertidos con el dólar de referencia: " + dolar + ".";
    }
    $("[data-nota-moneda]").textContent = nota;
  }

  function pintar() {
    var q = sinAcentos(f.q);
    var items = P.filter(function (p) {
      if (f.cat && p.categoria !== f.cat) return false;
      if (f.est && p.estado !== f.est) return false;
      if (!q) return true;
      return sinAcentos(p.nombre + " " + p.marca + " " + p.categoria + " " + (p.descripcion || "")).indexOf(q) > -1;
    });
    // Para ordenar por precio se compara todo en pesos
    var enPesos = function (p) {
      if (p.precio == null) return null;
      return p.moneda === "USD" ? (valorDolar() ? p.precio * valorDolar() : p.precio * 1e6) : p.precio;
    };
    if (f.orden === "menor") items.sort(function (a, b) { var x = enPesos(a), y = enPesos(b); return (x == null ? Infinity : x) - (y == null ? Infinity : y); });
    else if (f.orden === "mayor") items.sort(function (a, b) { return (enPesos(b) || 0) - (enPesos(a) || 0); });
    else if (f.orden === "az") items.sort(function (a, b) { return a.nombre.localeCompare(b.nombre, "es"); });
    else items.sort(function (a, b) { return (!!b.foto - !!a.foto) || CATS.indexOf(a.categoria) - CATS.indexOf(b.categoria); });

    $("[data-lista]").innerHTML = items.map(function (p) { return tarjetaProducto(p, p.id, true); }).join("");
    $("[data-resultado]").textContent = items.length + (items.length === 1 ? " producto" : " productos");
    $("[data-vacio]").hidden = items.length > 0;
    $("[data-limpiar]").hidden = !(f.cat || f.est || f.q);
  }

  // ---------- carrito ----------
  function pintarCarrito() {
    Object.keys(carrito).forEach(function (k) { if (!porId[k]) delete carrito[k]; });
    var ids = Object.keys(carrito);
    var totales = {}, cant = 0, consultar = false;
    $("[data-items]").innerHTML = ids.length ? ids.map(function (k) {
      var p = porId[k], n = carrito[k], v = precioVista(p);
      cant += n;
      if (v.monto == null) consultar = true; else totales[v.moneda] = (totales[v.moneda] || 0) + v.monto * n;
      var mini = p.foto ? '<img src="' + esc(p.foto) + '" alt="">' : dibujoProducto(p.categoria);
      return '<div class="c-item"><div class="mini">' + mini + "</div><div><b>" + esc(p.nombre) + "</b><span>" + formatoPrecio(v.monto, v.moneda) + "</span>" +
        '<div class="cant"><button data-menos="' + esc(k) + '" aria-label="Quitar uno">−</button>' + n + '<button data-mas="' + esc(k) + '" aria-label="Agregar uno">+</button></div></div>' +
        '<button class="quitar" data-quitar="' + esc(k) + '">Quitar</button></div>';
    }).join("") : '<p class="vacio">Tu carrito está vacío.</p>';
    var partes = ["ARS", "USD"].filter(function (m) { return totales[m]; }).map(function (m) { return formatoPrecio(totales[m], m); });
    var totalTxt = (partes.length ? partes.join(" + ") : formatoPrecio(0, "ARS")) + (consultar ? " + a consultar" : "");
    $("[data-total]").textContent = totalTxt;
    document.querySelectorAll("[data-cuenta]").forEach(function (e) { e.textContent = cant; });

    var texto = "¡Hola! Quiero hacer este pedido desde la web de Back To The Guitars:\n\n" +
      ids.map(function (k) {
        var p = porId[k], v = precioVista(p);
        var extra = v.convertido ? " (publicado en " + formatoPrecio(p.precio, p.moneda) + ")" : "";
        return "• " + carrito[k] + " x " + p.nombre + ": " + formatoPrecio(v.monto, v.moneda) + extra;
      }).join("\n") +
      "\n\nTotal: " + totalTxt + "\n¿Cómo seguimos?";
    var btn = $("[data-pedir]");
    btn.href = ids.length ? linkWhatsapp(texto) : "#";
    btn.style.opacity = ids.length ? 1 : .5;
    btn.style.pointerEvents = ids.length ? "auto" : "none";
  }

  function toast(t) {
    var e = $("[data-toast]"); e.textContent = t; e.classList.add("ver");
    clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("ver"); }, 1800);
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("[data-resultado]").textContent = "Cargando productos…";

    $("[data-categoria]").addEventListener("change", function () { f.cat = this.value; pintar(); });
    $("[data-estado-f]").addEventListener("change", function () { f.est = this.value; pintar(); });
    $("[data-buscar]").addEventListener("input", function () { f.q = this.value; pintar(); });
    $("[data-ordenar]").addEventListener("change", function () { f.orden = this.value; pintar(); });
    $("[data-limpiar]").addEventListener("click", function () {
      f.cat = f.est = f.q = ""; $("[data-filtro]").reset(); $("[data-ordenar]").value = f.orden; pintar();
    });
    document.querySelectorAll("[data-mon]").forEach(function (b) {
      b.addEventListener("click", function () {
        // Tocar de nuevo el botón marcado vuelve a "cada producto en su moneda"
        elegirMoneda(monedaVista() === b.dataset.mon ? "original" : b.dataset.mon);
        pintarMoneda(); pintar(); pintarCarrito();
      });
    });

    $("[data-lista]").addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]"); if (!b) return;
      var k = b.dataset.add, p = porId[k]; if (!p) return;
      carrito[k] = Math.min((carrito[k] || 0) + 1, p.stock || 1);
      guardar(); pintarCarrito();
      b.classList.add("ok"); setTimeout(function () { b.classList.remove("ok"); }, 900);
      toast("Agregado: " + p.nombre);
    });

    $("[data-items]").addEventListener("click", function (e) {
      var t = e.target, k;
      if ((k = t.dataset.mas)) carrito[k] = Math.min(carrito[k] + 1, (porId[k] && porId[k].stock) || 1);
      else if ((k = t.dataset.menos)) { carrito[k]--; if (carrito[k] < 1) delete carrito[k]; }
      else if ((k = t.dataset.quitar)) delete carrito[k];
      else return;
      guardar(); pintarCarrito();
    });

    var cart = $("[data-carrito]");
    document.querySelectorAll("[data-abrir-carrito]").forEach(function (b) { b.addEventListener("click", function () { cart.classList.add("abierto"); }); });
    document.querySelectorAll("[data-cerrar-carrito]").forEach(function (b) { b.addEventListener("click", function () { cart.classList.remove("abierto"); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") cart.classList.remove("abierto"); });

    Promise.all([cargarProductos(), cargarConfigTienda()]).then(function (r) {
      P = r[0]; porId = {};
      P.forEach(function (p) { porId[p.id] = p; });
      armarFiltro(); pintarMoneda(); pintar(); pintarCarrito();
    });
  });
})();
