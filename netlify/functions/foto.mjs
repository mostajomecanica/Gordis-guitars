// POST   /api/foto          (imagen en el cuerpo, solo con sesión) -> { url }
// GET    /api/foto/:clave   (público) -> la imagen
// DELETE /api/foto/:clave   (solo con sesión)
import { getStore } from "@netlify/blobs";
import { tokenOk, json } from "../lib/auth.mjs";

const TIPOS = ["image/jpeg", "image/png", "image/webp"];
const MAXIMO = 5 * 1024 * 1024; // 5 MB (el panel achica las fotos antes de subirlas)

export default async (req, context) => {
  const store = getStore({ name: "bttg-fotos", consistency: "strong" });
  const clave = context.params && context.params.clave;

  if (req.method === "GET" && clave) {
    const r = await store.getWithMetadata(clave, { type: "arrayBuffer" });
    if (!r) return new Response("No encontrada", { status: 404 });
    return new Response(r.data, {
      headers: {
        "content-type": (r.metadata && r.metadata.tipo) || "image/jpeg",
        "cache-control": "public, max-age=31536000, immutable"
      }
    });
  }

  if (!tokenOk(req)) return json({ error: "La sesión venció. Volvé a entrar." }, 401);

  if (req.method === "POST" && !clave) {
    const tipo = (req.headers.get("content-type") || "").split(";")[0].trim();
    if (!TIPOS.includes(tipo)) return json({ error: "La foto tiene que ser JPG, PNG o WEBP." }, 400);
    const datos = await req.arrayBuffer();
    if (!datos.byteLength) return json({ error: "La foto llegó vacía." }, 400);
    if (datos.byteLength > MAXIMO) return json({ error: "La foto es muy pesada (máximo 5 MB)." }, 400);
    const nueva = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    await store.set(nueva, datos, { metadata: { tipo } });
    return json({ url: "/api/foto/" + nueva });
  }

  if (req.method === "DELETE" && clave) {
    await store.delete(clave);
    return json({ ok: true });
  }

  return json({ error: "Método no permitido" }, 405);
};

export const config = { path: ["/api/foto", "/api/foto/:clave"] };
