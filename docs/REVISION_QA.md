# 🚀 Despega Pyme · Revisión QA paso a paso

Repo `CodeFixService/Aplicaciones` · app 7.26 · bd 6.06 · núcleo 3.74
Regla: **un paso a la vez**. Cada paso = revisar → lista de fallas → corregir → probar en 3 tamaños (celular 390 px, tablet 820 px, PC 1440 px) → tu visto bueno → siguiente.

## Lo que encontré al revisar
- 13 pantallas propias + 30 archivos del **núcleo** (`shared/*`, vienen de `SaaS/nucleo`). Si arreglo un archivo del núcleo solo aquí, la próxima copia del núcleo lo borra.
- **~1.100 emojis** escritos en el código (132 distintos). `shared/iconos.js` los cambia a íconos SVG **después** de dibujar la página: el emoji se ve un instante y cada cambio de pantalla vuelve a recorrer todo. 11 no tienen ícono: ★ ✓ ✕ 💲 💼 🔮 🧪 🐱 🐶 🦁 🦊.
- 🌐 Mi dominio: necesita `cname` + `cf_token` de Cloudflare; si no están, ya sale como 🔜 deshabilitado (G163). Hay 25 referencias en `index.html` + `worker.js`.
- `shared/ayuda.js` pesa 286 KB y se carga en todas las pantallas.

## Lista (orden propuesto)
| # | Paso | Qué se revisa |
|---|---|---|
| 0 | Base visual | `tema.css` / `core.css`: márgenes, centrado, anchos máximos, tamaños de botón, colores claro/oscuro y "Colores a tu gusto" en los 3 tamaños |
| 1 | Íconos | Pasar los emojis de botones/títulos a SVG en el código (no al vuelo), completar los 11 que faltan, mismo grosor de línea y tamaño |
| 2 | Entrar / Inicio | `/`: registro, entrada, tarjetas de Inicio, barra de abajo, botón + |
| 3 | Más (menú) | Mi tienda, Links, Equipo, Despacho, Boleta, Redes, Módulos, Plan, Ajustes: orden, textos y cuáles sobran |
| 4 | Caja | `apps/caja`: venta, productos, planilla, tap, giftcard, sucursales |
| 5 | Pedidos | `apps/pedidos`: lista, estados, estadísticas, cupones, claves, courier |
| 6 | Vitrina pública + carrito + **pantalla de pago** | `t/`, `apps/catalogo`, `r/`: ficha, carrito, ⚡ Pagar, MP/Flow/transferencia, factura |
| 7 | Mensajes / Contactos / Fichas | `apps/mensajes`, `apps/contactos`, `apps/fichas` |
| 8 | Crear tienda / Suscribirse / Legal | `n/`, `apps/suscribirse`, `apps/legal` |
| 9 | Búsqueda | Buscador más potente: productos, pedidos, clientes y opciones del menú en un solo lugar, con resultados agrupados |
| 10 | Módulos | Cada 🧩 se revisa: ¿funciona, se entiende, vale la pena? Se dejan listos pero apagados hasta configurarlos |
| 11 | Rendimiento | Cargar `ayuda.js` y lo pesado solo cuando se usa; caché del `sw.js` |
| 12 | Cierre | Versión, `version.json`, APP.md, pruebas |

## Decisiones pendientes
(se completan con tus respuestas)
- ✅ Núcleo: los errores de `shared/*` del núcleo se corrigen en **SaaS/nucleo** (llegan a las 6 apps).
- ✅ Íconos: **SVG directo en el código**; `iconos.js` queda solo de respaldo.
- ✅ 🌐 Mi dominio: **se oculta** en la app; el código queda listo para activarlo desde el CM.
- ✅ Pruebas visuales con una **cuenta de negocio de prueba**.
- ✅ Publicación: **directo a `main`** (la app sigue en prueba).
- ✅ Colores: se dejan; solo se asegura contraste/legibilidad (el usuario los cambia desde la app).
- ✅ "Agregar sí o sí": lo propone Claude en el paso 3.
- ✅ Búsqueda: **los dos** — A) buscador general del dueño (pedidos, clientes, mensajes, productos y opciones del menú) y B) buscador de la vitrina (tolerante a errores, por categoría y descripción, sugerencias, "no encontramos, mira estos").

## Paso 0 · Correcciones aprobadas (una por sesión, en orden)
Diagnóstico del 2026-12-03 (39 pantallas × público/negocio/cliente/admin × 360/820/1440 × claro/oscuro).
Marca `[x]` al terminar cada una. La sesión que termina crea sola la siguiente (ver "Cómo trabajar" abajo).

- [x] **0.1 Botón ↑ (volver arriba)** tapa contenido en celular: flecha de "Cambios…", "Compartir tienda", "Vaciar" (Caja), tarjeta Calificación, "Guardar/Compartir" (Diseños). → Que aparezca solo tras bajar bastante y que no tape botones (margen inferior/derecho reservado o se oculta sobre zonas con botones). Núcleo (`cfx-subir`).
  ✅ Hecho (G179, núcleo 3.71, Despega 7.19): ↑ aparece recién tras bajar más de una pantalla y se esconde si quedaría sobre algo tocable (botón, link, campo, tarjeta). Probado 360/820/1440 claro/oscuro + g146.js OK.
- [x] **0.2 Pestañas cortadas** sin señal de que hay más ("Esperan…" en Pedidos, "Vender m…" en Más, "Poler…" en Caja, 4ª pestaña en Diseños) a 360 px. → Degradado en el borde que desliza + pestaña activa siempre visible (scrollIntoView). Núcleo.
  ✅ Hecho (G180, núcleo 3.72, Despega 7.20): difuminado del borde más notorio (44 px) y la pestaña/filtro que tocas se corre hasta quedar entera (Pedidos, Más, Caja, Diseños). Probado 360/820/1440 claro/oscuro; 820/1440 sin cambios.
- [x] **0.3 Tarjetas de Inicio disparejas**: "Comprobantes por revisar" en 2 líneas, números a distinta altura; en PC "Calificación" queda sola en otra fila. → Grilla pareja (2 col celular, 3 tablet/PC), número siempre abajo. Despega (`index.html`).
  ✅ Hecho (Despega 7.21): `#hoyStats` en index.html = grilla 2 col (celular) / 3 col (≥600 px), texto a 2 líneas fijas y número abajo; las 6 tarjetas mismo alto. Probado 360/820/1440 claro/oscuro.
- [x] **0.4 Botones de una misma fila con alto distinto** ("Detalle de compra", "Chat del pedido" en 2 líneas) en la tarjeta de pedido, todos los tamaños. → Mismo alto por fila, textos cortos. `apps/pedidos`.
  ✅ Hecho (Despega 7.22): botones de la tarjeta de pedido en una sola línea (`white-space: nowrap`), "🧾 Detalle" y "💬 Chat" (texto largo en `title`); todos 38 px. Probado 360/820/1440 claro/oscuro; g25_ui.js ajustado y OK en Pedidos.
- [x] **0.5 Casilla "Tengo retiro en tienda"** lejos de su texto (casilla izq., texto a la der.). → Casilla pegada al texto. Despacho (núcleo `despacho.js` o estilo de label con checkbox en `tema.css`).
  ✅ Hecho (G181, núcleo 3.73, Despega 7.23): en `despacho.js` la casilla lleva `flex:none` (antes `.row > *` la estiraba a media fila) y queda pegada al texto. Solo Despega usa despacho.js. Probado 360/820/1440 claro/oscuro.
- [x] **0.6 Doble ícono en listas de Mi plan** ("✓ ☆ El descuento…", "✓ 🛒 Recordatorio…"). → Un solo ícono por línea. Núcleo (`premium.js`/hoja de pago) o textos de `planes`.
  ✅ Hecho (Despega 7.24): en `index.html` la lista `#proFeat` (Mi plan) quita los emojis del texto (también de los beneficios que vienen de `planes`) y queda solo el ✓. Sin cambios en el núcleo. Probado 360/820/1440 claro/oscuro, negocio y cliente.
- [x] **0.7 Emoji en `<option>`** ("🛒 Vendedor" en Mi equipo → Rol; los option no admiten SVG). → Quitar emojis de todas las opciones de `<select>` de Despega.
  ✅ Hecho (G182, núcleo 3.74, Despega 7.25): sin emojis en las opciones de `<select>`: Rol (Mi equipo), tipo/cobro del producto y rubro (Caja), rubro (Mi tienda), medio de pago (extras.js), "Elige…" de opciones (vitrina/catálogo); núcleo `despacho.js` (Otra comuna, Tarifa Chilexpress) y `recurrente.js` (Escribir…, Retiro/Despacho). Datos del usuario no se tocan. Probado 360/820/1440 claro/oscuro; g162 y g102b OK.
- [x] **0.8 Mano ✋ suelta** bajo "Hola, Tienda…" en celular (Inicio). → Junto al nombre (no en línea aparte) o quitarla.
  ✅ Hecho (Despega 7.26): en `index.html` el saludo `#hola` ya no lleva 👋 (se veía como ✋ suelta en otra línea). Solo Despega; sin núcleo. Probado 360/820/1440 claro/oscuro.
- [x] **0.9 Ícono entre comillas** en aviso `Sus pedidos quedan "💵 Pagas al retirar"` (Inicio y Pedidos). → Texto limpio sin ícono.
  ✅ Hecho (G183, núcleo 3.75, Despega 7.27): en `pagos.js` (`sinMedios`) el texto por defecto ahora es "Sus pedidos quedan para pagar al retirar." (sin emoji ni comillas). Solo Despega usa ese texto por defecto. Probado 360/820/1440 claro/oscuro en Inicio y Pedidos.
- [x] **0.10 Caja**: cuadro "Otro / sin registrar" con estilo distinto; tarjetas de producto de alto disparejo. → Mismo estilo, alto parejo, nombre a 2 líneas con "…". `apps/caja`.
  ✅ Hecho (Despega 7.28): en `apps/caja` el botón "Otro" usa la misma tarjeta blanca que los productos (solo el título en color marca), todas las tarjetas de una fila igual de altas (`grid-auto-rows: 1fr`), nombre a 2 líneas con "…" (nombre completo en `title`) y precio siempre abajo. Solo Despega; sin núcleo. Probado 360/820/1440 claro/oscuro.
- [x] **0.11 Vitrina**: espacio ícono–texto y tamaño de letra disparejos ("Ñuñoa" vs "Tienda desde…"). → Mismo gap y tamaño. Núcleo `vitrina.js`.
  ✅ Hecho (G184, núcleo 3.76, Despega 7.29): en `vitrina.js` (`.pf-info`) cada línea 📍 🕒 ✉️ 📅 usa el mismo espacio ícono–texto (8 px, sin margen extra del ícono) y la misma letra (14 px; "Tienda desde" solo en gris). Afecta la tarjeta de vitrina de las apps que la usan, solo estilo. Probado 360/820/1440 claro/oscuro en t/ y apps/catalogo.
- [x] **0.12 Tablet (820 px)**: letra muy chica y mucho espacio vacío en Vitrina e Inicio. → Ajustar tamaños/anchos para tablet. Núcleo `tema.css`/`core.css`.
  ✅ Hecho (núcleo 3.77, Despega 7.30): en `tienda.js` (solo Despega) la grilla de la vitrina desde 600 px muestra grande = 2, mediana = 3, chica = 4 por fila (antes 2 tarjetas de 358 px casi vacías); botones de vista con nombre "Vista grande/mediana/chica". Inicio ya estaba parejo (0.3) y la letra mide lo mismo en 360/820/1440: sin cambios. Celular igual. Probado 360/820/1440 claro/oscuro en t/ y apps/catalogo.
- [x] **0.13 Error 400** en consola en cada carga. → Encontrar la consulta que falla y corregirla.
  ✅ Hecho (Despega 7.31): el 400 venía de Caja, que al abrir sin datos pedía `respaldos/<id>/caja.json` aunque no existiera. Ahora primero mira con `list` (responde 200) y solo descarga si está. Recuperar Caja desde la nube sigue OK. Solo Despega; sin núcleo. 0 errores ≥400 en las 30 pantallas (público/negocio/cliente/admin); probado 360/820/1440 claro/oscuro.

## Paso 1 · Íconos (aprobado 2026-12-03: plan 1.1–1.7, dejar emoji en ayuda.js / WhatsApp-correo / avatares, ✕ ✓ ★ pasan a SVG)
Diagnóstico: 2.368 emojis (203 distintos): 948 en pantallas de Despega, 1.420 en el núcleo. `iconos.js` los cambia después de dibujar.
Cómo se escribe un ícono en el código (desde 1.1): HTML `<span class="ic-e"><svg><use href="#ic-carro"/></svg></span>Texto` ·
JS `CodeFixIconos.ic('carro')` (clases extra: `solo`, `en`, `verde`, `rojo`, `ambar`, `oro`, `azul`, `gris`). Nombres: `CodeFixIconos.iconos`.
Equivalencias: ✕ → `cerrar` · ✓ → `check` · ★ → `estrellaLlena` (con `oro`) · ✅ → `ok` · ❌ → `no` · el resto, el nombre que `deEmoji('…')` devuelve.
No se tocan: textos de `ayuda.js`, mensajes de WhatsApp/correo, `<option>`, avatares (🐱 🐶 🦁 🦊), © y datos del usuario.
Ojo: `shared/core.js` (solo Despega) tiene otro juego `CFX.ico()` / `data-ico` con dibujos distintos (barra de abajo, atajos); se unifica en 1.2.

- [x] **1.1 Catálogo e íconos que faltan** (núcleo).
  ✅ Hecho (núcleo 3.78, Despega 7.32): `iconos.js` pone el catálogo como `<symbol id="ic-…">` dentro de `<html>` (fuera del `<body>`, no se borra) apenas carga, y suma `CodeFixIconos.ic()`. 18 íconos nuevos: cerrar, check, estrellaLlena, menos, pesos (💲), matraz (🧪), bola (🔮), letras (🔤), chincheta (📌), marcador (🔖), anzuelo (🎣), ventana (🪟), pelicula (🎞), izquierda (⬅ ◀), volver (↩), siguiente (⏭), info (ℹ), semaforo (🚦); y 🆕 🚨 👩 👨 🙋 🚐 🌈 🦶 🧴 😟 😠 ⛓ van a íconos que ya existían. `tema.css` trae el tamaño/línea de `.ic-e` desde el inicio. Todos 24×24, línea 2, 1,12 em. Probado 360/820/1440 claro/oscuro (galería de 150 íconos + celular.js de Despega).
- [x] **1.2 Inicio y Más** (`index.html`): emojis de botones/títulos/pestañas → `ic()`; unificar `CFX.ico()` de core.js con el catálogo.
  ✅ Hecho (núcleo 3.79, Despega 7.33): `index.html` carga `iconos.js` en el `<head>` y define `IC(n, c)`; 56 emojis del HTML (títulos, botones, resúmenes, etiquetas, ✕ y ✓) y ~70 del JS que arma pantalla (tarjetas de Inicio, Para vender más, links/MP/boleta, redes, dominio, webhooks, plan, avisos) pasan a íconos escritos; el ✓ de la lista del plan es un check dibujado (CSS mask). `Core.ico()` (barra de abajo, campana, `data-ico` de Caja/Pedidos/Diseños) usa el catálogo (`paquete`→caja, `caja`→billete, `descargar`→bajar, `nueva`→chispa, `contactos`→usuarios); núcleo suma `bolsa` y `ticket`. Quedan como emoji (a propósito): avisos `toast`, recorrido, Preguntas frecuentes, guía "como", textos que se copian/WhatsApp, comprobante del registro y comentarios. Único cambio visible: Chat del cliente con la burbuja del catálogo. celular.js 360/820/1440 claro/oscuro: sin hallazgos nuevos ni errores (los 3 de Más a 360 claro ya estaban antes; van al paso 3).
- [x] **1.3 Pedidos** (`apps/pedidos`).
  ✅ Hecho (Despega 7.34): `apps/pedidos` carga `iconos.js` en el `<head>` y define `IC(n, c)`; filtros, títulos de Cupones/Estadísticas, ✕ de cupones, ★ de calificar (`estrellaLlena`), botones de cada pedido (Detalle, Foto del pago, Aprobar, estados, boleta/factura, devolver, seguimiento, etiqueta, claves, chat, Enviar enlace, Avisar), avisos de la tarjeta (abono, despacho, devolución, factura), lista de claves, grupos de clientes y campaña pasan a íconos escritos (~75). Los estados que llegan con emoji (`ESTADOS` y núcleo `CFX_COBRO.estado`) se dibujan con `icTx()` (deEmoji → `ic()`) hasta 1.7. Quedan como emoji: toasts, mensajes de WhatsApp, motivos de rechazo (le llegan al cliente), comprobante y el texto de `CFX_COBRO.sinMedios` (lo escapa el núcleo → 1.7). Único cambio visible: la píldora de estado deja un espacio entre ícono y texto. celular.js 360/820/1440 claro/oscuro (free/negocio Pro con 7 pedidos/cliente): sin hallazgos ni errores. Visto de paso (no se tocó): el ✓ verde de "Aprobar pago" no se ve sobre el botón verde; "Avisar: preparando" se corta a 360 px (paso 5).
- [x] **1.4 Caja y Diseños** (`apps/caja`, `apps/fichas`).
  ✅ Hecho (Despega 7.35): `apps/caja` y `apps/fichas` cargan `iconos.js` en el `<head>` y definen `IC(n, c)`; ~120 emojis pasan a íconos escritos: títulos, botones, medios de pago, Venta online, voz, inventario, lista de productos, reporte (medios, 🧾 y ✕ de cada venta), finanzas, gastos; en Diseños editor, clientes, suscriptores (cifras), campañas, envío, ajustes y respaldo. ✕ → `cerrar`, ⭐ → `estrella` oro. Los clics de listas usan `closest()` (antes, tocar justo el dibujo del ✕/🧾/📷/💬/✏️ no hacía nada). Botón chico de solo ícono con relleno 10 px para que quede de 38 px como "Editar"/"SII" (si no, ayuda.js lo dejaba de 42). Botones con texto van sin "+" delante (el núcleo `sinMas` lo quita igual; no reconoce el `<use>`). Quedan como emoji: toasts, `confirmar`/`pedir`, dibujo del diseño (canvas), notificación de prueba, texto que se comparte, mensaje de la campaña y lo que arma el núcleo (planilla, tipo de venta, Limpiar reporte → 1.7). celular.js 360/820/1440 claro/oscuro (free y Pro, con ventas, gastos y cliente): sin hallazgos ni errores nuevos; antes/después iguales salvo el ✕ dibujado. Visto de paso (no se tocó): "Producto estrella" se parte letra a letra en Finanzas a 360 px (paso 4).
- [x] **1.5 Vitrina** (`t/`, `r/`, `apps/catalogo`).
  ✅ Hecho (Despega 7.36): `t/`, `r/` y `apps/catalogo` cargan `iconos.js` en el `<head>` y definen `IC(n, c)` (y `icTx()` para estados con emoji de `E`/`ESTADOS`/núcleo `CFX_COBRO.estado`); ~110 emojis pasan a íconos escritos: pestañas, títulos, carrito (barra "Ver pedido", entrega, cómo pagas, Enviar pedido), tarjetas de producto (Agregar, Preguntar, favorito, Nuevo, Premium, Avísame, candado VIP), filtros Favoritos/Nuevos, ofertas (tipo, VIP), cupón/gift card, sellos ⭐, Mis pedidos (estado, avisos, Copiar monto, Pagar MP/Webpay, Subir comprobante, Detalle, Repetir, Chat), página "Tu pedido" (estado, pagar, acceso, datos, envío, correo, chat, boleta, rechazo). ★ de calificar → `estrellaLlena`. Clics de filtros, calificar, Detalle y Repetir usan `closest()`. Quedan como emoji: toasts, mensajes de WhatsApp, detalle del pedido en `<pre>` y comprobante. celular.js 360/820/1440 claro/oscuro (público con 3 pedidos por token, negocio y cliente; copia local limitada a estas páginas): sin hallazgos nuevos ni errores; antes/después iguales salvo horas y la ★ de calificar dibujada. Los 3 hallazgos de Más a 360 ya estaban (paso 3).
- [x] **1.6 Mensajes, Contactos, `n/` y el resto** (suscribirse, admin, legal).
  ✅ Hecho (Despega 7.38): `apps/mensajes`, `apps/contactos`, `n/`, `apps/suscribirse`, `apps/admin` y `apps/legal` cargan `iconos.js` en el `<head>` (antes iba al final) y donde hay JS definen `IC(n, c)`; 42 emojis (más los 14 rubros de `n/`) pasan a íconos escritos con el mismo nombre/color que ponía iconos.js (títulos, botones, Borrar chat, 🚩 reportar, aviso de cupo, Editar respuestas rápidas, lista de contactos, beneficios y rubros de `n/` vía `deEmoji`, ✅ de suscribirse, ⚙️ de legal). El clic de 🚩 usa `closest()`. Quedan como emoji: toasts, textos de los mensajes y respuestas rápidas sugeridas (se envían tal cual) y comentarios. celular.js 360/820/1440 claro/oscuro (copia local limitada a estas páginas, con chat, contacto aceptado y 2 solicitudes): informe antes = después (solo los 3 de Más ya conocidos y la respuesta rápida con "…", a propósito); capturas iguales salvo hora, código al azar y versión. Visto de paso (no se tocó): el nombre largo en la cabecera del chat se parte letra a letra a 360 px (paso 7); "✓ Enviado / ✓✓ Visto" del chat siguen como texto.
- [ ] **1.7 Archivos del núcleo** (`shared/*` desde `SaaS/nucleo`: modulos, pagos, extras, estudio, vitrina, recurrente, ui, cuenta…; afecta a las 6 apps).

### Cómo trabajar (cada sesión)
1. Repos: `CodeFixService/Aplicaciones` (Despega) y `CodeFixService/SaaS` (núcleo en `SaaS/nucleo`; las 6 apps lo copian). Clonar ambos en `/home/user/aplicaciones` y `/home/user/saas`; `ln -sfn /home/user/aplicaciones /home/user/Aplicaciones`. Leer `APP.md` de Despega y el CLAUDE.md/MEMORIA.md de SaaS. Archivos del núcleo: corregir en `SaaS/nucleo` y copiar a `Aplicaciones/shared` igual que hace `nucleo/sincronizar.py` (o con ese script).
2. Pruebas locales sin tocar la base real: Postgres 16 (`/usr/lib/postgresql/16/bin`): `useradd -r postgres; mkdir -p /var/tmp/pgb /var/tmp/pgdata; chown postgres /var/tmp/pgb /var/tmp/pgdata; su postgres -s /bin/bash -c "/usr/lib/postgresql/16/bin/initdb -D /var/tmp/pgdata -A trust -U postgres && /usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/pgdata -o '-k /var/tmp/pgb -p 54329 -c listen_addresses=' -l /var/tmp/pgdata/log start"`. `cd /home/user && npm i pg`. Luego `cd /home/user/saas/pruebas && ANCHOS=360,820,1440 node celular.js Aplicaciones` (capturas en `capturas/celular/Aplicaciones/`). Para PC el tope de 3 equipos tapa todo: en una copia local de celular.js, antes de `A.cuentas(t)`, ejecutar `update public.cfx_config set valor = jsonb_build_object('tope',20,'extra',2) where clave='equipos'` (no subir esa copia).
3. Hacer SOLO la corrección que toca. Mirar las capturas antes y después en 360/820/1440 (claro y oscuro). No romper nada más.
4. Subir versión según la costumbre del repo (core.js APP_VERSION + `version.json`; núcleo: `nucleo.json`). Commit en español y push **directo a `main`** en los repos que cambiaron.
5. Marcar `[x]` aquí, con una línea de qué se hizo. Push.
6. Crear la sesión siguiente (herramienta create_session) con el mismo prompt de continuación. Si no quedan correcciones del paso 0, el prompt de la siguiente es: "Paso 1 · Íconos" del plan (diagnosticar → mostrar al usuario → esperar su OK antes de corregir).
7. Si algo no calza o es riesgoso, NO seguir: avisar al usuario en el chat y no crear la siguiente sesión.
