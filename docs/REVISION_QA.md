# 🚀 Despega Pyme · Revisión QA paso a paso

Repo `CodeFixService/Aplicaciones` · app 7.18 · bd 6.06 · núcleo 3.70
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
