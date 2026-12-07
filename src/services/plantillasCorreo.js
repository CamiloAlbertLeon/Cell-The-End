// ============================================================
// PLANTILLAS DE CORREO (HTML con estilos en línea, compatibles con
// Gmail, Outlook y apps de correo). Cada función devuelve { asunto, html }.
// ============================================================
import { NOMBRE_TIENDA, URL_PUBLICA, CORREO_SOPORTE, TELEFONO_TIENDA, ESTADOS_PEDIDO, METODOS_PAGO } from './config.js';
import { moneda, fecha, fechaDia } from '../utils/formato.js';

const C = { azul: '#2B59E8', azulOsc: '#1F45C2', azulClaro: '#EEF3FF', morado: '#7B3FE4', moradoClaro: '#F4EFFF', tinta: '#121A3D', suave: '#586179', borde: '#E2E6F2', fondo: '#F6F8FF', exito: '#13865A', exitoClaro: '#E4F6EE', aviso: '#A35F00', avisoClaro: '#FFF3DC', error: '#C8324A', errorClaro: '#FDE8EC' };
const FUENTE = "'Plus Jakarta Sans', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// URL base del sitio (sirve en localhost y en GitHub Pages)
function base() {
  if (typeof window === 'undefined') return '';
  return window.location.href.split('#')[0].replace(/index\.html$/, '');
}
export const urlPagina = (ruta = '/') => `${base()}#${ruta}`;
// Las imágenes se piden a la página pública: desde localhost el correo no las podría mostrar
function baseImagenes() {
  const b = base();
  return !b || /^https?:\/\/(localhost|127\.|0\.0\.0\.0|192\.168\.)/.test(b) ? URL_PUBLICA : b;
}
// Las fotos subidas como data URL no se pueden incrustar en un correo
export const urlImagen = (src) => (!src || String(src).startsWith('data:') ? null : /^https?:/.test(src) ? src : new URL(String(src).replace(/^\.?\//, ''), baseImagenes()).href);

function boton(texto, url, color = C.azul) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0"><tr><td style="background:${color};border-radius:999px">
<a href="${esc(url)}" style="display:inline-block;padding:13px 26px;font-family:${FUENTE};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">${esc(texto)}</a></td></tr></table>`;
}

function plantilla({ preheader = '', contenido, pie = '' }) {
  // Logo en PNG (los correos no muestran SVG). Si el correo bloquea imágenes, se lee el texto alternativo.
  const logo = `<a href="${esc(urlPagina('/inicio'))}" style="text-decoration:none"><img src="${esc(urlImagen('img/app/logo-completo-claro.png'))}" width="186" height="45" alt="Cel The End" style="display:block;border:0;outline:none;width:186px;height:45px;font-family:${FUENTE};font-size:22px;font-weight:800;color:${C.tinta}"></a>`;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(NOMBRE_TIENDA)}</title></head>
<body style="margin:0;padding:0;background:${C.fondo}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.fondo}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${C.borde};border-radius:18px;overflow:hidden">
<tr><td style="padding:20px 28px;border-bottom:1px solid ${C.borde}">${logo}</td></tr>
<tr><td style="padding:28px;font-family:${FUENTE};color:${C.tinta};font-size:15px;line-height:1.55">${contenido}</td></tr>
<tr><td style="padding:18px 28px;background:${C.fondo};font-family:${FUENTE};font-size:12px;line-height:1.5;color:${C.suave}">
${pie ? pie + '<br><br>' : ''}¿Dudas? Escríbenos a <a href="mailto:${CORREO_SOPORTE}" style="color:${C.azul}">${CORREO_SOPORTE}</a> o llama al ${esc(TELEFONO_TIENDA)}.<br>
${esc(NOMBRE_TIENDA)} · Bonao, La Vega, Santiago y Santo Domingo, República Dominicana</td></tr>
</table></td></tr></table></body></html>`;
}

const h1 = (t) => `<h1 style="margin:0 0 8px;font-size:24px;line-height:1.25;font-weight:800;color:${C.tinta}">${esc(t)}</h1>`;
const p = (t, color = C.suave) => `<p style="margin:0 0 14px;color:${color}">${t}</p>`;
const caja = (contenido, fondo = C.fondo, borde = C.borde) => `<div style="background:${fondo};border:1px solid ${borde};border-radius:14px;padding:16px 18px;margin:16px 0">${contenido}</div>`;
const fila = (a, b, fuerte = false) => `<tr><td style="padding:4px 0;color:${fuerte ? C.tinta : C.suave};font-weight:${fuerte ? 800 : 400};font-size:${fuerte ? 17 : 14}px">${a}</td><td align="right" style="padding:4px 0;color:${C.tinta};font-weight:${fuerte ? 800 : 600};font-size:${fuerte ? 17 : 14}px">${b}</td></tr>`;

function tablaArticulos(detalles = []) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid ${C.borde};margin-top:8px">${detalles.map((d) => {
    const img = urlImagen(d.imagen);
    return `<tr><td style="padding:12px 0;border-bottom:1px solid ${C.borde};width:64px">${img ? `<img src="${esc(img)}" width="56" height="56" alt="" style="display:block;border-radius:10px;border:1px solid ${C.borde};object-fit:cover">` : `<div style="width:56px;height:56px;border-radius:10px;background:${C.azulClaro}"></div>`}</td>
<td style="padding:12px;border-bottom:1px solid ${C.borde}"><div style="font-weight:700;color:${C.tinta}">${esc(d.nombreProducto)}</div><div style="font-size:13px;color:${C.suave}">${esc(d.nombreVariante)} · ${d.cantidad} × ${moneda(d.precioUnitario)}</div></td>
<td align="right" style="padding:12px 0;border-bottom:1px solid ${C.borde};font-weight:700;white-space:nowrap">${moneda(d.subtotal)}</td></tr>`;
  }).join('')}</table>`;
}

function resumenTotales(pedido) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px">
${fila('Subtotal', moneda(pedido.subtotal))}
${pedido.descuento ? fila(`Descuento${pedido.cupon ? ` (${esc(pedido.cupon)})` : ''}`, `−${moneda(pedido.descuento)}`) : ''}
${fila('Envío', pedido.envio ? moneda(pedido.envio) : 'Gratis')}
${fila('Total', moneda(pedido.total), true)}</table>`;
}

function datosEntregaPago(pedido) {
  const e = pedido.entrega || {};
  const entrega = e.metodo === 'domicilio' ? `Envío a domicilio: ${esc([e.direccion, e.ciudad].filter(Boolean).join(', '))}` : `Retiro en ${esc(e.sucursalNombre || 'sucursal')}`;
  const metodo = METODOS_PAGO?.[pedido.pago?.metodo] || pedido.pago?.metodo || '—';
  const pago = `${esc(metodo)}${pedido.pago?.ultimos4 ? ` terminada en ${esc(pedido.pago.ultimos4)}` : ''}`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;font-size:14px">
<tr><td style="padding:6px 0;color:${C.suave};width:110px">Pedido</td><td style="padding:6px 0;font-weight:700">${esc(pedido.codigo)}</td></tr>
<tr><td style="padding:6px 0;color:${C.suave}">Fecha</td><td style="padding:6px 0">${esc(fecha(pedido.fechaPago || pedido.fecha))}</td></tr>
<tr><td style="padding:6px 0;color:${C.suave}">Entrega</td><td style="padding:6px 0">${entrega}</td></tr>
<tr><td style="padding:6px 0;color:${C.suave}">Pago</td><td style="padding:6px 0">${pago}</td></tr>
<tr><td style="padding:6px 0;color:${C.suave}">Contacto</td><td style="padding:6px 0">${esc(pedido.cliente?.nombre)} · ${esc(pedido.cliente?.telefono || '')}</td></tr></table>`;
}

// ---------- 1. Confirmación de compra ----------
export function correoCompra(pedido) {
  const nombre = (pedido.cliente?.nombre || '').split(' ')[0];
  const f = pedido.financiamiento;
  const enSucursal = pedido.canal === 'sucursal';
  const intro = f
    ? `Recibimos la inicial de tu pedido. Tu solicitud de financiamiento está <b style="color:${C.aviso}">en revisión</b> y te responderemos en un máximo de 24 horas.`
    : enSucursal ? 'Gracias por comprar en nuestra sucursal. Este es el comprobante de tu compra.' : 'Tu pago fue recibido. Te avisaremos cuando tu pedido esté listo.';
  const fin = f ? caja(`<div style="font-weight:800;color:${C.tinta};margin-bottom:6px">Financiamiento a ${f.meses} meses</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${fila('Inicial pagada hoy', moneda(f.inicial))}${fila(`${f.meses} cuotas de`, moneda(f.cuota))}${fila('Total financiado', moneda(f.totalFinanciado))}</table>`, C.avisoClaro, '#F3D9A6') : '';
  return {
    asunto: f ? `Recibimos tu pedido ${pedido.codigo} · financiamiento en revisión` : `Confirmación de tu compra ${pedido.codigo}`,
    html: plantilla({
      preheader: `Pedido ${pedido.codigo} por ${moneda(pedido.total)}`,
      contenido: `${h1(`¡Gracias por tu compra${nombre ? `, ${esc(nombre)}` : ''}!`)}${p(intro)}
${tablaArticulos(pedido.detalles)}${resumenTotales(pedido)}${fin}${datosEntregaPago(pedido)}
<div style="margin-top:20px">${boton('Ver mi pedido', urlPagina('/mis-pedidos'))}</div>`,
      pie: 'Recibes este correo porque hiciste una compra en Cel The End. Guárdalo como comprobante.',
    }),
  };
}

// ---------- 2. Cambio de estado del pedido ----------
export function correoEstado(pedido, estado) {
  const nombreEstado = ESTADOS_PEDIDO[estado]?.nombre || estado;
  const textos = {
    preparando: 'Estamos preparando tu pedido.',
    enviado: 'Tu pedido va en camino. Ten tu cédula a mano al recibirlo.',
    listo_retiro: 'Tu pedido está listo para retirar en la sucursal. Presenta tu cédula y el código del pedido.',
    entregado: 'Tu pedido fue entregado. ¡Que lo disfrutes!',
    cancelado: 'Tu pedido fue cancelado. Si hiciste un pago, el reembolso se procesa en 5 a 10 días laborables.',
  };
  return {
    asunto: `Tu pedido ${pedido.codigo}: ${nombreEstado.toLowerCase()}`,
    html: plantilla({
      preheader: `Pedido ${pedido.codigo} · ${nombreEstado}`,
      contenido: `${h1(`Pedido ${nombreEstado.toLowerCase()}`)}${p(esc(textos[estado] || `Tu pedido ahora está: ${nombreEstado}.`))}
${caja(`<b style="color:${C.tinta}">${esc(pedido.codigo)}</b><br><span style="color:${C.suave}">Total ${moneda(pedido.total)}</span>`, estado === 'cancelado' ? C.errorClaro : C.azulClaro, estado === 'cancelado' ? '#F5C2CC' : '#DCE6FF')}
${boton('Ver mi pedido', urlPagina('/mis-pedidos'))}`,
      pie: 'Recibes este correo porque activaste los avisos de pedidos por correo. Puedes cambiarlo en Mi cuenta › Notificaciones.',
    }),
  };
}

// ---------- 3. Respuesta del financiamiento ----------
export function correoFinanciamiento(pedido, estado) {
  const ok = estado === 'aprobado';
  const f = pedido.financiamiento || {};
  return {
    asunto: ok ? `Tu financiamiento fue aprobado · ${pedido.codigo}` : `Respuesta a tu solicitud de financiamiento · ${pedido.codigo}`,
    html: plantilla({
      preheader: ok ? 'Tu crédito fue aprobado' : 'Tu solicitud no fue aprobada',
      contenido: ok
        ? `${h1('¡Tu financiamiento fue aprobado!')}${p(`Pagarás <b style="color:${C.tinta}">${f.meses} cuotas de ${moneda(f.cuota)}</b>. Te avisaremos cuando tu pedido esté listo.`)}${caja(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${fila('Inicial pagada', moneda(f.inicial))}${fila('Cuota mensual', moneda(f.cuota))}${fila('Total financiado', moneda(f.totalFinanciado), true)}</table>`, C.exitoClaro, '#BFE6D3')}${boton('Ver mi pedido', urlPagina('/mis-pedidos'), C.exito)}`
        : `${h1('Tu solicitud no fue aprobada')}${p('Por ahora no pudimos aprobar el financiamiento de este pedido. Comunícate con tu sucursal para ver otras opciones; la inicial pagada se reembolsa completa.')}${boton('Ver opciones de financiamiento', urlPagina('/financiamiento'))}`,
      pie: 'Recibes este correo porque activaste los avisos de pagos y financiamiento por correo.',
    }),
  };
}

// ---------- 4. Bienvenida ----------
export function correoBienvenida(usuario) {
  return {
    asunto: `¡Bienvenido a Cel The End, ${(usuario.nombre || '').split(' ')[0]}!`,
    html: plantilla({
      preheader: 'Tu cuenta ya está lista',
      contenido: `${h1(`¡Hola, ${esc((usuario.nombre || '').split(' ')[0])}!`)}${p('Tu cuenta en Cel The End ya está lista. Ahora puedes comprar en línea, pedir financiamiento sin tarjeta de crédito y seguir tus pedidos.')}
${caja(`<b style="color:${C.tinta}">Lo que puedes hacer</b><br>• Comprar y retirar gratis en cualquier sucursal<br>• Financiar tu celular en cuotas fijas<br>• Recibir avisos de tus pedidos`)}
${boton('Ver celulares', urlPagina('/catalogo'))}`,
      pie: 'Recibes este correo porque creaste una cuenta en Cel The End.',
    }),
  };
}

// ---------- Código para cambiar la contraseña (solo sin Supabase; con Supabase lo arma la base de datos) ----------
export function correoCodigo(usuario, codigo) {
  return {
    asunto: 'Tu código para cambiar la contraseña · Cel The End',
    html: plantilla({
      preheader: `Tu código es ${codigo}`,
      contenido: `${h1(`Hola, ${esc((usuario.nombre || '').split(' ')[0])}`)}${p('Recibimos una solicitud para cambiar la contraseña de tu cuenta. Escribe este código en la tienda:')}<div style="text-align:center;margin:24px 0"><span style="display:inline-block;background:#EEF2FF;border-radius:12px;padding:16px 28px;font-size:34px;font-weight:bold;letter-spacing:10px;color:${C.azul}">${esc(codigo)}</span></div>${p('El código vence en <b>15 minutos</b>. Si no fuiste tú, ignora este correo: tu contraseña no cambia.')}`,
      pie: 'Nunca te pediremos este código por teléfono ni por WhatsApp.',
    }),
  };
}

// ---------- Respuesta a una solicitud para vender ----------
export function correoSolicitud(solicitud, aprobada, mensaje) {
  const nombre = esc((solicitud.nombre || '').split(' ')[0]);
  return {
    asunto: aprobada ? '¡Ya eres vendedor de Cel The End!' : 'Respuesta a tu solicitud para vender',
    html: plantilla({
      preheader: aprobada ? 'Tu solicitud fue aprobada' : 'Tenemos una respuesta a tu solicitud',
      contenido: aprobada
        ? `${h1(`¡Bienvenido al equipo, ${nombre}!`)}${p(esc(mensaje))}${boton('Ir a mi apartado de ventas', urlPagina('/ventas'), C.exito)}`
        : `${h1(`Hola, ${nombre}`)}${caja(`<span style="color:${C.tinta};white-space:pre-line">${esc(mensaje)}</span>`)}${boton('Ver mi solicitud', urlPagina('/vender'))}`,
      pie: 'Recibes este correo porque enviaste una solicitud para vender con Cel The End.',
    }),
  };
}

// ---------- Cita en sucursal: cambio o cancelación ----------
export function correoCita(cita, tipo, mensaje, sucursal = '') {
  const cuando = `${cita.fecha} a las ${cita.hora}`;
  const textos = {
    reprogramada: ['Tu visita cambió de fecha', `Tu visita a ${esc(sucursal || 'la sucursal')} ahora es el <b style="color:${C.tinta}">${esc(cuando)}</b>.`],
    cancelada: ['Tu visita fue cancelada', `Cancelamos tu visita del ${esc(cuando)}${sucursal ? ` en ${esc(sucursal)}` : ''}.`],
  }[tipo];
  return {
    asunto: `${textos[0]} · Cel The End`,
    html: plantilla({
      preheader: textos[0],
      contenido: `${h1(textos[0])}${p(textos[1])}${mensaje ? caja(`<span style="color:${C.tinta};white-space:pre-line">${esc(mensaje)}</span>`) : ''}${boton(tipo === 'cancelada' ? 'Agendar otra visita' : 'Ver financiamiento', urlPagina('/financiamiento'))}`,
      pie: 'Recibes este correo porque agendaste una visita en Cel The End.',
    }),
  };
}

// ---------- 5. Anuncio o promoción ----------
export function correoAnuncio(anuncio, usuario = null) {
  const img = urlImagen(anuncio.imagen);
  const nombre = usuario ? (usuario.nombre || '').split(' ')[0] : '';
  const cupon = anuncio.tipo === 'promocion' && anuncio.cupon
    ? caja(`<div style="text-align:center"><div style="font-size:13px;color:${C.morado};font-weight:700">Usa el cupón</div><div style="font-size:28px;font-weight:800;letter-spacing:2px;color:${C.morado}">${esc(anuncio.cupon)}</div>
<div style="font-size:13px;color:${C.suave}">${anuncio.descuento ? `${esc(anuncio.descuento)} % de descuento` : ''}${anuncio.hasta ? ` · válido hasta el ${esc(fechaDia(anuncio.hasta))}` : ''}</div></div>`, C.moradoClaro, '#D8C6FA')
    : '';
  return {
    asunto: anuncio.titulo,
    html: plantilla({
      preheader: anuncio.mensaje?.slice(0, 90),
      contenido: `${img ? `<img src="${esc(img)}" width="544" alt="" style="display:block;width:100%;max-width:544px;border-radius:14px;margin:0 0 18px;background:${C.moradoClaro}">` : ''}
${h1(anuncio.titulo)}${p(`${nombre ? `Hola, ${esc(nombre)}. ` : ''}${esc(anuncio.mensaje).replace(/\n/g, '<br>')}`)}${cupon}
${anuncio.botonTexto ? boton(anuncio.botonTexto, urlPagina(anuncio.enlace || '/inicio'), anuncio.tipo === 'promocion' ? C.morado : C.azul) : ''}`,
      pie: `Recibes este correo porque activaste "Promociones y anuncios por correo" en tu cuenta. Para dejar de recibirlos, entra a <a href="${esc(urlPagina('/cuenta/notificaciones'))}" style="color:${C.azul}">Mi cuenta › Notificaciones</a>.`,
    }),
  };
}

// ---------- 6. Prueba de conexión ----------
export function correoPrueba() {
  return {
    asunto: 'Prueba de correo · Cel The End',
    html: plantilla({ preheader: 'El envío de correos funciona', contenido: `${h1('¡El envío de correos funciona!')}${p('Este es un correo de prueba enviado desde el panel de administración de Cel The End.')}` }),
  };
}
