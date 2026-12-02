// Reglas de validación reutilizables para los formularios.
export const reglas = {
  requerido: (v) => (String(v ?? '').trim() ? '' : 'Este campo es obligatorio.'),
  nombre: (v) => (String(v ?? '').trim().length >= 3 ? '' : 'Escribe el nombre completo.'),
  correo: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? '').trim()) ? '' : 'Correo no válido.'),
  telefono: (v) => (/^\d{3}-?\d{3}-?\d{4}$/.test(String(v ?? '').trim()) ? '' : 'Formato: 809-555-1234'),
  clave: (v) => (String(v ?? '').length >= 6 ? '' : 'Mínimo 6 caracteres.'),
  cedula: (v) => (String(v ?? '').replace(/\D/g, '').length === 11 ? '' : 'La cédula tiene 11 dígitos (000-0000000-0).'),
  tarjeta: (v) => { const d = String(v ?? '').replace(/\D/g, ''); return d.length >= 13 && d.length <= 19 ? '' : 'Número de tarjeta no válido.'; },
  vencimientoTarjeta: (v) => {
    const m = String(v ?? '').match(/^(\d{2})\/(\d{2})$/);
    if (!m || +m[1] < 1 || +m[1] > 12) return 'Usa el formato MM/AA.';
    const fin = new Date(2000 + +m[2], +m[1], 0);
    return fin < new Date() ? 'La tarjeta está vencida.' : '';
  },
  cvv: (v) => (/^\d{3,4}$/.test(String(v ?? '')) ? '' : '3 o 4 dígitos.'),
  numeroPositivo: (v) => (Number(v) > 0 ? '' : 'Debe ser mayor que 0.'),
  enteroNoNegativo: (v) => (Number.isInteger(Number(v)) && Number(v) >= 0 && String(v) !== '' ? '' : 'Número entero ≥ 0.'),
};

// Aplica { campo: [reglas...] } y devuelve { campo: 'mensaje' } solo con los errores.
export function validar(datos, esquema) {
  const errores = {};
  for (const [campo, lista] of Object.entries(esquema)) {
    for (const r of lista) { const msg = r(datos[campo], datos); if (msg) { errores[campo] = msg; break; } }
  }
  return errores;
}

// Máscaras de escritura
export const mascaras = {
  tarjeta: (v) => v.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(),
  vencimiento: (v) => { const d = v.replace(/\D/g, '').slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; },
  cedula: (v) => { const d = v.replace(/\D/g, '').slice(0, 11); return [d.slice(0, 3), d.slice(3, 10), d.slice(10)].filter(Boolean).join('-'); },
  telefono: (v) => { const d = v.replace(/\D/g, '').slice(0, 10); return [d.slice(0, 3), d.slice(3, 6), d.slice(6)].filter(Boolean).join('-'); },
  soloNumeros: (v, max = 4) => v.replace(/\D/g, '').slice(0, max),
};
