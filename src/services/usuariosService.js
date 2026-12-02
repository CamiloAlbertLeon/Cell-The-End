// ============================================================
// USUARIOS — login simulado con roles (sin SMS ni JWT)
// ============================================================
// Usuario { id, nombre, correo, clave, telefono, rol (cliente|vendedor|analista|cobrador|admin),
//           sucursalId, direccion{}, preferencias{}, avisos{} (app), correos{} (correo), fechaRegistro }
// La clave se guarda en texto plano SOLO porque es un proyecto académico.
import { api } from './api.js';
import { avisarBienvenida } from './correoService.js';
import { notificar } from './notificacionesService.js';

export const sinClave = (u) => { if (!u) return u; const { clave, ...resto } = u; return resto; };

// Se puede entrar con el correo o con el nombre de usuario (campo "usuario")
export async function iniciarSesion(identificador, clave) {
  const t = identificador.trim().toLowerCase();
  const u = (await api.list('usuarios')).find((x) => x.correo?.toLowerCase() === t || x.usuario?.toLowerCase() === t);
  if (!u || u.clave !== clave) throw new Error('Usuario o contraseña incorrectos.');
  return sinClave(u);
}

export async function registrarse({ nombre, telefono, correo, clave, promociones = false }) {
  const c = correo.trim().toLowerCase();
  const existe = await api.list('usuarios', { correo: c });
  if (existe.length) throw new Error('Ya existe una cuenta con ese correo.');
  const u = await api.create('usuarios', {
    nombre: nombre.trim(), telefono: telefono.trim(), correo: c, clave, rol: 'cliente', sucursalId: 1,
    direccion: null, preferencias: null, avisos: { pedidos: true, pagos: true, ofertas: true }, correos: { pedidos: true, pagos: true, ofertas: Boolean(promociones) }, fechaRegistro: new Date().toISOString(),
  });
  await notificar(u.id, { titulo: '¡Bienvenido a Cel The End!', mensaje: 'Ya puedes guardar tus pedidos, direcciones y preferencias.', tipo: 'info', enlace: '/cuenta' });
  avisarBienvenida(u).catch(() => {});
  return sinClave(u);
}

export async function obtenerUsuario(id) { return sinClave(await api.get('usuarios', id)); }

export async function actualizarUsuario(id, cambios) {
  if (cambios.correo) {
    const c = cambios.correo.trim().toLowerCase();
    const otros = (await api.list('usuarios', { correo: c })).filter((u) => String(u.id) !== String(id));
    if (otros.length) throw new Error('Ese correo ya lo usa otra cuenta.');
    cambios = { ...cambios, correo: c };
  }
  return sinClave(await api.update('usuarios', id, cambios));
}

export async function cambiarClave(id, actual, nueva) {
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
