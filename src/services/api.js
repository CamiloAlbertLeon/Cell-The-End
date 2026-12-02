// ============================================================
// API — la ÚNICA puerta de entrada a los datos
// ============================================================
// Ninguna página llama a fetch() ni a localStorage para los datos:
// todas usan estas cinco funciones. Así:
//   1) Da igual si los datos vienen de json-server o del navegador.
//   2) La Parte 2 (usuarios, admin, notificaciones) solo tiene que
//      usar las mismas funciones con otras colecciones.
//
//   api.list('variantes', { productoId: 3 })
//   api.get('productos', 3)
//   api.create('pedidos', {...})
//   api.update('pedidos', 7, { estado: 'pagado' })
//   api.remove('productos', 3)

import { httpBackend, servidorDisponible } from './httpBackend.js';
import { localBackend } from './localBackend.js';
import { supabaseBackend } from './supabaseBackend.js';
import { USA_SUPABASE } from './config.js';

let backendElegido = null;

// Se decide una sola vez, la primera vez que se pide un dato.
async function backend() {
  if (!backendElegido) {
    backendElegido = (async () => {
      // 1) Supabase si está configurado (datos compartidos por todos los visitantes)
      // 2) json-server si está corriendo (npm run dev, se guarda en db.json)
      // 3) el navegador (sin servidor)
      const elegido = USA_SUPABASE ? supabaseBackend : (await servidorDisponible()) ? httpBackend : localBackend;
      const textos = { supabase: 'Supabase (base de datos en línea)', servidor: 'json-server (se guarda en db.json)', local: 'local (se guarda en el navegador)' };
      console.info(`[Cel The End] Modo de datos: ${textos[elegido.modo] || elegido.modo}`);
      return elegido;
    })();
  }
  return backendElegido;
}

export const api = {
  list: async (coleccion, filtros) => (await backend()).list(coleccion, filtros),
  get: async (coleccion, id) => (await backend()).get(coleccion, id),
  create: async (coleccion, datos) => (await backend()).create(coleccion, datos),
  update: async (coleccion, id, cambios) => (await backend()).update(coleccion, id, cambios),
  remove: async (coleccion, id) => (await backend()).remove(coleccion, id),
  modo: async () => (await backend()).modo,
  // Descuenta stock al pagar (en Supabase lo hace la base de datos)
  descontarStock: async (varianteId, cantidad) => {
    const b = await backend();
    if (b.descontarStock) return b.descontarStock(varianteId, cantidad);
    const v = await b.get('variantes', varianteId);
    return b.update('variantes', varianteId, { stock: Math.max(0, (Number(v.stock) || 0) - cantidad) });
  },
  // Ids de los usuarios con esos roles (p. ej. todos los admin)
  idsDeRol: async (roles) => {
    const b = await backend();
    if (b.idsDeRol) return b.idsDeRol(roles);
    const lista = [].concat(roles);
    return (await b.list('usuarios')).filter((u) => lista.includes(u.rol)).map((u) => u.id);
  },
  // Solo disponible en modo local: reinicia los datos de la demo
  reset: async () => {
    const b = await backend();
    if (b.reset) return b.reset();
    return false;
  },
};
