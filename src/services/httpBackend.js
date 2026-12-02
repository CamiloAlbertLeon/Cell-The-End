// ============================================================
// Backend HTTP (json-server)
// ============================================================
// Habla con json-server, que lee y ESCRIBE el archivo db.json
// del proyecto. Cada colección de db.json es una ruta REST:
//   GET    /productos            -> lista
//   GET    /productos/3          -> uno
//   GET    /variantes?productoId=3
//   POST   /pedidos              -> crea (json-server asigna el id)
//   PATCH  /pedidos/7            -> actualiza campos
//   DELETE /pedidos/7            -> elimina

import { API_URL } from './config.js';

function construirQuery(filtros = {}) {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([campo, valor]) => {
    if (valor === undefined || valor === null || valor === '') return;
    (Array.isArray(valor) ? valor : [valor]).forEach((v) => params.append(campo, v));
  });
  const texto = params.toString();
  return texto ? `?${texto}` : '';
}

async function peticion(ruta, opciones = {}) {
  const resp = await fetch(`${API_URL}${ruta}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opciones,
  });
  if (!resp.ok) {
    throw new Error(`Error ${resp.status} en ${ruta}`);
  }
  return resp.status === 204 ? null : resp.json();
}

export const httpBackend = {
  modo: 'servidor',

  list: (nombre, filtros) => peticion(`/${nombre}${construirQuery(filtros)}`),

  get: (nombre, id) => peticion(`/${nombre}/${id}`),

  create: (nombre, datos) =>
    peticion(`/${nombre}`, { method: 'POST', body: JSON.stringify(datos) }),

  update: (nombre, id, cambios) =>
    peticion(`/${nombre}/${id}`, { method: 'PATCH', body: JSON.stringify(cambios) }),

  remove: async (nombre, id) => {
    await peticion(`/${nombre}/${id}`, { method: 'DELETE' });
    return true;
  },
};

// Comprueba si json-server responde (con un tiempo límite corto)
export async function servidorDisponible() {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), 1500);
  try {
    const resp = await fetch(`${API_URL}/sucursales?_limit=1`, { signal: control.signal });
    if (!resp.ok) return false;
    // Si /api no existe, algunos hostings devuelven index.html con 200:
    // verificamos que de verdad sea JSON.
    const tipo = resp.headers.get('content-type') || '';
    return tipo.includes('application/json');
  } catch {
    return false;
  } finally {
    clearTimeout(temporizador);
  }
}
