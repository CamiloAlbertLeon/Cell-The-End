// ============================================================
// Backend SUPABASE (base de datos en línea, compartida)
// ============================================================
// Mismas operaciones que json-server (list/get/create/update/remove),
// pero contra las tablas de Supabase. Cada tabla guarda el registro
// completo en la columna "datos" (ver supabase/esquema.sql).
//
// Las fotos subidas desde el panel llegan como data URL; antes de
// guardar se suben a Storage y en la base de datos queda su enlace.
import { supabase, errorLegible } from './supabaseCliente.js';
import { BUCKET_IMAGENES } from './config.js';

// Nombre de la colección en la tienda -> nombre de la tabla
const TABLAS = {
  detallesPedido: 'detalles_pedido',
  planesFinanciamiento: 'planes_financiamiento',
  solicitudesVendedor: 'solicitudes_vendedor',
};
export const tabla = (coleccion) => TABLAS[coleccion] || coleccion;

const aRegistro = (fila) => (fila ? { ...fila.datos, id: Number(fila.id) } : null);

function fallar(error, porDefecto) {
  const e = new Error(errorLegible(error, porDefecto));
  e.causa = error;
  throw e;
}

// ---------- Fotos ----------
const yaSubidas = new Map(); // data URL -> enlace público (evita subir la misma foto dos veces)

async function subirFoto(dataUrl, carpeta) {
  if (yaSubidas.has(dataUrl)) return yaSubidas.get(dataUrl);
  const blob = await (await fetch(dataUrl)).blob();
  const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  const ruta = `${carpeta}/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET_IMAGENES).upload(ruta, blob, { contentType: blob.type, cacheControl: '31536000' });
  if (error) fallar(error, 'No se pudo subir una foto.');
  const url = supabase.storage.from(BUCKET_IMAGENES).getPublicUrl(ruta).data.publicUrl;
  yaSubidas.set(dataUrl, url);
  return url;
}

// Recorre el registro y cambia cada foto en data URL por su enlace en Storage
export async function subirFotosDe(valor, carpeta) {
  if (typeof valor === 'string') return valor.startsWith('data:image/') ? subirFoto(valor, carpeta) : valor;
  if (Array.isArray(valor)) return Promise.all(valor.map((v) => subirFotosDe(v, carpeta)));
  if (valor && typeof valor === 'object') {
    const salida = {};
    for (const [k, v] of Object.entries(valor)) salida[k] = await subirFotosDe(v, carpeta);
    return salida;
  }
  return valor;
}

// ---------- Filtros (igual que json-server) ----------
// { productoId: 3 } -> datos->>productoId = '3'      { id: [1, 2] } -> id in (1, 2)
function aplicarFiltros(consulta, filtros = {}) {
  let q = consulta;
  for (const [campo, valor] of Object.entries(filtros)) {
    if (valor === undefined || valor === null || valor === '') continue;
    const lista = (Array.isArray(valor) ? valor : [valor]).map(String);
    if (!lista.length) return null; // lista vacía: no hay resultados
    q = campo === 'id' ? q.in('id', lista.map(Number).filter(Number.isFinite)) : q.in(`datos->>${campo}`, lista);
  }
  return q;
}

const POR_PAGINA = 1000;

export const supabaseBackend = {
  modo: 'supabase',

  async list(coleccion, filtros = {}) {
    const filas = [];
    for (let desde = 0; ; desde += POR_PAGINA) {
      const q = aplicarFiltros(supabase.from(tabla(coleccion)).select('id,datos'), filtros);
      if (!q) return [];
      const { data, error } = await q.order('id').range(desde, desde + POR_PAGINA - 1);
      if (error) fallar(error, `No se pudo leer ${coleccion}.`);
      filas.push(...data);
      if (data.length < POR_PAGINA) break;
    }
    return filas.map(aRegistro);
  },

  async get(coleccion, id) {
    const { data, error } = await supabase.from(tabla(coleccion)).select('id,datos').eq('id', id).maybeSingle();
    if (error) fallar(error, `No se pudo leer ${coleccion}.`);
    if (!data) throw new Error(`No existe ${coleccion}/${id}`);
    return aRegistro(data);
  },

  async create(coleccion, registro) {
    const { id, _authId, ...resto } = registro;
    const fila = { datos: await subirFotosDe(resto, coleccion) };
    if (id !== undefined && id !== null) fila.id = id;
    if (_authId !== undefined) fila.auth_id = _authId;
    const { data, error } = await supabase.from(tabla(coleccion)).insert(fila).select('id,datos').single();
    if (error && error.code === '42501') {
      // Un visitante sin cuenta puede guardar (p. ej. agendar una cita) pero no leerlo de vuelta
      const { error: e2 } = await supabase.from(tabla(coleccion)).insert(fila);
      if (!e2) return { ...fila.datos, id: null };
    }
    if (error) fallar(error, `No se pudo guardar en ${coleccion}.`);
    return aRegistro(data);
  },

  // Solo cambia los campos enviados (como PATCH), en una sola operación
  async update(coleccion, id, cambios) {
    const { id: _ignorado, ...resto } = cambios;
    const { data, error } = await supabase.rpc('fusionar', { tabla: tabla(coleccion), fila: Number(id), cambios: await subirFotosDe(resto, coleccion) });
    if (error) fallar(error, `No se pudo actualizar ${coleccion}.`);
    return { ...data, id: Number(id) };
  },

  async remove(coleccion, id) {
    const { error } = await supabase.from(tabla(coleccion)).delete().eq('id', id);
    if (error) fallar(error, `No se pudo eliminar de ${coleccion}.`);
    return true;
  },

  // El cliente que paga no puede editar productos: el stock se descuenta en la base de datos
  async descontarStock(varianteId, cantidad) {
    const { error } = await supabase.rpc('descontar_stock', { variante: Number(varianteId), cantidad: Number(cantidad) });
    if (error) fallar(error, 'No se pudo actualizar el stock.');
  },

  // Ids de los usuarios con ciertos roles (para avisar a los admin sin poder ver sus cuentas)
  async idsDeRol(roles) {
    const { data, error } = await supabase.rpc('ids_de_rol', { roles: [].concat(roles) });
    if (error) fallar(error, 'No se pudo leer los usuarios.');
    return (data || []).map(Number);
  },
};
