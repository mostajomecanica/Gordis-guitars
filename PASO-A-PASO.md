# Back To The Guitars · cómo subir la web nueva y activar el panel

La web nueva **reemplaza a la de Gordis** en el mismo repositorio de GitHub (`gordis-guitars`) y en el mismo sitio de Netlify. No hay que crear nada nuevo.

**La carpeta de la web nueva:** `E:\Taller\Trabajo Claude\Code\back-to-the-guitars`

Son 4 partes:

1. Cargar en Netlify el usuario y la contraseña del panel.
2. Subir los archivos nuevos a GitHub.
3. Cambiar el nombre del link.
4. Probar el panel.

---

## Parte 1 · Usuario y contraseña del panel (en Netlify)

> 🔒 La contraseña **no está en ningún archivo de la web** porque GitHub es público. Se guarda en una parte privada de Netlify que solo ves vos.

1. Entrá a **https://app.netlify.com** y abrí tu sitio.
2. Andá a **Project configuration → Environment variables** (puede decir *Site configuration*).
3. Tocá **Add a variable → Add a single variable**.
   - En **Key** escribí exactamente: `PANEL_USUARIO`
   - En **Value** escribí el mail con el que va a entrar Lucas.
   - Tocá **Create variable**.
4. Repetí con la contraseña:
   - **Key:** `PANEL_CLAVE`
   - **Value:** la contraseña del panel.
   - Si te pregunta, marcá que es secreta (**Contains secret values**).
   - Tocá **Create variable**.

✅ Listo. Si algún día querés cambiar la contraseña, se cambia acá. Al cambiarla, se cierran solas todas las sesiones abiertas.

---

## Parte 2 · Subir los archivos nuevos a GitHub

> ⚠️ **No subas** la carpeta `marca`: tiene las propuestas de logo y es solo para nosotros.
> Tampoco hace falta volver a subir `fotos` ni `fotos-productos`, porque ya están en GitHub.

Entrá a tu repositorio **gordis-guitars** en GitHub.

### Tanda 1 · Los archivos sueltos

1. Tocá **Add file → Upload files**.
2. En tu PC abrí la carpeta `back-to-the-guitars` y seleccioná **solo los archivos sueltos, no las carpetas**:
   `config.js`, `index.html`, `logo.svg`, `main.js`, `netlify.toml`, `package.json`, `PASO-A-PASO.md`, `productos.js`, `styles.css`, `tienda.html` y `tienda.js`.
3. Arrastralos a la página y tocá **Commit changes**.

### Tanda 2 · La carpeta `panel`

1. Otra vez **Add file → Upload files**.
2. Arrastrá **la carpeta `panel` sola** y tocá **Commit changes**.

### Tanda 3 · La carpeta `netlify`

1. Otra vez **Add file → Upload files**.
2. Arrastrá **la carpeta `netlify` sola** y tocá **Commit changes**.

✅ En GitHub tienen que quedar las carpetas `fotos`, `fotos-productos`, `netlify` y `panel`, y los archivos sueltos.

> Fijate que dentro de `netlify` estén las carpetas `functions` (con 3 archivos) y `lib` (con 1 archivo). Si falta alguna, subila sola de la misma forma.

Netlify publica solo en 1 o 2 minutos. Para ver cómo va: en Netlify, entrá a **Deploys**. Tiene que decir **Published** en verde.

---

## Parte 3 · Cambiar el nombre del link

1. En Netlify: **Project configuration → Project details → Change project name**.
2. Escribí `backtotheguitars` y tocá **Save**.
3. La web queda en **https://backtotheguitars.netlify.app** 🎸
4. El panel queda en **https://backtotheguitars.netlify.app/panel/**

> El link viejo (`gordis-guitars.netlify.app`) deja de andar. Si ya se lo pasaste a alguien, mandale el nuevo.

---

## Parte 4 · Probar el panel

1. Entrá a **https://backtotheguitars.netlify.app/panel/**
2. Poné el usuario y la contraseña que cargaste en la Parte 1.
3. Si dice "Usuario o contraseña incorrectos", revisá en Netlify que no haya un espacio de más en las variables. Después andá a **Deploys → Trigger deploy → Deploy project** y probá de nuevo.

---

## Cómo usa Lucas el panel (desde el celular)

- **Elegir los productos de prueba:** la primera vez aparece el botón **"Traer los productos de prueba"**. Los carga todos para que Lucas elija. Tilda los que no quiere y toca **"Borrar seleccionados"**.
- **Agregar un producto:** toca **"Agregar producto"**, después **"Sacar foto"** o **"Elegir de la galería"**, completa nombre, precio y lo demás, y toca **"Guardar producto"**. Aparece en la tienda al instante.
- **Cambiar precio, foto o datos:** toca **"Editar"** en el producto.
- **Vendió algo:** lo edita y pone **stock 0**. Queda guardado, pero no se muestra en la tienda. Si lo quiere borrar del todo, toca **"Borrar este producto"**.
- **Precio a consultar:** tilda la opción y en la tienda dice "Consultar".
- **Pesos o dólares:** cada producto se carga con su moneda (selector **Moneda**, al lado del precio).
- **Dólar del día:** con el botón **"Dólar"** carga cuántos pesos vale 1 dólar y elige cómo se ven los precios al entrar a la tienda:
  - cada producto en su moneda,
  - todo en pesos,
  - o todo en dólares.

  Mientras no cargue el dólar, la tienda no muestra los botones Pesos / Dólares.
- **Entrar al panel desde la web:** arriba a la derecha está **"Ingresar"**.

> Tip para Lucas: que guarde el panel en la pantalla de inicio del celular. En Chrome es **⋮ → Agregar a la pantalla principal**, y queda como una app.

---

## Cosas que se cambian fácil

| Qué querés cambiar | Dónde |
|---|---|
| WhatsApp, mail, Instagram, zona, horario | archivo `config.js` |
| Productos y fotos de la tienda | **el panel** (ya no se toca ningún archivo) |
| Fotos de la galería | carpeta `fotos/galeria` → `foto-1.jpg` … `foto-8.jpg` |
| Foto de Lucas | `fotos/lucas.jpg` |
