(async function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const W = 1080, H = 1350;
  // QA 1.4 · Íconos escritos en el código (núcleo iconos.js, cargado en el <head>): IC('carro') → <span class="ic-e"><svg>…</svg></span>.
  // Avisos (toast), el dibujo del diseño (canvas), las notificaciones y lo que se comparte siguen con emoji.
  const IC = (n, c) => CodeFixIconos.ic(n, c);
  let fxCli = null, fxCamp = null, fxSubs = null;  // QA 1.8 🔎 barras (Clientes, Campañas, Suscriptores)
  const opTags = [];

  Core.registerSW('../../');
  Core.marca();
  const cuenta = await Cuenta.require('../../', { empresa: true, dueno: true });
  if (cuenta.is_admin) { location.replace('../admin/'); return; }
  Cuenta.nav('fichas');
  const sb = Cuenta.sb;
  // Datos separados por usuario en este celular.
  const db = Core.store('fichas:' + cuenta.id);
  // G199 📴 Publicar un diseño pasa por la bandeja del núcleo (CFX_COLA): sin internet queda ⏳ y se publica solo al volver la señal (una sola vez).
  const COLA = window.CFX_COLA || null;
  if (COLA) COLA.usar(Cuenta.sb, { app: 'despega', uid: cuenta.id });
  async function escribir(rpc, args, etiqueta) {
    if (!COLA) return Cuenta.rpc(rpc, args);
    const r = await COLA.poner(rpc, args, { etiqueta });
    if (r.estado === 'error') { await COLA.descartar(r.op_id, true); throw new Error(r.motivo); }
    return r.resultado;
  }
  migrarDatosViejos();

  function migrarDatosViejos() {
    if (localStorage.getItem('fichas:migrado')) return;
    const viejo = Core.store('fichas').dump();
    Object.keys(viejo).forEach((k) => localStorage.setItem(k.replace(/^fichas:/, 'fichas:' + cuenta.id + ':'), viejo[k]));
    Object.keys(viejo).forEach((k) => localStorage.removeItem(k));
    localStorage.setItem('fichas:migrado', '1');
  }

  const DEFAULT = {
    plantilla: 'oferta', titulo: 'GRAN OFERTA', subtitulo: 'Solo por esta semana',
    precio: '10000', antes: '15000', cta: '¡Pide ya por WhatsApp!',
    color1: Core.tema.get(cuenta.id), color2: '#f59e0b', foto: null, lista: '', qr: false
  };

  let ficha = db.get('borrador', Object.assign({}, DEFAULT));
  let fichas = db.get('fichas', []);
  let clientes = db.get('clientes', []);
  let campanas = db.get('campanas', []);
  let ajustes = db.get('ajustes', { negocio: 'Mi Negocio', tel: '', logo: null });
  let editId = null;

  const licensed = () => Cuenta.isPro();
  const FREE_LIMIT = { fichas: 5, clientes: 50 };
  const FREE_TEMPLATES = ['oferta', 'evento']; // la plantilla "Producto" se quitó: los productos van en Caja
  const soloPro = (que) => Core.toast('⭐ ' + que + ' es de la versión Pro. Actívala en Ajustes.');

  /* ---------- Navegación ---------- */
  document.querySelectorAll('nav.tabs button').forEach((b) => {
    b.onclick = () => show(b.dataset.v);
  });
  function avisoEditando() {
    const f = editId && fichas.find((x) => x.id === editId), el = $('editando');
    el.style.display = f ? 'flex' : 'none';
    if (f) el.innerHTML = '<span>' + IC('lapiz') + ' Editando <b>' + Core.esc(f.titulo || 'diseño') + '</b></span><button type="button" class="small alt" data-a="soltar">Nueva</button>';
    $('bGuardar').lastChild.textContent = f ? ' Guardar cambios' : ' Guardar';
  }
  $('editando').onclick = (e) => { if (e.target.closest('[data-a="soltar"]')) $('bNueva').click(); };
  function show(v) {
    if (v === 'disenar') avisoEditando();
    document.querySelectorAll('nav.tabs button').forEach((x) => x.classList.toggle('on', x.dataset.v === v));
    document.querySelectorAll('.view').forEach((x) => x.classList.toggle('on', x.id === 'v-' + v));
    scrollTo(0, 0);
    if (v === 'galeria') renderGaleria();
    if (v === 'clientes') renderClientes();
    if (v === 'campanas') { renderCampanas(); cargarAuto(); renderSubs(); }
  }

  /* ---------- Dibujo de la ficha ---------- */
  const cv = $('lienzo'), ctx = cv.getContext('2d');
  const imgCache = {};
  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache[src]) return Promise.resolve(imgCache[src]);
    return new Promise((res) => {
      const i = new Image();
      i.onload = () => { imgCache[src] = i; res(i); };
      i.onerror = () => res(null);
      i.src = src;
    });
  }

  function wrap(text, x, y, maxW, lineH, maxLines, align, nombre) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    words.forEach((w) => {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    const out = lines.slice(0, maxLines || 9);
    ctx.textAlign = align || 'center';
    out.forEach((l, i) => ctx.fillText(l, x, y + i * lineH));
    if (nombre && out.length) {
      const w = Math.max(...out.map((l) => ctx.measureText(l).width));
      const x0 = ctx.textAlign === 'center' ? x - w / 2 : ctx.textAlign === 'right' ? x - w : x;
      marcar(nombre, x0, y - lineH * 0.85, w, out.length * lineH);
    }
    return out.length * lineH;
  }

  /* ---------- Editor de textos: negrita, cursiva, color, tamaño y tipografía ----------
     Cada plantilla trae su estilo por defecto; ficha.estilos[elemento] solo guarda los cambios. */
  const FUENTES = {
    clasica: ['Clásica', 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
    moderna: ['Moderna', '"CFX Poppins", system-ui, sans-serif'],
    elegante: ['Elegante', '"CFX Playfair", Georgia, serif'],
    impacto: ['Impacto', '"CFX Bebas", Impact, sans-serif'],
    manuscrita: ['Manuscrita', '"CFX Dancing", cursive']
  };
  const ELEMENTOS = { titulo: 'Título', subtitulo: 'Subtítulo', precio: 'Precio', cta: 'Botón' };
  let fichaDibujo = null, zonas = {};
  const estiloDe = (n) => (fichaDibujo && fichaDibujo.estilos && fichaDibujo.estilos[n]) || {};
  // Aplica el estilo del elemento sobre el estilo por defecto de la plantilla. Devuelve el factor de tamaño.
  function estilo(n, peso, tam, color) {
    const e = estiloDe(n);
    const k = e.k || 1;
    const w = e.b === true ? '800' : e.b === false ? '400' : peso;
    ctx.font = (e.i ? 'italic ' : '') + w + ' ' + Math.round(tam * k) + 'px ' + (FUENTES[e.f] || FUENTES.clasica)[1];
    ctx.fillStyle = e.c || color;
    return k;
  }
  function marcar(n, x, y, w, h) { zonas[n] = { x, y, w, h }; }

  function cover(img, x, y, w, h) {
    const k = Math.max(w / img.width, h / img.height);
    const sw = w / k, sh = h / k;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }

  function rounded(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const font = (w, s) => w + ' ' + s + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const fmtPrice = (p) => (p === '' || p == null) ? '' : (isNaN(Core.precioNum(p)) ? String(p) : Core.money(Core.precioNum(p)));

  function priceBadge(f, cx, cy, r) {
    if (!f.precio) return;
    ctx.fillStyle = f.color2;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1c1830';
    if (f.antes) {
      ctx.font = font('600', r * 0.26);
      ctx.textAlign = 'center';
      const t = fmtPrice(f.antes);
      ctx.fillText(t, cx, cy - r * 0.28);
      const tw = ctx.measureText(t).width;
      ctx.fillRect(cx - tw / 2, cy - r * 0.36, tw, 5);
    }
    estilo('precio', '900', r * 0.42, '#1c1830');
    ctx.textAlign = 'center';
    ctx.fillText(fmtPrice(f.precio), cx, cy + r * (f.antes ? 0.25 : 0.15), r * 1.8);
    marcar('precio', cx - r, cy - r, r * 2, r * 2);
  }

  function footer(f, logo, dark) {
    const y = H - 110;
    ctx.fillStyle = dark ? 'rgba(0,0,0,.55)' : f.color1;
    ctx.fillRect(0, y, W, 110);
    let x = 40;
    if (logo) {
      ctx.save(); rounded(x, y + 15, 80, 80, 16); ctx.clip(); cover(logo, x, y + 15, 80, 80); ctx.restore();
      x += 100;
    }
    const qr = f.qr && licensed() && ajustes.tel ? qrCanvas('https://wa.me/' + ajustes.tel.replace(/[^\d]/g, ''), 96) : null;
    const maxW = W - x - 40 - (qr ? 120 : 0);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'left';
    ctx.font = font('800', 36);
    ctx.fillText(ajustes.negocio || '', x, y + 50, maxW);
    ctx.font = font('500', 30);
    ctx.fillText(ajustes.tel ? '📲 ' + ajustes.tel : '', x, y + 90, maxW);
    if (qr) {
      ctx.fillStyle = '#fff'; ctx.fillRect(W - 40 - 104, y + 3, 104, 104);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(qr, W - 40 - 100, y + 7, 96, 96);
      ctx.imageSmoothingEnabled = true;
    }
  }

  function qrCanvas(text, size) {
    const q = qrcode(0, 'M');
    q.addData(text); q.make();
    const n = q.getModuleCount(), c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, n, n); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(k, r, 1, 1);
    return c;
  }

  // Botón con texto (llamado a la acción).
  function boton(f, x, y, w, h, colorFondo, colorTxt, tam, cx, base, maxW) {
    ctx.fillStyle = colorFondo; rounded(x, y, w, h, h / 2); ctx.fill();
    estilo('cta', '800', tam, colorTxt); ctx.textAlign = 'center';
    ctx.fillText(f.cta, cx, base, maxW);
    marcar('cta', x, y, w, h);
  }

  const TEMPLATES = {
    oferta: { nombre: 'Oferta', draw(f, foto, logo) {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, f.color1); g.addColorStop(1, shade(f.color1, -45));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      let k = estilo('titulo', '900', 110, '#fff');
      const th = wrap(f.titulo.toUpperCase(), W / 2, 160, W - 100, 115 * k, 2, 'center', 'titulo');
      k = estilo('subtitulo', '500', 46, 'rgba(255,255,255,.9)');
      wrap(f.subtitulo, W / 2, 160 + th + 10, W - 120, 54 * k, 2, 'center', 'subtitulo');
      if (foto) {
        ctx.save(); rounded(110, 470, W - 220, 560, 40); ctx.clip(); cover(foto, 110, 470, W - 220, 560); ctx.restore();
      }
      priceBadge(f, W - 180, 910, 140);
      if (f.cta) boton(f, 110, 1080, W - 220, 110, f.color2, '#1c1830', 46, W / 2, 1152, W - 280);
      footer(f, logo, true);
    } },
    evento: { nombre: 'Evento', draw(f, foto, logo) {
      ctx.fillStyle = shade(f.color1, -70); ctx.fillRect(0, 0, W, H);
      if (foto) { ctx.globalAlpha = 0.35; cover(foto, 0, 0, W, H); ctx.globalAlpha = 1; }
      ctx.strokeStyle = f.color2; ctx.lineWidth = 10; ctx.strokeRect(50, 50, W - 100, H - 210);
      ctx.fillStyle = f.color2; ctx.font = font('700', 40); ctx.textAlign = 'center';
      ctx.fillText('★ ★ ★', W / 2, 170);
      let k = estilo('titulo', '900', 120, '#fff');
      const th = wrap(f.titulo.toUpperCase(), W / 2, 330, W - 160, 125 * k, 3, 'center', 'titulo');
      k = estilo('subtitulo', '600', 52, f.color2);
      wrap(f.subtitulo, W / 2, 330 + th + 30, W - 180, 60 * k, 3, 'center', 'subtitulo');
      if (f.precio) {
        k = estilo('precio', '900', 90, '#fff'); ctx.textAlign = 'center';
        ctx.fillText(fmtPrice(f.precio), W / 2, 1010);
        const pw = ctx.measureText(fmtPrice(f.precio)).width;
        marcar('precio', W / 2 - pw / 2, 1010 - 80 * k, pw, 95 * k);
      }
      if (f.cta) {
        k = estilo('cta', '700', 44, '#fff'); ctx.textAlign = 'center';
        ctx.fillText(f.cta, W / 2, 1110, W - 180);
        const cw = Math.min(W - 180, ctx.measureText(f.cta).width);
        marcar('cta', W / 2 - cw / 2, 1110 - 40 * k, cw, 52 * k);
      }
      footer(f, logo, true);
    } },
    foto: { nombre: 'Foto completa', draw(f, foto, logo) {
      if (foto) cover(foto, 0, 0, W, H); else { ctx.fillStyle = f.color1; ctx.fillRect(0, 0, W, H); }
      const g = ctx.createLinearGradient(0, H * 0.35, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      let k = estilo('titulo', '900', 96, '#fff');
      const top = 860;
      const th = wrap(f.titulo, 60, top, W - 120, 100 * k, 2, 'left', 'titulo');
      k = estilo('subtitulo', '600', 46, f.color2);
      wrap(f.subtitulo, 60, top + th + 6, W - 120, 54 * k, 2, 'left', 'subtitulo');
      priceBadge(f, W - 170, 170, 125);
      if (f.cta) boton(f, 60, 1110, 600, 90, f.color2, '#1c1830', 38, 360, 1168, 560);
      footer(f, logo, true);
    } },
    lista: { nombre: 'Menú / Precios', draw(f, foto, logo) {
      ctx.fillStyle = '#fffaf2'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = f.color1; ctx.fillRect(0, 0, W, 300);
      if (foto) { ctx.save(); ctx.globalAlpha = 0.3; cover(foto, 0, 0, W, 300); ctx.restore(); }
      let k = estilo('titulo', '900', 90, '#fff');
      wrap(f.titulo.toUpperCase(), W / 2, 150, W - 100, 92 * k, 1, 'center', 'titulo');
      k = estilo('subtitulo', '500', 42, 'rgba(255,255,255,.9)');
      wrap(f.subtitulo, W / 2, 230, W - 120, 48 * k, 1, 'center', 'subtitulo');
      const items = String(f.lista || '').split(/\n/).map((l) => l.split(/=|:|\t/)).filter((p) => p[0] && p[0].trim()).slice(0, 9);
      const top = 380, step = Math.min(90, 640 / Math.max(items.length, 1));
      items.forEach((p, i) => {
        const y = top + i * step;
        const nombre = p[0].trim(), precio = (p[1] || '').trim();
        ctx.font = font('700', 44); ctx.fillStyle = '#1c1830'; ctx.textAlign = 'left';
        ctx.fillText(nombre, 70, y, 640);
        if (precio) {
          ctx.textAlign = 'right'; ctx.fillStyle = f.color1; ctx.font = font('900', 46);
          ctx.fillText(fmtPrice(precio), W - 70, y);
        }
        ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.moveTo(70, y + 22); ctx.lineTo(W - 70, y + 22); ctx.stroke(); ctx.setLineDash([]);
      });
      if (!items.length) {
        ctx.font = font('500', 40); ctx.fillStyle = '#999'; ctx.textAlign = 'center';
        ctx.fillText('Escribe tus productos y precios', W / 2, 600);
      }
      if (f.cta) boton(f, 110, 1090, W - 220, 100, f.color2, '#1c1830', 42, W / 2, 1155, W - 280);
      footer(f, logo, false);
    } }
  };

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, v + amt));
    return '#' + ((c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).padStart(6, '0');
  }

  let drawToken = 0;
  async function draw(f) {
    const token = ++drawToken;
    const usadas = Object.values(f.estilos || {}).map((e) => e.f).filter((x) => x && x !== 'clasica' && FUENTES[x]);
    const [foto, logo] = await Promise.all([loadImg(f.foto), loadImg(ajustes.logo),
      ...usadas.map((x) => document.fonts.load('800 40px ' + FUENTES[x][1].split(',')[0]).catch(() => null)),
      ...usadas.map((x) => document.fonts.load('italic 400 40px ' + FUENTES[x][1].split(',')[0]).catch(() => null))]);
    if (token !== drawToken) return;
    ctx.clearRect(0, 0, W, H);
    fichaDibujo = f; zonas = {};
    const tpl = licensed() || FREE_TEMPLATES.includes(f.plantilla) ? f.plantilla : 'oferta';
    (TEMPLATES[tpl] || TEMPLATES.oferta).draw(f, foto, logo);
    if (!licensed()) {
      ctx.save();
      ctx.font = font('700', 26); ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText('Hecho con Despega Pyme · CodeFix · versión Free', W - 28, H - 123);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillText('Hecho con Despega Pyme · CodeFix · versión Free', W - 30, H - 125);
      ctx.restore();
    }
    if (f === ficha) pintarSeleccion();
  }

  /* ---------- Editor de textos (tocar un texto de la ficha) ---------- */
  let sel = null; // elemento elegido: titulo, subtitulo, precio o cta
  function pintarEditor() {
    $('elems').innerHTML = Object.keys(ELEMENTOS).map((k) => '<button class="small ' + (sel === k ? '' : 'alt') + '" data-el="' + k + '">' + ELEMENTOS[k] + '</button>').join('');
    $('herr').classList.toggle('hidden', !sel);
    if (!sel) { $('sel').classList.add('hidden'); return; }
    const e = (ficha.estilos || {})[sel] || {};
    $('tbB').classList.toggle('on', e.b === true);
    $('tbI').classList.toggle('on', !!e.i);
    $('tbMuestra').style.background = e.c || 'transparent';
    $('tbColor').value = /^#[0-9a-f]{6}$/i.test(e.c || '') ? e.c : '#ffffff';
    $('fuentes').innerHTML = Object.keys(FUENTES).map((k) => '<button class="' + ((e.f || 'clasica') === k ? 'on' : '') + '" data-f="' + k +
      '" style="font-family:' + FUENTES[k][1].replace(/"/g, '&quot;') + '">' + FUENTES[k][0] + '</button>').join('');
    pintarSeleccion();
  }
  // Recuadro sobre el texto elegido (no se dibuja en la ficha: es solo una guía en pantalla).
  function pintarSeleccion() {
    const z = sel && zonas[sel];
    $('sel').classList.toggle('hidden', !z);
    if (!z) return;
    const k = cv.clientWidth / W, pad = 10;
    Object.assign($('sel').style, { left: (z.x - pad) * k + 'px', top: (z.y - pad) * k + 'px', width: (z.w + pad * 2) * k + 'px', height: (z.h + pad * 2) * k + 'px' });
  }
  function cambiarEstilo(cambio) {
    if (!sel) return;
    ficha.estilos = Object.assign({}, ficha.estilos);
    const e = Object.assign({}, ficha.estilos[sel], cambio);
    Object.keys(e).forEach((k) => { if (e[k] == null) delete e[k]; });
    if (Object.keys(e).length) ficha.estilos[sel] = e; else delete ficha.estilos[sel];
    changed(); pintarEditor();
  }
  cv.addEventListener('click', (ev) => {
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width, y = (ev.clientY - r.top) * H / r.height;
    const hit = Object.keys(zonas).reverse().find((n) => { const z = zonas[n]; return x >= z.x - 20 && x <= z.x + z.w + 20 && y >= z.y - 20 && y <= z.y + z.h + 20; });
    sel = hit || null; pintarEditor();
  });
  $('elems').onclick = (e) => { const k = e.target.dataset.el; if (!k) return; sel = sel === k ? null : k; pintarEditor(); };
  $('tbB').onclick = () => { const e = (ficha.estilos || {})[sel] || {}; cambiarEstilo({ b: e.b === true ? null : true }); };
  $('tbI').onclick = () => { const e = (ficha.estilos || {})[sel] || {}; cambiarEstilo({ i: e.i ? null : true }); };
  const escalar = (d) => { const e = (ficha.estilos || {})[sel] || {}; const k = Math.round(Math.min(1.6, Math.max(0.6, (e.k || 1) + d)) * 10) / 10; cambiarEstilo({ k: k === 1 ? null : k }); };
  $('tbMenos').onclick = () => escalar(-0.1);
  $('tbMas').onclick = () => escalar(0.1);
  $('tbColor').oninput = (e) => cambiarEstilo({ c: e.target.value });
  $('tbReset').onclick = () => { if (!sel) return; ficha.estilos = Object.assign({}, ficha.estilos); delete ficha.estilos[sel]; changed(); pintarEditor(); };
  $('fuentes').onclick = (e) => { const b = e.target.closest('[data-f]'); if (b) cambiarEstilo({ f: b.dataset.f === 'clasica' ? null : b.dataset.f }); };
  addEventListener('resize', pintarSeleccion);

  /* ---------- Formulario ---------- */
  const fields = ['titulo', 'subtitulo', 'precio', 'antes', 'cta', 'color1', 'color2', 'lista'];
  function fillForm() {
    if (!TEMPLATES[ficha.plantilla]) ficha.plantilla = 'oferta';
    fields.forEach((k) => { $('f-' + k).value = ficha[k] || ''; });
    $('f-vip').checked = !!ficha.vip;
    pintarEditor();
    $('f-qr').checked = !!ficha.qr && licensed();
    $('rowLista').classList.toggle('hidden', ficha.plantilla !== 'lista');
    $('tpls').innerHTML = Object.keys(TEMPLATES).map((k) => {
      const lock = !licensed() && !FREE_TEMPLATES.includes(k);
      return '<button class="small ' + (ficha.plantilla === k ? 'on' : 'alt') + (lock ? ' lock' : '') + '" data-t="' + k + '">' +
        TEMPLATES[k].nombre + '</button>';
    }).join('');
  }
  $('tpls').onclick = (e) => {
    const t = e.target.dataset.t;
    if (!t) return;
    if (!licensed() && !FREE_TEMPLATES.includes(t)) return soloPro('La plantilla ' + TEMPLATES[t].nombre);
    ficha.plantilla = t; changed(); fillForm();
  };
  $('f-qr').onchange = (e) => {
    if (e.target.checked && !licensed()) { e.target.checked = false; return soloPro('El código QR'); }
    if (e.target.checked && !ajustes.tel) { e.target.checked = false; return Core.toast('Primero escribe tu WhatsApp en Ajustes'); }
    ficha.qr = e.target.checked; changed();
  };
  fields.forEach((k) => { $('f-' + k).addEventListener('input', (e) => { ficha[k] = e.target.value; changed(); }); });
  $('f-foto').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    ficha.foto = window.CFX_ACHICAR ? await CFX_ACHICAR(file, 'vitrina') : await Core.readImage(file, 1080);
    e.target.value = '';
    changed();
  };
  $('bQuitarFoto').onclick = () => { ficha.foto = null; changed(); };
  $('f-vip').onchange = (e) => { ficha.vip = e.target.checked; changed(); };
  // Menú / Precios: usa los mismos productos y precios de la Caja (una sola lista).
  $('bTraerCaja').onclick = () => {
    let prods = [];
    try { prods = JSON.parse(localStorage.getItem('caja:' + cuenta.id + ':productos')) || []; } catch (e) { prods = []; }
    if (!prods.length) return Core.toast('Aún no tienes productos en tu Caja');
    ficha.lista = prods.slice(0, 12).map((p) => p.nombre + ' = ' + p.precio).join('\n');
    $('f-lista').value = ficha.lista; changed();
    Core.toast('📥 ' + Math.min(prods.length, 12) + ' productos traídos desde tu Caja');
  };

  let saveT;
  function changed() {
    draw(ficha);
    clearTimeout(saveT);
    saveT = setTimeout(() => db.set('borrador', ficha), 400);
  }

  function canvasBlob() {
    return new Promise((r) => cv.toBlob(r, 'image/png'));
  }

  $('bGuardar').onclick = async () => {
    if (!editId && !licensed() && fichas.length >= FREE_LIMIT.fichas) {
      return Core.toast('La prueba guarda hasta ' + FREE_LIMIT.fichas + ' diseños. Activa tu licencia.');
    }
    await draw(ficha);
    const thumb = thumbnail();
    const data = Object.assign({}, ficha, { thumb, fecha: Date.now() });
    if (editId) {
      fichas = fichas.map((x) => x.id === editId ? Object.assign(data, { id: editId }) : x);
    } else {
      editId = Core.uid();
      fichas.unshift(Object.assign(data, { id: editId }));
    }
    if (!db.set('fichas', fichas)) return;
    avisoEditando();
    Core.toast('Diseño guardado. Publicando…');
    const guardada = fichas.find((x) => x.id === editId);
    try {
      await publicarFicha(guardada);
      db.set('fichas', fichas);
      Core.toast('✅ Diseño guardado y publicado: ' + (cuenta.is_admin ? 'la ven todas las empresas' : 'la ven tus clientes en Ofertas'));
    } catch (err) { Core.toast('Guardada en este celular, pero no se publicó: ' + err.message); }
  };

  function thumbnail() {
    const c = document.createElement('canvas');
    c.width = 270; c.height = 338;
    c.getContext('2d').drawImage(cv, 0, 0, 270, 338);
    return c.toDataURL('image/jpeg', 0.7);
  }

  const recordarGuardar = () => { if (!editId) Core.toast('💡 Toca 💾 Guardar para publicarla en Ofertas'); };
  $('bDescargar').onclick = async () => {
    recordarGuardar();
    await draw(ficha);
    Core.download(slug(ficha.titulo) + '.png', await canvasBlob());
  };

  $('bCompartir').onclick = async () => {
    setTimeout(recordarGuardar, 2800);
    await draw(ficha);
    shareImage(await canvasBlob(), ficha.titulo, '');
  };

  $('bNueva').onclick = () => {
    ficha = Object.assign({}, DEFAULT, { color1: ficha.color1, color2: ficha.color2, plantilla: ficha.plantilla, estilos: {} });
    sel = null;
    editId = null; fillForm(); changed(); avisoEditando();
  };

  const slug = (s) => (s || 'diseno').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'diseno';

  async function shareImage(blob, title, text) {
    const file = new File([blob], slug(title) + '.png', { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title, text }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    Core.download(file.name, blob);
    if (text && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    Core.toast('Imagen descargada' + (text ? ' y mensaje copiado' : '') + '. Adjúntala en WhatsApp.');
    return true;
  }

  /* ---------- Publicar fichas ----------
     Empresa: sus clientes las ven en Ofertas. Admin: las ven todas las empresas.
     La imagen viaja dentro de la publicación (no depende del almacenamiento). */
  async function imagenFicha(f, ancho) {
    await draw(f);
    const c = document.createElement('canvas');
    c.width = ancho; c.height = Math.round(ancho * H / W);
    c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height);
    await draw(ficha);
    return c.toDataURL('image/jpeg', 0.7);
  }
  async function publicarFicha(f) {
    if (!f) return;
    const tipo = TEMPLATES[f.plantilla] && (licensed() || FREE_TEMPLATES.includes(f.plantilla)) ? f.plantilla : 'oferta';
    const pn = Core.precioNum(f.precio);
    const alaNube = async (x) => (x && window.CFX_NUBE && window.CFX_NUBE_SB ? CFX_NUBE.subir(x).catch(() => x) : x);
    await escribir('publicar_ficha', {
      p_key: f.id, p_titulo: f.titulo || 'Diseño', p_detalle: f.subtitulo || '',
      p_precio: f.precio ? fmtPrice(f.precio) : '', p_imagen: await alaNube(await imagenFicha(f, 432)), // ~35 KB · G144 e: a Storage (si falla, queda en la base: nada se pierde)
      p_tipo: tipo, p_vip: false, p_precio_num: tipo !== 'lista' && !isNaN(pn) ? pn : null
    }, '🎨 Publicar ' + (f.titulo || 'Diseño'));
    f.pubAt = Date.now();
    // G156: los datos del diseño quedan también en tu cuenta (si limpias la app o cambias de celular, vuelven solos).
    try {
      const d = Object.assign({}, f); delete d.thumb;
      for (const k of ['foto', 'logo']) if (typeof d[k] === 'string' && d[k].startsWith('data:')) { d[k] = await alaNube(d[k]); if (d[k].startsWith('data:') && d[k].length > 200000) d[k] = null; }
      await escribir('ficha_datos_guardar', { p_key: f.id, p_datos: d }, '🎨 Guardar ' + (f.titulo || 'Diseño'));
    } catch (e) { /* base vieja o sin red: queda en este celular */ }
  }
  // G156: diseños de tu cuenta que este celular no tiene (app limpiada u otro celular) vuelven a la Galería.
  async function recuperarFichas() {
    let l; try { l = await Cuenta.rpc('mis_fichas'); } catch (e) { return; }
    const faltan = (l || []).filter((x) => x && x.key && !fichas.some((f) => f.id === x.key));
    if (!faltan.length) return;
    faltan.forEach((x) => fichas.push(Object.assign({}, DEFAULT, { titulo: x.titulo, subtitulo: x.detalle, precio: Core.precioNum(x.precio) || '', antes: '', plantilla: x.tipo || 'oferta' },
      x.datos || {}, { id: x.key, thumb: x.imagen || null, fecha: x.fecha || Date.now(), pubAt: x.fecha || Date.now() })));
    for (const f of fichas) if (!f.thumb) { try { await draw(f); f.thumb = thumbnail(); } catch (e) { /* queda el cuadro neutro */ } }
    await draw(ficha);
    db.set('fichas', fichas); renderGaleria();
    Core.toast('♻️ ' + faltan.length + ' diseño(s) recuperados de tu cuenta');
  }
  // Fichas que aún no están publicadas (o cambiaron): se publican al abrir Órbita.
  async function publicarFichasPendientes() {
    const pend = fichas.filter((f) => !f.pubAt || f.pubAt < (f.fecha || 0));
    let n = 0;
    for (const f of pend) {
      try { await publicarFicha(f); n++; }
      catch (e) { Core.toast('Diseños sin publicar: ' + e.message); break; }
    }
    if (n) {
      db.set('fichas', fichas);
      Core.toast('📣 ' + n + ' diseño(s) publicado(s): ' + (cuenta.is_admin ? 'las ven todas las empresas' : 'las ven tus clientes en Ofertas'));
    }
  }

  /* ---------- Galería ---------- */
  function renderGaleria() {
    const g = $('gal');
    if (!fichas.length) { g.innerHTML = '<p class="empty">Aún no guardas diseños. Crea uno y toca ' + IC('guardar', 'en') + '.</p>'; return; }
    g.innerHTML = fichas.map((f) =>
      '<figure>' + (f.thumb ? '<img src="' + Core.esc(f.thumb) + '" alt="">' : '<div style="aspect-ratio:4/5;background:var(--cfx-borde,#8884);border-radius:10px"></div>') + '<figcaption><b style="flex-basis:100%">' + Core.esc(f.titulo) + '</b>' +
      '<button class="small" data-a="edit" data-id="' + f.id + '">Editar</button>' +
      '<button class="small alt" data-a="dup" data-id="' + f.id + '">Copiar</button>' +
      '<button class="small danger" data-a="del" data-id="' + f.id + '" aria-label="Eliminar">' + IC('cerrar', 'solo') + '</button></figcaption></figure>'
    ).join('');
  }
  $('gal').onclick = async (e) => {
    const { a, id } = (e.target.closest('button, a') || e.target).dataset;
    if (!a) return;
    const f = fichas.find((x) => x.id === id);
    if (!f && a !== 'del') return renderGaleria();
    // G202 #26: Editar abre ESE diseño (con aviso "Editando") y Guardar lo reemplaza; Copiar crea la copia altiro en la Galería.
    if (a === 'edit') {
      ficha = Object.assign({}, f); delete ficha.thumb; delete ficha.id; delete ficha.fecha; delete ficha.pubAt;
      editId = id; sel = null;
      fillForm(); changed(); show('disenar');
      Core.toast('✏️ Editando «' + (f.titulo || 'diseño') + '». Toca Guardar para cambiarlo.');
    }
    if (a === 'dup') {
      if (!licensed() && fichas.length >= FREE_LIMIT.fichas) return Core.toast('La prueba guarda hasta ' + FREE_LIMIT.fichas + ' diseños. Activa tu licencia.');
      const copia = Object.assign({}, f, { id: Core.uid(), titulo: (f.titulo || 'Diseño') + ' (copia)', fecha: Date.now() });
      delete copia.pubAt;
      fichas.splice(fichas.indexOf(f) + 1, 0, copia);
      if (!db.set('fichas', fichas)) return;
      renderGaleria();
      Core.toast('📋 Copia lista. Toca Editar en la copia para cambiarla.');
    }
    if (a === 'del' && await Core.confirmar('¿Eliminar este diseño?')) {
      fichas = fichas.filter((x) => x.id !== id);
      if (editId === id) editId = null;
      db.set('fichas', fichas); renderGaleria();
      Cuenta.rpc('borrar_publicacion', { p_key: id }).catch(() => {});
    }
  };

  /* ---------- Clientes ---------- */
  // Un solo listado: clientes con cuenta en la app (servidor) + contactos solo de WhatsApp (este celular).
  const normTel = (t) => String(t || '').replace(/[^\d]/g, '');
  let appClientes = db.get('appClientes', []);
  let tagsApp = db.get('tagsApp', {});
  function todos() {
    const app = appClientes.map((c) => ({ id: c.id, nombre: c.nombre || c.email, tel: c.telefono || '', email: c.email, tag: tagsApp[c.id] || '', app: true }));
    const tels = new Set(app.map((c) => c.tel).filter(Boolean));
    return app.concat(clientes.filter((c) => !tels.has(c.tel)));
  }
  function tags() { return [...new Set(todos().map((c) => c.tag).filter(Boolean))].sort(); }

  async function cargarAppClientes() {
    try {
      appClientes = await Cuenta.rpc('my_clients');
      db.set('appClientes', appClientes);
    } catch (e) { /* sin red: copia local */ }
    renderClientes();
  }

  function addCliente(nombre, tel, tag) {
    nombre = (nombre || '').trim(); tel = normTel(tel);
    if (!nombre || tel.length < 7) return false;
    if (todos().some((c) => c.tel === tel)) return false;
    if (!licensed() && clientes.length >= FREE_LIMIT.clientes) {
      Core.toast('La versión Free admite ' + FREE_LIMIT.clientes + ' contactos de WhatsApp. Activa Pro.');
      return false;
    }
    clientes.push({ id: Core.uid(), nombre, tel, tag: (tag || '').trim().toLowerCase() });
    return true;
  }

  $('c-gen').onclick = () => { $('c-clave').value = Cuenta.claveAleatoria(); };
  let ultimoAcceso = '', ultimoTel = '';
  $('bAddCliente').onclick = async () => {
    $('c-err').textContent = '';
    const d = { nombre: $('c-nombre').value.trim(), email: $('c-email').value.trim(), password: $('c-clave').value, tipo: 'client' };
    const tel = normTel($('c-tel').value), tag = $('c-tag').value.trim().toLowerCase();
    if (!d.nombre || !d.email) { $('c-err').textContent = 'Escribe el nombre y el correo del cliente'; return; }
    if (tel && tel.length < 7) { $('c-err').textContent = 'Revisa el WhatsApp (con código de país)'; return; }
    if (!d.password) d.password = $('c-clave').value = Cuenta.claveAleatoria();
    $('bAddCliente').disabled = true;
    try {
      await Cuenta.crearUsuario(d);
      if (tel) {
        try { await Cuenta.rpc('set_client_phone', { p_email: d.email, p_tel: tel }); }
        catch (e) { Core.toast('Cliente creado, pero no se guardó el WhatsApp: ' + e.message); }
      }
      ultimoAcceso = Cuenta.mensajeAcceso(Object.assign({ tienda: cuenta.empresa || ajustes.negocio }, d));
      ultimoTel = tel;
      $('c-cred').textContent = ultimoAcceso;
      $('c-cred').classList.remove('hidden'); $('c-credBtns').classList.remove('hidden');
      ['c-nombre', 'c-email', 'c-clave', 'c-tel'].forEach((id) => { $(id).value = ''; });
      Core.toast('✅ Cliente creado');
      await cargarAppClientes();
      const nuevo = appClientes.find((c) => c.email === d.email.toLowerCase());
      if (nuevo && tag) { tagsApp[nuevo.id] = tag; db.set('tagsApp', tagsApp); renderClientes(); }
    } catch (err) { $('c-err').textContent = err.message; } finally { $('bAddCliente').disabled = false; }
  };
  $('c-wsp').onclick = () => window.open('https://wa.me/' + ultimoTel + '?text=' + encodeURIComponent(ultimoAcceso), '_blank');
  $('c-copiar').onclick = () => navigator.clipboard.writeText(ultimoAcceso).then(() => Core.toast('Copiado'));

  $('bAddWsp').onclick = () => {
    if (addCliente($('c-nombre').value, $('c-tel').value, $('c-tag').value)) {
      db.set('clientes', clientes);
      $('c-nombre').value = ''; $('c-tel').value = '';
      renderClientes(); Core.toast('Contacto de WhatsApp agregado');
    } else Core.toast('Revisa nombre y WhatsApp (o ya existe)');
  };

  if ('contacts' in navigator && 'select' in navigator.contacts) {
    $('bContactos').hidden = false;
    $('bContactos').onclick = async () => {
      try {
        const list = await navigator.contacts.select(['name', 'tel'], { multiple: true });
        let n = 0;
        list.forEach((c) => { if (addCliente((c.name || [])[0], (c.tel || [])[0], $('c-tag').value)) n++; });
        db.set('clientes', clientes); renderClientes(); Core.toast(n + ' contactos importados');
      } catch (e) { /* cancelado */ }
    };
  }

  $('c-csv').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = () => {
      let n = 0;
      r.result.split(/\r?\n/).forEach((line) => {
        const [nom, tel, tag] = line.split(/[,;\t]/);
        if (addCliente(nom, tel, tag)) n++;
      });
      db.set('clientes', clientes); renderClientes(); Core.toast(n + ' contactos importados');
    };
    r.readAsText(file);
    e.target.value = '';
  };

  // QA 1.8 🔎 barras universales (núcleo CFX_FILTRO, modo pantalla): Clientes, Campañas y Suscriptores.
  const barra = (fx, id, lista, cfg) => { if (fx) { fx.refrescar(); return fx; } return window.CFX_FILTRO ? CFX_FILTRO.montar($(id), Object.assign({ en: $(lista) }, cfg)) : null; };
  function renderClientes() {
    $('tagsList').innerHTML = tags().map((t) => '<option value="' + Core.esc(t) + '">').join('');
    opTags.length = 0; tags().forEach((t) => opTags.push([t, t]));
    const all = todos();
    $('nClientes').textContent = all.length;
    const list = all;
    $('clientes').innerHTML = list.length ? list.map((c) =>
      '<li data-cli data-cfx-tipo="' + (c.app ? 'app' : 'wsp') + '" data-cfx-tag="' + Core.esc(c.tag || '') + '" data-cfx-wsp="' + (c.tel ? 'si' : 'no') + '" data-cfx-nombre="' + Core.esc(c.nombre || '') +
      '" data-cfx-buscar="' + Core.esc((c.tel || '') + ' ' + (c.email || '')) + '"><div class="grow"><b>' + Core.esc(c.nombre) + '</b> ' + (c.app ? '<span class="pill pro">' + IC('celular', 'en') + ' App</span>' : '<span class="pill">Solo WhatsApp</span>') +
      '<div class="muted">' + (c.tel ? '+' + c.tel : 'Sin WhatsApp') + (c.email ? ' · <span class="correo" title="' + Core.esc(c.email) + '">' + Core.esc(c.email) + '</span>' : '') + '</div></div>' +
      (c.tag ? '<span class="pill">' + Core.esc(c.tag) + '</span>' : '') +
      (c.app ? '<a class="btn small alt" href="../mensajes/?con=' + c.id + '" aria-label="Chat">' + IC('chat', 'solo') + '</a>' +
               '<button class="small alt" data-a="edit" data-id="' + c.id + '" aria-label="Editar">' + IC('lapiz', 'solo') + '</button>'
             : '<button class="small danger" data-a="del" data-id="' + c.id + '" aria-label="Eliminar">' + IC('cerrar', 'solo') + '</button>') + '</li>'
    ).join('') : '<li class="empty">Aún no tienes clientes. Crea el primero arriba.</li>';
    fxCli = barra(fxCli, 'fxCli', 'clientes', { items: '[data-cli]', buscar: 'Buscar cliente…', clave: 'dp-fichas-clientes',
      grupos: [{ k: 'tipo', t: 'Tipo', op: [['app', 'Con la app'], ['wsp', 'Solo WhatsApp']] }, { k: 'tag', t: 'Etiqueta', todos: 'Todas', op: opTags, auto: true }, { k: 'wsp', t: 'WhatsApp', op: [['si', 'Con WhatsApp'], ['no', 'Sin WhatsApp']] }],
      orden: [['', 'Como vienen'], ['az', 'A–Z']], vacio: 'Ningún cliente coincide' });
  }
  $('clientes').onclick = async (e) => {
    const { a, id } = (e.target.closest('button, a') || e.target).dataset;
    if (a === 'del' && await Core.confirmar('¿Eliminar este contacto de WhatsApp?')) {
      clientes = clientes.filter((c) => c.id !== id);
      db.set('clientes', clientes); renderClientes();
    }
    if (a === 'edit') {
      const c = todos().find((x) => x.id === id);
      if (!c) return;
      const tel = await Core.pedir('WhatsApp de ' + c.nombre + ' (con código de país, vacío = sin WhatsApp):', c.tel);
      if (tel === null) return;
      const tag = await Core.pedir('Etiqueta (opcional):', c.tag);
      try {
        if (normTel(tel) !== c.tel) await Cuenta.rpc('set_client_phone', { p_email: c.email, p_tel: normTel(tel) });
        if (tag !== null) { tagsApp[id] = tag.trim().toLowerCase(); db.set('tagsApp', tagsApp); }
        Core.toast('Guardado');
        cargarAppClientes();
      } catch (err) { Core.toast(err.message); }
    }
  };

  /* ---------- Campañas ---------- */
  function renderCampanas() {
    $('k-ficha').innerHTML = fichas.length
      ? fichas.map((f) => '<option value="' + f.id + '">' + Core.esc(f.titulo) + '</option>').join('')
      : '<option value="">Primero guarda un diseño</option>';
    const conWsp = todos().filter((c) => c.tel);
    $('k-tag').innerHTML = '<option value="">Todos (' + todos().length + ' clientes · ' + conWsp.length + ' con WhatsApp)</option>' +
      tags().map((t) => '<option value="' + Core.esc(t) + '">Etiqueta: ' + Core.esc(t) + ' (' +
        conWsp.filter((c) => c.tag === t).length + ')</option>').join('');
    if (!$('k-fecha').value) $('k-fecha').value = localInput(Date.now() + 3600e3);

    const sorted = campanas.slice().sort((a, b) => a.fecha - b.fecha);
    $('campanas').innerHTML = sorted.length ? sorted.map((k) => {
      const dest = destinatarios(k);
      const enviados = dest.filter((c) => k.enviados.includes(c.id)).length;
      const f = fichas.find((x) => x.id === k.fichaId);
      const n = k.notifId && estadoAuto[k.notifId];
      const canales = k.canales || [];
      const publicada = n && (n.status === 'sent' || (!canales.length && n.status !== 'cancelled' && k.fecha <= Date.now()));
      const auto = k.notifId ? '<div class="muted">' + IC('etiqueta') + canales.map((c) => IC(c === 'push' ? 'campana' : 'correo', 'en')).join('') + (canales.length ? ' ' : '') +
        (!n ? 'En Ofertas' : n.status === 'failed' ? 'Falló: ' + Core.esc(n.error || '')
          : n.status === 'cancelled' ? 'Cancelada'
          : publicada ? 'Publicada en Ofertas' + (canales.length && n.status === 'sent' ? ' · ' + n.push_sent + ' notificaciones, ' + n.email_sent + ' correos' : '') +
            ' · ' + IC('ojo', 'en') + ' ' + (n.vistos || 0) + ' vistos'
          : 'Programada') + '</div>' : '';
      const est = !k.notifId ? 'wsp' : !n ? 'ofertas' : n.status === 'failed' ? 'fallo' : n.status === 'cancelled' ? 'cancelada' : publicada ? 'publicada' : 'programada';
      return '<li data-camp data-cfx-estado="' + est + '" data-cfx-fecha="' + k.fecha + '" data-cfx-nombre="' + Core.esc(k.nombre) + '" data-cfx-vip="' + (k.vip ? 'si' : 'no') + '">' + (f ? '<img class="thumb" src="' + f.thumb + '" alt="">' : '') +
        '<div class="grow"><b>' + (k.vip ? IC('estrella', 'oro') : '') + Core.esc(k.nombre) + '</b><div class="muted">' +
        new Date(k.fecha).toLocaleString('es') + ' · WhatsApp ' + enviados + '/' + dest.length + '</div>' + auto + '</div>' +
        '<button class="small ok" data-a="send" data-id="' + k.id + '">Enviar</button>' +
        '<button class="small danger" data-a="del" data-id="' + k.id + '" aria-label="Eliminar">' + IC('cerrar', 'solo') + '</button></li>';
    }).join('') : '<li class="empty">No hay campañas programadas</li>';
    fxCamp = barra(fxCamp, 'fxCamp', 'campanas', { items: '[data-camp]', buscar: 'Buscar campaña…', clave: 'dp-fichas-campanas', min: 6,
      grupos: [{ k: 'estado', t: 'Estado', op: [['programada', 'Programada'], ['publicada', 'Publicada'], ['ofertas', 'En Ofertas'], ['wsp', 'Solo WhatsApp'], ['cancelada', 'Cancelada'], ['fallo', 'Falló']] },
        { k: 'vip', t: 'Para', op: [['si', 'Solo VIP'], ['no', 'Todos']] }],
      fecha: true, orden: [['', 'Por fecha'], ['antiguo', 'Antiguas primero'], ['az', 'A–Z']], vacio: 'Ninguna campaña coincide' });
  }

  const localInput = (t) => {
    const d = new Date(t);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };
  const destinatarios = (k) => todos().filter((c) => c.tel && (!k.tag || c.tag === k.tag));

  ['k-push', 'k-mail'].forEach((id) => {
    $(id).onchange = (e) => {
      if (!e.target.checked || Cuenta.puede('campanas')) return;
      e.target.checked = false;
      if (Cuenta.conModulos() && window.CFX_MODULOS_TIENDA) CFX_MODULOS_TIENDA.probar('campanas', { rpc: (f, a) => Cuenta.rpc(f, a), alCambiar: () => setTimeout(() => location.reload(), 1200) }); else soloPro('El envío automático');
    };
  });

  $('bAddCampana').onclick = async () => {
    const fichaId = $('k-ficha').value;
    const fecha = new Date($('k-fecha').value).getTime();
    if (!fichaId) return Core.toast('Guarda un diseño primero');
    if (!fecha) return Core.toast('Elige fecha y hora');
    const canales = [$('k-push').checked && 'push', $('k-mail').checked && 'email'].filter(Boolean);
    const k = {
      id: Core.uid(), nombre: $('k-nombre').value.trim() || 'Campaña', fichaId,
      tag: $('k-tag').value, msg: $('k-msg').value, fecha, avisado: fecha <= Date.now(), enviados: [], canales, vip: $('k-vip').checked
    };
    $('bAddCampana').disabled = true;
    try {
      // Siempre se publica en "Ofertas" de los clientes con cuenta; Pro además envía push y/o correo.
      Core.toast('Publicando el diseño…');
      let aviso = '';
      try {
        k.notifId = await programarAutomatico(k);

        if (canales.length) k.avisado = true; // el servidor la envía solo; no hace falta recordatorio
      } catch (err) {
        if (canales.length) throw err;
        aviso = 'Campaña guardada, pero no se publicó en Ofertas: ' + err.message;
      }
      campanas.push(k);
      db.set('campanas', campanas);
      $('k-nombre').value = ''; $('k-push').checked = false; $('k-mail').checked = false; $('k-vip').checked = false;
      renderCampanas();
      if (aviso) Core.toast(aviso);
      else if (canales.length) Core.toast('✅ Programada: se publicará en Ofertas y se enviará sola a tus clientes');
      else {
        Core.toast('✅ Programada: aparecerá en Ofertas de tus clientes a esa hora');
        Core.askNotify();
      }
    } catch (err) {
      Core.toast(err.message);
    } finally { $('bAddCampana').disabled = false; }
  };

  // Sube la imagen de la ficha y deja la notificación programada en el servidor.
  async function programarAutomatico(k) {
    const f = fichas.find((x) => x.id === k.fichaId);
    await draw(f);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.85));
    await draw(ficha);
    const path = cuenta.id + '/' + k.id + '.jpg';
    const up = await sb.storage.from('fichas').upload(path, blob, { contentType: 'image/jpeg', upsert: true });
    if (up.error) throw new Error('No se pudo subir la imagen: ' + up.error.message);
    const image = sb.storage.from('fichas').getPublicUrl(path).data.publicUrl;
    const n = await Cuenta.rpc('schedule_notification', {
      p_title: f.titulo + (f.precio ? ' · ' + fmtPrice(f.precio) : ''),
      p_body: k.msg.replace(/\{nombre\}\s*/g, ''), p_image: image,
      p_url: ajustes.tel ? 'https://wa.me/' + ajustes.tel.replace(/[^\d]/g, '') + '?text=' + encodeURIComponent('Hola, vi su oferta: ' + f.titulo) : image,
      // El admin publica para todas las empresas; cada empresa, para sus clientes.
      p_audience: cuenta.is_admin ? (k.vip ? 'pro_users' : 'all_businesses') : 'my_subscribers', p_channels: k.canales, p_send_at: new Date(k.fecha).toISOString()
    });
    return n.id;
  }

  $('campanas').onclick = async (e) => {
    const { a, id } = (e.target.closest('button, a') || e.target).dataset;
    if (a === 'del' && await Core.confirmar('¿Eliminar campaña? También se quita de Ofertas de tus clientes.')) {
      const k = campanas.find((x) => x.id === id);
      if (k && k.notifId) Cuenta.rpc('cancel_notification', { p_id: k.notifId }).catch(() => {});
      campanas = campanas.filter((k) => k.id !== id);
      db.set('campanas', campanas); $('envio').hidden = true; renderCampanas();
    }
    if (a === 'send') abrirEnvio(id);
  };

  let envioId = null, envioBlob = null;
  async function abrirEnvio(id) {
    const k = campanas.find((x) => x.id === id);
    if (!k) return;
    envioId = id;
    const f = fichas.find((x) => x.id === k.fichaId);
    envioBlob = null;
    if (f) {
      // Dibuja la ficha de la campaña en el lienzo, toma la imagen y vuelve al borrador.
      await draw(f);
      envioBlob = await canvasBlob();
      await draw(ficha);
    }
    $('envio').hidden = false;
    $('envioTitulo').innerHTML = IC('subir') + Core.esc(k.nombre);
    renderEnvio();
    $('envio').scrollIntoView({ behavior: 'smooth' });
  }

  function renderEnvio() {
    const k = campanas.find((x) => x.id === envioId);
    if (!k) return;
    const dest = destinatarios(k);
    $('envioLista').innerHTML = dest.length ? dest.map((c) => {
      const done = k.enviados.includes(c.id);
      return '<li class="' + (done ? 'sent' : '') + '"><div class="grow"><b>' + Core.esc(c.nombre) + '</b>' +
        '<div class="muted">+' + c.tel + '</div></div>' +
        '<button class="small warn" data-a="img" data-id="' + c.id + '" aria-label="Imagen y mensaje">' + IC('camara', 'solo') + '</button>' +
        '<button class="small ok" data-a="wa" data-id="' + c.id + '" aria-label="Chat de WhatsApp">' + IC('chat', 'solo') + '</button></li>';
    }).join('') + '<li><button class="alt small" data-a="estado">Compartir en mi Estado / grupos</button></li>'
      : '<li class="empty">No hay clientes para esta campaña</li>';
  }

  $('envioLista').onclick = async (e) => {
    const { a, id } = (e.target.closest('button, a') || e.target).dataset;
    const k = campanas.find((x) => x.id === envioId);
    if (!a || !k) return;
    if (a === 'estado') { if (envioBlob) shareImage(envioBlob, k.nombre, k.msg.replace(/\{nombre\}/g, '')); return; }
    const c = todos().find((x) => x.id === id);
    if (!c) return;
    const text = k.msg.replace(/\{nombre\}/g, c.nombre.split(' ')[0]);
    let ok = true;
    if (a === 'wa') window.open('https://wa.me/' + c.tel + '?text=' + encodeURIComponent(text), '_blank');
    if (a === 'img') ok = envioBlob ? await shareImage(envioBlob, k.nombre, text) : false;
    if (ok && !k.enviados.includes(c.id)) {
      k.enviados.push(c.id);
      db.set('campanas', campanas);
    }
    renderEnvio(); renderCampanas();
  };

  /* ---------- Recordatorios ---------- */
  function revisar() {
    const now = Date.now();
    let cambio = false;
    campanas.forEach((k) => {
      if (!k.avisado && k.fecha <= now) {
        k.avisado = true; cambio = true;
        Core.notify('Hora de enviar: ' + k.nombre, {
          body: destinatarios(k).length + ' clientes esperan tu diseño',
          tag: 'camp-' + k.id,
          data: { url: location.href.split('#')[0] + '#camp=' + k.id }
        });
      }
    });
    if (cambio) db.set('campanas', campanas);
    const pend = campanas.filter((k) => k.avisado && k.enviados.length < destinatarios(k).length);
    $('pendientes').innerHTML = pend.length
      ? '<div class="banner">' + IC('reloj') + 'Tienes ' + pend.length + ' campaña(s) por enviar. <a href="#" id="verPend">Ver</a></div>' : '';
    const v = $('verPend');
    if (v) v.onclick = (e) => { e.preventDefault(); show('campanas'); abrirEnvio(pend[0].id); };
  }
  setInterval(revisar, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });

  /* ---------- Ajustes ---------- */
  function fillAjustes() {
    $('a-negocio').value = ajustes.negocio || '';
    $('a-tel').value = ajustes.tel || '';
    const ok = licensed(), a = Cuenta.account;
    $('licEstado').innerHTML = ok
      ? IC('estrella', 'oro') + 'Versión Pro' + (a.is_admin ? ' (administrador)' : a.pro_until ? ' hasta el ' + new Date(a.pro_until).toLocaleDateString('es') : ' permanente') + ' · ' + Core.esc(a.email)
      : 'Versión Free: marca de agua, ' + FREE_TEMPLATES.length + ' plantillas, ' + FREE_LIMIT.fichas + ' diseños y ' +
        FREE_LIMIT.clientes + ' clientes. Pide tu key Pro para desbloquear todo.';
    $('rowKey').classList.toggle('hidden', ok);
    $('licTag').textContent = ok ? 'PRO' : 'FREE';
    $('licTag').classList.toggle('pro', ok);
  }
  $('bGuardarAjustes').onclick = () => {
    ajustes.negocio = $('a-negocio').value.trim();
    ajustes.tel = $('a-tel').value.trim();
    db.set('ajustes', ajustes); draw(ficha); Core.toast('Guardado');
    // Tus clientes usan este WhatsApp para enviarte pedidos.
    if (ajustes.tel) Cuenta.rpc('set_my_phone', { p_tel: ajustes.tel }).catch((e) => Core.toast(e.message));
  };
  $('a-logo').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    ajustes.logo = await Core.readImage(file, 256);
    db.set('ajustes', ajustes); draw(ficha); e.target.value = '';
    subirLogo();
  };
  $('bQuitarLogo').onclick = () => {
    ajustes.logo = null; db.set('ajustes', ajustes); draw(ficha);
    Cuenta.rpc('set_mi_logo', { p_logo: null }).then((a) => Cuenta.aplicarLogo(a)).catch(() => {});
  };
  // El logo también va arriba, al lado del nombre (y lo ven tus clientes).
  async function subirLogo() {
    if (!ajustes.logo) return;
    try { Cuenta.aplicarLogo(await Cuenta.rpc('set_mi_logo', { p_logo: await Core.logoChico(ajustes.logo) })); Core.toast('✅ Logo guardado: también se ve arriba'); }
    catch (err) { Core.toast('Logo: ' + err.message); }
  }
  $('bNotif').onclick = async () => Core.toast(await Core.askNotify() ? 'Notificaciones activadas' : 'Permiso denegado');
  $('bProbar').onclick = () => Core.notify('Despega Pyme', { body: 'Así te avisaré de tus campañas 📣' });
  $('bActivar').onclick = async () => {
    try {
      await Cuenta.redeem($('l-key').value);
      Core.toast('🎉 ¡Versión Pro activada!');
      fillAjustes(); fillForm(); draw(ficha);
    } catch (err) { Core.toast(err.message); }
  };

  /* ---------- Suscriptores (Pro) ---------- */
  // El enlace lleva a la tienda: ahí ven productos y ofertas, piden, y tocan "🔔 Recibir ofertas" (sin cuenta).
  const linkSubs = cuenta.slug ? Core.linkUrl() + 't/?s=' + encodeURIComponent(cuenta.slug) : Core.linkUrl() + 'apps/suscribirse/?n=' + cuenta.id;
  async function renderSubs() {
    const pro = licensed();
    $('subsPro').classList.toggle('hidden', !pro);
    $('subsFree').classList.toggle('hidden', pro);
    if (!pro) return;
    $('subsLink').value = linkSubs;
    if (!$('subsQr').src) $('subsQr').src = qrCanvas(linkSubs).toDataURL();
    try {
      const { data, error } = await sb.from('subscribers').select('id,nombre,email,endpoint,created_at').order('created_at', { ascending: false });
      if (error) throw error;
      // Cifras del núcleo (tema.css .cfx-cifras): ícono arriba, número y texto abajo.
      const cifra = (ico, n, t) => '<div><i>' + ico + '</i><b>' + n + '</b><span>' + t + '</span></div>';
      $('subsLista').innerHTML = '<li class="cfx-cifras-li"><div class="cfx-cifras">' + cifra(IC('usuarios'), data.length, data.length === 1 ? 'suscriptor' : 'suscriptores') +
        cifra(IC('campana'), data.filter((x) => x.endpoint).length, 'con notificaciones') + cifra(IC('correo'), data.filter((x) => x.email).length, 'con correo') + '</div></li>' +
        data.slice(0, 50).map((x) => '<li data-sub data-cfx-push="' + (x.endpoint ? 'si' : 'no') + '" data-cfx-correo="' + (x.email ? 'si' : 'no') + '" data-cfx-fecha="' + Core.esc(x.created_at || '') +
          '" data-cfx-nombre="' + Core.esc(x.nombre || '') + '"><div class="grow"><b>' + Core.esc(x.nombre || 'Sin nombre') + '</b><div class="muted">' +
          (x.endpoint ? IC('campana') : '') + '<span class="correo" title="' + Core.esc(x.email || '') + '">' + Core.esc(x.email || '') + '</span></div></div>' +
          '<button class="small danger" data-id="' + x.id + '" aria-label="Eliminar">' + IC('cerrar', 'solo') + '</button></li>').join('');
      fxSubs = barra(fxSubs, 'fxSubs', 'subsLista', { items: '[data-sub]', buscar: 'Buscar suscriptor…', clave: 'dp-fichas-subs', min: 6,
        grupos: [{ k: 'push', t: 'Notificaciones', op: [['si', 'Con notificaciones'], ['no', 'Sin notificaciones']] }, { k: 'correo', t: 'Correo', op: [['si', 'Con correo'], ['no', 'Sin correo']] }],
        fecha: true, orden: true, vacio: 'Ningún suscriptor coincide' });
    } catch (e) { $('subsLista').innerHTML = '<li class="empty">Sin conexión</li>'; }
  }
  $('subsLista').onclick = async (e) => {
    const id = (e.target.closest('button, a') || e.target).dataset.id;
    if (!id || !await Core.confirmar('¿Quitar este suscriptor?')) return;
    await sb.from('subscribers').delete().eq('id', id);
    renderSubs();
  };
  $('bSubsShare').onclick = async () => {
    const text = '🔔 Recibe nuestras ofertas exclusivas de ' + (ajustes.negocio || cuenta.empresa || 'nuestro negocio') + ' aquí: ' + linkSubs;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { return; } }
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };
  $('bSubsQr').onclick = () => {
    const c = qrCanvas(linkSubs), big = document.createElement('canvas');
    big.width = big.height = 800;
    const g = big.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 800, 800); g.imageSmoothingEnabled = false;
    g.drawImage(c, 40, 40, 720, 720);
    big.toBlob((b) => Core.download('qr-suscripcion.png', b));
  };

  let estadoAuto = {};
  async function cargarAuto() {
    const ids = campanas.filter((k) => k.notifId).map((k) => k.notifId);
    if (!ids.length) return;
    const { data } = await sb.from('notifications').select('id,status,push_sent,email_sent,error').in('id', ids);
    (data || []).forEach((n) => { estadoAuto[n.id] = n; });
    try {
      const v = await Cuenta.rpc('notification_views', { p_ids: ids });
      v.forEach((x) => { if (estadoAuto[x.id]) estadoAuto[x.id].vistos = x.vistos; });
    } catch (e) { /* sin red */ }
    renderCampanas();
  }

  /* ---------- Respaldo en la nube (Pro) ---------- */
  const nubePath = cuenta.id + '/fichapro.json';
  $('bNubeSubir').onclick = async () => {
    if (!licensed()) return soloPro('El respaldo en la nube');
    const blob = new Blob([JSON.stringify({ app: 'fichas', fecha: new Date().toISOString(), datos: db.dump() })], { type: 'application/json' });
    const { error } = await sb.storage.from('respaldos').upload(nubePath, blob, { upsert: true, contentType: 'application/json' });
    Core.toast(error ? 'No se pudo guardar: ' + error.message : '☁️ Respaldo guardado en la nube');
    if (!error) $('nubeEstado').textContent = 'Último respaldo: ' + new Date().toLocaleString('es');
  };
  // Pro: respaldo automático en la nube una vez al día (si se pierde el celular, no se pierde nada).
  async function respaldoAuto() {
    if (!licensed() || Date.now() - db.get('nubeAuto', 0) < 864e5) return;
    const blob = new Blob([JSON.stringify({ app: 'fichas', fecha: new Date().toISOString(), datos: db.dump() })], { type: 'application/json' });
    const { error } = await sb.storage.from('respaldos').upload(nubePath, blob, { upsert: true, contentType: 'application/json' });
    if (!error) { db.set('nubeAuto', Date.now()); $('nubeEstado').innerHTML = IC('nube') + 'Respaldo automático diario activo · último: ' + new Date().toLocaleString('es'); }
  }
  $('bNubeBajar').onclick = async () => {
    if (!licensed()) return soloPro('El respaldo en la nube');
    if (!await Core.confirmar('Esto reemplaza los datos de este celular por los de la nube. ¿Seguir?')) return;
    const { data, error } = await sb.storage.from('respaldos').download(nubePath);
    if (error) return Core.toast('No hay respaldo en la nube todavía');
    const obj = JSON.parse(await data.text());
    db.load(obj.datos);
    location.reload();
  };
  $('bBackup').onclick = () => Core.backup('fichas:' + cuenta.id, 'fichapro');
  $('restore').onchange = (e) => {
    if (e.target.files[0]) Core.restore('fichas:' + cuenta.id, e.target.files[0], () => location.reload());
  };

  /* ---------- Inicio ---------- */
  // Campañas creadas con la versión antigua (o sin conexión): se publican en Ofertas.
  async function publicarPendientes() {
    const pend = campanas.filter((k) => !k.notifId && k.fecha > Date.now() - 30 * 864e5 && fichas.some((f) => f.id === k.fichaId));
    let n = 0;
    for (const k of pend) {
      try { k.notifId = await programarAutomatico(Object.assign({}, k, { canales: [] })); n++; }
      catch (e) { Core.toast('Campañas sin publicar: ' + e.message); break; } // se reintenta al volver a abrir
    }
    if (n) { db.set('campanas', campanas); renderCampanas(); Core.toast('🏷️ ' + n + ' campaña(s) publicadas en Ofertas de tus clientes'); }
  }

  if (cuenta.is_admin) {
    $('c-form').classList.add('hidden'); $('c-admin').classList.remove('hidden');
    $('rowVip').querySelector('label').lastChild.textContent = 'Solo para empresas Pro'; // el ⭐ ya está escrito como ícono en el HTML
    $('vipTxt').textContent = 'solo para empresas Pro';
    $('pubDonde').textContent = 'Novedades CodeFix de todas tus empresas';
    $('k-pubTxt').innerHTML = IC('etiqueta') + 'Como administrador, tus campañas llegan a <b>todas tus empresas</b> (en la app y como notificación).';
  }
  if (ajustes.tel && !cuenta.telefono) Cuenta.rpc('set_my_phone', { p_tel: ajustes.tel }).catch(() => {});
  // Logo: si está en este celular y no en el servidor, se sube; si solo está en el servidor, se usa en las fichas.
  if (ajustes.logo && !cuenta.logo) subirLogo();
  else if (!ajustes.logo && cuenta.logo) { ajustes.logo = cuenta.logo; db.set('ajustes', ajustes); }
  fillForm(); fillAjustes(); draw(ficha); revisar(); cargarAppClientes();
  recuperarFichas().then(publicarFichasPendientes).then(publicarPendientes).then(respaldoAuto).catch(() => {});
  const m = location.hash.match(/camp=([\w]+)/);
  if (m) { show('campanas'); abrirEnvio(m[1]); }
  else if (location.hash === '#clientes') show('clientes');
})();
