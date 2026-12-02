// ============================================================
// PEDIDOS y DETALLES DE PEDIDO
// ============================================================
// Pedido {
//   id, codigo, fecha, estado, pagado, fechaPago,
//   clienteId,            // usuario logueado (null si compra como invitado)
//   vendedorId, canal,    // venta en sucursal ("sucursal") o en línea ("web")
//   cliente { nombre, telefono, correo }, entrega { metodo, sucursalId, direccion, ciudad, referencia },
//   subtotal, envio, total,
//   pago { metodo: tarjeta|efectivo|financiamiento, ultimos4 },
//   financiamiento: null | { planId, meses, inicial, cuota, totalFinanciado, estado, solicitante{...} }
// }
// DetallePedido { id, pedidoId, productoId, varianteId, nombreProducto, nombreVariante, imagen,
//                 precioUnitario, cantidad, subtotal }
//
// Datos sensibles: de la tarjeta, la cédula y la cuenta bancaria SOLO se
// guardan los últimos dígitos (db.json se sube a GitHub).
import { api } from './api.js';
import { avisarCompra, avisarEstado, avisarFinanciamiento } from './correoService.js';
import { validarCupon } from './anunciosService.js';
import { calcularTotales, calcularPlan } from '../utils/calculos.js';
import { notificar, notificarRol } from './notificacionesService.js';
import { ESTADOS_PEDIDO, ESTADOS_FINANCIAMIENTO } from './config.js';

const CLAVE_INVITADO = 'celtheend_pedidos_invitado';

function generarCodigo() {
  const f = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `CTE-${String(f.getFullYear()).slice(2)}${p(f.getMonth() + 1)}${p(f.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
}

async function verificarStock(lineas) {
  const problemas = [];
  for (const l of lineas) {
    const v = await api.get('variantes', l.varianteId);
    if (v.stock < l.cantidad) problemas.push(`${l.nombreProducto} (${l.nombreVariante}): solo quedan ${v.stock}`);
  }
  return problemas;
}

/**
 * Crea el pedido en estado "pendiente".
 * items: [{ productoId, varianteId, nombre, nombreVariante, precio, cantidad }]
 * pago: { metodo, ultimos4 }
 * plan: plan de financiamiento elegido (o null) · solicitante: datos ya enmascarados
 */
export async function crearPedido({ cliente, entrega, items, clienteId = null, vendedorId = null, canal = 'web', pago, plan = null, solicitante = null, cupon = null }) {
  if (!items.length) throw new Error('El carrito está vacío.');
  if (canal === 'web' && !clienteId) throw new Error('Inicia sesión para comprar.');
  const lineas = items.map((i) => ({
    productoId: i.productoId, varianteId: i.varianteId, nombreProducto: i.nombre, nombreVariante: i.nombreVariante, imagen: i.imagen || null,
    precioUnitario: i.precio, cantidad: i.cantidad, subtotal: i.precio * i.cantidad,
  }));
  const problemas = await verificarStock(lineas);
  if (problemas.length) throw new Error(`No hay stock suficiente:\n${problemas.join('\n')}`);

  // El cupón se vuelve a validar aquí (no se confía en lo que manda la pantalla)
  let cuponValido = null;
  if (cupon) cuponValido = await validarCupon(typeof cupon === 'string' ? cupon : cupon.codigo);
  const productos = await api.list('productos', { id: [...new Set(items.map((i) => i.productoId))] });
  const conCategoria = items.map((i) => ({ ...i, categoria: i.categoria || productos.find((p) => String(p.id) === String(i.productoId))?.categoria }));
  const t = calcularTotales(conCategoria, entrega?.metodo, cuponValido);
  let financiamiento = null;
  if (plan) {
    const c = calcularPlan(t.total, plan);
    financiamiento = { planId: plan.id, meses: plan.meses, inicial: c.inicial, cuota: c.cuota, totalFinanciado: c.totalFinanciado, estado: 'en_revision', solicitante };
  }
  const pedido = await api.create('pedidos', {
    codigo: generarCodigo(), fecha: new Date().toISOString(), estado: 'pendiente', pagado: false, fechaPago: null,
    clienteId, vendedorId, canal, cliente, entrega, subtotal: t.subtotal, descuento: t.descuento, cupon: t.cuponAplicado, envio: t.envio, total: t.total, pago, financiamiento,
  });
  for (const l of lineas) await api.create('detallesPedido', { ...l, pedidoId: pedido.id });
  if (!clienteId && canal === 'web') recordarInvitado(pedido.id);
  return pedido;
}

/** Registra el pago: marca pagado (o pagada la inicial) y descuenta stock. */
export async function pagarPedido(id) {
  const pedido = await api.get('pedidos', id);
  if (pedido.pagado) return pedido;
  const detalles = await api.list('detallesPedido', { pedidoId: id });
  const problemas = await verificarStock(detalles);
  if (problemas.length) throw new Error(`No se pudo completar el pago. ${problemas.join(' · ')}`);
  for (const d of detalles) {
    await api.descontarStock(d.varianteId, d.cantidad);
  }
  const actualizado = await api.update('pedidos', id, { estado: 'pagado', pagado: true, fechaPago: new Date().toISOString() });
  if (pedido.canal === 'web') {
    const productos = await api.list('productos', { id: detalles.map((d) => d.productoId) });
    const vendedores = [...new Set(productos.filter((x) => x.vendedorId).map((x) => x.vendedorId))];
    for (const vid of vendedores) {
      const nombres = detalles.filter((d) => productos.some((x) => String(x.id) === String(d.productoId) && x.vendedorId === vid)).map((d) => d.nombreProducto).join(', ');
      await notificar(vid, { titulo: 'Vendiste en línea', mensaje: `${pedido.cliente.nombre} compró ${nombres} (${pedido.codigo}).`, tipo: 'exito', enlace: '/ventas/historial', categoria: 'pedidos' });
    }
  }
  if (pedido.financiamiento) {
    await notificar(pedido.clienteId, { titulo: 'Financiamiento en revisión', mensaje: `Recibimos la inicial del pedido ${pedido.codigo}. Te respondemos en 24 horas.`, tipo: 'aviso', enlace: '/mis-pedidos', categoria: 'pagos' });
    await notificarRol(['admin'], { titulo: 'Financiamiento por revisar', mensaje: `${pedido.cliente.nombre} solicitó financiar el pedido ${pedido.codigo}.`, tipo: 'aviso', enlace: '/admin/pedidos' });
    if (pedido.vendedorId) await notificar(pedido.vendedorId, { titulo: 'Crédito enviado a revisión', mensaje: `La solicitud de ${pedido.cliente.nombre} (${pedido.codigo}) pasó a administración.`, tipo: 'info', enlace: '/ventas/financiamientos' });
  } else {
    await notificar(pedido.clienteId, { titulo: 'Pago recibido', mensaje: `Tu pedido ${pedido.codigo} fue pagado. Te avisaremos cuando esté listo.`, tipo: 'exito', enlace: '/mis-pedidos', categoria: 'pagos' });
  }
  // Correo con los datos de la compra (no bloquea ni rompe la compra si falla)
  avisarCompra({ ...actualizado, detalles }).catch(() => {});
  return actualizado;
}

export async function obtenerPedido(id) {
  const [pedido, detalles] = await Promise.all([api.get('pedidos', id), api.list('detallesPedido', { pedidoId: id })]);
  return { ...pedido, detalles };
}

/** ids (invitado) · clienteId (cliente) · vendedorId (ventas) · nada (admin = todos) */
export async function listarPedidos({ ids, clienteId, vendedorId } = {}) {
  let pedidos;
  if (ids) { if (!ids.length) return []; pedidos = await api.list('pedidos', { id: ids }); }
  else if (clienteId) pedidos = await api.list('pedidos', { clienteId });
  else pedidos = await api.list('pedidos');
  const todos = await api.list('detallesPedido');
  let lista = pedidos.map((p) => ({ ...p, detalles: todos.filter((d) => String(d.pedidoId) === String(p.id)) }));
  if (vendedorId && !ids && !clienteId) {
    // Ventas del vendedor: las que registró en sucursal + compras en línea de SUS productos
    const suyos = (await api.list('productos')).filter((x) => String(x.vendedorId) === String(vendedorId)).map((x) => String(x.id));
    lista = lista.flatMap((p) => {
      if (String(p.vendedorId) === String(vendedorId)) return [{ ...p, montoVendedor: p.total }];
      const lineas = p.detalles.filter((d) => suyos.includes(String(d.productoId)));
      return lineas.length && p.canal === 'web' ? [{ ...p, montoVendedor: lineas.reduce((s, d) => s + d.subtotal, 0) }] : [];
    });
  }
  return lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

export { compraCompletada } from '../utils/calculos.js';

// Si un pedido pagado se cancela (o se rechaza su financiamiento), los equipos vuelven al stock
async function devolverStock(pedido) {
  if (!pedido.pagado || pedido.stockDevuelto) return false;
  const detalles = await api.list('detallesPedido', { pedidoId: pedido.id });
  for (const d of detalles) {
    try {
      const v = await api.get('variantes', d.varianteId);
      await api.update('variantes', d.varianteId, { stock: (Number(v.stock) || 0) + d.cantidad });
    } catch { /* variante borrada o sin permiso: se sigue con las demás */ }
  }
  await api.update('pedidos', pedido.id, { stockDevuelto: true });
  return true;
}

export async function cambiarEstadoPedido(id, estado) {
  if (estado === 'cancelado') await devolverStock(await api.get('pedidos', id));
  const p = await api.update('pedidos', id, { estado });
  avisarEstado(p, estado).catch(() => {});
  await notificar(p.clienteId, { titulo: `Pedido ${ESTADOS_PEDIDO[estado]?.nombre.toLowerCase() || estado}`, mensaje: `Tu pedido ${p.codigo} ahora está: ${ESTADOS_PEDIDO[estado]?.nombre || estado}.`, tipo: estado === 'cancelado' ? 'error' : 'info', enlace: '/mis-pedidos', categoria: 'pedidos' });
  return p;
}

/** Solo el administrador (departamento de crédito) puede aprobar o rechazar. */
export async function resolverFinanciamiento(id, estado, usuario) {
  if (usuario?.rol !== 'admin') throw new Error('Solo administración puede aprobar o rechazar financiamientos.');
  const p = await api.get('pedidos', id);
  // Sin financiamiento no hay venta: el pedido se cancela y los equipos vuelven al stock
  if (estado === 'rechazado') await devolverStock(p);
  const act = await api.update('pedidos', id, { financiamiento: { ...p.financiamiento, estado }, ...(estado === 'rechazado' ? { estado: 'cancelado' } : {}) });
  avisarFinanciamiento(act, estado).catch(() => {});
  await notificar(p.clienteId, { titulo: `Financiamiento ${ESTADOS_FINANCIAMIENTO[estado].nombre.toLowerCase()}`, mensaje: estado === 'aprobado' ? `Tu financiamiento del pedido ${p.codigo} fue aprobado. Pagarás ${p.financiamiento.meses} cuotas.` : `Tu financiamiento del pedido ${p.codigo} no fue aprobado. Comunícate con tu sucursal.`, tipo: estado === 'aprobado' ? 'exito' : 'error', enlace: '/mis-pedidos', categoria: 'pagos' });
  if (p.vendedorId) await notificar(p.vendedorId, { titulo: `Crédito ${ESTADOS_FINANCIAMIENTO[estado].nombre.toLowerCase()}`, mensaje: `Administración resolvió el financiamiento de ${p.cliente.nombre} (${p.codigo}).`, tipo: estado === 'aprobado' ? 'exito' : 'error', enlace: '/ventas/financiamientos' });
  return act;
}

export function idsPedidosInvitado() {
  try { return JSON.parse(localStorage.getItem(CLAVE_INVITADO)) || []; } catch { return []; }
}
function recordarInvitado(id) {
  try { const ids = idsPedidosInvitado(); if (!ids.includes(id)) localStorage.setItem(CLAVE_INVITADO, JSON.stringify([...ids, id])); } catch { /* sin localStorage */ }
}
