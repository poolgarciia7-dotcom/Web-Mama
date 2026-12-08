# Cómo editar la web (sin tocar código)

La web tiene un **panel de edición** en `/admin/`. Desde ahí se cambian los productos, las fotos,
los datos de la tienda, el horario, los servicios y las secciones del catálogo, rellenando
formularios. Al pulsar **Guardar**, la web se actualiza sola en 2–3 minutos, aunque el navegador puede tardar **hasta 10 minutos** en enseñar el cambio (para verlo antes, añade `?v=2` al final de la dirección, y otro número la vez siguiente).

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
4. ¿No sabes qué poner en *Descripción*? Justo encima está **Ayuda para escribir la descripción** (ver abajo).
5. **Traducir** al catalán y al inglés (ver abajo).
6. **Guardar**. En 1 minuto está publicado; el navegador puede tardar hasta 10 minutos en enseñarlo.

### Marcar algo como vendido, rebajado u ocultarlo (Cambio rápido ⚡)
El botón del **rayo ⚡** de la barra de arriba abre **Cambio rápido**: una lista con todos los muebles donde, con un clic y sin abrir la ficha:
- Se cambia el estado: **Disponible / Bajo pedido / Reservado / Vendido**.
- **% Oferta**: escribes el precio nuevo y el actual pasa a salir tachado. Si pones fecha en **Hasta**, la oferta se quita sola al día siguiente (y en la ficha sale *"Oferta válida hasta el…"*). **Quitar oferta** lo deja como estaba.
- **Ocultar / Publicar**: lo pasa a borrador o lo vuelve a sacar.
Cada clic se guarda al momento (sale "✓ Guardado"). Al volver a *Productos*, el panel se recarga solo para leer los cambios.

También se puede hacer desde la ficha: *Estado*, *Precio*, *Precio antes de la oferta* y *La oferta acaba el…*, *Destacar* (sale en la pestaña **Novedades**, en «Nuestra selección»).

La pestaña **Novedades** de la web se rellena sola: las **ofertas** (precio tachado), lo **recién llegado** (según la fecha de alta) y los **destacados**.

### Qué falta por completar (Pendientes ☑)
El botón **☑ Pendientes** de la barra de arriba (al lado del rayo) repasa toda la web y enseña qué falta:
- En cada mueble: sin fotos, sin descripción, sin precio, sin medidas o sin traducir. Y avisa de los muebles de ejemplo que hay que borrar.
- En los datos de la tienda: los textos de ejemplo que siguen sin cambiar (teléfono, dirección, NIF, respuestas de *Cómo comprar*…).
Pulsa un nombre para abrirlo y completarlo. Con la casilla *Mostrar traducciones que faltan* puedes esconder lo de los idiomas.

### Ayuda para escribir la descripción (IA)
En el paso 3 de cada mueble, encima de *Descripción*:
1. Rellena antes el nombre, material, medidas y colores. Si quieres, escribe en el recuadro algún detalle (*"hecho a mano, cajones con cierre suave"*).
2. Pulsa **✨ Proponer descripción**. En unos segundos sale un texto propuesto. Si no te convence, **↻ Otra propuesta**.
3. Revísalo (la IA se puede equivocar), pulsa **Copiar** y pégalo en *Descripción*. Cámbialo a tu gusto y **Guardar**.
- Usa la misma llave gratuita de Google Gemini que el botón de traducir (ver *Traducir*). Si el panel aún no la tiene, te la pide ahí mismo.
- Lo que escribas en el recuadro de detalles no sale en la web.

### Borradores
Apaga **Publicado en la web** (paso 4 del formulario) para dejar un mueble a medias: se guarda pero no sale en la web hasta que lo enciendas. En la lista de productos, el botón **Filtrar** → *Borradores* los enseña todos (también hay filtros de Vendidos, En oferta, etc., y **Agrupar** por sección o estado).

### Duplicar un mueble parecido
Abre el producto → botón de los **tres puntos** (arriba a la derecha) → **Duplicar**. Se abre una copia con todo relleno: cambia el nombre, las fotos y lo que haga falta y guarda.

### Fotos: recortar, girar y peso
- Cada foto tiene los botones **✂ Recortar** y **↻ Girar**. *Recortar* abre una ventana donde mueves el recuadro y eliges la forma (para el catálogo, mejor *Horizontal 4:3*). Pulsa *Usar esta foto* y luego **Guardar** el producto.
- Al subirlas, el panel las reduce solo a 2000 px y las convierte a WebP: una foto de móvil de 5 MB se queda en unos 400 KB. Puedes subirlas tal cual salen del móvil.

### Colores y acabados
En el paso 3, **Colores y acabados** → *Añadir color*: nombre (*Gris perla*), el color de la bolita y, si quieres, la **foto con ese acabado**. En la ficha salen bolitas de color; al pulsar una, cambia la foto grande. Así que lo ideal es tener **una foto por acabado**.

### Últimas unidades
*Unidades en la tienda* (paso 2): si pones 3 o menos, la ficha dice *"¡Solo quedan 2!"*. Vacío = no dice nada.

### Cambiar datos de la tienda
**La tienda** → **Datos de la tienda**: teléfono, WhatsApp, dirección, horario, redes, fotos de la tienda, textos de portada e historia. Con el horario puesto, la web dice sola *"Abierto ahora · cierra a las 14:00"* o *"Cerrado ahora · abre mañana a las 10:00"* (hora de España).

- **Redes:** Instagram y TikTok. Si un campo se deja vacío, esa red no sale en la web.
- **Opiniones de Google:** el botón «Ver opiniones» de la portada usa el *Enlace a las opiniones de Google*; si está vacío, usa el *Enlace a la ficha de Google* (en la ficha de Maps ya se ven las opiniones). Para que el botón abra directamente «Escribir una reseña», copia el enlace de **Perfil de Empresa de Google → Pedir reseñas** y pégalo en *Enlace a las opiniones de Google*. Nunca pongas opiniones inventadas en la web.
- **Secciones del catálogo › Foto de la sección:** la foto de la tarjeta de cada sección en la página de inicio. Si la dejas vacía, sale la foto del primer mueble de esa sección.
- **Estancias (inspiración):** las tarjetas grandes de la portada (Salón y comedor, Dormitorio, Zona de trabajo, Recibidor). Pon a cada una una foto real del ambiente montado en la tienda. En cada mueble, marca en **Estancias donde encaja** dónde queda bien; al pulsar la tarjeta salen esos muebles.
- **En cada mueble:** **Expuesto en la tienda** (solo si ahora mismo se puede ver y probar: sale «En exposición»), **Configurable en tienda** y **Qué se puede cambiar** (otras medidas, telas, acabados), y el estado **Entrega inmediata** cuando lo tenéis en almacén listo para llevar.
- **Fotos de fondo (banners):** elige la foto de fondo de «Nuestra historia» y de «Contacto». No tienen que estar en las fotos de la tienda. Si dejas la de historia vacía, sale en blanco.
- **Opiniones destacadas:** copia opiniones buenas de Google (nombre, texto y estrellas; hasta 10) y saldrán en la portada, pasando una detrás de otra, en el recuadro «Lo que dicen nuestros clientes». Solo opiniones reales.
**La tienda** → **Cómo comprar**: la página con los pasos para comprar y las preguntas frecuentes (entregas, montaje, pagos, garantía…). Cambia las respuestas que pone *[PENDIENTE]*: mientras lo pongan, Google no las usa.
**La tienda** → **Servicios** y **Secciones del catálogo** para esas partes (cada sección puede llevar un **dibujo** en su pestaña: sofá, mesa, cama…).

### Aviso en la portada
**La tienda** → **Datos de la tienda** → **Aviso en la portada**: activa *Mostrar el aviso*, escribe el texto (*Cerrado del 1 al 15 de agosto*, *Rebajas de invierno*…), elige el color y, si quieres, a dónde lleva al pulsarlo. Sale como una franja arriba del todo. Si pones fecha en **Mostrar hasta el…**, desaparece solo al día siguiente; si no, apágalo tú cuando pase.

> La web se vuelve a publicar sola cada noche (sobre las 00:05), para que las ofertas y avisos con fecha se quiten a tiempo y la etiqueta *Nuevo* caduque.

### Vídeo de la portada
En **Datos de la tienda** → **Vídeo de la portada** sube un vídeo corto de la tienda (10–20 segundos, sin sonido, MP4 de menos de 15 MB). Sustituye a la foto grande de la portada. Para quitarlo, pulsa *Quitar*.

### Antes y después
En **Datos de la tienda** → **Antes y después**, sube dos fotos del mismo rincón: vacío y ya amueblado. En la portada sale una foto partida con una barra que se arrastra para comparar.

### Traducir al catalán y al inglés
La web sale en castellano, catalán e inglés. Solo hay que escribir en castellano:
1. Escribe primero todo en **Español**. Luego pulsa la pestaña **Catalán** de arriba a la izquierda.
2. Pulsa el botón **Traducir** (el icono 文A arriba a la derecha de esa columna) → **Traducir desde Español**. Se rellenan los campos vacíos.
3. Revisa y corrige lo que quieras. Repite con **Inglés**. Luego **Guardar**.
- En **La tienda** hay una sola columna: cambia de idioma con las pestañas de arriba (*Español*, *Catalán*, *Inglés*) y usa el botón 文A en cada una.
- En los muebles, la columna de la **izquierda** es para escribir (pestañas *Español*, *Catalán*, *Inglés*) y la de la **derecha** es siempre la **vista previa**, en el idioma que tengas elegido a la izquierda. En el móvil hay una sola columna: el botón del ojo 👁 enseña la vista previa.
- Si un texto ya traducido cambia en castellano, usa el botón **Traducir** pequeño de ese campo (el de la columna rellena solo los vacíos).
- Lo que se deje sin traducir sale en castellano.
- Lo mismo vale para **La tienda** (eslogan, presentación, historia, servicios y nombres de secciones).

**La primera vez** el panel pide una llave para traducir:
1. Entra en [Google AI Studio](https://aistudio.google.com/apikey) con tu cuenta de Google y pulsa **Create API key**. Es gratis y no pide tarjeta.
2. En el panel, al pulsar *Traducir desde Español*, elige **Google Gemini** en la lista y pega la llave. Se queda guardada en ese navegador.
- Con la llave gratuita, Google puede usar los textos para mejorar sus servicios. Para descripciones públicas de muebles no es un problema; no traduzcas datos privados.

---

## Estadísticas de visitas (opcional, gratis, sin cookies)
Usamos **Cloudflare Web Analytics**: cuenta visitas y páginas más vistas sin cookies ni banner extra.
1. Crea una cuenta gratis en <https://dash.cloudflare.com/sign-up>.
2. Abre <https://dash.cloudflare.com/?to=/:account/web-analytics> (o escribe *Web Analytics* en el buscador de arriba del panel de Cloudflare) y pulsa **Add a site**. Escribe `poolgarciia7-dotcom.github.io` y pulsa *Done*.
3. Te enseña un código con `"token": "…"`. Copia **solo lo de dentro de las comillas** del token.
4. En el panel: **La tienda → Datos de la tienda → Estadísticas de visitas** → pégalo y guarda.
Las visitas aparecen en ese mismo apartado de Cloudflare al rato. La política de cookies lo menciona sola cuando está activado.

## Entrar con un botón en vez de pegar la llave (opcional)
Ahora se entra pegando la llave (*token*). Se puede cambiar por un botón **Iniciar sesión con GitHub**. Hay que hacerlo una vez (unos 15 minutos) y lo hace Pol:
1. Con la cuenta de Cloudflare del apartado anterior, abre <https://github.com/sveltia/sveltia-cms-auth> y pulsa **Deploy to Cloudflare Workers**. Al terminar, copia la dirección del *Worker* (algo como `https://sveltia-cms-auth.tunombre.workers.dev`).
2. En GitHub: <https://github.com/settings/applications/new>. *Application name*: `Panel Mobles Cerezales`. *Homepage URL*: la de la web. *Authorization callback URL*: la dirección del Worker + `/callback`. Pulsa **Register**, luego **Generate a new client secret**. Copia el *Client ID* y el *Client secret*.
3. En Cloudflare, en el Worker → **Settings → Variables**: añade `GITHUB_CLIENT_ID` (el Client ID), `GITHUB_CLIENT_SECRET` (el secreto, marcando *Encrypt*) y `ALLOWED_DOMAINS` = `poolgarciia7-dotcom.github.io`. Guarda y despliega.
4. Pásale a Claude la dirección del Worker (solo la dirección, **nunca** el secreto) y la añade al panel.
- Cada persona que edite necesita **su propia cuenta de GitHub** invitada al repositorio (**Settings → Collaborators**). Para tu madre es lo más cómodo: entra con su usuario y contraseña de GitHub.
- La llave antigua sigue sirviendo mientras no caduque.

## Dudas frecuentes
- **No veo el cambio**: GitHub guarda las páginas hasta 10 minutos, y recargar no siempre basta. Añade `?v=2` al final de la dirección (y `?v=3` la siguiente vez) o espera un poco.
- **Me pide la llave otra vez**: ha caducado o se borró el navegador. Crea una nueva (paso 2) y vuelve a entrar.
- **Fotos**: valen las del móvil tal cual; el panel las reduce al subirlas y la web prepara tamaños para cada pantalla.
- **Modo oscuro**: la web se pone oscura sola si el móvil u ordenador del visitante está en modo oscuro.
- Todo cambio queda guardado en el historial de GitHub, así que cualquier error se puede deshacer.
