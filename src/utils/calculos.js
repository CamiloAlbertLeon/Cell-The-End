// Cálculos de totales y financiamiento (mismos números en todas las pantallas).
import { COSTO_ENVIO, ENVIO_GRATIS_DESDE, PORCENTAJE_ITBIS } from '../services/config.js';

/**
 * cupon (opcional): { codigo, descuento (%), aplicaA ('todo' | categoría) }.
 * El descuento se aplica a los artículos de esa categoría (o a todos).
 */
export function calcularTotales(items, metodoEntrega = 'retiro', cupon = null) {
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const aplica = (i) => !cupon || cupon.aplicaA === 'todo' || !cupon.aplicaA || i.categoria === cupon.aplicaA;
  const base = cupon ? items.filter(aplica).reduce((s, i) => s + i.precio * i.cantidad, 0) : 0;
  const descuento = cupon ? Math.round(base * (Number(cupon.descuento) || 0) / 100) : 0;
  const envio = metodoEntrega === 'domicilio' && subtotal > 0 && subtotal < ENVIO_GRATIS_DESDE ? COSTO_ENVIO : 0;
  const total = subtotal - descuento + envio;
  const itbisIncluido = Math.round(total - total / (1 + PORCENTAJE_ITBIS));
  const cantidad = items.reduce((s, i) => s + i.cantidad, 0);
  return { subtotal, descuento, envio, total, itbisIncluido, cantidad, cuponAplicado: descuento > 0 ? cupon.codigo : null };
}

/**
 * Plan de financiamiento sobre un monto (en RD$).
 * plan = { meses, inicial (0.15 = 15%), recargo (0.08 = 8% sobre lo financiado) }
 */
export function calcularPlan(monto, plan) {
  if (!plan || !monto) return { inicial: 0, financiado: 0, totalFinanciado: 0, cuota: 0 };
  const inicial = Math.round(monto * plan.inicial);
  const financiado = monto - inicial;
  const conRecargo = Math.round(financiado * (1 + plan.recargo));
  const cuota = Math.round(conRecargo / plan.meses);
  return { inicial, financiado, totalFinanciado: inicial + conRecargo, cuota };
}

// Cuota más baja posible (para "desde RD$X/mes")
export function cuotaDesde(monto, planes = []) {
  if (!planes.length) return 0;
  return Math.min(...planes.map((p) => calcularPlan(monto, p).cuota));
}

/**
 * Una compra cuenta (en gastos del cliente, ventas y comisiones) solo si se pagó,
 * no se canceló y, si es financiada, el financiamiento fue aprobado.
 */
export function compraCompletada(p) {
  if (!p?.pagado || p.estado === 'cancelado') return false;
  return !p.financiamiento || p.financiamiento.estado === 'aprobado';
}
