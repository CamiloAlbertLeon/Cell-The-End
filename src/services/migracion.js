// ============================================================
// Pasar los datos de db.json a Supabase (se usa una sola vez)
// ============================================================
// 1) Crea en Supabase Auth una cuenta por cada usuario de db.json, con su
//    misma contraseña (así admin123 / admin123 sigue funcionando).
// 2) Entra como el admin y copia cada colección con sus mismos ids.
// 3) Las fotos guardadas como data URL se suben a Storage.
import { createClient } from '@supabase/supabase-js';
import semilla from '../../db.semilla.json';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { supabase, errorLegible } from './supabaseCliente.js';
import { httpBackend, servidorDisponible } from './httpBackend.js';
import { tabla, subirFotosDe } from './supabaseBackend.js';

// En este orden (los usuarios van aparte, primero)
const COLECCIONES = ['sucursales', 'planesFinanciamiento', 'productos', 'variantes', 'pedidos', 'detallesPedido',
  'notificaciones', 'solicitudesVendedor', 'citas', 'anuncios', 'correos', 'configuracion'];

const NOMBRES = {
  sucursales: 'Sucursales', planesFinanciamiento: 'Planes de financiamiento', productos: 'Productos', variantes: 'Variantes',
  pedidos: 'Pedidos', detallesPedido: 'Artículos de pedidos', notificaciones: 'Notificaciones', solicitudesVendedor: 'Solicitudes de vendedor',
  citas: 'Citas', anuncios: 'Anuncios', correos: 'Correos enviados', configuracion: 'Configuración', usuarios: 'Usuarios',
};
export const nombreColeccion = (c) => NOMBRES[c] || c;

// De dónde se leen los datos: db.json (si json-server está corriendo) o la copia limpia
export async function leerFuente() {
  if (await servidorDisponible()) {
    const datos = {};
    for (const c of ['usuarios', ...COLECCIONES]) {
      try { datos[c] = await httpBackend.list(c); } catch { datos[c] = []; }
    }
    return { origen: 'db.json', datos };
  }
  return { origen: 'db.semilla.json', datos: JSON.parse(JSON.stringify(semilla)) };
}

export async function estadoSupabase() {
  const { data, error } = await supabase.rpc('estado_tienda');
  if (error) throw new Error(/estado_tienda|function|schema cache/i.test(error.message)
    ? 'Falta correr el script supabase/esquema.sql en el SQL Editor de Supabase.'
    : errorLegible(error));
  return data;
}

const sinId = ({ id, ...resto }) => resto;
const sinClave = ({ clave, ...resto }) => resto;

// Ids que ya están en Supabase (para poder seguir si una copia anterior se cortó)
async function idsExistentes(coleccion) {
  const ids = new Set();
  for (let desde = 0; ; desde += 1000) {
    const { data, error } = await supabase.from(tabla(coleccion)).select('id').order('id').range(desde, desde + 999);
    if (error) throw new Error(`${nombreColeccion(coleccion)}: ${errorLegible(error)}`);
    data.forEach((f) => ids.add(Number(f.id)));
    if (data.length < 1000) break;
  }
  return ids;
}

async function insertarEnTandas(coleccion, filas, onPaso) {
  for (let i = 0; i < filas.length; i += 50) {
    const { error } = await supabase.from(tabla(coleccion)).insert(filas.slice(i, i + 50));
    if (error) throw new Error(`${nombreColeccion(coleccion)}: ${errorLegible(error)}`);
    onPaso?.({ coleccion, hechos: Math.min(i + 50, filas.length), total: filas.length });
  }
}

/**
 * Copia todo a Supabase. onPaso recibe { texto } o { coleccion, hechos, total }.
 * Devuelve { usuarios: [...], sinCuenta: [{ correo, motivo }] }.
 */
export async function migrar(datos, onPaso = () => {}) {
  const usuarios = datos.usuarios || [];
  const admin = usuarios.find((u) => u.rol === 'admin' && u.correo && u.clave);
  if (!admin) throw new Error('No hay ningún usuario admin con correo y contraseña en los datos.');

  // Cliente aparte para crear las cuentas sin cambiar la sesión principal
  const aparte = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'celtheend-migracion' },
  });

  const authIds = {};
  const sinCuenta = [];
  for (const u of usuarios) {
    onPaso({ texto: `Creando la cuenta de ${u.correo}…` });
    if (!u.correo || !u.clave || u.clave.length < 6) { sinCuenta.push({ correo: u.correo || `usuario ${u.id}`, motivo: 'contraseña de menos de 6 caracteres' }); continue; }
    let { data, error } = await aparte.auth.signUp({ email: u.correo, password: u.clave, options: { data: { nombre: u.nombre } } });
    // Si la cuenta ya existía (se corrió antes), se entra con ella para saber su id
    if (error && /already|registered|exists/i.test(error.message)) ({ data, error } = await aparte.auth.signInWithPassword({ email: u.correo, password: u.clave }));
    if (error || !data?.user || (data.user.identities && data.user.identities.length === 0 && !data.session)) {
      sinCuenta.push({ correo: u.correo, motivo: error?.message || 'Supabase no devolvió la cuenta (¿"Confirm email" sigue activado?)' });
      continue;
    }
    authIds[u.id] = data.user.id;
    await aparte.auth.signOut().catch(() => {});
  }
  if (!authIds[admin.id]) throw new Error(`No se pudo crear la cuenta del admin (${admin.correo}). ${sinCuenta.find((x) => x.correo === admin.correo)?.motivo || ''}`);

  // Entrar como admin: desde aquí todo se guarda con sus permisos
  onPaso({ texto: `Entrando como ${admin.correo}…` });
  const { error: eLogin } = await supabase.auth.signInWithPassword({ email: admin.correo, password: admin.clave });
  if (eLogin) throw new Error(`No se pudo entrar como admin: ${eLogin.message}`);

  // El admin primero (el primer admin de la tienda puede crearse a sí mismo)
  onPaso({ texto: 'Guardando usuarios…' });
  const filaUsuario = async (u) => ({ id: u.id, datos: await subirFotosDe(sinClave(sinId(u)), 'usuarios'), auth_id: authIds[u.id] || null });
  const { data: perfilAdmin } = await supabase.from('usuarios').select('id').eq('auth_id', authIds[admin.id]).maybeSingle();
  if (!perfilAdmin) {
    const { error: eAdmin } = await supabase.from('usuarios').insert(await filaUsuario(admin));
    if (eAdmin) throw new Error(`Usuarios: ${errorLegible(eAdmin)}`);
  }
  const usuariosYa = await idsExistentes('usuarios');
  const resto = [];
  for (const u of usuarios.filter((x) => x !== admin && !usuariosYa.has(Number(x.id)))) resto.push(await filaUsuario(u));
  if (resto.length) await insertarEnTandas('usuarios', resto, onPaso);

  // Las demás colecciones, con sus fotos subidas a Storage.
  // Si una copia anterior se cortó, solo se agregan los registros que faltan.
  for (const c of COLECCIONES) {
    const ya = await idsExistentes(c);
    const lista = (datos[c] || []).filter((r) => !ya.has(Number(r.id)));
    if (!lista.length) { if (ya.size) onPaso({ texto: `${nombreColeccion(c)}: ya estaban (${ya.size})` }); continue; }
    onPaso({ texto: `${nombreColeccion(c)}: copiando ${lista.length}${ya.size ? ` (ya había ${ya.size})` : ''}…` });
    const filas = [];
    for (const r of lista) filas.push({ id: r.id, datos: await subirFotosDe(sinId(r), c) });
    await insertarEnTandas(c, filas, onPaso);
  }

  onPaso({ texto: 'Ajustando los números de los registros nuevos…' });
  const { error: eSec } = await supabase.rpc('reiniciar_secuencias');
  if (eSec) throw new Error(errorLegible(eSec));

  return { usuarios: usuarios.length - sinCuenta.length, sinCuenta };
}
