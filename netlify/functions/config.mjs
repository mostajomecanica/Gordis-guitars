// GET /api/config  -> { dolar, mostrar, actualizado }   (público, lo usa la tienda)
// PUT /api/config  -> guarda el valor del dólar y cómo se muestran los precios (solo con sesión del panel)
//   dolar:   cuántos pesos vale 1 dólar (lo carga Lucas a mano)
//   mostrar: "original" (cada producto en la moneda en que se publicó), "ARS" (todo en pesos) o "USD" (todo en dólares)
import { getStore } from "@netlify/blobs";
import { tokenOk, json } from "../lib/auth.mjs";

const MODOS = ["original", "ARS", "USD"];

export default async (req) => {
  const store = getStore({ name: "bttg-productos", consistency: "strong" });

  if (req.method === "GET") {
    const c = (await store.get("config", { type: "json" })) || {};
    return json({ dolar: c.dolar || null, mostrar: MODOS.includes(c.mostrar) ? c.mostrar : "original", actualizado: c.actualizado || null });
  }

  if (req.method === "PUT") {
    if (!tokenOk(req)) return json({ error: "La sesión venció. Volvé a entrar." }, 401);
    let d;
    try { d = await req.json(); } catch (e) { return json({ error: "Datos inválidos." }, 400); }
    const dolar = Math.round(Number(d && d.dolar) * 100) / 100;
    if (!Number.isFinite(dolar) || dolar <= 0 || dolar > 100000000) return json({ error: "Poné un valor del dólar válido (mayor a 0)." }, 400);
    const c = { dolar, mostrar: MODOS.includes(d.mostrar) ? d.mostrar : "original", actualizado: new Date().toISOString() };
    await store.setJSON("config", c);
    return json(c);
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: "/api/config" };
