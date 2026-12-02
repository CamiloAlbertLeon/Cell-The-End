// ============================================================
// NOTIFICACIONES — lista simple guardada en db.json
// ============================================================
// Notificacion { id, usuarioId, titulo, mensaje, tipo (info|exito|aviso|error),
//                enlace, leida, fecha }
import { api } from './api.js';

/**
 * Crea una notificación. categoria ('pedidos' | 'pagos' | 'ofertas') se
 * compara con lo que el usuario activó en Configuración › Notificaciones.
 */
export async function notificar(usuarioId, { titulo, mensaje, tipo = 'info', enlace = null, categoria = null }) {
  if (!usuarioId) return null;
  if (categoria) {
    try {
      const u = await api.get('usuarios', usuarioId);
      if (u?.avisos && u.avisos[categoria] === false) return null;
    } catch { /* usuario no encontrado: se notifica igual */ }
  }
  return api.create('notificaciones', { usuarioId, titulo, mensaje, tipo, enlace, leida: false, fecha: new Date().toISOString() });
}

// Notifica a todos los usuarios con cierto rol (p. ej. todos los admin)
export async function notificarRol(roles, datos) {
  const lista = [].concat(roles);
  const usuarios = await api.list('usuarios');
  for (const u of usuarios.filter((x) => lista.includes(x.rol))) await notificar(u.id, datos);
}

export async function listarNotificaciones(usuarioId) {
  const lista = await api.list('notificaciones', { usuarioId });
  return lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

export const marcarLeida = (id) => api.update('notificaciones', id, { leida: true });

export async function marcarTodasLeidas(usuarioId) {
  const lista = await api.list('notificaciones', { usuarioId });
  for (const n of lista.filter((x) => !x.leida)) await api.update('notificaciones', n.id, { leida: true });
}

export const eliminarNotificacion = (id) => api.remove('notificaciones', id);
