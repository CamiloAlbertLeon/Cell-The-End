// ============================================================
// Backend LOCAL (respaldo sin servidor)
// ============================================================
// Se usa cuando json-server no está corriendo, por ejemplo al
// publicar la tienda en GitHub Pages.
//
// La primera vez copia el contenido de db.json al localStorage
// del navegador. A partir de ahí lee y escribe ahí, imitando las
// mismas operaciones que json-server (list/get/create/update/remove).

// Se usa db.semilla.json (copia limpia) para que el build no arrastre
// pedidos de prueba hechos con json-server.
import semilla from '../../db.semilla.json';
import { CLAVE_DB_LOCAL, VERSION_DB_LOCAL } from './config.js';

// Copia en memoria por si el navegador bloquea localStorage
// (modo privado estricto, iframes, etc.).
let memoria = null;

function clonar(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function leerDB() {
  if (memoria) return memoria;
  try {
    const guardado = localStorage.getItem(CLAVE_DB_LOCAL);
    if (guardado) {
      const datos = JSON.parse(guardado);
      if (datos._version === VERSION_DB_LOCAL) {
        memoria = datos;
        return memoria;
      }
    }
  } catch {
    // localStorage no disponible: seguimos con la semilla en memoria
  }
  memoria = { ...clonar(semilla), _version: VERSION_DB_LOCAL };
  guardarDB();
  return memoria;
}

function guardarDB() {
  try {
    localStorage.setItem(CLAVE_DB_LOCAL, JSON.stringify(memoria));
  } catch (e) {
    // Sin espacio (p. ej. muchas imágenes) o sin localStorage: los datos
    // solo duran mientras la pestaña esté abierta.
    console.warn('[Cel The End] No se pudo guardar en el navegador:', e?.name);
  }
}

function coleccion(nombre) {
  const db = leerDB();
  if (!Array.isArray(db[nombre])) db[nombre] = [];
  return db[nombre];
}

// Compara un registro con los filtros, igual que json-server:
// { productoId: 3 }            -> productoId === 3
// { id: [1, 2, 5] }            -> id es 1, 2 o 5
function cumpleFiltros(registro, filtros) {
  return Object.entries(filtros).every(([campo, valor]) => {
    if (valor === undefined || valor === null || valor === '') return true;
    const lista = Array.isArray(valor) ? valor : [valor];
    return lista.some((v) => String(registro[campo]) === String(v));
  });
}

// Pequeña espera para que el modo local se sienta como un servidor real
const espera = (ms = 120) => new Promise((r) => setTimeout(r, ms));

export const localBackend = {
  modo: 'local',

  async list(nombre, filtros = {}) {
    await espera();
    return clonar(coleccion(nombre).filter((r) => cumpleFiltros(r, filtros)));
  },

  async get(nombre, id) {
    await espera();
    const encontrado = coleccion(nombre).find((r) => String(r.id) === String(id));
    if (!encontrado) throw new Error(`No existe ${nombre}/${id}`);
    return clonar(encontrado);
  },

  async create(nombre, datos) {
    await espera();
    const lista = coleccion(nombre);
    const nuevoId = lista.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1;
    const registro = { ...datos, id: nuevoId };
    lista.push(registro);
    guardarDB();
    return clonar(registro);
  },

  async update(nombre, id, cambios) {
    await espera();
    const lista = coleccion(nombre);
    const i = lista.findIndex((r) => String(r.id) === String(id));
    if (i === -1) throw new Error(`No existe ${nombre}/${id}`);
    lista[i] = { ...lista[i], ...cambios, id: lista[i].id };
    guardarDB();
    return clonar(lista[i]);
  },

  async remove(nombre, id) {
    await espera();
    const db = leerDB();
    db[nombre] = coleccion(nombre).filter((r) => String(r.id) !== String(id));
    guardarDB();
    return true;
  },

  // Vuelve a copiar db.json (útil para reiniciar la demo)
  async reset() {
    memoria = { ...clonar(semilla), _version: VERSION_DB_LOCAL };
    guardarDB();
    return true;
  },
};
