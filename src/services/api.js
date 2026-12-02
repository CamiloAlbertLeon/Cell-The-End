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

let backendElegido = null;

// Se decide una sola vez, la primera vez que se pide un dato.
async function backend() {
  if (!backendElegido) {
    backendElegido = (async () => {
      const hayServidor = await servidorDisponible();
      const elegido = hayServidor ? httpBackend : localBackend;
      console.info(
        `[Cel The End] Modo de datos: ${elegido.modo === 'servidor'
          ? 'json-server (se guarda en db.json)'
          : 'local (se guarda en el navegador)'}`
      );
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
  // Solo disponible en modo local: reinicia los datos de la demo
  reset: async () => {
    const b = await backend();
    if (b.reset) return b.reset();
    return false;
  },
};
