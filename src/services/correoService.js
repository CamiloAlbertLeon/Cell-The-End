// ============================================================
// CORREO — envío con EmailJS (funciona sin servidor, también en
// GitHub Pages) y bandeja de salida guardada en db.json → "correos".
//
// Claves (públicas por diseño de EmailJS):
//   1) Variables de entorno al compilar: VITE_EMAILJS_SERVICE_ID,
//      VITE_EMAILJS_TEMPLATE_ID, VITE_EMAILJS_PUBLIC_KEY  (recomendado)
//   2) O las que el admin guarde en Panel admin › Correos.
// Sin claves, los correos quedan como "simulados" en la bandeja de
// salida para poder revisarlos (modo de prueba).
//
// Correo { id, para, nombre, asunto, html, tipo, ref, estado
//          (enviado|simulado|error), error, fecha }
// ============================================================
import { api } from './api.js';
import { CORREO_SOPORTE, NOMBRE_TIENDA } from './config.js';
import * as P from './plantillasCorreo.js';

const URL_EMAILJS = 'https://api.emailjs.com/api/v1.0/email/send';
const MAX_HISTORIAL = 150; // la bandeja guarda los últimos N correos

const ENV = {
  serviceId: import.meta.env.VITE_EMAILJS_SERVICE_ID || '',
  templateId: import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '',
  publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '',
};
export const clavesEnEntorno = () => Boolean(ENV.serviceId && ENV.templateId && ENV.publicKey);

export const AUTOMATICOS = {
  compra: { nombre: 'Confirmación de compra', descripcion: 'Comprobante con los artículos, totales, entrega y pago. Se envía siempre al completar una compra.' },
  estado: { nombre: 'Estado del pedido', descripcion: 'Cuando el pedido se prepara, se envía, está listo para retirar, se entrega o se cancela.' },
  financiamiento: { nombre: 'Respuesta del financiamiento', descripcion: 'Cuando administración aprueba o rechaza un crédito.' },
  bienvenida: { nombre: 'Bienvenida', descripcion: 'Al crear una cuenta nueva.' },
};
const CONFIG_INICIAL = { serviceId: '', templateId: '', publicKey: '', remitente: NOMBRE_TIENDA, automaticos: { compra: true, estado: true, financiamiento: true, bienvenida: true } };

export async function obtenerConfigCorreo() {
  let guardada = null;
  try { guardada = (await api.get('configuracion', 1))?.correo; } catch { /* aún no existe */ }
  const c = { ...CONFIG_INICIAL, ...(guardada || {}), automaticos: { ...CONFIG_INICIAL.automaticos, ...(guardada?.automaticos || {}) } };
  if (clavesEnEntorno()) Object.assign(c, ENV, { origen: 'entorno' });
  else c.origen = c.serviceId && c.templateId && c.publicKey ? 'panel' : 'ninguno';
  return c;
}
export const correoConectado = (c) => Boolean(c?.serviceId && c?.templateId && c?.publicKey);

export async function guardarConfigCorreo(cambios, usuario) {
  if (usuario?.rol !== 'admin') throw new Error('Solo el administrador puede cambiar la configuración de correo.');
  let actual = null;
  try { actual = await api.get('configuracion', 1); } catch { /* no existe */ }
  const correo = { ...CONFIG_INICIAL, ...(actual?.correo || {}), ...cambios };
  return actual ? api.update('configuracion', 1, { correo }) : api.create('configuracion', { id: 1, correo });
}

async function recortarHistorial() {
  const todos = await api.list('correos');
  if (todos.length <= MAX_HISTORIAL) return;
  const viejos = todos.sort((a, b) => new Date(a.fecha) - new Date(b.fecha)).slice(0, todos.length - MAX_HISTORIAL);
  for (const c of viejos) await api.remove('correos', c.id);
}

async function enviarPorEmailJS(cfg, { para, nombre, asunto, html }) {
  const r = await fetch(URL_EMAILJS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: cfg.serviceId, template_id: cfg.templateId, user_id: cfg.publicKey,
      template_params: { para, nombre: nombre || '', asunto, html, remitente: cfg.remitente || NOMBRE_TIENDA, responder_a: CORREO_SOPORTE },
    }),
  });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200) || `Error ${r.status}`);
}

/** Envía (o simula) un correo y lo deja en la bandeja de salida. Nunca lanza error. */
export async function enviarCorreo({ para, nombre = '', asunto, html, tipo = 'general', ref = null }) {
  if (!para || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(para)) return null;
  const cfg = await obtenerConfigCorreo();
  const registro = await api.create('correos', { para, nombre, asunto, html, tipo, ref, estado: 'pendiente', error: null, fecha: new Date().toISOString() });
  let estado = 'simulado'; let error = null;
  if (correoConectado(cfg)) {
    try { await enviarPorEmailJS(cfg, { para, nombre, asunto, html }); estado = 'enviado'; }
    catch (e) { estado = 'error'; error = e.message; }
  }
  const final = await api.update('correos', registro.id, { estado, error });
  recortarHistorial().catch(() => {});
  return final;
}

export async function reintentarCorreo(id) {
  const c = await api.get('correos', id);
  const cfg = await obtenerConfigCorreo();
  if (!correoConectado(cfg)) throw new Error('Conecta EmailJS para enviar correos reales.');
  try { await enviarPorEmailJS(cfg, c); return api.update('correos', id, { estado: 'enviado', error: null, fecha: new Date().toISOString() }); }
  catch (e) { await api.update('correos', id, { estado: 'error', error: e.message }); throw e; }
}

export async function listarCorreos() {
  return (await api.list('correos')).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

export async function enviarPrueba(usuario) {
  const { asunto, html } = P.correoPrueba();
  return enviarCorreo({ para: usuario.correo, nombre: usuario.nombre, asunto, html, tipo: 'prueba' });
}

// ---------- Correos automáticos (los llaman los demás servicios) ----------
const prefiere = (u, cat) => !u || u.correos?.[cat] !== false; // por defecto sí (avisos de pedidos/pagos)

async function conDatos(pedido) {
  const detalles = pedido.detalles || await api.list('detallesPedido', { pedidoId: pedido.id });
  let sucursalNombre = null;
  if (pedido.entrega?.sucursalId) { try { sucursalNombre = (await api.get('sucursales', pedido.entrega.sucursalId))?.nombre; } catch { /* */ } }
  return { ...pedido, detalles, entrega: { ...pedido.entrega, sucursalNombre } };
}

export async function avisarCompra(pedido) {
  const cfg = await obtenerConfigCorreo();
  if (!cfg.automaticos.compra || !pedido.cliente?.correo) return null;
  const { asunto, html } = P.correoCompra(await conDatos(pedido));
  return enviarCorreo({ para: pedido.cliente.correo, nombre: pedido.cliente.nombre, asunto, html, tipo: 'compra', ref: pedido.codigo });
}

export async function avisarEstado(pedido, estado) {
  const cfg = await obtenerConfigCorreo();
  if (!cfg.automaticos.estado || !pedido.cliente?.correo || !['preparando', 'enviado', 'listo_retiro', 'entregado', 'cancelado'].includes(estado)) return null;
  let u = null; if (pedido.clienteId) { try { u = await api.get('usuarios', pedido.clienteId); } catch { /* */ } }
  if (!prefiere(u, 'pedidos')) return null;
  const { asunto, html } = P.correoEstado(pedido, estado);
  return enviarCorreo({ para: pedido.cliente.correo, nombre: pedido.cliente.nombre, asunto, html, tipo: 'estado', ref: pedido.codigo });
}

export async function avisarFinanciamiento(pedido, estado) {
  const cfg = await obtenerConfigCorreo();
  if (!cfg.automaticos.financiamiento || !pedido.cliente?.correo) return null;
  let u = null; if (pedido.clienteId) { try { u = await api.get('usuarios', pedido.clienteId); } catch { /* */ } }
  if (!prefiere(u, 'pagos')) return null;
  const { asunto, html } = P.correoFinanciamiento(pedido, estado);
  return enviarCorreo({ para: pedido.cliente.correo, nombre: pedido.cliente.nombre, asunto, html, tipo: 'financiamiento', ref: pedido.codigo });
}

// Respuesta a una solicitud para vender (siempre se avisa: es la respuesta que espera)
export async function avisarSolicitud(solicitud, aprobada, mensaje) {
  if (!solicitud.correo) return null;
  const { asunto, html } = P.correoSolicitud(solicitud, aprobada, mensaje);
  return enviarCorreo({ para: solicitud.correo, nombre: solicitud.nombre, asunto, html, tipo: 'solicitud', ref: `solicitud-${solicitud.id}` });
}

// Cambio de fecha o cancelación de una visita agendada
export async function avisarCita(cita, tipo, mensaje, sucursal) {
  if (!cita.correo) return null;
  const { asunto, html } = P.correoCita(cita, tipo, mensaje, sucursal);
  return enviarCorreo({ para: cita.correo, nombre: cita.nombre, asunto, html, tipo: 'cita', ref: `cita-${cita.id}` });
}

export async function avisarBienvenida(usuario) {
  const cfg = await obtenerConfigCorreo();
  if (!cfg.automaticos.bienvenida) return null;
  const { asunto, html } = P.correoBienvenida(usuario);
  return enviarCorreo({ para: usuario.correo, nombre: usuario.nombre, asunto, html, tipo: 'bienvenida' });
}
