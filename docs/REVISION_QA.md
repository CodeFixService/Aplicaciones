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
- [x] **1.7 Archivos del núcleo** (`shared/*` desde `SaaS/nucleo`: modulos, pagos, extras, estudio, vitrina, recurrente, ui, cuenta…; afecta a las 6 apps).
  ✅ Hecho (núcleo 3.81, Despega 7.39): cada archivo del núcleo define `IC(emoji, nombre, clases)` (= `CodeFixIconos.ic` o el emoji si iconos.js aún no cargó) y cientos de emojis pasan a íconos escritos con el nombre/color del mapa M (modulos, pagos, extras, cuenta, core, estudio, est-links, vitrina, recurrente, ui, respaldo, qr, tienda, despacho, equipos, ingreso, tap, boleta, limpiar, auto, verificar, premium); ✕ → `cerrar`, ✓ → `check`. Nuevo `CodeFixIconos.txt(s)`: textos que llegan como dato con emoji (producto/estado de pagos, regla, chips, objetivos de Estudio) se escapan y se dibujan con íconos. La demo de módulos se arma al abrirla (`DEMO()`), ya con iconos.js cargado. Quedan como emoji (dato o se envía tal cual): toasts y `avisar`, WhatsApp/correo, comprobante, tabla de estados `CFX_COBRO.estado`/E, RUBROS de core, ESTADOS de ingreso, ICONOS de cuenta, comentarios CSS y ayuda.js. Pedido extra: el ingreso y la cabecera de las 6 apps muestran el ícono nuevo de la app (`icons/icon-192.png`) cuando el negocio no subió logo (con logo, su logo); la franja "¿Conoces las otras apps?" de ayuda.js muestra el ícono real de cada app (letra si no carga). Barbería 3.90, BiciTaller 3.81, Estaciona 2.69, Billetera 1.21.153, CM 6.06 (solo se tocaron esos archivos, sin sincronizar todo el núcleo). celular.js 360/820/1440 claro/oscuro (copia local limitada a las páginas afectadas): informe antes = después (solo los 3 de Más ya conocidos), sin errores; capturas iguales salvo el ícono de cabecera/login, versión, puerto y el botón ↑.

## Paso 1.8 · Buscar y filtrar en todas las apps (APROBADO 2026-12-04 · HECHO 2026-12-04)
Diagnóstico: `filtro.js` (G157) se carga en las 6 apps pero solo lo usa el CM (Mensajes: fallas y conversaciones). El resto tiene buscadores sueltos (un `<input>` que busca solo nombre/teléfono) y botones de filtro propios con estilos distintos.
Error de ejemplo (CM → Fallas): el grupo Estado no trae `op`, así que solo ofrece los estados de lo cargado; y por defecto se cargan solo las abiertas (`cfx_fallas_lista` `p_estado 'abiertos'` = nuevo + revisando + listo): "Revisada" y "No es falla" nunca aparecen y "Revisando" se mezcla con lo que espera tu revisión.
Reglas para todas: barra arriba de la lista · cada grupo con TODAS sus categorías y nombre legible (fijas, + "auto" si llega algo nuevo) · fecha y orden cuando sirven · contador "N de M" · recuerda lo elegido (`clave`) · vacío claro · la barra sale solo si la lista tiene 6 o más elementos (o hay filtros activos). Las colas de trabajo que ya existen ("Por revisar / Activos / Esperando pago / Historial") **se quedan** como pestañas: son la bandeja del día; la barra filtra dentro y, si eliges un estado que no está en esa bandeja, trae los datos que faltan.
No llevan barra (cortas o visuales): Inicio y sus tarjetas, menús Más, Agenda/calendario (Barbería, BiciTaller), "Más vendidos", "Por medio de pago", resumen de la semana, lista negra, Equipo (≤ 3), vitrina pública y catálogo (su buscador es el Paso 9-B), keys y campañas de anuncios del CM.

- [x] **1.8.1 Núcleo `filtro.js`** (núcleo 3.82; sin romper G157): a) `op` fijas + `auto: true` (suma lo que traigan los elementos y no esté en la lista); un grupo con `op` fijas se muestra aunque lo cargado tenga una sola categoría. b) opción que agrupa varias: `['porrevisar', 'Por revisar', ['nuevo', 'listo']]` (sirve en pantalla y datos). c) `alElegir(k, v, estado)` → la app puede traer más datos (promesa) y la barra muestra "Cargando…" y vuelve a filtrar. d) `inicial` (lo elegido por defecto si no hay nada recordado). e) `fecha: 'futuro'` → Hoy · Mañana · 7 días · Este mes hacia adelante (horas, reservas, cuotas). f) `ordenes` extra: `[['monto', 'Mayor monto']]` (orden por `data-cfx-monto`; en datos `acc.monto`). g) `min: 6` (oculta la barra si hay menos y nada elegido). h) `refrescar()` no vuelve a dibujar el campo de texto (hoy, si la lista se recarga cada 20 s mientras escribes, pierde el foco). Se copia con `sincronizar.py` (solo `filtro.js`) a las 6 apps; `pruebas/g157.js` debe seguir OK.
  ✔ filtro.js con op fijas + auto, opciones que agrupan, alElegir con "Cargando…", inicial, fecha futuro, ordenes extra (y asc), min 6 y refrescar sin perder el foco; copiado a las 6 apps (núcleo 3.82); g157.js OK.

**CM (SaaS 6.07)**
- [x] **1.8.2 Mensajes → 🐞 Fallas** (`admin/mensajes.js`, pantalla): Estado = Todas · **Por revisar** (Nuevo + Lista para revisar, por defecto) · Nuevo · Revisando · Lista para revisar · Revisada · No es falla (op fijas de `EST`). Elegir Revisada / No es falla / Todas → `alElegir` carga `p_estado 'todos'` (sin tocar el SQL). Sale el botón "Ver también las respondidas" (lo reemplaza el filtro). App = las 6 apps de `M().APPS` (fijas, no solo las que trajeron fallas). Fecha + orden.
  ✔ Fallas: Estado con los 6 + Por revisar (Nuevo + Lista para revisar) por defecto; Revisada/No es falla/Todas cargan el resto; App con las 6; sin el botón "Ver también las respondidas".
- [x] **1.8.3 Mensajes → 💬 Conversaciones** (mismo archivo): App fija (las 6) + Sin leer / Leídas; fecha y orden (igual que hoy, ya funciona).
  ✔ Conversaciones: App fija (las 6) + Sin leer/Leídas, fecha y orden.
- [x] **1.8.4 Paneles de cada app** (`admin/panel-despega.js`, `panel-barberia.js`, `panel-bicitaller.js`, `panel-estaciona.js`, `panel-billetera.js`; pantalla): el buscador + botones propios de negocios/talleres/barberías/lugares/usuarios pasan a la barra: Plan (Premium/Pro · Gratis · En prueba · Por vencer) · Actividad (Activos · Inactivos · Suspendidos · Sin equipo/solos) · Verificación (Estaciona) · Taller/Barbería del cliente (listas de clientes) · Comuna (lugares de Estaciona) · fecha de registro · orden. Denuncias de Estaciona: Estado = Abierta · Resuelta · Descartada.
  ✔ Los 5 paneles pasan a la barra (Plan, Actividad, Cuenta, Origen, Cobro, Comuna, Barbería/Taller/Negocio del cliente, Denuncias Abierta/Resuelta/Descartada), fecha y orden.
- [x] **1.8.5 Control → Negocios/Clientes** (`admin/control.js`, datos: busca en el servidor con `p_q`): la barra reemplaza el campo + "Negocios/Clientes" (Rol como grupo; elegirlo vuelve a pedir `cfx_negocios`), + Plan y orden A–Z/recientes sobre lo que llega.
  ✔ Control → Negocios/Clientes: texto y Tipo al servidor (p_q, p_rol); Plan, Cuenta, fecha y orden sobre lo que llega.

**Despega (7.40)**
- [x] **1.8.6 Pedidos → lista** (`apps/pedidos`, pantalla): reemplaza "Buscar por nombre o WhatsApp" (busca también producto, n° de pedido, cupón, dirección, seguimiento). Estado = los 10 de `ESTADOS` (si no está en la bandeja actual, `alElegir` pasa a Historial/`p_estado` de ese estado) · Entrega (Retiro · Despacho · Servicio · Digital) · Cómo pagó (todos los medios: transferencia, Mercado Pago, Webpay, paga al retirar, abono) · Cliente (Premium · Sin cuenta) · fecha · orden (+ Mayor monto).
  ✔ Pedidos: los 10 estados (fuera de la bandeja se abre la que lo tiene; tocar una bandeja suelta el estado ajeno), Entrega, Cómo paga, Cliente, fecha, orden + Mayor monto; busca n°, cupón, dirección, seguimiento y folio. Webpay no existe como medio en pedidos: no se ofrece.
- [x] **1.8.7 Pedidos → Cupones** (pantalla, min 6): Estado (Vigente · Vencido · Sin fecha) · orden A–Z / % mayor.
  ✔ Cupones: Vigente · Vencido · Sin vencimiento; orden Recientes, A–Z, Mayor descuento, Más usados.
- [x] **1.8.8 Caja → Vender** (`apps/caja`): el buscador + botones de categoría de la grilla pasan a la barra (Categoría con TODAS las categorías, sin fecha ni orden) para que se vea igual que en las otras pantallas.
  ✔ Vender: buscador + Categoría (todas) en la barra; los botones viejos de categoría se fueron; "Otro" sigue tomando el texto buscado.
- [x] **1.8.9 Caja → Productos** (`#pq`, pantalla): Categoría (todas) · En catálogo (Publicado · No publicado) · Tipo (Físico · Digital · Servicio) · Stock (Agotado · Bajo · Con stock · Sin control) · Foto (Con · Sin) · orden A–Z / precio.
  ✔ Productos: Categoría, En catálogo, Tipo (Producto · Servicio · Digital), Stock (Agotado · Bajo · Con stock · Sin control), Foto; orden por categoría, A–Z, precio mayor/menor.
- [x] **1.8.10 Caja → Inventario** (pantalla, min 6): Stock (Agotado · Bajo · OK).
  ✔ Inventario: Stock (Agotado · Bajo · Con stock), min 6; los totales de arriba no cambian al filtrar.
- [x] **1.8.11 Caja → Reporte → Detalle** (pantalla): Medio (Efectivo · Tarjeta · Transferencia · Gift card, de `MEDIOS`) · Boleta (Con folio SII · Sin) · buscar producto/folio · orden (+ Mayor monto). Sin fecha (ya está Día/7/30/Mes arriba).
  ✔ Reporte → Detalle: Medio (de MEDIOS + auto), Boleta SII, busca producto/folio, orden + Mayor monto.
- [x] **1.8.12 Caja → Finanzas → Gastos** (pantalla, min 6): buscar concepto · orden (+ Mayor monto). Sin fecha (es del mes).
  ✔ Gastos: buscar concepto, orden Recientes/Antiguos/Mayor monto/A–Z, min 6.
- [x] **1.8.13 Mensajes** (`apps/mensajes`, pantalla): reemplaza "Buscar conversación…": Sin leer · Leídas · fecha · orden.
  ✔ Mensajes: Sin leer · Leídas + Con (tipo de contacto), fecha y orden.
- [x] **1.8.14 Contactos** (`apps/contactos`, pantalla, min 6): Estado (Aceptado · Te pidió · Enviada) · A–Z.
  ✔ Contactos: la lista solo muestra aceptados (las solicitudes tienen su propia tarjeta), así que el grupo es Tienda (todas) + A–Z, min 6.
- [x] **1.8.15 Diseños → Clientes** (`apps/fichas`, pantalla): reemplaza "Buscar…": Tipo (App · Solo WhatsApp) · Etiqueta (todas las etiquetas) · WhatsApp (Con · Sin) · A–Z. Campañas y suscriptores: min 6, Estado de la campaña.
  ✔ Fichas: Clientes (Tipo, Etiqueta con todas, WhatsApp, A–Z); Campañas (Estado de 6, Para VIP/Todos, fecha) y Suscriptores (Notificaciones, Correo, fecha), min 6.

**Barbería (3.91)**
- [x] **1.8.16 Equipo → Clientes** (`equipo/equipo.js`, pantalla): reemplaza "Todos / Con cuenta / Sin cuenta" + buscador: Cuenta (Con · Sin) · Marca (Premium · Lista negra · Bloqueado) · Último barbero (todos los barberos) · orden (Recientes · A–Z · Más visitas).
  ✔ Clientes: Cuenta, Marca (Próxima hora, Premium, Nuevo, No vino, Lista negra, Bloqueado), Último barbero, fecha; orden Recientes/Antiguos/A–Z/Más visitas.
- [x] **1.8.17 Caja → Movimientos** (pantalla): Medio (Efectivo · Transferencia · Con abono) · Barbero (todos; solo dueño) · Tipo (Corte · Producto · Gift card) · buscar servicio/cliente · orden (+ Mayor monto). El rango Hoy/Semana/Mes queda arriba.
  ✔ Caja: Medio (+ Con abono, dueño), Tipo (Corte · Producto · Gift card · Membresía), Barbero (viendo a todos), orden + Mayor monto; el rango queda arriba.
- [x] **1.8.18 Más → Productos, Gift cards, Servicios, Calificaciones** (pantalla, min 6): Productos: Stock (Agotado · Bajo · OK); Gift cards: Estado (Vigente · Usada · Vencida); Servicios: Visible · Oculto; Calificaciones: Estrellas (5 … 1) · De (Cliente · Barbero).
  ✔ Productos (Stock + Visible), Gift cards (Vigente · Usada · Vencida · Anulada), Servicios (Visible + Categoría; orden precio), Calificaciones (Estrellas + Con comentario; Mejores/Peores). Sin "De": solo hay calificaciones de clientes.
- [x] **1.8.19 Cliente → Mis horas** (`cliente/cliente.js`, min 6): Estado (Próximas · Pasadas · Anuladas) · Barbero · `fecha: 'futuro'`.
  ✔ Mis horas: Estado (Próximas · Pasadas · Anuladas) · Barbero · fecha futuro, min 6; esconde la sección que queda vacía.
- [x] **1.8.20 Admin de Barbería** (`admin/admin.js`): barberías y usuarios: igual que 1.8.4.
  ✔ Admin Barbería (socios): barberías (Plan, Actividad, Origen, Cobro; orden ventas/reservas/clientes) y usuarios (Plan, Tipo, Cuenta, Barbería).

**BiciTaller (3.82)**
- [x] **1.8.21 Reservas** (`taller/taller.js`, pantalla): reemplaza `#rBuscar`: Estado = los 12 de `ESTADOS` (fuera de la bandeja → `alElegir` carga Historial) · Servicio (todos los del taller) · Abono (todos los de `ABONO`) · fecha (futuro en Próximas) · orden.
  ✔ Reservas: los 12 estados (fuera de la bandeja abre la que lo tiene), Servicio, Abono (los 11), fecha y orden.
- [x] **1.8.22 Clientes** (pantalla): Cuenta (Con app · Sin app) · orden A–Z / recientes.
  ✔ Clientes: Cuenta + Marca, orden A–Z / recientes.
- [x] **1.8.23 Más → Órdenes, Caja, Repuestos, Usadas, Pasaportes, Garantías, Planes** (pantalla, min 6): Órdenes: Estado (Recibida · En reparación · Esperando repuesto · Lista) + Servicio; Caja: Medio (`CAJA_M`) + Tipo (Orden · Mostrador); Repuestos: Stock (Por pedir · OK · Sin stock) + En tienda; Usadas: Borrador · Publicada · Vendida; Pasaportes: buscar bici/serie/dueño; Garantías y Planes: Vigente · Vencida.
  ✔ Más: Órdenes, Caja (Medio + Tipo), Repuestos (Stock, Tienda, Proveedor), Usadas, Pasaportes, Planes y Garantías (Estado + Cubre), min 6; esconde secciones vacías al filtrar.
- [x] **1.8.24 Admin de BiciTaller** (`admin/`): talleres (`tSeg` + buscador) y clientes (buscador + selector de taller) → barra como 1.8.4.
  ✔ Admin BiciTaller (socios): talleres (Plan, Actividad, Origen, Cobro, Comuna) y clientes (Tipo, Plan, Cuenta, Taller).

**Estaciona (2.70)**
- [x] **1.8.25 Reservas** (`js/app.js`, pantalla): las bandejas quedan; barra: Estado (todos de `ESTADO_ARR`; fuera de la bandeja → Historial) · Pago (`PAGO`) · Rol (Soy dueño · Arriendo) · Lugar (mis estacionamientos) · Modalidad (Por hora · Por día · Mensual) · fecha · orden (+ Mayor monto).
  ✔ Reservas: bandejas quedan; Estado (8, fuera de la bandeja la cambia), Pago (5), Rol, Lugar, Modalidad, fecha, orden + Mayor monto.
- [x] **1.8.26 Mis publicados y Chat** (min 6): Publicados: Estado (`ESTADO_EST`); Chat: Sin leer · Leídas · orden.
  ✔ Publicados (Estado) y Chat (Sin leer · Leídas, orden), min 6.
- [x] **1.8.27 Admin de Estaciona** (`js/admin.js`): usuarios (buscador + selector) y lugares → barra (Plan · Verificación · Comuna · Estado).
  ✔ Admin Estaciona: usuarios (texto y filtro al servidor) y lugares (texto al servidor; Estado, Comuna, fecha y orden locales).

**Billetera (1.21.154)**
- [x] **1.8.28 Clientes** (`js/app.js`, **datos**: se arma con `el()` y muestra hasta 300): reemplaza buscador + chips + selector de orden: Estado = los 9 de `FILTROS` ("Con reclamo" usa `alElegir` para traer los reclamados) · orden propio (Mayor deuda · Más atrasado · Nombre · Último movimiento).
  ✔ Clientes (datos): Estado con los 8 de FILTROS (Con reclamo trae los reclamados al elegirlo), orden Mayor deuda/Más atrasado/Nombre/Último movimiento; Todos sin archivados.
- [x] **1.8.29 Cliente → Movimientos** (datos): Tipo (Fiado · Venta en cuotas · Abono · Ajuste) · Medio · Estado (Vigente · Anulado · Con reclamo) · fecha.
  ✔ Movimientos: Tipo (Fiado · Venta · Abono · Ajuste), Medio, Estado (Vigente · Anulado · Con reclamo), fecha, orden.
- [x] **1.8.30 Caja del mes** (datos): Tipo (Ingreso · Gasto · Cobro de deuda) · Categoría (todas las de `categoriasDe`) · Medio · orden (+ Mayor monto). El mes queda arriba.
  ✔ Caja del mes: Tipo, Categoría (todas), Medio, orden + Mayor monto; el mes queda arriba.
- [x] **1.8.31 Comprobantes, Cobranza, Productos, Cuentas por pagar** (min 6): Comprobantes: Por revisar · Aprobado · Rechazado; Cobranza: Atrasado · Vence pronto; Productos: A–Z / precio; Por pagar: Pendiente · Pagada.
  ✔ Comprobantes (Estado; ir a Todos), Cobranza (secciones vacías se esconden), Productos (Stock; precio) y Por pagar (Vence: atrasada/pronto/después + Mensual, porque la lista solo trae pendientes), min 6.
- [x] **1.8.32 Admin de Billetera** (`js/admin.js`): buscador + chips (Pro · En prueba · Free · Por vencer · Inactivos…) → barra.
  ✔ Admin Billetera: texto y Mostrar al servidor; Rubro, fecha y orden locales.

Pruebas hechas: `pruebas/qa18_{cm,apl,bar,tal,est,emp}.js` (cada categoría y combinaciones, 360/820/1440) + capturas antes/después claro/oscuro en copia local (worktree de HEAD, no subida) · g157.js OK.
Pruebas por app: `celular.js` 360/820/1440 claro/oscuro en copia local limitada a las páginas tocadas (antes = worktree de HEAD), capturas antes/después, y un script que elige cada categoría de cada grupo y combina dos grupos + texto (cuenta esperada = filtro hecho a mano sobre los datos). Un commit por app (o por grupo de ítems) directo a `main`.

## Paso 2 · Entrar / Inicio (APROBADO 2026-12-05)
**Decisiones del usuario:** nombres oficiales **"Libreta de Cobros"** (no "Billetera" en textos que ve el usuario: franja de apps, CM, ayuda) y **"Despega Pyme"**. 2.6 queda **en espera** (el usuario pidió explicación; no tocar hasta su respuesta). Calculadora: **módulo del núcleo, gratis y siempre incorporado** (no se vende ni se apaga en 🧩 Módulos).
**Orden de trabajo (un ítem o un grupo chico por sesión):** 2.8 → 2.11 → 2.7 → 2.1 → 2.2 → 2.3 → 2.10 → 2.4 → 2.5 → 2.9 → 2.12–2.15 (Despega) → 2.16–2.17 (Barbería) → 2.18 (BiciTaller) → 2.19–2.20 (Estaciona) → 2.21–2.23 (Libreta de Cobros; 2.22 = poner "Libreta de Cobros") → 2.24 (CM) → C.1 → C.2 → C.3 → C.4.
**Prueba del paso:** `cd /home/user/saas/pruebas && ANCHOS=360,820,1440 node qa2_entrar.js <despega|barberia|taller|estaciona|libreta|cm>` (`ROLES=publico,negocio` para acotar). Capturas en `capturas/paso2/<app>/`, informe `capturas/paso2-<app>.txt`. Antes/después del ítem.
Diagnóstico del 2026-12-05 en copia local (bd de prueba por app con `base.sh <repo> <bd>`, nada subido): 6 apps × 360/820/1440 × claro/oscuro × público, dueño, equipo/barbero/mecánico, cliente, admin, cuenta nueva sin términos y cuenta con clave temporal. Se probó: ingreso, vacío, clave mala, correo que no existe, olvidé (y enviar), registro, términos, primera pantalla al entrar, recargar, cerrar sesión y "atrás" tras salir.
Capturas (locales, no se suben): `SaaS/pruebas/capturas/paso2/<app>/<ancho>-<tema>-<rol>-1-al-entrar.png`, `-2-inicio.png`, `-3-salir.png`, `pub-*.png`. Informe: `SaaS/pruebas/capturas/paso2-<app>.txt`. Script: copia local de celular.js (no se sube).
Lo que está bien en las 6: clave mala y correo inexistente dan el mismo mensaje (no revelan cuentas), cerrar sesión pide confirmar y "atrás" después de salir no muestra datos, recargar no repite el recorrido.
Riesgo: **bajo** = texto/estilo de una pantalla · **medio** = núcleo (llega a las 6) o cambia un flujo · **alto** = datos/seguridad.

**Común a las 6 (núcleo `SaaS/nucleo`)**
- [ ] **2.1 Todo encima al entrar la 1ª vez.** Salen a la vez: recorrido + "Crea tu clave" + "Activa las notificaciones" + franja "Tus avisos están bloqueados" + aviso "Desliza para cambiar de pantalla" (que además mueve la pantalla 10-14 px mientras se anima) + "¡Ya eres Premium!". CM usuario: 3 ventanas una sobre otra; Barbería dueño: aviso + 2 franjas + recorrido; clave temporal en Barbería/BiciTaller/CM/Billetera: "Crea tu clave" con el recorrido o notificaciones encima. Capturas: `cm/360-light-usuario-1-al-entrar.png`, `barberia/360-light-negocio-1-al-entrar.png`, `taller/360-light-clave-temporal-1-al-entrar.png`. → Una **fila de "primera vez"** en el núcleo, uno a la vez y en este orden: términos → crear clave → recorrido → notificaciones → pista "desliza". Riesgo **medio** (ayuda.js, qr.js, barra.js, tour de cada app).
- [ ] **2.2 Dos avisos de notificaciones que se contradicen**: "Tus avisos están bloqueados" y "Activa los avisos" juntos (Barbería), o la franja + la ventana "Activa las notificaciones" (BiciTaller, CM). → Uno solo según el estado (bloqueados → cómo desbloquear; sin decidir → botón Activar). Riesgo bajo.
- [ ] **2.3 Insignia roja con "0"**: campana del CM y de BiciTaller, pestaña Reservas de BiciTaller. Captura `taller/360-light-negocio-2-inicio.png`. → Esconder la insignia en 0. Riesgo bajo.
- [ ] **2.4 Ingreso en PC/tablet**: el cuadro "Entra con tu celular" (QR) va primero y deja el correo y la contraseña bajo el borde (1440 y 820; Despega, Barbería, BiciTaller, CM). Captura `despega/1440-dark-pub-ingreso.png`. → Desde 900 px: formulario a la izquierda y QR a la derecha; en tablet, QR plegado "Entrar con el celular" bajo el botón. Núcleo qr.js `pc()`. Riesgo bajo.
- [ ] **2.5 Franja "¿Conoces las otras apps?"** queda entre el botón Entrar y "¿Olvidaste tu contraseña?": en celular empuja "Olvidé" y "Crea tu cuenta/tienda" fuera de la pantalla, y muestra la misma app en la que estás (Despega en Despega). Captura `despega/360-light-pub-ingreso.png`. → Al final de la tarjeta (después de Olvidé/Crear cuenta) y sin la app actual. ayuda.js. Riesgo bajo.
- [ ] **2.6 (EN ESPERA: el usuario pidió explicación)** Textos distintos para lo mismo**: Entrar / Ingresar / Iniciar sesión; Clave / Contraseña; Salir / Cerrar sesión. → Unificar en "Ingresar", "Contraseña", "Cerrar sesión" (o los que elijas). Riesgo bajo.
- [ ] **2.7 Recuperar contraseña**: BiciTaller y CM aceptan el correo **vacío** y dicen "Revisa tu correo"; Billetera no confirma nada después de "Enviar"; Estaciona solo muestra "Escribe tu correo arriba" (sin pantalla propia); Barbería no recupera por correo, abre WhatsApp a la barbería. → Validar el correo y en todas el mismo mensaje: "Si ese correo tiene cuenta, te llegará un enlace". En Barbería sumar recuperar por correo (WhatsApp queda como segunda opción). Riesgo bajo (Barbería medio: cambia el flujo).
- [ ] **2.8 🔒 Redirección a otro sitio después de entrar**: `?volver=/\sitio-malo` pasa el filtro (`startsWith('/') && !startsWith('//')`) y el navegador lo lee como `//sitio-malo`. Probado: Despega navegó a `http://ejemplo-malo.test/robar` tras ingresar. Mismo código en BiciTaller (`index.html:75`) y CM (`index.html:78`); Despega `index.html:532`. → Aceptar solo si `new URL(volver, location.origin).origin === location.origin`. Riesgo **alto si no se corrige** (sirve para phishing); el arreglo es chico.
- [ ] **2.9 Flecha "‹" en la cabecera del ingreso** y de "Antes de empezar"/"Tu negocio" (Despega, Billetera): en la primera pantalla no tiene a dónde volver. → Esconderla sin historial propio. ayuda.js (cabecera). Riesgo bajo.
- [ ] **2.10 "Qué hacer hoy" dice que está todo listo mientras la guía dice que falta**: Despega "¡Todo al día!" con "Tu tienda en 5 minutos 2 de 7" abajo; CM "No te falta nada" con "Empieza aquí 1/6". Capturas `despega/360-light-negocio-2-inicio.png`, `cm/360-light-usuario-2-inicio.png`. → Si la guía tiene pendientes, "Qué hacer hoy" muestra el siguiente paso de la guía. Riesgo bajo.

**🚀 Despega**
- [ ] **2.11 Clave temporal no se pide a los clientes**: al entrar se van al catálogo antes de que qr.js alcance a pedir "Crea tu clave" (catálogo y pedidos no cargan qr.js). Captura `despega/360-light-clave-temporal-1-al-entrar.png`. → Esperar a CFX_QR (como hace Barbería con `despues()`) antes de redirigir. Riesgo medio (seguridad: la clave que mandó el dueño sigue sirviendo).
- [ ] **2.12 "Antes de empezar" (términos) no tiene Cerrar sesión** y la franja de avisos sale antes de aceptar. Captura `despega/360-light-nuevo-sin-terminos-1-al-entrar.png`. → Botón "Salir" como en la hoja de términos v2; avisos después de aceptar. Riesgo bajo.
- [ ] **2.13 Equipo ve "Versión Free"** bajo su propio nombre (es el plan de la tienda). → "Vendedora en Tienda Ana…". Riesgo bajo.
- [ ] **2.14 Aviso repetido en Inicio**: "Tus clientes no pueden pagar en línea · Configurar" + el paso "Configura cómo te pagan" de la guía. → Dejar solo el de la guía mientras la guía esté abierta. Riesgo bajo.
- [ ] **2.15** "Vender por WhatsApp (foto + ofertas)" + PRO en 2 líneas a 360. → "Vender por WhatsApp" (detalle en `title`). Y borrar `revisarBase()`/`DB_VERSION '5.2'` (el admin ya no llega a esa pantalla). Riesgo bajo.

**💈 Barbería**
- [ ] **2.16 Ingreso con emojis** (💈 Cargando…, 🔑 ¿Olvidaste?, 📲 Instala) porque iconos.js carga al final; y la contraseña tiene `placeholder="••••••"` que parece clave ya escrita. → Íconos escritos y placeholder vacío. Riesgo bajo.
- [ ] **2.17 Registro de barbería**: campos sin etiqueta (`rN`, `rC`); Inicio: Copiar / Ver QR / Compartir de 35 px en 820/1440. → `<label for>` y 38 px. Riesgo bajo.

**🚲 BiciTaller**
- [ ] **2.18** "Actualizar" del pie mide 22 px de alto (difícil de tocar). → Botón chico de 38 px. Riesgo bajo.

**🅿️ Estaciona**
- [ ] **2.19 Error al entrar como admin**: `Cannot read properties of null (reading 'innerHTML')` en `js/app.js:1283` (cambia los íconos de la barra para el admin y no encuentra `.i`). → Buscar el ícono como lo dibuja hoy la barra. Riesgo bajo.
- [ ] **2.20 Público a 360**: el + de la barra tapa "Crear mi cuenta" y la franja de apps; campos de contraseña sin etiqueta (`lClave`, `rClave`); chips de filtros de 30 px. Riesgo bajo.

**💳 Billetera**
- [ ] **2.21 El admin general entra a "Tu negocio · Crear mi libreta"** en vez de ir al CM como en las otras 5. Captura `billetera/360-light-admin-2-inicio.png`. → Mandarlo al CM. Riesgo bajo.
- [ ] **2.22 Nombre**: la app dice "Libreta de Cobros" (cabecera, pie, portada) y el resto del sistema "Billetera" (franja de apps, CM). → **Decidido: "Libreta de Cobros"** en todo lo que ve el usuario (ayuda.js franja de apps, CM `APPS`, textos). No cambiar nombres internos (repo, claves `billetera`, carpetas, funciones SQL). Riesgo bajo.
- [ ] **2.23** "1 clientes" en Atrasados/Vence hoy; "Cerrar" y "Enviarme el enlace" de 22 px en Recuperar (820/1440). → Singular/plural y 38 px. Riesgo bajo.

**🧭 CM**
- [ ] **2.24 Resumen del admin pide funciones que no existen** en las bases de otras apps (`public_settings` en Despega, `ajustes_publicos` en otras) → 404 en consola en cada entrada. → Usar el nombre correcto por app (tabla `APPS`). Riesgo bajo.

Descartado (no es falla): el 400 al poner una clave mala (lo devuelve Supabase); "palabra partida" del script (ícono + texto); el admin de Despega/Barbería/BiciTaller/Estaciona sale de la app porque va al CM (correcto).

## Módulo 🧮 Calculadora (APROBADO 2026-12-05 · gratis, incorporado, sin interruptor)
Pendiente ya anotado como "Billetera #13 calculadora universal (núcleo)". Reglas: un solo archivo del núcleo, sin base de datos, sin dependencias; si no carga, los campos de monto siguen funcionando igual (solo falta el botón). API estable y documentada al inicio del archivo para sumarla a cualquier app con 1 línea. Prueba propia `pruebas/calc.js` (operaciones, %, división por 0, decimales → pesos enteros, máximo 9.999.999, teclado físico, claro/oscuro, 360/820/1440).
- [ ] **C.1 Núcleo `SaaS/nucleo/calculadora.js`** (sin base de datos): `CFX_CALC.abrir({ valor, titulo, alUsar(n) })` abre una hoja con teclado grande (0-9, 000, + − × ÷, %, =, ⌫, C), muestra la cuenta ("12.990 × 3 − 10%") y el resultado en pesos, guarda las últimas 5 cuentas en el celular y termina con "Usar $X". `CFX_CALC.boton(input)` pone un ícono 🧮 dentro de cualquier campo de monto y llena el campo al usar. Claro/oscuro, 360/820/1440, sin emojis (iconos.js `calculadora`).
- [ ] **C.2 Despega Pyme → Caja → Vender**: botón 🧮 en "Otro" (precio) y en el total/descuento de la venta. (Gastos: solo si el usuario lo pide.)
- [ ] **C.3 Libreta de Cobros → Anotar** (fiado/abono/venta y Caja: ingreso/gasto): botón 🧮 junto al visor del teclado; "Usar" escribe el monto.
- [ ] **C.4 Dejarlo listo para el resto**: `sincronizar.py` lo copia a las 6; en las otras 4 queda cargado pero sin botones hasta que lo pidas.

### Cómo trabajar (cada sesión)
1. Repos: `CodeFixService/Aplicaciones` (Despega) y `CodeFixService/SaaS` (núcleo en `SaaS/nucleo`; las 6 apps lo copian). Clonar ambos en `/home/user/aplicaciones` y `/home/user/saas`; `ln -sfn /home/user/aplicaciones /home/user/Aplicaciones`. Leer `APP.md` de Despega y el CLAUDE.md/MEMORIA.md de SaaS. Archivos del núcleo: corregir en `SaaS/nucleo` y copiar a `Aplicaciones/shared` igual que hace `nucleo/sincronizar.py` (o con ese script).
2. Pruebas locales sin tocar la base real: Postgres 16 (`/usr/lib/postgresql/16/bin`): `useradd -r postgres; mkdir -p /var/tmp/pgb /var/tmp/pgdata; chown postgres /var/tmp/pgb /var/tmp/pgdata; su postgres -s /bin/bash -c "/usr/lib/postgresql/16/bin/initdb -D /var/tmp/pgdata -A trust -U postgres && /usr/lib/postgresql/16/bin/pg_ctl -D /var/tmp/pgdata -o '-k /var/tmp/pgb -p 54329 -c listen_addresses=' -l /var/tmp/pgdata/log start"`. `cd /home/user && npm i pg`. Luego `cd /home/user/saas/pruebas && ANCHOS=360,820,1440 node celular.js Aplicaciones` (capturas en `capturas/celular/Aplicaciones/`). Para PC el tope de 3 equipos tapa todo: en una copia local de celular.js, antes de `A.cuentas(t)`, ejecutar `update public.cfx_config set valor = jsonb_build_object('tope',20,'extra',2) where clave='equipos'` (no subir esa copia).
3. Hacer SOLO la corrección que toca. Mirar las capturas antes y después en 360/820/1440 (claro y oscuro). No romper nada más.
4. Subir versión según la costumbre del repo (core.js APP_VERSION + `version.json`; núcleo: `nucleo.json`). Commit en español. **Desde el Paso 2 el push a `main` lo bloquea el entorno**: subir a la rama de la sesión en cada repo que cambió y anotar abajo en "Rama con lo último". Al empezar, cada sesión trae esa rama (`git fetch origin <rama> && git merge --ff-only FETCH_HEAD`, en los 6 repos) antes de tocar nada. El usuario pasa a `main` cuando quiera.
5. Marcar `[x]` aquí, con una línea de qué se hizo. Push.
6. Crear la sesión siguiente (herramienta create_session) con el mismo prompt de continuación (en Paso 2: el siguiente ítem sin [x] del "Orden de trabajo"). Si no quedan correcciones del paso 0, el prompt de la siguiente es: "Paso 1 · Íconos" del plan (diagnosticar → mostrar al usuario → esperar su OK antes de corregir).
7. Si algo no calza o es riesgoso, NO seguir: avisar al usuario en el chat y no crear la siguiente sesión.

**Rama con lo último (todos los repos):** `ccr-78cb9a57-r0skyy` (2026-12-05: diagnóstico Paso 2 + `pruebas/qa2_entrar.js`).
