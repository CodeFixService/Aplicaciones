/* Sesión de usuario: inicio de sesión, plan Free/Pro, notificaciones push.
   La verificación real la hace el servidor; aquí solo se guarda una copia
   para poder usar la app sin internet (máx. 7 días sin conectarse). */
(function (global) {
  'use strict';
  const IC = (e, n, c) => (window.CodeFixIconos ? window.CodeFixIconos.ic(n, c) : e);  // QA 1.7: ícono escrito en el código (emoji si iconos.js aún no cargó)

  const cfg = global.CFX_CONFIG || {};
  const configured = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !/^PEGA_/.test(cfg.SUPABASE_ANON_KEY));
  const sb = configured && global.supabase
    ? global.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cfx-auth', detectSessionInUrl: true }
    })
    : null;
  if (sb) global.CFX_NUBE_SB = sb; // G122 🖼️ fotos de vitrina a Storage (núcleo fotos.js)

  const CACHE_KEY = 'cfx:cuenta';
  const OFFLINE_DAYS = 7;
  let account = readCache();

  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY)) || null; } catch (e) { return null; }
  }
  function writeCache(a) {
    account = a;
    try {
      if (a) localStorage.setItem(CACHE_KEY, JSON.stringify(a)); else localStorage.removeItem(CACHE_KEY);
    } catch (e) { /* sin espacio */ }
  }

  // Logo y color de la marca (el administrador): respaldo mientras la empresa no sube su logo, o sin sesión.
  let marca = {};
  try { marca = JSON.parse(localStorage.getItem('cfx:marca')) || {}; } catch (e) { marca = {}; }
  const esLogo = (l) => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(l || '');
  // Logo arriba, al lado del nombre: la empresa (y su equipo) ve el suyo; el cliente, el de su tienda; si no hay, el ícono de la app
  // (icons/icon-192.png; antes era el logo de la marca CodeFix).
  const ICONO_APP = new URL('../icons/icon-192.png', (document.currentScript && document.currentScript.src) || location.href).href;
  function aplicarLogo(a) {
    const propio = a && (a.role === 'client' || a.role === 'equipo' ? a.negocio_logo : a.logo);
    const logo = esLogo(propio) ? propio : ICONO_APP;
    document.documentElement.classList.toggle('con-logo', !!logo);
    if (logo) document.documentElement.style.setProperty('--logo', 'url("' + logo + '")');
    return logo;
  }
  aplicarLogo(account);
  if (global.Core && account) global.Core.tema.usar(account.id, account.role === 'client' ? account.negocio_color : null);

  function friendly(err) {
    const m = (err && (err.message || err.error_description || err)) + '';
    if (/Signups not allowed/i.test(m)) return 'El registro de cuentas está pausado. Escríbenos y te ayudamos a crear tu cuenta.';
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos';
    if (/Email not confirmed/i.test(m)) return 'Primero confirma tu correo (revisa tu bandeja y spam)';
    if (/User already registered/i.test(m)) return 'Ese correo ya tiene cuenta. Inicia sesión.';
    if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sin conexión con el servidor';
    return m.replace(/^\w*Error:\s*/, '') || 'Error';
  }

  async function refresh() {
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    if (!data.session) { writeCache(null); return null; }
    const { data: acc, error } = await sb.rpc('my_account');
    if (error) {
      // Sin internet: usamos la copia local si es reciente.
      if (account && account.id === data.session.user.id) {
        const age = (Date.now() - (account.checkedAt || 0)) / 864e5;
        if (age > OFFLINE_DAYS) account.is_pro = false;
        return account;
      }
      throw error;
    }
    if (!acc) { writeCache(null); return null; }
    acc.checkedAt = Date.now();
    writeCache(acc);
    aplicarLogo(acc);
    if (global.Core) global.Core.tema.usar(acc.id, acc.role === 'client' ? acc.negocio_color : null);
    actividad(acc.id);
    return acc;
  }

  // Última conexión (solo la ve el administrador). Máx. una vez cada 10 minutos, sin esperar respuesta.
  function actividad(uid) {
    try {
      const k = 'cfx:visto:' + uid, t = +localStorage.getItem(k) || 0;
      if (Date.now() - t < 6e5) return;
      localStorage.setItem(k, String(Date.now()));
    } catch (e) { /* sin espacio */ }
    sb.rpc('registrar_actividad').then(() => {}, () => {});
  }

  // Úsalo al abrir cada app: si no hay sesión, vuelve al inicio para ingresar.
  // Ajustes públicos del admin (link de pago, precios). Se guardan para usarlos sin internet.
  async function settings() {
    try {
      const s = await rpc('public_settings');
      localStorage.setItem('cfx:ajustes', JSON.stringify(s));
      return s;
    } catch (e) {
      try { return JSON.parse(localStorage.getItem('cfx:ajustes')) || {}; } catch (e2) { return {}; }
    }
  }

  // Textos editables (Centro de Mando → Control → Textos): reemplaza los elementos con data-texto="clave".
  function textos() {
    if (!sb || !document.querySelector('[data-texto]')) return;
    sb.from('textos').select('clave, valor').then(({ data }) => (data || []).forEach((t) => {
      (global.CFX_TEXTOS = global.CFX_TEXTOS || {})[t.clave] = t.valor;
      if (t.valor) document.querySelectorAll('[data-texto="' + t.clave + '"]').forEach((e) => { e.textContent = t.valor; });
    }));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', textos); else textos();
  // Núcleo (ayuda.js): cabecera común [campana][FREE/PRO][foto], menú de la cuenta, ayuda y sensación Premium.
  function cabecera(a, rootPath) {
    window.CFX_AYUDA_PEND = Object.assign(window.CFX_AYUDA_PEND || {}, { rpc, app: 'orbita', admin: !!a.is_admin, premium: !!a.is_pro, id: a.id, hasta: a.pro_until,
      nombre: a.empresa || a.nombre || '', email: a.email, foto: null, quitar: '.pill.admin, #licTag',
      cuenta: rootPath + '#ajustes', panel: null,
      // G43: cada paso de la 🧭 Guía lleva al campo exacto (el núcleo lo marca y explica cómo se hace).
      guiaPasos: { perfil: { ir: rootPath + '#tienda', campo: '#tLogo', como: 'Tu nombre ya está. Toca aquí y sube tu logo desde la galería: se guarda solo.' },
        whatsapp: { ir: rootPath + '#tienda', campo: '#eTel' }, productos: { ir: rootPath + 'apps/caja/#productos', campo: '#p-nombre' },
        cobro: { ir: rootPath + '#links', campo: '#cLinks input[type=url]' }, despacho: { ir: rootPath + '#despacho', campo: '#dRet' },
        politicas: { ir: rootPath + '#tienda', campo: '#pf-rut', como: 'Escribe tu RUT (si no tienes empresa, el tuyo personal) y tu política de cambios, y toca Guardar. Es obligatorio: la ley lo pide para vender por internet.' } },  // G34: el panel del admin está en el Centro de Mando (núcleo ayuda.js lo lleva allá)
      salir: async () => { await signOut(); location.replace(rootPath); },
      // 🔔 G20: la campana abre la ventana de avisos del núcleo (deslizar = borrar; tocar = texto completo).
      avisos: {
        lista: async () => {
          const d = account && account.avisos_limpios_at ? new Date(account.avisos_limpios_at) : null;
          return ((await rpc('my_inbox')) || []).filter((n) => !d || new Date(n.sent_at) > d)
            .map((n) => ({ id: n.id, titulo: n.title, cuerpo: n.body, de: n.de, fecha: n.sent_at, leido: !!n.leido, url: n.url, imagen: n.image }));
        },
        leer: (id) => rpc('mark_notification_read', { p_id: id }),
        borrar: (id) => rpc('ocultar_aviso', { p_id: id }),
        limpiar: async () => {
          const t = await rpc('limpiar_mis_avisos');
          account.avisos_limpios_at = t || new Date().toISOString();
          try { localStorage.setItem('cfx:cuenta', JSON.stringify(account)); } catch (e) { /* sin espacio */ }
        }
      } });
    if (window.CFX_AYUDA) window.CFX_AYUDA.iniciar(window.CFX_AYUDA_PEND);
  }
  // Perfil común del núcleo (ayuda.js → CFX_PERFIL), en todas las páginas: aquí solo cómo guarda Órbita.
  // Personalizar la app (color e ícono): para clientes es un beneficio Premium. Empresas: el color también queda en el servidor (sus clientes ven la tienda con su marca).
  const ICONOS = ['😀', '😎', '🦊', '🐱', '🐶', '🦁', '🚴', '⚽', '🎮', '🎧', '🌸', '🌵', '🍕', '☕', '⭐', '🔥', '💎', '🚀'];
  const icono = () => { try { return (account && localStorage.getItem('cfx:icono:' + account.id)) || ''; } catch (e) { return ''; } };
  const T = () => global.Core.tema;
  global.CFX_PERFIL_APP = {
    nombre: () => (account || {}).empresa || '', correo: () => (account || {}).email,
    tituloNombre: () => ((account || {}).role === 'client' ? 'Tu nombre' : 'Nombre de la empresa'),
    iconos: [''].concat(ICONOS), icono,
    guardar: async (d) => {
      try { localStorage.setItem('cfx:icono:' + account.id, d.icono || ''); } catch (err) { /* sin espacio */ }
      const a = await rpc('update_my_company', { p_empresa: d.nombre });
      if (a && a.id) writeCache(a); else await refresh();
    },
    colores: () => T().colores, libre: true, color: () => T().get(account.id), probarColor: (c) => T().aplicar(c),
    guardarColor: async (c) => {
      T().set(account.id, c);
      if (account.role !== 'client') try { await rpc('set_mi_color', { p_color: c }); } catch (err) { throw new Error('🎨 Tu app queda con este color. ' + err.message); }
    },
    clave: (n) => setPassword(n),
    eliminarTexto: 'Se borran tu cuenta, tus mensajes y tus datos del servidor. No se puede deshacer.',
    eliminar: async () => {
      const v = await Core.pedir('Para borrar tu cuenta para siempre escribe ELIMINAR', '', { si: 'Borrar cuenta' });
      if (String(v || '').trim().toUpperCase() !== 'ELIMINAR') return;
      const uid = account && account.id;
      await rpc('delete_my_account'); await signOut();
      try { Object.keys(localStorage).filter((k) => uid && k.includes(uid)).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* nada */ }
      location.replace(rootUrl());
    },
    bloqueo: (que) => (que !== 'foto' && account && account.role === 'client' && !account.is_pro ? 'Elegir colores e ícono' : '')
  };

  async function require(rootPath, opts) {
    let a = null;
    try { a = await refresh(); } catch (e) { a = account; }
    if (!a) {
      location.replace(rootPath + '?volver=' + encodeURIComponent(location.pathname + location.search));
      return new Promise(() => {});
    }
    if (a.suspended) { alert('Tu cuenta está suspendida. Contacta a ' + (cfg.MARCA || 'soporte') + '.'); }
    if ((opts && opts.admin && !a.is_admin) || (opts && opts.empresa && a.role === 'client') || (opts && opts.dueno && a.role === 'equipo')) {
      location.replace(rootPath);
      return new Promise(() => {});
    }
    setTimeout(ofrecerPush, 1500);
    cabecera(a, rootPath);
    return a;
  }

  async function signIn(email, password) {
    const pw = () => sb.auth.signInWithPassword({ email: email.trim(), password });  // G32 f: 3 claves malas → enlace al correo
    const { error } = await (global.CFX_QR ? global.CFX_QR.clave(email, pw) : pw());
    if (error) throw new Error(error.code === 'cfx_bloqueado' ? error.message : friendly(error));
    const acc = await refresh();
    syncPush();
    return acc;
  }

  // extra: { rol: 'client', negocio: '<id>' } para clientes de una empresa.
  async function signUp(email, password, empresa, extra) {
    const meta = Object.assign({ empresa: (empresa || '').trim(), acepta: 'si' }, extra || {});
    const { data, error } = await sb.auth.signUp({
      email: email.trim(), password,
      options: { data: meta, emailRedirectTo: rootUrl() }
    });
    if (error) throw new Error(friendly(error));
    if (data.session) return refresh();
    return null; // falta confirmar el correo
  }

  async function resetPassword(email) {
    const { error } = await sb.auth.resetPasswordForEmail(email.trim(), { redirectTo: rootUrl() });
    if (error) throw new Error(friendly(error));
  }

  async function setPassword(password) {
    const { error } = await sb.auth.updateUser({ password });
    if (error) throw new Error(friendly(error));
  }

  async function signOut() {
    // Este celular deja de recibir los avisos de la cuenta que sale.
    try {
      const sub = await suscripcionActual();
      if (sub) await sb.rpc('remove_my_push', { p_endpoint: sub.endpoint });
    } catch (e) { /* sin red */ }
    try { await sb.auth.signOut(); } catch (e) { /* sin red */ }
    writeCache(null);
  }

  async function rpc(name, args) {
    const { data, error } = await sb.rpc(name, args || {});
    if (error) throw new Error(friendly(error));
    return data;
  }

  // Crea una cuenta desde el panel (admin: empresas y clientes; empresa: sus clientes).
  async function crearUsuario(d) {
    const { data, error } = await sb.functions.invoke('enviar', {
      body: { accion: 'crear_usuario', email: d.email, password: d.password, nombre: d.nombre, tipo: d.tipo, negocio: d.negocio || null }
    });
    if (error) throw new Error(await errorFuncion(error));
    if (!data || !data.ok) {
      if (data && data.processed !== undefined) throw new Error('La función "enviar" está desactualizada: pega el código nuevo en Supabase (guía, paso 2).');
      throw new Error((data && data.error) || 'No se pudo crear la cuenta');
    }
    return data;
  }

  // Traduce los errores de la función "enviar" a algo accionable.
  async function errorFuncion(error) {
    let status = 0, det = '';
    try {
      const r = error.context;
      if (r && typeof r.status === 'number') status = r.status;
      if (r && r.text) { const t = await r.text(); try { const j = JSON.parse(t); det = j.error || j.message || j.msg || t; } catch (e) { det = t; } }
    } catch (e) { /* sin detalle */ }
    det = String(det || '').slice(0, 160);
    if (error.name === 'FunctionsFetchError') return 'No se pudo conectar con la función "enviar": revisa que esté desplegada en Supabase (Edge Functions).';
    if (status === 404) return 'La función "enviar" no existe en Supabase. Créala con el código de la guía (paso 2).';
    if (status === 401) return 'Supabase rechazó la llamada (401). En la función "enviar" apaga "Verify JWT" o vuelve a iniciar sesión.';
    if (status >= 500) return 'La función "enviar" falló al iniciar' + (det ? ': ' + det : '') + '. Vuelve a pegar el código completo de la guía (paso 2).';
    return 'Error de la función "enviar"' + (status ? ' (' + status + ')' : '') + (det ? ': ' + det : '');
  }

  // Prueba la conexión con la función del servidor.
  async function probarServidor() {
    const { data, error } = await sb.functions.invoke('enviar', { body: { accion: 'ping' } });
    if (error) throw new Error(await errorFuncion(error));
    if (!data || !data.version) throw new Error('La función "enviar" responde, pero es una versión antigua. Pega el código nuevo (guía, paso 2).');
    return data;
  }

  // Contraseña fácil de dictar: 3 letras + 4 números + 2 letras.
  function claveAleatoria() {
    const L = 'abcdefghjkmnpqrstuvwxyz', r = crypto.getRandomValues(new Uint32Array(9));
    const l = (i) => L[r[i] % L.length], n = (i) => String(r[i] % 10);
    return l(0).toUpperCase() + l(1) + l(2) + n(3) + n(4) + n(5) + n(6) + l(7) + l(8);
  }

  // Mensaje con los datos de acceso para enviar por WhatsApp.
  function mensajeAcceso(d) {
    return 'Hola ' + d.nombre + ' 👋\nTe creamos tu cuenta en ' + (d.tienda || 'Despega Pyme') + '.\n\n' +
      '📲 Entra aquí e instala la app: ' + (window.Core && Core.linkUrl ? Core.linkUrl() : rootUrl()) + '\n' +
      '👤 Correo: ' + d.email + '\n🔑 Contraseña: ' + d.password + '\n\n' +
      'Te recomendamos cambiar la contraseña en "Mi cuenta" la primera vez que entres.';
  }

  async function redeem(key) {
    const r = await rpc('redeem_license', { p_key: key });
    if (!r.ok) throw new Error(r.error);
    r.account.checkedAt = Date.now();
    writeCache(r.account);
    return r.account;
  }

  function rootUrl() {
    const s = document.querySelector('script[src*="shared/cuenta.js"]');
    return s ? s.src.replace(/shared\/cuenta\.js.*$/, '') : location.origin + '/';
  }

  /* ---------- Push ---------- */
  function b64ToBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }

  function pushSupported() {
    return 'serviceWorker' in navigator && 'PushManager' in global && 'Notification' in global;
  }

  // Devuelve la suscripción push de este celular (pidiendo permiso si hace falta).
  async function pushSubscription() {
    if (!pushSupported()) {
      throw new Error(/iPhone|iPad/.test(navigator.userAgent)
        ? 'En iPhone primero instala la app: Compartir → Agregar a inicio, y ábrela desde ahí'
        : 'Este navegador no admite notificaciones push');
    }
    const cfgPub = await rpc('public_config');
    if (!cfgPub || !cfgPub.vapid_public) throw new Error('El administrador aún no activó las notificaciones');
    if (await Notification.requestPermission() !== 'granted') throw new Error('Permiso de notificaciones denegado');
    const reg = await navigator.serviceWorker.ready;
    const key = b64ToBytes(cfgPub.vapid_public);
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      const cur = sub.options && sub.options.applicationServerKey
        ? new Uint8Array(sub.options.applicationServerKey) : null;
      if (!cur || cur.length !== key.length || cur.some((b, i) => b !== key[i])) { await sub.unsubscribe(); sub = null; }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    return sub.toJSON();
  }

  async function suscripcionActual() {
    if (!pushSupported() || Notification.permission !== 'granted') return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg && reg.pushManager ? reg.pushManager.getSubscription() : null;
  }

  // Si este celular ya tiene notificaciones activas, quedan a nombre de la cuenta que tiene la sesión.
  async function syncPush() {
    try {
      const sub = await suscripcionActual();
      if (!sub) return false;
      const s = sub.toJSON();
      await rpc('save_my_push', { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth });
      return true;
    } catch (e) { return false; }
  }

  async function enablePush() {
    const s = await pushSubscription();
    await rpc('save_my_push', { p_endpoint: s.endpoint, p_p256dh: s.keys.p256dh, p_auth: s.keys.auth });
    return true;
  }

  /* ---------- Actualizaciones (con botón) ----------
     Aparece "Hay una versión nueva" cuando el admin la libera (el admin la ve antes para probarla). */
  const mayor = (a, b) => {
    const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
    return false;
  };
  async function revisarActualizacion() {
    const actual = global.Core ? global.Core.version : '';
    let nueva = '';
    try { nueva = String((await (await fetch(rootUrl() + 'version.json', { cache: 'no-store' })).json()).version); } catch (e) { return null; }
    if (!nueva || !mayor(nueva, actual)) return null;
    const ajustes = await settings();
    const liberada = ajustes.version_liberada || '';
    const esAdmin = !!(account && account.is_admin);
    if (!esAdmin && (!liberada || mayor(nueva, liberada))) return null;
    // G36 · núcleo: el admin la recibe sola apenas se publica; los usuarios, al liberarla, con el botón "🔄 Actualizar".
    if (global.CodeFixAuto && (esAdmin || (liberada && !mayor(nueva, liberada)))) { global.CodeFixAuto(nueva, () => actualizarAhora(), { admin: esAdmin }); return nueva; }
    mostrarAviso(actual, nueva, esAdmin && (!liberada || mayor(nueva, liberada)));
    return nueva;
  }
  function mostrarAviso(actual, nueva, soloAdmin) {
    if (document.getElementById('cfxUpd')) return;
    const d = document.createElement('div');
    d.id = 'cfxUpd'; d.className = 'actualizar';
    d.innerHTML = '<div class="grow"><b>' + IC('🔄 ', 'refrescar') + 'Hay una versión nueva</b><br><span>Tienes la v' + actual + ' · Nueva: v' + nueva +
      (soloAdmin ? ' · solo tú: pruébala y libérala en Ajustes → Versión' : '') + '</span></div><button class="small" type="button">Actualizar</button>';
    d.querySelector('button').onclick = () => actualizarAhora(d.querySelector('button'), null); // el admin prueba primero; libera aparte
    (document.querySelector('main') || document.body).prepend(d);
  }
  // liberar: el admin, al actualizar, deja la versión liberada para todos (y les llega el aviso).
  async function actualizarAhora(btn, liberar) {
    if (btn) { btn.disabled = true; btn.textContent = 'Actualizando…'; }
    if (liberar && account && account.is_admin) {
      try {
        try { await rpc('admin_liberar_version', { p_version: liberar }); }
        catch (e) { await rpc('admin_set_setting', { p_key: 'version_liberada', p_value: liberar }); } // base de datos anterior a la 4.2
        sb.functions.invoke('enviar').catch(() => {});
      } catch (e) { /* sin red: se puede liberar después en Ajustes */ }
    }
    const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
    const sw = reg && (reg.active || reg.waiting || reg.installing);
    if (sw) {
      await new Promise((ok) => {
        const ch = new MessageChannel();
        ch.port1.onmessage = ok;
        sw.postMessage({ tipo: 'actualizar' }, [ch.port2]);
        setTimeout(ok, 30000);
      });
    }
    location.reload();
  }

  /* ---------- v5.0: barra de abajo por perfil y atajos del encabezado ---------- */
  const ICO = (n) => (global.Core && global.Core.ico ? global.Core.ico(n) : '');
  function nav(activo) {
    const a = account;
    if (!a || a.is_admin) return;
    const r = rootUrl();
    // G169 · Despega #10: el cliente tiene su Caja (Mi Caja) en la barra; Contactos pasó a Cuenta → Tu tienda.
    const items = a.role === 'client'
      ? [['tienda', 'bolsa', 'Tienda', 'apps/catalogo/'], ['pedidos', 'paquete', 'Pedidos', 'apps/catalogo/?v=pedidos'],
         ['chat', 'chat', 'Chat', 'apps/mensajes/'], ['caja', 'caja', 'Caja', 'apps/caja/'], ['cuenta', 'usuarios', 'Cuenta', '#cuenta']]
      : a.role === 'equipo'
        ? [['hoy', 'grafico', 'Hoy', ''], ['caja', 'caja', 'Caja', 'apps/caja/'], ['pedidos', 'paquete', 'Pedidos', 'apps/pedidos/'], ['chat', 'chat', 'Chat', 'apps/mensajes/']]
        : [['hoy', 'grafico', 'Hoy', ''], ['caja', 'caja', 'Caja', 'apps/caja/'], ['pedidos', 'paquete', 'Pedidos', 'apps/pedidos/'],
           ['fichas', 'paleta', 'Diseños', 'apps/fichas/'], ['mas', 'ajustes', 'Más', '#ajustes']];
    let n = document.querySelector('nav.tabs.abajo');
    if (!n) { n = document.createElement('nav'); n.className = 'tabs abajo'; document.body.appendChild(n); }
    document.body.classList.add('con-nav');
    n.innerHTML = items.map(([k, i, t, u]) => '<a href="' + r + u + '" data-k="' + k + '" class="' + (k === activo ? 'on' : '') + '">' + ICO(i) + t +
      (k === 'chat' || k === 'pedidos' || k === 'mas' ? '<span class="badge" hidden></span>' : '') + '</a>').join('');
    // Barra común del núcleo: [principal][principal][ + ][principal][Más]
    global.CFX_BARRA = a.role === 'client' ? { orden: ['pedidos', 'chat', '+', 'caja', 'cuenta'], plus: 'tienda' }
      : a.role === 'equipo' ? { orden: ['hoy', 'pedidos', '+', 'chat'], plus: 'caja' } : { orden: ['hoy', 'pedidos', '+', 'fichas', 'mas'], plus: 'caja' };
    if (global.CodeFixBarra) { delete n.dataset.cfx; global.CodeFixBarra.montar(); }
    // Arriba solo la campana (la cabecera común del núcleo la ordena); los mensajes van en la barra o en "Más" (con su número).
    const h = document.querySelector('header.top');
    if (h && !h.querySelector('.atajos')) {
      const d = document.createElement('div'); d.className = 'atajos';
      d.innerHTML = '<a href="' + r + (a.role === 'client' ? '#cuenta' : '') + '#avisos" aria-label="Avisos">' + ICO('campana') + '</a>';
      h.appendChild(d);
    }
    modulos();
    contar();
  }
  // 🧩 Módulos apagados desde el Centro de Mando (núcleo: cfx_modulos): se esconden sus botones y links (core.css → body.sin-chat).
  let MODS = null, VENDE = null;
  async function modulos() {
    if (!sb) return {};
    if (!MODS) MODS = sb.rpc('cfx_modulos').then((r) => r.data || {}).catch(() => ({}));
    const m = await MODS;
    // G24: al negocio no se le esconden los módulos que puede comprar (al entrar ve ▶️ Probar módulo); solo los apagados para todos.
    if (!VENDE) VENDE = (account && account.mods && account.role !== 'client' && Object.keys(m).some((k) => m[k] === false))
      ? sb.rpc('cfx_modulos_tienda').then((r) => ((r.data && r.data.modulos) || []).filter((x) => x.vende && ['chat', 'cupones', 'sellos'].includes(x.clave) && !/\/catalogo\//.test(location.pathname)).map((x) => x.clave)).catch(() => []) : Promise.resolve([]);
    const v = await VENDE;
    Object.keys(m).forEach((k) => document.body.classList.toggle('sin-' + k, m[k] === false && !v.includes(k)));
    return m;
  }
  async function contar() {
    if (!sb || !account) return;
    try {
      const { data: m } = await sb.rpc('cfx_msg_sin_leer');
      // G156: el número rojo va en Chat (cliente) y Pedidos; NO en Más/Ajustes (los avisos están en la 🔔).
      document.querySelectorAll('nav.tabs.abajo [data-k=chat] .badge').forEach((b) => { b.textContent = m || ''; b.hidden = !m; });
      document.querySelectorAll('nav.tabs.abajo [data-k=mas] .badge').forEach((b) => { b.textContent = ''; b.hidden = true; });
    } catch (e) { /* sin red */ }
    if (account.role !== 'client') {
      try {
        const { data } = await sb.rpc('hoy_negocio');
        const p = data ? data.revisar + data.activos : 0;
        document.querySelectorAll('nav.tabs.abajo [data-k=pedidos] .badge').forEach((b) => { b.textContent = p || ''; b.hidden = !p; });
      } catch (e) { /* base anterior */ }
    }
  }
  setInterval(() => { if (!document.hidden && document.querySelector('nav.tabs.abajo')) contar(); }, 60000);

  /* ---------- Pedir activar notificaciones hasta que estén activas:
     cada vez que se abre la app y, mientras sigue abierta, cada 1 hora. ---------- */
  const PUSH_CADA = 36e5; // 1 hora
  let pushTimer = null;
  async function ofrecerPush() {
    try {
      if (!pushSupported() || !account) return;
      if (!pushTimer) pushTimer = setInterval(() => { if (!document.hidden) ofrecerPush(); }, 6e4);
      if (Notification.permission === 'granted' && await suscripcionActual()) return;
      if (global.CodeFixInstalar) return;  // G43: un solo aviso de notificaciones, el del núcleo (instalar.js)
      const k = 'cfx:pushPedido', t = +localStorage.getItem(k) || 0;
      // Al abrir la app (primera pantalla de esta sesión) se muestra siempre; después, una vez por hora.
      let inicio = false;
      try { inicio = !sessionStorage.getItem('cfx:pushSesion'); sessionStorage.setItem('cfx:pushSesion', '1'); } catch (e) { inicio = false; }
      if (!inicio && Date.now() - t < PUSH_CADA) return;
      if (document.getElementById('cfxPush')) return;
      // Un solo aviso: si están bloqueadas no se insiste con la hoja (lo explica Cuenta), ni si la pantalla ya muestra su propio aviso.
      const negado = Notification.permission === 'denied';
      if (negado || [...document.querySelectorAll('[data-cfx-push]')].some((x) => x.offsetParent)) return;
      localStorage.setItem(k, String(Date.now()));
      const d = document.createElement('div');
      d.className = 'hoja'; d.id = 'cfxPush'; d.dataset.cfxPush = '';
      d.innerHTML = '<div><span style="font-size:28px">' + IC('🔔', 'campana', 'solo') + '</span><div class="grow"><b>Activa las notificaciones</b><br>' +
        (negado ? 'Están bloqueadas: actívalas en los ajustes del navegador (candado junto a la dirección).' : 'Es muy importante: así te enteras al tiro de pedidos, pagos y mensajes.') +
        '</div>' + (negado ? '' : '<button class="small" type="button">Activar</button>') + '<button class="small alt" type="button" aria-label="Ahora no">' + IC('✕', 'cerrar', 'solo') + '</button></div>';
      const bs = d.querySelectorAll('button');
      bs[bs.length - 1].onclick = () => d.remove();
      if (!negado) bs[0].onclick = async () => {
        try { await enablePush(); d.remove(); if (global.Core) global.Core.toast('✅ Notificaciones activadas'); }
        catch (e) { if (global.Core) global.Core.toast(e.message); }
      };
      document.body.appendChild(d);
    } catch (e) { /* sin soporte */ }
  }

  // Trae la marca del servidor (una vez por pantalla) y la deja guardada para usarla sin internet.
  const marcaLista = !sb ? Promise.resolve(marca) : sb.rpc('marca_publica').then(({ data }) => {
    if (data) { marca = data; try { localStorage.setItem('cfx:marca', JSON.stringify(data)); } catch (e) { /* sin espacio */ } aplicarLogo(account); }
    return marca;
  }, () => marca);

  global.Cuenta = {
    marca: () => marca, marcaLista, esLogo,
    nav, contar, modulos, ofrecerPush,
    configured, sb, refresh, require, cabecera, settings, signIn, crearUsuario, probarServidor, claveAleatoria, mensajeAcceso, signUp, signOut, resetPassword, setPassword, redeem, rpc,
    enablePush, syncPush, pushSubscription, pushSupported, friendly, revisarActualizacion, actualizarAhora, aplicarLogo,
    icono,
    get account() { return account; },
    isPro: () => !!(account && account.is_pro),
    // G19: ¿puede usar esta función? Con la venta de módulos prendida mira el módulo del negocio; si no, el Pro (como antes).
    puede: (k) => !!(account && (account.mods ? account.mods[k] : (account.is_pro || account.is_admin))),
    conModulos: () => !!(account && account.mods),
    isAdmin: () => !!(account && account.is_admin),
    isClient: () => !!(account && account.role === 'client'),
    uid: () => account && account.id
  };
})(window);

/* G37: el comprobante del núcleo (comprobante.js) pide el logo y la firma (RUT, razón social…) a la app. */
window.CFX_COMPROBANTE_DATOS = (function () {
  let FIRMA = null;
  return async function (c) {
    const a = window.Cuenta && Cuenta.account, r = {};
    if (!a) return r;
    r.logo = a.role === 'client' || a.role === 'equipo' ? a.negocio_logo : a.logo;
    if (!c.cliente_ve && a.role === 'user' && Cuenta.rpc) {
      if (!FIRMA) FIRMA = Cuenta.rpc('boleta_estado').catch(() => ({}));
      r.firma = (await FIRMA) || {};
    }
    return r;
  };
})();
