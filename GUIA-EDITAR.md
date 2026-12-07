# Cómo editar la web (sin tocar código)

La web tiene un **panel de edición** en `/admin/`. Desde ahí se cambian los productos, las fotos,
los datos de la tienda, el horario, los servicios y las secciones del catálogo, rellenando
formularios. Al pulsar **Guardar**, la web se actualiza sola en 1 minuto, aunque el navegador puede tardar **hasta 10 minutos** en enseñar el cambio (para verlo antes: Ctrl + F5, o Cmd + Shift + R en Mac).

Dirección del panel (cuando la web esté publicada):
**https://poolgarciia7-dotcom.github.io/Web-Mama/admin/**
(si más adelante ponéis un dominio propio, será `https://vuestrodominio/admin/`).

---

## Preparación (solo una vez, la hace Pol)

1. **Publicar la web**: en GitHub, abre el repositorio → **Settings** → **Pages** → en
   *Source* elige **GitHub Actions**. Y fusiona el PR con la web.
2. **Crear una llave de acceso** (token) para el panel:
   1. Entra en <https://github.com/settings/personal-access-tokens/new>.
   2. *Token name*: `Panel web`. *Expiration*: la más larga que te deje (hasta 1 año; ponte un recordatorio para renovarla).
   3. *Repository access*: **Only select repositories** → elige **Web-Mama**.
   4. *Permissions* → *Repository permissions* → **Contents: Read and write**.
   5. Pulsa **Generate token** y copia la llave (empieza por `github_pat_`). Guárdala en un sitio seguro: es como una contraseña.
3. **Entrar en el panel** desde cada ordenador o móvil donde se vaya a editar:
   abre la dirección del panel → **Iniciar sesión con un token de acceso** → pega la llave.
   El navegador la recuerda; no hay que volver a ponerla en ese dispositivo.

> Para tu madre: lo más sencillo es hacer el paso 3 en su móvil u ordenador con la misma llave.
> Si prefieres que tenga la suya propia (para poder quitarle el acceso por separado), créale una
> cuenta de GitHub, invítala al repositorio en **Settings → Collaborators**, y que cree su llave
> con los mismos pasos.

---

## Uso diario

### Añadir un mueble
1. **Productos** → **Nuevo**.
2. El formulario va por pasos: **1 · Lo básico** (nombre, sección y fotos con **Añadir foto**; la primera es la portada y se pueden arrastrar para ordenarlas), **2 · Precio y estado**, **3 · Detalles del mueble**, y **4 · Dónde se ve**. Cada campo tiene debajo una ayuda con un ejemplo.
3. A la derecha (en el móvil, con el botón del ojo 👁) ves la **vista previa**: cómo saldrá la tarjeta en el catálogo y la ficha del mueble, con sus etiquetas. Se actualiza mientras escribes.
4. **Traducir** al catalán y al inglés (ver abajo).
5. **Guardar**. En 1 minuto está publicado; el navegador puede tardar hasta 10 minutos en enseñarlo.

### Marcar algo como vendido, rebajado o quitarlo
- **Vendido**: abre el producto → *Estado* → **Vendido** → Guardar.
- **Oferta**: pon el precio nuevo en *Precio* y el antiguo en *Precio antes de la oferta*.
- **Destacarlo**: activa *Destacar en la portada* y sale en "Destacados" en la página de inicio.
- **Ocultarlo** sin borrarlo: desactiva *Visible en la web*. Para borrarlo del todo: botón de los tres puntos → *Eliminar*.

### Cambiar datos de la tienda
**La tienda** → **Datos de la tienda**: teléfono, WhatsApp, dirección, horario, redes, fotos de la tienda, textos de portada e historia.
**La tienda** → **Servicios** y **Secciones del catálogo** para esas partes.

### Traducir al catalán y al inglés
La web sale en castellano, catalán e inglés. Solo hay que escribir en castellano:
1. Arriba de cada columna hay pestañas: **Español**, **Catalán**, **Inglés** y **Vista previa**. Deja la izquierda en *Español* y pon la derecha en **Catalán**.
2. Pulsa el botón **Traducir** (el icono 文A arriba a la derecha de esa columna) → **Traducir desde Español**. Se rellenan los campos vacíos.
3. Revisa y corrige lo que quieras. Repite con **Inglés**. Luego **Guardar**.
- Si un texto ya traducido cambia en castellano, usa el botón **Traducir** pequeño de ese campo (el de la columna rellena solo los vacíos).
- Lo que se deje sin traducir sale en castellano.
- Lo mismo vale para **La tienda** (eslogan, presentación, historia, servicios y nombres de secciones).

**La primera vez** el panel pide una llave para traducir:
1. Entra en [Google AI Studio](https://aistudio.google.com/apikey) con tu cuenta de Google y pulsa **Create API key**. Es gratis y no pide tarjeta.
2. En el panel, al pulsar *Traducir desde Español*, elige **Google Gemini** en la lista y pega la llave. Se queda guardada en ese navegador.
- Con la llave gratuita, Google puede usar los textos para mejorar sus servicios. Para descripciones públicas de muebles no es un problema; no traduzcas datos privados.

---

## Dudas frecuentes
- **No veo el cambio**: GitHub guarda las páginas hasta 10 minutos. Recarga sin caché (Ctrl + F5, o Cmd + Shift + R en Mac) o ábrela en una pestaña de incógnito.
- **Me pide la llave otra vez**: ha caducado o se borró el navegador. Crea una nueva (paso 2) y vuelve a entrar.
- **Fotos**: valen las del móvil tal cual; la web las reduce sola.
- Todo cambio queda guardado en el historial de GitHub, así que cualquier error se puede deshacer.
