// ============================================================
// USUARIOS — cuentas y roles
// ============================================================
// Usuario { id, nombre, correo, telefono, rol (cliente|vendedor|analista|cobrador|admin),
//           sucursalId, direccion{}, preferencias{}, avisos{} (app), correos{} (correo), fechaRegistro }
//
// Con Supabase, las contraseñas las guarda Supabase Auth (cifradas) y la
// tabla usuarios solo tiene el perfil. Sin Supabase (db.json o navegador)
// se usa el campo "clave" del propio registro.
import { api } from './api.js';
import { avisarBienvenida, enviarCorreo } from './correoService.js';
import { correoCodigo } from './plantillasCorreo.js';
import { notificar } from './notificacionesService.js';
import { USA_SUPABASE } from './config.js';
import { supabase, errorLegible } from './supabaseCliente.js';

export const sinClave = (u) => { if (!u) return u; const { clave, ...resto } = u; return resto; };

const perfilNuevo = ({ nombre, telefono, correo, promociones }) => ({
  nombre: String(nombre || '').trim(), telefono: String(telefono || '').trim(), correo, rol: 'cliente', sucursalId: 1,
  direccion: null, preferencias: null, avisos: { pedidos: true, pagos: true, ofertas: true },
  correos: { pedidos: true, pagos: true, ofertas: Boolean(promociones) }, fechaRegistro: new Date().toISOString(),
});

async function darBienvenida(u) {
  await notificar(u.id, { titulo: '¡Bienvenido a Cel The End!', mensaje: 'Ya puedes guardar tus pedidos, direcciones y preferencias.', tipo: 'info', enlace: '/cuenta' });
  avisarBienvenida(u).catch(() => {});
}

// ---------- Supabase Auth ----------
function errorAuth(error) {
  const m = error?.message || '';
  if (/already registered|already been registered|user_already_exists/i.test(m)) return 'Ya existe una cuenta con ese correo.';
  if (/Password should be|weak_password|at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres.';
  if (/Email not confirmed/i.test(m)) return 'Confirma tu correo (revisa tu bandeja) y luego inicia sesión.';
  if (/invalid.*email|email.*invalid/i.test(m)) return 'Ese correo no es válido.';
  if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera unos minutos y vuelve a probar.';
  if (/Invalid login credentials/i.test(m)) return 'Usuario o contraseña incorrectos.';
  return errorLegible(error);
}

// Perfil de la persona que tiene la sesión abierta en Supabase
async function perfilDeSesion() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return null;
  const { data, error } = await supabase.from('usuarios').select('id,datos').eq('auth_id', session.user.id).maybeSingle();
  if (error) throw new Error(errorLegible(error));
  if (data) return sinClave({ ...data.datos, id: Number(data.id) });
  // Cuenta sin perfil (p. ej. confirmó su correo después de registrarse): se crea ahora
  const m = session.user.user_metadata || {};
  const u = await api.create('usuarios', perfilNuevo({ nombre: m.nombre || session.user.email.split('@')[0], telefono: m.telefono, correo: session.user.email, promociones: m.promociones }));
  await darBienvenida(u);
  return sinClave(u);
}

// Al abrir la tienda: recupera la sesión guardada
export async function recuperarSesion(idGuardado) {
  if (USA_SUPABASE) return perfilDeSesion();
  return idGuardado ? obtenerUsuario(idGuardado) : null;
}

export async function cerrarSesion() {
  if (USA_SUPABASE) await supabase.auth.signOut().catch(() => {});
}

// Se puede entrar con el correo o con el nombre de usuario (campo "usuario")
export async function iniciarSesion(identificador, clave) {
  if (USA_SUPABASE) {
    let correo = identificador.trim().toLowerCase();
    if (!correo.includes('@')) {
      const { data, error } = await supabase.rpc('correo_para_login', { identificador: correo });
      if (error) throw new Error(errorLegible(error));
      if (!data) throw new Error('Usuario o contraseña incorrectos.');
      correo = data;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
    if (error) throw new Error(errorAuth(error));
    return perfilDeSesion();
  }
  const t = identificador.trim().toLowerCase();
  const u = (await api.list('usuarios')).find((x) => x.correo?.toLowerCase() === t || x.usuario?.toLowerCase() === t);
  if (!u || u.clave !== clave) throw new Error('Usuario o contraseña incorrectos.');
  return sinClave(u);
}

export async function registrarse({ nombre, telefono, correo, clave, promociones = false }) {
  const c = correo.trim().toLowerCase();
  if (USA_SUPABASE) {
    const { data, error } = await supabase.auth.signUp({ email: c, password: clave, options: { data: { nombre: nombre.trim(), telefono: telefono.trim(), promociones: Boolean(promociones) } } });
    if (error) throw new Error(errorAuth(error));
    // Si Supabase pide confirmar el correo, el perfil se crea al entrar por primera vez
    if (!data.session) throw new Error('Te enviamos un correo para confirmar la cuenta. Ábrelo y luego inicia sesión.');
    const u = await api.create('usuarios', perfilNuevo({ nombre, telefono, correo: c, promociones }));
    await darBienvenida(u);
    return sinClave(u);
  }
  const existe = await api.list('usuarios', { correo: c });
  if (existe.length) throw new Error('Ya existe una cuenta con ese correo.');
  const u = await api.create('usuarios', { ...perfilNuevo({ nombre, telefono, correo: c, promociones }), clave });
  await darBienvenida(u);
  return sinClave(u);
}

export async function obtenerUsuario(id) { return sinClave(await api.get('usuarios', id)); }

export async function actualizarUsuario(id, cambios) {
  if (cambios.correo && USA_SUPABASE) {
    // El correo de entrar lo guarda Supabase Auth; si cambia, se actualiza allá también
    const c = cambios.correo.trim().toLowerCase();
    const { data: { user } } = await supabase.auth.getUser();
    if (user && user.email !== c) {
      const { data, error } = await supabase.auth.updateUser({ email: c });
      if (error) throw new Error(errorAuth(error));
      if (data.user?.email !== c) throw new Error(`Te enviamos un enlace a ${c} para confirmar el cambio de correo. Ábrelo y vuelve a guardar.`);
    }
    cambios = { ...cambios, correo: c };
  } else if (cambios.correo) {
    const c = cambios.correo.trim().toLowerCase();
    const otros = (await api.list('usuarios', { correo: c })).filter((u) => String(u.id) !== String(id));
    if (otros.length) throw new Error('Ese correo ya lo usa otra cuenta.');
    cambios = { ...cambios, correo: c };
  }
  return sinClave(await api.update('usuarios', id, cambios));
}

export async function cambiarClave(id, actual, nueva) {
  if (USA_SUPABASE) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Tu sesión venció. Vuelve a iniciar sesión.');
    const { error: e1 } = await supabase.auth.signInWithPassword({ email: user.email, password: actual });
    if (e1) throw new Error('La contraseña actual no es correcta.');
    const { error } = await supabase.auth.updateUser({ password: nueva });
    if (error) throw new Error(errorAuth(error));
    return;
  }
  const u = await api.get('usuarios', id);
  if (u.clave !== actual) throw new Error('La contraseña actual no es correcta.');
  await api.update('usuarios', id, { clave: nueva });
}

export async function listarUsuarios() { return (await api.list('usuarios')).map(sinClave); }

export async function cambiarRol(id, rol) {
  const u = await api.update('usuarios', id, { rol });
  await notificar(id, { titulo: 'Tu rol cambió', mensaje: `Ahora tu cuenta tiene el rol: ${rol}.`, tipo: 'info', enlace: rol === 'vendedor' ? '/ventas' : '/cuenta' });
  return sinClave(u);
}

// ============================================================
// RECUPERAR LA CONTRASEÑA con un código de 6 dígitos por correo
// ============================================================
// Con Supabase: la base de datos genera el código, lo guarda cifrado y lo
// manda por EmailJS (supabase/arreglo-3.sql). El navegador nunca lo ve.
// Sin Supabase (db.json): el código se guarda cifrado en este navegador.
async function rpcRecuperacion(nombre, params) {
  const { data, error } = await supabase.rpc(nombre, params);
  if (error) throw new Error(/function|schema cache|not find/i.test(error.message)
    ? 'La recuperación de contraseña todavía no está activada en la tienda. Escríbenos por WhatsApp.'
    : errorLegible(error));
  if (!data?.ok) throw new Error(data?.error || 'No se pudo completar. Intenta de nuevo.');
  return data;
}

const CLAVE_CODIGO_LOCAL = 'celtheend_codigo_recuperacion';
async function huella(texto) {
  const datos = new TextEncoder().encode(texto);
  const h = await crypto.subtle.digest('SHA-256', datos);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
async function cuentaLocal(identificador) {
  const t = identificador.trim().toLowerCase();
  return (await api.list('usuarios')).find((u) => u.correo?.toLowerCase() === t || u.usuario?.toLowerCase() === t) || null;
}
const ocultarCorreo = (c) => String(c).replace(/^(.)[^@]*(@.*)$/, '$1•••$2');

/** Paso 1: manda el código. Devuelve { correo } con el correo oculto (o null si la cuenta no existe). */
export async function pedirCodigoRecuperacion(identificador) {
  if (!identificador?.trim()) throw new Error('Escribe tu correo o tu usuario.');
  if (USA_SUPABASE) return rpcRecuperacion('pedir_codigo_recuperacion', { identificador: identificador.trim() });
  const u = await cuentaLocal(identificador);
  if (!u) return { ok: true, correo: null };
  const n = new Uint32Array(1); crypto.getRandomValues(n);
  const codigo = String(n[0] % 1000000).padStart(6, '0');
  sessionStorage.setItem(CLAVE_CODIGO_LOCAL, JSON.stringify({ id: u.id, hash: await huella(`${u.id}:${codigo}`), expira: Date.now() + 15 * 60000, intentos: 0 }));
  const { asunto, html } = correoCodigo(u, codigo);
  await enviarCorreo({ para: u.correo, nombre: u.nombre, asunto, html, tipo: 'recuperacion', ref: `usuario-${u.id}` });
  return { ok: true, correo: ocultarCorreo(u.correo) };
}

async function revisarCodigoLocal(identificador, codigo) {
  const u = await cuentaLocal(identificador);
  let g = null;
  try { g = JSON.parse(sessionStorage.getItem(CLAVE_CODIGO_LOCAL)); } catch { /* sin código */ }
  if (!u || !g || g.id !== u.id || g.expira < Date.now()) throw new Error('El código venció. Pide uno nuevo.');
  if (g.intentos >= 5) throw new Error('Demasiados intentos. Pide un código nuevo.');
  if (await huella(`${u.id}:${String(codigo).trim()}`) !== g.hash) {
    g.intentos += 1; sessionStorage.setItem(CLAVE_CODIGO_LOCAL, JSON.stringify(g));
    throw new Error(g.intentos >= 5 ? 'Demasiados intentos. Pide un código nuevo.' : `El código no es correcto. Te quedan ${5 - g.intentos} intentos.`);
  }
  return u;
}

/** Paso 2: comprueba el código sin gastarlo. */
export async function verificarCodigoRecuperacion(identificador, codigo) {
  if (!/^\d{6}$/.test(String(codigo).trim())) throw new Error('El código tiene 6 números.');
  if (USA_SUPABASE) return rpcRecuperacion('verificar_codigo_recuperacion', { identificador: identificador.trim(), codigo: String(codigo).trim() });
  await revisarCodigoLocal(identificador, codigo);
  return { ok: true };
}

/** Paso 3: cambia la contraseña con el código correcto. */
export async function cambiarClaveConCodigo(identificador, codigo, nueva) {
  if (String(nueva).length < 6) throw new Error('La contraseña debe tener al menos 6 caracteres.');
  if (USA_SUPABASE) return rpcRecuperacion('cambiar_clave_con_codigo', { identificador: identificador.trim(), codigo: String(codigo).trim(), nueva });
  const u = await revisarCodigoLocal(identificador, codigo);
  await api.update('usuarios', u.id, { clave: nueva });
  sessionStorage.removeItem(CLAVE_CODIGO_LOCAL);
  return { ok: true };
}
