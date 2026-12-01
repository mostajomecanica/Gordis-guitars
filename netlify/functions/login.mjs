// POST /api/login  { usuario, clave }  ->  { token }
import { credencialesOk, crearToken, json } from "../lib/auth.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  let datos = {};
  try { datos = await req.json(); } catch (e) {}
  if (!credencialesOk(datos.usuario || "", datos.clave || "")) {
    await new Promise((r) => setTimeout(r, 1200)); // frena los intentos al azar
    return json({ error: "Usuario o contraseña incorrectos." }, 401);
  }
  return json({ token: crearToken() });
};

export const config = { path: "/api/login" };
