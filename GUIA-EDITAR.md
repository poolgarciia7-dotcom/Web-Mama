# Cómo editar la web (sin tocar código)

La web tiene un **panel de edición** en `/admin/`. Desde ahí se cambian los productos, las fotos,
los datos de la tienda, el horario, los servicios y las secciones del catálogo, rellenando
formularios. Al pulsar **Guardar**, la web se actualiza sola en 2–3 minutos, aunque el navegador puede tardar **hasta 10 minutos** en enseñar el cambio (para verlo antes, añade `?v=2` al final de la dirección, y otro número la vez siguiente).

Dirección del panel (cuando la web esté publicada):
**https://moblescerezales.es/admin/**
(la dirección antigua de GitHub lleva sola a esta; la primera vez te volverá a pedir la llave).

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

El panel se abre en **modo oscuro**. Si prefieres el claro: icono de tu cuenta (arriba a la derecha) › **Ajustes** › **Apariencia**.

### Añadir un mueble
1. **Productos** → **Nuevo**.
2. El formulario va por bloques: **1 · Lo básico** (nombre, sección, estancias y fotos con **Añadir foto**; la primera es la portada y se pueden arrastrar para ordenarlas), **2 · Precio y disponibilidad** (el estado se elige pulsando su botón), **3 · Detalles del mueble**, **4 · Descripción**, **5 · Dónde se ve** y **6 · Instagram**. Cada campo tiene debajo una ayuda con un ejemplo.
3. A la derecha (en el móvil, con el botón del ojo 👁) ves la **vista previa**: cómo saldrá la tarjeta en el catálogo y la ficha del mueble, con sus etiquetas. Se actualiza mientras escribes.
4. ¿No sabes qué poner en *Descripción*? Justo encima está **Ayuda para escribir la descripción** (ver abajo).
5. **Traducir** al catalán y al inglés (ver abajo).
6. **Guardar**. En 1 minuto está publicado; el navegador puede tardar hasta 10 minutos en enseñarlo.

### La pantalla de Inicio (🏠)
Al entrar al panel se abre **Inicio**: un resumen de cómo está la web (muebles a la venta, borradores, ofertas y las que acaban esta semana, reservados, pocas unidades, vendidos), lo que falta por completar, los últimos muebles, Instagram, el aviso de la portada, los próximos festivos y los últimos cambios. Los botones de arriba llevan a lo más usado. Se vuelve a ella con el icono de la casa.

### Festivos, vacaciones y cómo llegar
En **La tienda › Datos de la tienda**:
- **Horario especial (festivos y vacaciones):** añade un día o unas fechas (desde–hasta), el motivo y si cerráis o abrís con otro horario. Sale en «Dónde estamos» y el «Abierto ahora» lo tiene en cuenta. Cuando pasa la fecha se quita solo.
- **Cómo llegar:** transporte público y aparcamiento. Sale debajo de la dirección, junto al botón que abre la ruta en Google Maps.

### Muestrario de acabados
En **La tienda › Muestrario de acabados** se crean grupos (Maderas, Tejidos…) y en cada uno las muestras, con su nombre y un color o, mejor, una foto de cerca. Salen en la página «Muestrario de acabados» (enlace en el pie de la web y en cada mueble con colores). Debajo, la web añade sola los colores que tienen los muebles del catálogo.

### Marcar algo como vendido, rebajado u ocultarlo (Cambio rápido ⚡)
El botón del **rayo ⚡** de la barra de arriba abre **Cambio rápido**: una lista con todos los muebles donde, con un clic y sin abrir la ficha:
- Se cambia el estado: **Disponible / Bajo pedido / Reservado / Vendido**.
- **% Oferta**: escribes el precio nuevo y el actual pasa a salir tachado. Si pones fecha en **Hasta**, la oferta se quita sola al día siguiente (y en la ficha sale *"Oferta válida hasta el…"*). **Quitar oferta** lo deja como estaba.
- **Ocultar / Publicar**: lo pasa a borrador o lo vuelve a sacar.
Cada clic se guarda al momento (sale "✓ Guardado"). Al volver a *Productos*, el panel se recarga solo para leer los cambios.

También se puede hacer desde la ficha: *Estado*, *Precio*, *Precio antes de la oferta* y *La oferta acaba el…*, *Destacar* (sale en la pestaña **Destacados**, en «Nuestra selección»).

La pestaña **Destacados** de la web se rellena sola: las **ofertas** (precio tachado), lo **recién llegado** (según la fecha de alta) y los **destacados**.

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
- **Fotos de fondo (banners):** elige la foto de fondo de «Nuestra historia» y de «Contacto», y la de la cabecera de las pestañas «Catálogo», «Destacados» y «Comparar». No tienen que estar en las fotos de la tienda. Si dejas la de historia vacía, sale en blanco; si dejas vacía la de una pestaña, se usa una de las fotos de la tienda.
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
2. Abre <https://dash.cloudflare.com/?to=/:account/web-analytics> (o escribe *Web Analytics* en el buscador de arriba del panel de Cloudflare) y pulsa **Add a site**. Escribe `moblescerezales.es` y pulsa *Done*.
3. Te enseña un código con `"token": "…"`. Copia **solo lo de dentro de las comillas** del token.
4. En el panel: **La tienda → Datos de la tienda → Estadísticas de visitas** → pégalo y guarda.
Las visitas aparecen en ese mismo apartado de Cloudflare al rato. La política de cookies lo menciona sola cuando está activado.

## Publicar la web en Cloudflare (gratis)
Lo hace Pol una sola vez (unos 10 minutos). La web de GitHub sigue funcionando igual mientras tanto.
1. **Número de cuenta**: entra en <https://dash.cloudflare.com>. En la dirección del navegador, después de `dash.cloudflare.com/`, sale un código largo de letras y números (32 caracteres). Cópialo: es el identificador de la cuenta.
2. **Llave**: abre <https://dash.cloudflare.com/profile/api-tokens> → **Create Token** → abajo del todo, **Create Custom Token → Get started**. *Token name*: `Web Mobles Cerezales`. En *Permissions* elige **Account · Cloudflare Pages · Edit**. Pulsa **Continue to summary → Create Token** y copia la llave (solo se enseña una vez). Es como una contraseña: no la mandes por chat ni por correo.
3. En GitHub: abre <https://github.com/poolgarciia7-dotcom/Web-Mama/settings/secrets/actions> → **New repository secret** y crea dos:
   - *Name* `CLOUDFLARE_ACCOUNT_ID`, *Secret*: el código del paso 1.
   - *Name* `CLOUDFLARE_API_TOKEN`, *Secret*: la llave del paso 2.
4. En GitHub → **Actions → Publicar web → Run workflow**. En unos 3 minutos la web está también en Cloudflare. La dirección exacta sale en el trabajo **cloudflare** (algo como `https://mobles-cerezales.pages.dev`).
- Esa dirección es de prueba y está oculta para Google. La definitiva es <https://moblescerezales.es>, comprada en DonDominio y conectada en Cloudflare (**Workers & Pages → mobles-cerezales → Custom domains**). La dirección antigua de GitHub lleva sola a la nueva.
- El dominio se renueva cada año en DonDominio: deja activada la renovación automática, porque si caduca la web deja de verse.
- En la dirección nueva el panel pide la llave de GitHub otra vez, porque cada navegador la guarda por dirección.

## Entrar con un botón en vez de pegar la llave (opcional)
Ahora se entra pegando la llave (*token*). Se puede cambiar por un botón **Iniciar sesión con GitHub**. Hay que hacerlo una vez (unos 15 minutos) y lo hace Pol:
1. Con la cuenta de Cloudflare del apartado anterior, abre <https://github.com/sveltia/sveltia-cms-auth> y pulsa **Deploy to Cloudflare Workers**. Al terminar, copia la dirección del *Worker* (algo como `https://sveltia-cms-auth.tunombre.workers.dev`).
2. En GitHub: <https://github.com/settings/applications/new>. *Application name*: `Panel Mobles Cerezales`. *Homepage URL*: la de la web. *Authorization callback URL*: la dirección del Worker + `/callback`. Pulsa **Register**, luego **Generate a new client secret**. Copia el *Client ID* y el *Client secret*.
3. En Cloudflare, en el Worker → **Settings → Variables**: añade `GITHUB_CLIENT_ID` (el Client ID), `GITHUB_CLIENT_SECRET` (el secreto, marcando *Encrypt*) y `ALLOWED_DOMAINS` = `moblescerezales.es`. Guarda y despliega.
4. Pásale a Claude la dirección del Worker (solo la dirección, **nunca** el secreto) y la añade al panel.
- Cada persona que edite necesita **su propia cuenta de GitHub** invitada al repositorio (**Settings → Collaborators**). Para tu madre es lo más cómodo: entra con su usuario y contraseña de GitHub.
- La llave antigua sigue sirviendo mientras no caduque.

## Publicar muebles en Instagram automáticamente
En la ficha de cada mueble, abajo del todo (**5 · Instagram**), está la casilla **Publicar en Instagram**. Si la marcas y guardas (con *Publicado en la web* encendido), unos 5 minutos después sale en Instagram una publicación con:
- **Todas sus fotos** (hasta 10, en el mismo orden que en el panel). Si la portada es horizontal salen cuadradas y si no, verticales, siempre enteras sobre fondo blanco.
- **El texto con toda la información**: el nombre en mayúsculas y negrita, la descripción y, con cada apartado en negrita, precio (y la oferta si la hay), colores, material, medidas, estado y plazo de entrega, si está expuesto, si se puede configurar, la dirección y el teléfono. Al final, «Todas las fotos y detalles en la web (enlace en la bio)» y los hashtags.
- **Una historia** (vertical, dura 24 horas) con el logo, la foto de portada, el nombre, el precio, el aviso «Más información en el enlace de la bio» y la dirección de la tienda. Sale justo después de la publicación, también una sola vez por mueble. Los colores y letras son los de la web; la dirección sale de **La tienda → Datos de la tienda**. En la vista previa de la derecha, debajo de la publicación, ves cómo quedará la historia.
  - Instagram no deja poner por programa la pegatina de enlace ni compartir la publicación en la historia, y una historia ya publicada no se puede editar. Si quieres la pegatina **Enlace**: en la app abre la historia → **⋯ → Guardar** (se guarda en el móvil), bórrala y vuelve a subirla desde la galería con la pegatina.

Cómo funciona:
- La **vista previa** de la derecha enseña cómo quedará el texto mientras escribes. Si quieres cambiarlo, cópialo, pégalo en **Texto propio para Instagram** y retócalo. Si lo dejas vacío, se usa el automático.
- **Cada mueble se publica una sola vez** (una publicación y una historia). Si lo vuelves a guardar o cambias el precio, no se repite. La vista previa avisa con «Ya se publicó en Instagram» y un enlace a la publicación. La ficha de la web también enseña **Ver este mueble en Instagram** (al día siguiente).
- Los muebles **vendidos** o **sin fotos** no se publican.
- Si marcas muchos a la vez, salen como mucho 3 cada vez, y el resto en la siguiente actualización de la web (como muy tarde esa noche).
- Los **hashtags** se cambian en **La tienda → Datos de la tienda → Publicaciones en Instagram**.
- Los enlaces del texto de Instagram no se pueden pulsar, así que el texto no lleva la dirección de la ficha: remite a la bio. Pon el enlace del catálogo (`https://moblescerezales.es/catalogo/`) en la biografía de Instagram.
- Si algo falla (por ejemplo, la llave no es válida), la publicación no sale y GitHub avisa por correo con el motivo. Se puede ver en GitHub → pestaña **Actions** → *Publicar web* → trabajo **instagram**.

### Preparación (solo una vez, la hace Pol, unos 30 minutos)
No hace falta página de Facebook. Meta obliga a las apps nuevas a usar su sistema «Unified login», que funciona con un **portfolio de empresa** y una llave de «usuario del sistema» que **no caduca**.
1. **Cuenta profesional**: en la app de Instagram, **Configuración → Tipo de cuenta y herramientas → Cambiar a cuenta profesional** → *Empresa*. Es gratis y no cambia nada de lo publicado.
2. **Portfolio de empresa**: entra en <https://business.facebook.com>. Si no tienes portfolio, crea uno (*Mobles Cerezales*). Ve a **Configuración → Cuentas → Cuentas de Instagram → Añadir** y conecta la cuenta de Instagram de la tienda.
3. **App de Meta**: en <https://developers.facebook.com> (si es la primera vez, pulsa **Empezar** para darte de alta como desarrollador) → **Mis apps → Crear app**. Nombre `Web Mobles Cerezales`, caso de uso **Administrar mensajes y contenido en Instagram**, y cuando lo pregunte, elige el **portfolio de empresa** del paso 2.
4. En la app: **Casos de uso → Personalizar** (el de Instagram) → **API setup with Unified login**.
   - **1. Configura tu aplicación → Crear nueva configuración → Crear desde una plantilla** (llave de usuario del sistema que no caduca, con *instagram_content_publish*). No hace falta URL de redirección, webhooks ni revisión.
   - **2. Genera identificadores de acceso → Añadir cuenta**. Si pide un rol: **Roles de la app → Añadir personas → Evaluador de Instagram** con el usuario de la cuenta, y aceptar la invitación en instagram.com → **Configuración → Apps y sitios web → Invitaciones de tester**. La cuenta tiene que ser **pública**.
   - Apunta el **número** que sale debajo del nombre de la cuenta (el identificador de la cuenta de Instagram).
5. **La llave**: en ese mismo apartado, pulsa **Generar identificador** junto a la cuenta y copia la llave larga. Trátala como una contraseña: no la mandes por chat ni por correo.
   - Si ahí no sale, se puede crear desde <https://business.facebook.com> → **Configuración → Usuarios → Usuarios del sistema → Añadir** (rol *Administrador*) → **Asignar activos** (la app y la cuenta de Instagram, control total) → **Generar identificador** (caducidad **Nunca**, permisos **instagram_basic**, **instagram_content_publish** y **business_management**).
6. En GitHub: abre <https://github.com/poolgarciia7-dotcom/Web-Mama/settings/secrets/actions> → **New repository secret** y crea dos:
   - *Name* `INSTAGRAM_TOKEN`, *Secret*: la llave del paso 5.
   - *Name* `INSTAGRAM_CUENTA`, *Secret*: el número de la cuenta de Instagram del paso 4. (Si la llave empieza por `IG`, este secreto es opcional.) Si no lo encuentras, en business.facebook.com → **Configuración → Cuentas → Cuentas de Instagram**, al elegir la cuenta sale su *Identificador*.
7. Prueba: marca un mueble con **Publicar en Instagram** y guarda. A los 5 minutos debería estar en Instagram.

No hace falta mandar la app a revisión de Meta mientras solo publique en la cuenta de la propia tienda.

**Para cambiar de cuenta** (por ejemplo, de una de prueba a la definitiva): añade la nueva al portfolio y al usuario del sistema (pasos 2 y 5), y cambia `INSTAGRAM_CUENTA` por su número. La llave sirve igual. Avisa a Claude para vaciar la lista de muebles ya publicados si quieres que se publiquen otra vez en la cuenta nueva.

### Si la app de Meta es antigua (inicio de sesión de Instagram)
Las apps creadas antes del cambio de Meta pueden tener **API setup with Instagram business login** en el paso 4. En ese caso: pulsa **Añadir cuenta** y luego **Generar identificador** junto a la cuenta, guarda esa llave como `INSTAGRAM_TOKEN` y **no** crees `INSTAGRAM_CUENTA`. Esa llave (empieza por `IG`) caduca a los 60 días; para que GitHub la renueve sola cada lunes, crea una llave de GitHub en <https://github.com/settings/personal-access-tokens/new> (solo el repositorio *Web-Mama*, permiso **Secrets: Read and write**) y guárdala como secreto `GH_SECRETOS`.

### Vincular Instagram con el catálogo
- Ya está hecho de la forma sencilla: cada publicación lleva el enlace a su ficha, la biografía lleva al catálogo y la web enlaza a cada publicación.
- **Instagram Shopping** (etiquetas de producto con precio dentro de la foto) es otra cosa y no está incluido. Pide: página de Facebook, un catálogo en el *Commerce Manager* de Meta, una tienda de Facebook/Instagram aprobada por Meta (revisa que se venda por la web) y, casi seguro, **un dominio propio** verificado (con `github.io` no se puede). Como la tienda busca sobre todo visitas y consultas, no compensa por ahora. Si algún día se quiere, la web podría generar el catálogo para Meta automáticamente.

## Dudas frecuentes
- **No veo el cambio**: GitHub guarda las páginas hasta 10 minutos, y recargar no siempre basta. Añade `?v=2` al final de la dirección (y `?v=3` la siguiente vez) o espera un poco.
- **Me pide la llave otra vez**: ha caducado o se borró el navegador. Crea una nueva (paso 2) y vuelve a entrar.
- **Fotos**: valen las del móvil tal cual; el panel las reduce al subirlas y la web prepara tamaños para cada pantalla.
- **Modo oscuro**: la web se pone oscura sola si el móvil u ordenador del visitante está en modo oscuro.
- Todo cambio queda guardado en el historial de GitHub, así que cualquier error se puede deshacer.
