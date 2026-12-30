// Inicio de sesión del panel con el botón «Iniciar sesión con GitHub».
// Es una función de Cloudflare Pages: se publica sola con la web de Cloudflare y responde en
//   /oauth/auth      abre GitHub para que la persona dé permiso
//   /oauth/callback  GitHub vuelve aquí; se cambia el código por la llave y se entrega al panel
// Hace falta un servidor porque GitHub exige una clave secreta (PANEL_CLIENT_SECRET, que
// deploy.yml guarda en Cloudflare). La GitHub App «Panel Mobles Cerezales» solo tiene acceso a
// este repositorio. Sigue el protocolo de sveltia-cms-auth (MIT, github.com/sveltia/sveltia-cms-auth).

// Webs a las que se puede entregar la llave. Si cambia el dominio, añadirlo aquí.
export const ORIGENES = [
  'https://poolgarciia7-dotcom.github.io',
  'https://mobles-cerezales.pages.dev',
  'https://moblescerezales.es',
  'https://www.moblescerezales.es',
];

// Identificador público de la GitHub App (no es secreto)
const CLIENT_ID = 'Iv23liDg4Xk17uaKrVo3';

const COOKIE = 'panel-estado';
// Solo desde la app del iPad (panel en la pantalla de inicio), donde la ventanita no puede hablar con
// el panel: «web|número» para volver a él en la misma pantalla. Ver public/admin/index.html.
const COOKIE_VOLVER = 'panel-volver';
const galleta = (nombre, valor, segundos) => `${nombre}=${valor}; HttpOnly; Secure; SameSite=Lax; Path=/oauth; Max-Age=${segundos}`;
const leerGalleta = (request, nombre) =>
  (request.headers.get('Cookie') ?? '').split(/;\s*/).find((c) => c.startsWith(`${nombre}=`))?.slice(nombre.length + 1);
const cabeceras = (iniciales, ...galletas) => {
  const h = new Headers(iniciales);
  for (const g of galletas) h.append('Set-Cookie', g);
  return h;
};

const ERRORES = {
  UNSUPPORTED_BACKEND: 'Este inicio de sesión solo funciona con GitHub.',
  UNSUPPORTED_DOMAIN: 'Esta dirección no puede usar el inicio de sesión del panel.',
  MISCONFIGURED_CLIENT: 'Falta configurar el inicio de sesión con GitHub.',
  AUTH_CODE_REQUEST_FAILED: 'GitHub no ha dado permiso. Vuelve a intentarlo.',
  CSRF_DETECTED: 'El inicio de sesión ha caducado. Vuelve a intentarlo.',
  TOKEN_REQUEST_FAILED: 'GitHub no responde. Vuelve a intentarlo en un momento.',
};

// JSON que se puede escribir dentro de un <script>
const json = (valor) => JSON.stringify(valor).replaceAll('<', '\\u003c');

// Página de la ventanita: avisa al panel que la abrió, espera su respuesta y le da el resultado.
// El origen de esa respuesta lo pone el navegador, así que no se puede falsificar.
const responder = (resultado, volver) => {
  const borrar = [galleta(COOKIE, '', 0), galleta(COOKIE_VOLVER, '', 0)];
  const [web, numero] = volver?.split('|') ?? [];
  const panel = ORIGENES.includes(`https://${web}`) ? `https://${web}/admin/` : '';
  // Detrás de # la llave no viaja a ningún servidor
  if (panel && resultado.token) {
    return new Response(null, { status: 302, headers: cabeceras({ Location: `${panel}#entrar=${numero}.${resultado.token}`, 'Cache-Control': 'no-store' }, ...borrar) });
  }
  const estado = resultado.token ? 'success' : 'error';
  const mensaje = `authorization:github:${estado}:${JSON.stringify({ provider: 'github', ...resultado })}`;
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Panel</title>
<body><p style="font:16px system-ui;padding:2rem">${resultado.error ?? 'Entrando en el panel…'}</p>${panel ? `<p style="font:16px system-ui;padding:0 2rem"><a href="${panel}">Volver al panel</a></p>` : ''}<script>
addEventListener('message', ({ data, origin, source }) => {
  if (data === 'authorizing:github' && source === opener && ${json(ORIGENES)}.includes(origin)) opener.postMessage(${json(mensaje)}, origin);
});
opener?.postMessage('authorizing:github', '*');
</script></body></html>`;
  return new Response(html, {
    headers: cabeceras({ 'Content-Type': 'text/html;charset=UTF-8', 'Cache-Control': 'no-store' }, ...borrar),
  });
};

const fallo = (errorCode, volver) => responder({ error: ERRORES[errorCode], errorCode }, volver);

const abrirGitHub = (url) => {
  if (url.searchParams.get('provider') !== 'github') return fallo('UNSUPPORTED_BACKEND');
  if (!ORIGENES.includes(`https://${url.searchParams.get('site_id')}`)) return fallo('UNSUPPORTED_DOMAIN');

  const numero = url.searchParams.get('volver');
  const volver = /^[\w-]{16,64}$/.test(numero ?? '') ? `${url.searchParams.get('site_id')}|${numero}` : '';
  const estado = crypto.randomUUID();
  const destino = new URL('https://github.com/login/oauth/authorize');
  destino.search = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: `${url.origin}/oauth/callback`,
    state: estado,
  });
  return new Response(null, {
    status: 302,
    headers: cabeceras(
      { Location: destino.href, 'Cache-Control': 'no-store' },
      galleta(COOKIE, estado, 600),
      galleta(COOKIE_VOLVER, volver, volver ? 600 : 0), // si no es la app, se borra la de un intento anterior
    ),
  });
};

const volverDeGitHub = async (url, request, env) => {
  const volver = leerGalleta(request, COOKIE_VOLVER);
  const code = url.searchParams.get('code');
  const estado = url.searchParams.get('state');
  if (!code || !estado) return fallo('AUTH_CODE_REQUEST_FAILED', volver);

  if (leerGalleta(request, COOKIE) !== estado) return fallo('CSRF_DETECTED', volver);

  try {
    const respuesta = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: CLIENT_ID,
        client_secret: env.PANEL_CLIENT_SECRET,
        code,
        redirect_uri: `${url.origin}/oauth/callback`,
      }),
    });
    const { access_token: token, error } = await respuesta.json();
    if (token) return responder({ token }, volver);
    console.error('GitHub ha rechazado el inicio de sesión:', error);
  } catch (error) {
    console.error('GitHub no responde:', error);
  }
  return fallo('TOKEN_REQUEST_FAILED', volver);
};

export const onRequestGet = ({ request, env, params }) => {
  const url = new URL(request.url);
  if (!['auth', 'callback'].includes(params.paso)) return new Response('No encontrado', { status: 404 });
  if (!env.PANEL_CLIENT_SECRET) return fallo('MISCONFIGURED_CLIENT');
  return params.paso === 'auth' ? abrirGitHub(url) : volverDeGitHub(url, request, env);
};
