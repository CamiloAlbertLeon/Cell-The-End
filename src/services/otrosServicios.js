// Servicios pequeños: sucursales, planes de financiamiento y solicitudes para vender.
import { api } from './api.js';
import { notificar, notificarRol } from './notificacionesService.js';

// ---------- Sucursales (fijas, vienen en db.json) ----------
export const listarSucursales = () => api.list('sucursales');

// ---------- Planes de financiamiento ----------
export async function listarPlanes() {
  return (await api.list('planesFinanciamiento')).sort((a, b) => a.meses - b.meses);
}

// ---------- Solicitudes para vender ----------
// Solicitud { id, usuarioId, nombre, telefono, correo, cedula (enmascarada), sucursalId,
//             experiencia, motivo, hojaDeVida (solo el nombre del archivo), estado, fecha, fechaRespuesta }
export async function solicitudDeUsuario(usuarioId) {
  const lista = await api.list('solicitudesVendedor', { usuarioId });
  return lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0] || null;
}

export async function crearSolicitud(datos) {
  const s = await api.create('solicitudesVendedor', { ...datos, estado: 'pendiente', fecha: new Date().toISOString(), fechaRespuesta: null });
  await notificarRol('admin', { titulo: 'Nueva solicitud de vendedor', mensaje: `${datos.nombre} quiere vender en Cel The End.`, tipo: 'info', enlace: '/admin/clientes' });
  await notificar(datos.usuarioId, { titulo: 'Solicitud enviada', mensaje: 'Un administrador revisará tu solicitud para vender en 24 a 48 horas.', tipo: 'info', enlace: '/vender' });
  return s;
}

export async function listarSolicitudes() {
  return (await api.list('solicitudesVendedor')).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

export async function responderSolicitud(solicitud, aprobada) {
  await api.update('solicitudesVendedor', solicitud.id, { estado: aprobada ? 'aprobada' : 'rechazada', fechaRespuesta: new Date().toISOString() });
  if (aprobada) await api.update('usuarios', solicitud.usuarioId, { rol: 'vendedor', sucursalId: solicitud.sucursalId });
  await notificar(solicitud.usuarioId, aprobada
    ? { titulo: '¡Ya eres vendedor!', mensaje: 'Tu solicitud fue aprobada. Entra a tu apartado de ventas desde el Inicio.', tipo: 'exito', enlace: '/ventas' }
    : { titulo: 'Solicitud no aprobada', mensaje: 'Por ahora no pudimos aprobar tu solicitud para vender. Puedes intentarlo más adelante.', tipo: 'error', enlace: '/vender' });
}

// ---------- Imágenes: comprimir en el navegador antes de guardarlas ----------
// Las fotos se guardan como data URL dentro de db.json, así que se reducen
// (máx. 900 px, JPEG 78%) para que el archivo no crezca demasiado.
export function comprimirImagen(archivo, max = 900, calidad = 0.78) {
  return new Promise((resolve, reject) => {
    if (!archivo.type.startsWith('image/')) { reject(new Error('El archivo no es una imagen.')); return; }
    if (archivo.size > 8 * 1024 * 1024) { reject(new Error('La imagen pesa más de 8 MB.')); return; }
    const lector = new FileReader();
    lector.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    lector.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen dañada o no compatible.'));
      img.onload = () => {
        const escala = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * escala); c.height = Math.round(img.height * escala);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', calidad));
      };
      img.src = lector.result;
    };
    lector.readAsDataURL(archivo);
  });
}

// ---------- Citas en sucursal (para hablar de financiamiento) ----------
// Cita { id, usuarioId, nombre, telefono, sucursalId, fecha, hora, motivo, estado, creada }
export async function agendarCita(datos) {
  const c = await api.create('citas', { ...datos, estado: 'pendiente', creada: new Date().toISOString() });
  await notificarRol(['admin', 'vendedor'], { titulo: 'Nueva cita en sucursal', mensaje: `${datos.nombre} agendó una visita el ${datos.fecha} a las ${datos.hora} (${datos.motivo}).`, tipo: 'info', enlace: '/ventas/clientes' });
  if (datos.usuarioId) await notificar(datos.usuarioId, { titulo: 'Visita agendada', mensaje: `Te esperamos el ${datos.fecha} a las ${datos.hora}. Lleva tu cédula.`, tipo: 'exito', enlace: '/financiamiento' });
  return c;
}
export const listarCitas = () => api.list('citas');
