# Cel The End — Tienda de celulares (React)

Tienda en línea completa construida a partir del diseño de Figma **"Cel The End — Diseño de la tienda"**. Funciona **sin base de datos externa**: todos los datos viven dentro del proyecto (`db.json`), así que se puede subir tal cual a GitHub.

> Proyecto académico. Los pagos son **simulados** y las contraseñas de las cuentas demo están en texto plano. No uses datos reales.

---

## Cómo ejecutarlo

Necesitas [Node.js](https://nodejs.org) 18 o más reciente.

```bash
npm install
npm run dev
```

Abre **http://localhost:5173**. El comando levanta dos procesos a la vez:

| Proceso | Puerto | Qué hace |
|---|---|---|
| `json-server` | 3001 | Lee y **escribe** `db.json` (la "base de datos" del proyecto) |
| `vite` | 5173 | La aplicación React (redirige `/api` → `localhost:3001`) |

Otros comandos:

| Comando | Para qué sirve |
|---|---|
| `npm run build` | Genera la versión final en `dist/` |
| `npm run preview` | Sirve `dist/` para probarla |
| `npm run reset-db` | Restaura `db.json` desde `db.semilla.json` (datos de ejemplo limpios) |

---

## Cuentas de prueba

En **Iniciar sesión** se puede escribir el **correo o el usuario**.

| Rol | Usuario | Correo | Contraseña | Entra a |
|---|---|---|---|---|
| Administrador | **admin123** | admin@celtheend.do | **admin123** | Panel admin (productos, pedidos, créditos, clientes) |
| Vendedor | **venta123** | vendedor@celtheend.do | **venta123** | Apartado de ventas: sus productos, ventas y seguimiento de créditos |
| Cliente | — | camilo@ejemplo.com | cliente123 | Tienda (tiene pedidos y un financiamiento en revisión) |
| Cliente | — | jose@ejemplo.com | cliente123 | Tiene una solicitud para vender pendiente |

También puedes crear tu propia cuenta en **Crear cuenta**.

**Invitados:** pueden ver la tienda (catálogo, detalle, financiamiento, sucursales, soporte), pero **no pueden comprar**. El carrito, el checkout y los botones *Agregar al carrito*, *Comprar ahora* y *Comprar con este plan* piden iniciar sesión, y después devuelven al producto. El servicio de pedidos también rechaza compras en línea sin cuenta. Al cerrar sesión, el carrito se vacía.

---|---|---|---|
| Administrador | admin@celtheend.do | admin123 | Panel admin (productos, pedidos, clientes) y ventas |
| Vendedor | vendedor@celtheend.do | venta123 | Apartado de ventas: publica y edita **sus** productos, registra ventas de ellos y sigue sus créditos (**no los aprueba**) |
| Cliente | camilo@ejemplo.com | cliente123 | Tienda (tiene pedidos y un financiamiento en revisión) |
| Cliente | jose@ejemplo.com | cliente123 | Tiene una solicitud para vender pendiente |

También puedes crear tu propia cuenta en **Crear cuenta**.

---

## Cómo se guardan los datos

```
src/services/api.js       ← única puerta de entrada a los datos
   ├── supabaseBackend.js  → Supabase (base de datos en línea, compartida)   ← la tienda publicada
   ├── httpBackend.js      → json-server → escribe en db.json               (npm run dev sin Supabase)
   └── localBackend.js     → localStorage del navegador                     (sin Supabase ni servidor)
```

- **Con Supabase** (la URL y la clave pública están en `src/services/config.js` o en `.env`), todos los visitantes comparten los mismos datos: lo que un cliente compra desde su casa lo ve el admin en el panel.
- **Contraseñas**: con Supabase las guarda **Supabase Auth**, cifradas. La tabla `usuarios` solo tiene el perfil. Se puede entrar con el correo o con el nombre de usuario (`admin123`).
- **Permisos** (`supabase/esquema.sql`): el catálogo lo ve cualquiera; cada cliente ve solo sus pedidos y notificaciones; un vendedor edita solo sus productos; el admin gestiona todo. Nadie puede cambiarse el rol a sí mismo ni editar precios al comprar (el stock lo descuenta la base de datos).
- **Fotos**: las que sube el admin o el vendedor se comprimen en el navegador (máx. 900 px) y se suben a **Supabase Storage** (carpeta `imagenes`). Sin Supabase se guardan dentro de `db.json` como *data URL*.
- **Datos sensibles**: de la tarjeta, la cédula y la cuenta bancaria solo se guardan los **últimos dígitos**.
- Las preferencias de apariencia se guardan en el navegador y, si hay sesión, también en el usuario.

### Configurar Supabase (una sola vez)

1. Crea un proyecto en [supabase.com](https://supabase.com) (plan Free). En **Authentication › Sign In / Providers › Email**, desactiva **Confirm email**.
2. En **SQL Editor**, pega y corre `supabase/esquema.sql` (crea las tablas, los permisos y la carpeta de fotos).
3. Copia la **Project URL** y la **publishable / anon key** (botón **Connect**) en `src/services/config.js` o en `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`). Son públicas; nunca pongas la *secret / service_role key*.
4. Abre la tienda con `npm run dev` y entra a **`/#/migrar`**: copia `db.json` (usuarios con sus contraseñas, productos, pedidos, anuncios y fotos) a Supabase.
5. Sube los cambios a GitHub. La página publicada ya usa Supabase.

> Plan Free de Supabase: 500 MB de base de datos y 1 GB de fotos. Si el proyecto pasa una semana sin visitas, Supabase lo pausa (avisa por correo antes) y se reactiva entrando al panel de Supabase.

Colecciones (en Supabase, `detallesPedido` → `detalles_pedido`, `planesFinanciamiento` → `planes_financiamiento`, `solicitudesVendedor` → `solicitudes_vendedor`): `productos`, `variantes`, `pedidos`, `detallesPedido`, `usuarios`, `sucursales`, `planesFinanciamiento`, `notificaciones`, `solicitudesVendedor`, `citas`, `anuncios`, `correos` (bandeja de salida) y `configuracion`.

---

## Catálogo

39 productos con 99 variantes (color y capacidad), entre ellos los modelos vigentes a diciembre de 2026: Galaxy S26 Ultra, S26, A57 y A37; iPhone 18 Pro y Pro Max, iPhone 17 y iPhone Air; Redmi Note 15 Pro y Pro+, Xiaomi 17T Pro, Motorola Razr 70 y Moto G Stylus 2026; iPad (A16) y Galaxy Tab S10 FE; Galaxy Buds4 y Buds4 Pro, AirPods Pro 3, Xiaomi Watch S5 y accesorios Cel The End. Los precios son de referencia en RD$ y se cambian desde el panel de administración.

## Fotos reales de los productos

1. Crea `fotos/<producto>/` (el comando `npm run fotos -- --lista` muestra los nombres exactos) y guarda ahí las fotos.
2. Nombra cada foto con el color (`negro.jpg`, `azul-cielo.png`) para que aparezca al elegir ese color; las demás (`1.jpg`, `2.jpg`) van a la galería.
3. Ejecuta `npm run fotos`. El script copia las fotos a `public/img/reales/`, actualiza `db.semilla.json` y `db.json` y sube `VERSION_DB_LOCAL` para GitHub Pages.

Opcional: `npm i -D sharp` para que el script las reduzca a 1000 px y las convierta a WebP. Usa fotos que tengas derecho a usar (propias, del kit de prensa del fabricante o de tu distribuidor). Las instrucciones completas están en `fotos/LEEME.md`.

## Correos, anuncios y promociones

### Correos automáticos
| Correo | Cuándo se envía | Respeta las preferencias del cliente |
|---|---|---|
| Confirmación de compra | Al completar una compra (en línea o registrada en sucursal con correo): artículos con foto, descuento, totales, entrega, pago y financiamiento | No: es el comprobante, siempre se envía |
| Estado del pedido | Preparando, enviado, listo para retirar, entregado o cancelado | Sí (avisos de pedidos por correo) |
| Respuesta del financiamiento | Cuando el admin aprueba o rechaza un crédito | Sí (pagos y financiamiento por correo) |
| Bienvenida | Al crear una cuenta | — |
| Promociones y anuncios | Cuando el admin los publica | Solo a quien activó "Promociones y anuncios por correo" |

El admin puede apagar cada correo automático en **Panel admin › Correos**, donde también está la **bandeja de salida** con la vista previa de cada mensaje. Cada cliente elige qué recibe por correo en **Mi cuenta › Notificaciones**, y al registrarse puede marcar "Quiero recibir promociones y anuncios por correo".

### Cómo enviar correos de verdad (EmailJS, gratis)
La tienda no tiene servidor, así que usa [EmailJS](https://www.emailjs.com), que envía correos directamente desde la página (200 al mes gratis). **Sin claves, los correos quedan como "Modo de prueba" en la bandeja de salida y no se envían.**

1. Crea una cuenta en emailjs.com. En **Email Services** conecta tu correo (por ejemplo Gmail) y copia el **Service ID**.
2. En **Email Templates** crea una plantilla con: Asunto `{{asunto}}`, To Email `{{para}}`, From Name `{{remitente}}`, Reply To `{{responder_a}}`, y como contenido (editor en modo código) `{{{html}}}`, con tres llaves. Copia el **Template ID**.
3. En **Account › General** copia la **Public Key**. En **Account › Security** limita los dominios a `localhost` y a tu página de GitHub Pages.
4. Pon las claves:
   - **En tu computadora:** copia `.env.example` como `.env` y llena `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID` y `VITE_EMAILJS_PUBLIC_KEY`. Reinicia `npm run dev`.
   - **En GitHub Pages:** en el repositorio, **Settings › Secrets and variables › Actions › Variables**, crea `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID` y `EMAILJS_PUBLIC_KEY`. El flujo `deploy.yml` las usa al publicar.
   - También se pueden pegar en Panel admin › Correos, pero así solo funcionan en ese navegador.
5. En Panel admin › Correos, usa "Enviarme un correo de prueba".

Las claves de EmailJS son públicas por diseño; la protección es limitar los dominios permitidos (paso 3). El archivo `.env` no se sube a GitHub.

### Anuncios y promociones (Panel admin › Anuncios)
- **Lista:** anuncios activos, programados, correos del mes y personas suscritas al correo; filtros y acciones para editar, publicar ahora, duplicar y eliminar.
- **Crear:** tipo (anuncio o promoción), título, mensaje, imagen (subida o foto de un producto), cupón con % de descuento y categoría a la que aplica, vigencia, botón del correo, **audiencia** (todos los usuarios, suscritos al correo o clientes con compras) y **canales** (notificación en la app, correo, banner en el Inicio). Muestra la vista previa del correo y de la notificación, y cuántas personas lo recibirán.
- **Cupones:** el cliente los escribe en el checkout. Se validan otra vez al crear el pedido y el descuento queda guardado en el pedido y en el correo de confirmación.
- **Programar:** como no hay servidor, un anuncio programado se publica la próxima vez que un administrador abre el panel después de esa hora.
- **Límite de la versión sin base de datos externa:** en GitHub Pages los datos viven en el navegador de cada persona, así que un anuncio publicado desde el navegador del admin solo llega a las cuentas guardadas en ese navegador. Los correos de compra sí llegan a cualquier cliente, porque se envían desde el navegador de quien compra. Con `npm run dev` todo se comparte a través de `db.json`.

## Imágenes

Las imágenes de muestra son ilustraciones originales dentro del proyecto (`public/img/`, formato WebP, unos 2 MB en total); se reemplazan con fotos reales usando `npm run fotos` y no dependen de ningún servicio externo.

| Carpeta | Contenido |
|---|---|
| `img/reales/` | Fotos reales importadas con `npm run fotos` (tienen prioridad) |
| `img/productos/` | Fotos de cada producto: una por **color** (`variantes[].imagen`) y vistas extra (trasera, frente, colores, estuche…) en `productos[].imagenes` |
| `img/sucursales/` | Fachada de cada sucursal (`sucursales[].imagen`) |
| `img/app/` | Ilustraciones de Inicio de sesión, Financiamiento, Soporte y Vender |

- En el detalle del producto, al elegir un color cambia la foto principal, y el carrito y los pedidos guardan la foto del color comprado.
- El admin o el vendedor pueden reemplazarlas subiendo fotos reales desde el formulario del producto.
- Si cambias `db.semilla.json`, sube `VERSION_DB_LOCAL` en `src/services/config.js` para que GitHub Pages cargue los datos nuevos.

## Páginas (relación con el Figma)

| Figma | Ruta | Descripción |
|---|---|---|
| 01 Splash | `/` | Pantalla de carga que lleva al inicio de sesión |
| 02 Acceso | `/login`, `/registro` | Iniciar sesión / crear cuenta |
| 03 Inicio | `/inicio` | Categorías, destacados y banner "Vender con Cel The End" |
| 04 Catálogo | `/catalogo` | Filtros (categoría, marca, precio, disponibilidad), búsqueda, orden, vista cuadrícula/lista |
| 05 Detalle | `/producto/:id` | Galería, variantes de color/capacidad con stock, cuotas, especificaciones |
| 06 Carrito | `/carrito` | Cantidades limitadas al stock, totales con ITBIS y envío |
| 07 Checkout | `/checkout` | Entrega + **forma de pago**: contado (tarjeta) o financiamiento (cédula, residencia, ingresos, cuenta bancaria) |
| 08 Confirmación | `/pedido/:id/confirmacion` | Resumen del pedido o de la solicitud de crédito |
| 09 Mis pedidos | `/mis-pedidos` | Historial con detalle desplegable |
| 10 Sucursales | `/sucursales` | Mapa interactivo y datos de cada sucursal |
| 11 Soporte | `/soporte` | Canales (WhatsApp, teléfono, correo) y preguntas frecuentes |
| 12 Configuración | `/cuenta/*` | Perfil, dirección, avisos, seguridad |
| 13 Productos e inventario | `/admin/productos` | Lista, activar/desactivar, editar, quitar |
| 14 Agregar/editar producto | `/admin/productos/nuevo`, `/admin/productos/:id` | Subir imágenes, datos, especificaciones, variantes |
| 15 Quitar producto | (modal) | Confirmación antes de eliminar |
| 16 Planes de financiamiento | `/financiamiento` | Planes, calculadora conectada al checkout, contacto con la sucursal y agendar visita |
| 17 Solicitud para vender | `/vender` | Formulario; si ya eres vendedor te lleva directo a ventas |
| 18 Apartado de ventas | `/ventas/*` | Resumen, **mis productos** (`/ventas/productos`), nueva venta, mis ventas, financiamientos, clientes y citas |
| 19 Preferencias y apariencia | `/cuenta/preferencias` | Tema claro/oscuro/automático, color de acento, tamaño de texto, contraste, menos animaciones, modo compacto, sonidos, vibración, moneda… |
| — | `/admin/pedidos`, `/admin/clientes` | Estados de pedidos, aprobar créditos, roles y solicitudes de vendedores |
| — | `/notificaciones` | Avisos de pedidos, pagos y ofertas |
| 20 Anuncios y promociones | `/admin/anuncios` | Lista con indicadores, filtros y acciones |
| 21 Crear anuncio | `/admin/anuncios/nuevo`, `/admin/anuncios/:id` | Formulario con audiencia, canales, cupón y vista previa del correo |
| 22 Correos | `/admin/correos` | Conexión con EmailJS, correos automáticos y bandeja de salida |

### Productos de cada vendedor
- Cada producto guarda quién lo publicó (`vendedorId`, `vendedorNombre`). Si está vacío, es un producto de la tienda (lo publicó el admin).
- **Vendedor:** en *Mis productos* solo ve, agrega, edita, oculta o quita los productos que **él** publicó. No puede marcarlos como destacados. Si intenta abrir uno ajeno ve "No puedes editar este producto".
- **Nueva venta:** el punto de venta solo muestra los productos del vendedor; aparecen sin necesidad de buscar.
- **Mis ventas:** incluye lo que registró en sucursal y las compras en línea de sus productos (solo cuenta el monto de sus artículos). Recibe una notificación "Vendiste en línea".
- **Admin:** ve y gestiona todos los productos, con la columna *Publicado por*.
- La regla está en `productosService.js` (`puedeGestionar`), así que se cumple aunque alguien llame al servicio sin pasar por la pantalla.
- En la página del producto se muestra "Vendido por …".

### Botón "Vender con Cel The End"
- Sin sesión → inicio de sesión.
- Vendedor o administrador → `/ventas` directamente.
- Cliente → formulario de solicitud. Cuando el administrador la aprueba, el usuario recibe el rol de vendedor y una notificación.

### Flujo del financiamiento
1. El cliente elige un plan (en `/financiamiento` o en el checkout) y llena la solicitud.
2. Paga la inicial y el pedido queda **en revisión**.
3. **Solo el administrador** lo aprueba o rechaza en `/admin/pedidos` (filtro "Financiamiento por revisar"). La regla se aplica en la pantalla y también en el servicio (`resolverFinanciamiento`), así un vendedor no puede aprobar créditos aunque lo intente por otra vía.
4. El vendedor ve el estado en `/ventas/financiamientos` como "Esperando aprobación de administración".
5. El cliente y el vendedor reciben la notificación cuando se resuelve.

Cálculo: `inicial = monto × % inicial`; `cuota = (monto − inicial) × (1 + recargo) ÷ meses`.

---

## Estructura

```
src/
  components/   Piezas reutilizables (Icono, Comunes, TarjetaProducto, Mapa, Rutas…)
  context/      Sesión, carrito, preferencias, avisos (toasts)
  layouts/      LayoutTienda (encabezado + pie) y LayoutPanel (admin/ventas)
  pages/        Una página por sección del Figma (cuenta/, admin/, ventas/)
  services/     Acceso a datos (api.js) y lógica por colección
  styles/       tokens.css (colores del Figma), base, componentes, páginas, paneles
  utils/        Formato de moneda/fechas, cálculos y validaciones
```

**Responsive:** se probó de 320 px a escritorio. Por debajo de 960 px el menú pasa a un cajón lateral, las tablas se convierten en tarjetas y los modales salen desde abajo.

---

## Publicar en GitHub Pages

1. Sube el proyecto a un repositorio (sin `node_modules` ni `dist`).
2. En **Settings → Pages**, elige **GitHub Actions** como fuente.
3. El flujo `.github/workflows/deploy.yml` compila y publica en cada `push` a `main`.

En Pages no hay `json-server`: la tienda funciona igual, pero los cambios se guardan en el navegador de cada visitante (localStorage). Para que los cambios queden en el repositorio, trabaja en local con `npm run dev` y haz commit de `db.json`.
