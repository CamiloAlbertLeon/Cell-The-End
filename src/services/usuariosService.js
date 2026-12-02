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
import { avisarBienvenida } from './correoService.js';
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
