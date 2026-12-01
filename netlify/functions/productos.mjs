// GET /api/productos          -> { productos: [...] }   (público, lo usa la tienda)
// PUT /api/productos          -> guarda la lista completa (solo con sesión del panel)
import { getStore } from "@netlify/blobs";
import { tokenOk, json } from "../lib/auth.mjs";

const CATEGORIAS = ["Guitarras", "Bajos", "Amplificadores", "Pedales y efectos", "Accesorios", "Micrófonos", "Audio y estudio", "Otros"];
const ESTADOS = ["Nuevo", "Usado", "Vintage", "Outlet", "Consignación", "Discontinuado"];

const texto = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);

function limpiar(p) {
  const precio = p.precio === null || p.precio === "" || p.precio === undefined ? null : Math.round(Number(p.precio));
  const stock = Math.max(0, Math.min(999, Math.round(Number(p.stock)) || 0));
  // Fotos subidas desde el panel (/api/foto/...) o fotos de los productos de prueba (/fotos-productos/...)
  const foto = typeof p.foto === "string" &&
    (/^\/api\/foto\/[A-Za-z0-9_-]{6,64}$/.test(p.foto) || /^\/fotos-productos\/[A-Za-z0-9._-]{1,80}$/.test(p.foto)) ? p.foto : "";
  return {
    id: texto(p.id, 40).replace(/[^A-Za-z0-9_-]/g, "") || ("p" + Date.now().toString(36)),
    nombre: texto(p.nombre, 150),
    marca: texto(p.marca, 60),
    categoria: CATEGORIAS.includes(p.categoria) ? p.categoria : "Otros",
    estado: ESTADOS.includes(p.estado) ? p.estado : "Usado",
    precio: Number.isFinite(precio) && precio >= 0 ? precio : null,
    moneda: p.moneda === "USD" ? "USD" : "ARS",   // moneda en la que Lucas publicó el precio
    stock,
    descripcion: texto(p.descripcion, 600),
    foto
  };
}

export default async (req) => {
  const store = getStore({ name: "bttg-productos", consistency: "strong" });

  if (req.method === "GET") {
    const lista = await store.get("lista", { type: "json" });
    // configurado = Lucas ya usó el panel (aunque haya borrado todo). Si no, la tienda muestra los de prueba.
    // Los productos sin stock no se muestran en la tienda.
    return json({ configurado: Array.isArray(lista), productos: (lista || []).filter((p) => p.stock > 0 && p.nombre) });
  }

  if (req.method === "PUT") {
    if (!tokenOk(req)) return json({ error: "La sesión venció. Volvé a entrar." }, 401);
    let datos;
    try { datos = await req.json(); } catch (e) { return json({ error: "Datos inválidos." }, 400); }
    if (!datos || !Array.isArray(datos.productos)) return json({ error: "Datos inválidos." }, 400);
    if (datos.productos.length > 2000) return json({ error: "Demasiados productos." }, 400);
    const lista = datos.productos.map(limpiar).filter((p) => p.nombre);
    await store.setJSON("lista", lista);
    return json({ ok: true, productos: lista });
  }

  // El panel pide la lista completa (incluye los que tienen stock 0)
  if (req.method === "POST") {
    if (!tokenOk(req)) return json({ error: "La sesión venció. Volvé a entrar." }, 401);
    const lista = (await store.get("lista", { type: "json" })) || [];
    return json({ productos: lista });
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/productos" };
