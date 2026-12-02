// Formatos de dinero y fecha (República Dominicana).
// La moneda la fija PreferenciasContext con fijarMoneda().
import { TASA_USD } from '../services/config.js';

let monedaActual = 'DOP';
export function fijarMoneda(m) { monedaActual = m === 'USD' ? 'USD' : 'DOP'; }

const fDOP = new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'DOP', maximumFractionDigits: 0 });
const fUSD = new Intl.NumberFormat('es-DO', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });

// Los precios se guardan siempre en pesos dominicanos (RD$).
export function moneda(valorRD) {
  const n = Number(valorRD) || 0;
  return monedaActual === 'USD' ? fUSD.format(n / TASA_USD) : fDOP.format(n);
}

export function numero(n) { return new Intl.NumberFormat('es-DO').format(Number(n) || 0); }

export function fecha(iso, conHora = true) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-DO', {
    day: '2-digit', month: 'short', year: 'numeric',
    ...(conHora ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export function fechaRelativa(iso) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d < 30) return `hace ${d} ${d === 1 ? 'día' : 'días'}`;
  return fecha(iso, false);
}

export function iniciales(nombre = '') {
  return nombre.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';
}

// Deja visibles solo los últimos dígitos: "001-1234567-8" -> "•••-•••••67-8"
export function enmascarar(valor = '', visibles = 4) {
  const solo = String(valor).replace(/\D/g, '');
  if (!solo) return '';
  return '••••' + solo.slice(-visibles);
}

// Fecha de calendario "AAAA-MM-DD" (sin hora) → "28 nov 2026", sin correr un día por la zona horaria
export function fechaDia(ymd) {
  if (!ymd) return '—';
  const [a, m, d] = String(ymd).slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es-DO', { day: '2-digit', month: 'short', year: 'numeric' });
}
