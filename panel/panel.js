/* BACK TO THE GUITARS · panel de carga de productos */
(function () {
  var TOKEN_KEY = "bttg-panel-token";
  var token = "";
  try { token = localStorage.getItem(TOKEN_KEY) || ""; } catch (e) {}
  var productos = [];      // lista completa guardada
  var editando = null;     // producto que se está editando (null = nuevo)
  var fotoNueva = null;    // Blob de la foto elegida (ya achicada)
  var seleccion = {};      // ids tildados para borrar

  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function precioTxt(n, moneda) { return n == null ? "Consultar" : (moneda === "USD" ? "US$ " : "$ ") + Number(n).toLocaleString("es-AR"); }
  var config = { dolar: null, mostrar: "original", actualizado: null };
  function nuevoId() { return "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  function toast(t) {
    var e = $("[data-toast]"); e.textContent = t; e.classList.add("ver");
    clearTimeout(toast.t); toast.t = setTimeout(function () { e.classList.remove("ver"); }, 2400);
  }
  function vista(nombre) {
    document.querySelectorAll("[data-vista]").forEach(function (v) { v.hidden = v.dataset.vista !== nombre; });
    $("[data-salir]").hidden = nombre === "login";
    window.scrollTo(0, 0);
  }

  // ---------- llamadas al servidor ----------
  function api(ruta, opciones) {
    opciones = opciones || {};
    opciones.headers = opciones.headers || {};
    if (token) opciones.headers.Authorization = "Bearer " + token;
    return fetch(ruta, opciones).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401 && ruta !== "/api/login") { salir(); throw new Error("La sesión venció. Volvé a entrar."); }
        if (!r.ok) throw new Error(d.error || "No se pudo conectar. Probá de nuevo.");
        return d;
      });
    });
  }
  function guardarLista(nueva) {
    return api("/api/productos", {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productos: nueva })
    }).then(function (d) { productos = d.productos; pintarLista(); return d; });
  }
  function borrarFoto(url) {
    if (url && url.indexOf("/api/foto/") === 0) return api(url, { method: "DELETE" }).catch(function () {});
    return Promise.resolve();
  }

  // ---------- entrar / salir ----------
  function salir() {
    token = ""; try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    vista("login");
  }
  $("[data-salir]").addEventListener("click", salir);
  $("[data-ver-clave]").addEventListener("change", function () {
    $("[data-form-login]").clave.type = this.checked ? "text" : "password";
  });

  $("[data-form-login]").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector("button"), err = $("[data-error-login]");
    err.textContent = ""; btn.disabled = true; btn.textContent = "Entrando…";
    api("/api/login", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usuario: f.usuario.value, clave: f.clave.value })
    }).then(function (d) {
      token = d.token; try { localStorage.setItem(TOKEN_KEY, token); } catch (x) {}
      f.clave.value = "";
      return cargar();
    }).catch(function (x) { err.textContent = x.message; })
      .finally(function () { btn.disabled = false; btn.textContent = "Entrar"; });
  });

  function cargar() {
    return Promise.all([
      api("/api/productos", { method: "POST" }),
      api("/api/config").catch(function () { return {}; })
    ]).then(function (r) {
      productos = r[0].productos || [];
      config = { dolar: r[1].dolar || null, mostrar: r[1].mostrar || "original", actualizado: r[1].actualizado || null };
      vista("lista"); pintarLista(); pintarDolarChip();
    });
  }

  // ---------- dólar ----------
  function pintarDolarChip() {
    $("[data-dolar-chip]").textContent = config.dolar ? "$ " + Number(config.dolar).toLocaleString("es-AR") : "(sin cargar)";
  }
  var formDolar = $("[data-form-dolar]");
  $("[data-ir-dolar]").addEventListener("click", function () {
    formDolar.dolar.value = config.dolar ? String(config.dolar).replace(".", ",") : "";
    formDolar.mostrar.value = config.mostrar;
    $("[data-error-dolar]").textContent = "";
    $("[data-dolar-fecha]").textContent = config.actualizado
      ? "Última actualización: " + new Date(config.actualizado).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })
      : "Todavía no cargaste el valor del dólar. Mientras tanto la tienda no muestra los botones Pesos / Dólares.";
    vista("dolar");
  });
  $("[data-volver]").addEventListener("click", function () { vista("lista"); });
  formDolar.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("[data-error-dolar]"); err.textContent = "";
    // Acepta "1250", "1.250", "1250,50" o "1.250,50"
    var crudo = formDolar.dolar.value.trim().replace(/\s|\$/g, "");
    var valor = Number(crudo.replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
    if (!(valor > 0)) { err.textContent = "Poné cuántos pesos vale 1 dólar (por ejemplo 1250)."; formDolar.dolar.focus(); return; }
    var btn = formDolar.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Guardando…";
    api("/api/config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dolar: valor, mostrar: formDolar.mostrar.value }) })
      .then(function (d) { config = d; pintarDolarChip(); toast("Dólar guardado: $ " + Number(d.dolar).toLocaleString("es-AR")); vista("lista"); })
      .catch(function (x) { err.textContent = x.message; })
      .finally(function () { btn.disabled = false; btn.textContent = "Guardar"; });
  });

  // ---------- lista ----------
  function pintarLista() {
    var q = ($("[data-buscar]").value || "").toLowerCase();
    var visibles = productos.filter(function (p) { return !q || (p.nombre + " " + p.marca + " " + p.categoria).toLowerCase().indexOf(q) > -1; });
    var conStock = productos.filter(function (p) { return p.stock > 0; }).length;
    $("[data-resumen]").textContent = productos.length
      ? productos.length + " cargados · " + conStock + " visibles en la tienda"
      : "Todavía no cargaste ninguno.";
    $("[data-aviso-ejemplo]").hidden = productos.length > 0;
    $("[data-acciones]").hidden = productos.length === 0;
    Object.keys(seleccion).forEach(function (id) { if (!productos.some(function (p) { return p.id === id; })) delete seleccion[id]; });

    $("[data-lista]").innerHTML = visibles.length ? visibles.map(function (p) {
      var mini = p.foto ? '<img src="' + esc(p.foto) + '" alt="" loading="lazy">' : "Sin foto";
      return '<li class="item">' +
        '<label class="sel-zona"><input type="checkbox" class="sel" data-sel="' + esc(p.id) + '" aria-label="Seleccionar ' + esc(p.nombre) + '"' + (seleccion[p.id] ? " checked" : "") + "></label>" +
        '<div class="mini">' + mini + "</div>" +
        "<div><b>" + esc(p.nombre) + '</b><div class="datos">' + esc(p.estado) + " · " + esc(p.categoria) +
        (p.stock > 0 ? " · stock " + p.stock : ' · <span class="sin-stock">sin stock (oculto)</span>') + "</div>" +
        '<div class="precio">' + precioTxt(p.precio, p.moneda) + "</div></div>" +
        '<div class="acc"><button class="btn chico fantasma" data-editar="' + esc(p.id) + '">Editar</button></div>' +
        "</li>";
    }).join("") : (productos.length ? '<li class="vacia">No hay productos con esa búsqueda.</li>' : "");
    actualizarSeleccion();
  }
  function actualizarSeleccion() {
    var n = Object.keys(seleccion).length;
    $("[data-n]").textContent = n;
    $("[data-borrar-sel]").disabled = n === 0;
    $("[data-todos]").checked = n > 0 && n === productos.length;
  }
  $("[data-buscar]").addEventListener("input", pintarLista);
  $("[data-lista]").addEventListener("change", function (e) {
    var id = e.target.dataset.sel; if (!id) return;
    if (e.target.checked) seleccion[id] = true; else delete seleccion[id];
    actualizarSeleccion();
  });
  $("[data-todos]").addEventListener("change", function (e) {
    seleccion = {};
    if (e.target.checked) productos.forEach(function (p) { seleccion[p.id] = true; });
    pintarLista();
  });
  $("[data-borrar-sel]").addEventListener("click", function () {
    var ids = Object.keys(seleccion);
    if (!ids.length || !confirm("¿Borrar " + ids.length + " producto(s)? No se puede deshacer.")) return;
    var borrados = productos.filter(function (p) { return seleccion[p.id]; });
    var btn = this; btn.disabled = true;
    guardarLista(productos.filter(function (p) { return !seleccion[p.id]; })).then(function () {
      seleccion = {}; pintarLista();
      borrados.forEach(function (p) { borrarFoto(p.foto); });
      toast("Borrados: " + borrados.length);
    }).catch(function (x) { toast(x.message); btn.disabled = false; });
  });
  $("[data-lista]").addEventListener("click", function (e) {
    var b = e.target.closest("[data-editar]"); if (!b) return;
    abrirForm(productos.filter(function (p) { return p.id === b.dataset.editar; })[0]);
  });

  // Traer los productos de prueba (productos.js) para que Lucas elija cuáles quedan
  $("[data-traer]").addEventListener("click", function () {
    var ejemplo = window.PRODUCTOS || [];
    if (!ejemplo.length) return toast("No se encontraron los productos de prueba.");
    if (!confirm("Se van a cargar " + ejemplo.length + " productos de prueba. Después borrás los que no quieras. ¿Seguimos?")) return;
    var btn = this; btn.disabled = true; btn.textContent = "Cargando…";
    var nueva = ejemplo.map(function (p, i) {
      return {
        id: "ej" + i, nombre: p.nombre, marca: p.marca, categoria: p.categoria, estado: p.estado,
        precio: p.precio == null ? null : p.precio, moneda: "ARS", stock: p.stock || 1, descripcion: "",
        foto: p.foto ? "/" + String(p.foto).replace(/^\/+/, "") : ""
      };
    });
    guardarLista(nueva).then(function () { toast("Listo: " + nueva.length + " productos para revisar"); })
      .catch(function (x) { toast(x.message); })
      .finally(function () { btn.disabled = false; btn.textContent = "Traer los productos de prueba"; });
  });

  // ---------- formulario ----------
  var form = $("[data-form-producto]");
  function abrirForm(p) {
    editando = p || null; fotoNueva = null;
    form.reset();
    $("[data-error-form]").textContent = "";
    $("[data-titulo-form]").textContent = p ? "Editar producto" : "Nuevo producto";
    $("[data-borrar]").hidden = !p;
    if (p) {
      form.nombre.value = p.nombre; form.marca.value = p.marca || "";
      form.categoria.value = p.categoria; form.estado.value = p.estado;
      form.stock.value = p.stock; form.descripcion.value = p.descripcion || "";
      form.consultar.checked = p.precio == null;
      form.precio.value = p.precio == null ? "" : p.precio;
      form.moneda.value = p.moneda === "USD" ? "USD" : "ARS";
    } else {
      form.stock.value = 1;
      form.moneda.value = "ARS";
    }
    form.precio.disabled = form.moneda.disabled = form.consultar.checked;
    mostrarPrevia(p && p.foto ? p.foto : null);
    vista("form");
  }
  function mostrarPrevia(src) {
    $("[data-previa]").innerHTML = src ? '<img src="' + esc(src) + '" alt="Foto del producto">' : "<span>Sin foto</span>";
  }
  $("[data-nuevo]").addEventListener("click", function () { abrirForm(null); });
  $("[data-cancelar]").addEventListener("click", function () { vista("lista"); });
  form.consultar.addEventListener("change", function () { form.precio.disabled = form.moneda.disabled = this.checked; });

  // Achica la foto a 1600 px como máximo y la pasa a JPG (sube rápido aunque haya poca señal)
  function achicar(archivo) {
    var MAX = 1600;
    var cargar = window.createImageBitmap
      ? createImageBitmap(archivo, { imageOrientation: "from-image" }).catch(function () { return createImageBitmap(archivo); })
      : new Promise(function (ok, mal) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = mal; i.src = URL.createObjectURL(archivo); });
    return cargar.then(function (img) {
      var w = img.width, h = img.height, s = Math.min(1, MAX / Math.max(w, h));
      var c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
      var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      return new Promise(function (ok) { c.toBlob(ok, "image/jpeg", 0.85); });
    });
  }
  document.querySelectorAll("[data-foto]").forEach(function (inp) {
    inp.addEventListener("change", function () {
      var f = this.files && this.files[0]; this.value = "";
      if (!f) return;
      if (!/^image\//.test(f.type)) return toast("Ese archivo no es una foto.");
      $("[data-previa]").innerHTML = "<span>Preparando…</span>";
      achicar(f).then(function (blob) {
        if (!blob) throw new Error();
        fotoNueva = blob; mostrarPrevia(URL.createObjectURL(blob));
      }).catch(function () { mostrarPrevia(editando && editando.foto); toast("No se pudo leer la foto. Probá con otra."); });
    });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("[data-error-form]"); err.textContent = "";
    var nombre = form.nombre.value.trim();
    if (!nombre) { err.textContent = "Falta el nombre del producto."; form.nombre.focus(); return; }
    var precioCrudo = form.precio.value.replace(/[^\d]/g, "");
    if (!form.consultar.checked && !precioCrudo) { err.textContent = "Poné el precio o marcá \"Precio a consultar\"."; form.precio.focus(); return; }

    var btn = $("[data-guardar]"); btn.disabled = true; btn.textContent = fotoNueva ? "Subiendo foto…" : "Guardando…";
    var fotoVieja = editando && editando.foto;
    var subir = fotoNueva
      ? api("/api/foto", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: fotoNueva }).then(function (d) { return d.url; })
      : Promise.resolve(fotoVieja || "");

    subir.then(function (url) {
      btn.textContent = "Guardando…";
      var p = {
        id: editando ? editando.id : nuevoId(),
        nombre: nombre, marca: form.marca.value.trim(), categoria: form.categoria.value, estado: form.estado.value,
        precio: form.consultar.checked ? null : Number(precioCrudo),
        moneda: form.moneda.value === "USD" ? "USD" : "ARS",
        stock: Math.max(0, parseInt(form.stock.value, 10) || 0),
        descripcion: form.descripcion.value.trim(), foto: url
      };
      var nueva = editando
        ? productos.map(function (x) { return x.id === p.id ? p : x; })
        : [p].concat(productos);
      return guardarLista(nueva).then(function () {
        if (fotoNueva && fotoVieja && fotoVieja !== url) borrarFoto(fotoVieja);
        toast(editando ? "Cambios guardados" : "Producto agregado");
        vista("lista");
      });
    }).catch(function (x) { err.textContent = x.message; })
      .finally(function () { btn.disabled = false; btn.textContent = "Guardar producto"; });
  });

  $("[data-borrar]").addEventListener("click", function () {
    if (!editando || !confirm("¿Borrar \"" + editando.nombre + "\"? No se puede deshacer.")) return;
    var p = editando;
    guardarLista(productos.filter(function (x) { return x.id !== p.id; })).then(function () {
      borrarFoto(p.foto); toast("Producto borrado"); vista("lista");
    }).catch(function (x) { $("[data-error-form]").textContent = x.message; });
  });

  // ---------- arranque ----------
  if (token) cargar().catch(function () { vista("login"); });
  else vista("login");
})();
