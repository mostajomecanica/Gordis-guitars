// Seguridad del panel de Back To The Guitars.
// El usuario y la contraseña NO están en el código: se cargan en Netlify como
// variables de entorno PANEL_USUARIO y PANEL_CLAVE (ver PASO-A-PASO.md).
import { createHmac, timingSafeEqual } from "node:crypto";

const env = (k) => (globalThis.Netlify && globalThis.Netlify.env && globalThis.Netlify.env.get(k)) || process.env[k] || "";

function igual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

export function credencialesOk(usuario, clave) {
  const U = env("PANEL_USUARIO"), C = env("PANEL_CLAVE");
  if (!U || !C) return false;
  return igual(String(usuario).trim().toLowerCase(), U.trim().toLowerCase()) && igual(clave, C);
}

// La sesión dura 30 días. Si se cambia la contraseña en Netlify, todas las sesiones se cierran.
function firma(datos) {
  return createHmac("sha256", "bttg-panel:" + env("PANEL_CLAVE")).update(datos).digest("base64url");
}
export function crearToken() {
  const vence = String(Date.now() + 30 * 24 * 60 * 60 * 1000);
  return vence + "." + firma(vence);
}
export function tokenOk(req) {
  if (!env("PANEL_CLAVE")) return false;
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const [vence, f] = t.split(".");
  if (!vence || !f) return false;
  return igual(f, firma(vence)) && Number(vence) > Date.now();
}

export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}
