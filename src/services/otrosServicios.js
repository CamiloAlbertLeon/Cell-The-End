// Servicios pequeños: sucursales, planes de financiamiento y solicitudes para vender.
import { api } from './api.js';
import { notificar, notificarRol } from './notificacionesService.js';
import { USA_SUPABASE } from './config.js';
import { avisarSolicitud, avisarCita } from './correoService.js';
import { supabase } from './supabaseCliente.js';

// ---------- Sucursales (fijas, vienen en db.json) ----------
export const listarSucursales = () => api.list('sucursales');

// ---------- Planes de financiamiento ----------
export async function listarPlanes() {
  return (await api.list('planesFinanciamiento')).sort((a, b) => a.meses - b.meses);
}

// ---------- Solicitudes para vender ----------
// Solicitud { id, usuarioId, nombre, telefono, correo, cedula (enmascarada), sucursalId,
//             experiencia, motivo, hojaDeVida { nombre, tipo, tamano, ruta | datos }, estado, fecha,
//             fechaRespuesta, mensajeRespuesta }

// ---------- Documentos adjuntos (hoja de vida) ----------
// Con Supabase van a la carpeta privada "documentos": solo el admin y quien lo subió
// pueden abrirlos, con un enlace que vence en una hora. Sin Supabase se guardan en db.json.
const MAX_DOCUMENTO = 5 * 1024 * 1024;

export function revisarDocumento(archivo) {
  if (!archivo) return '';
  if (archivo.size > MAX_DOCUMENTO) return 'El archivo pesa más de 5 MB.';
  if (!/^(application\/pdf|image\/)/.test(archivo.type)) return 'Sube un PDF o una imagen.';
  return '';
}

export async function guardarDocumento(archivo, carpeta = 'hoja-de-vida') {
  if (!archivo) return null;
  const problema = revisarDocumento(archivo);
  if (problema) throw new Error(problema);
  const info = { nombre: archivo.name, tipo: archivo.type, tamano: archivo.size };
  if (USA_SUPABASE) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Tu sesión venció. Vuelve a iniciar sesión.');
    const limpio = archivo.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w.-]+/g, '-').slice(-60);
    const ruta = `${user.id}/${carpeta}-${Date.now().toString(36)}-${limpio}`;
    const { error } = await supabase.storage.from('documentos').upload(ruta, archivo, { contentType: archivo.type });
    if (error) throw new Error(/bucket|not found/i.test(error.message) ? 'Falta crear la carpeta de documentos en Supabase (supabase/arreglo-2.sql).' : `No se pudo subir el archivo: ${error.message}`);
    return { ...info, ruta };
  }
  const datos = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(new Error('No se pudo leer el archivo.')); r.readAsDataURL(archivo); });
  return { ...info, datos };
}

// Enlace para abrir o descargar un documento guardado
export async function enlaceDocumento(doc) {
  if (!doc || typeof doc === 'string') return null;
  if (doc.datos) return doc.datos;
  if (doc.ruta && USA_SUPABASE) {
    const { data, error } = await supabase.storage.from('documentos').createSignedUrl(doc.ruta, 3600);
    if (error) throw new Error(`No se pudo abrir el archivo: ${error.message}`);
    return data.signedUrl;
  }
  return null;
}
export async function solicitudDeUsuario(usuarioId) {
  const lista = await api.list('solicitudesVendedor', { usuarioId });
  return lista.sort((a, b) => new Date(b.fecha) - new Date(a.fecha))[0] || null;
}

export async function crearSolicitud(datos, archivo = null) {
  const hojaDeVida = await guardarDocumento(archivo);
  const s = await api.create('solicitudesVendedor', { ...datos, hojaDeVida, estado: 'pendiente', fecha: new Date().toISOString(), fechaRespuesta: null });
  await notificarRol('admin', { titulo: 'Nueva solicitud de vendedor', mensaje: `${datos.nombre} quiere vender en Cel The End.`, tipo: 'info', enlace: '/admin/clientes' });
  await notificar(datos.usuarioId, { titulo: 'Solicitud enviada', mensaje: 'Un administrador revisará tu solicitud para vender en 24 a 48 horas.', tipo: 'info', enlace: '/vender' });
  return s;
}

export async function listarSolicitudes() {
  return (await api.list('solicitudesVendedor')).sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

export const MENSAJE_APROBADA = 'Tu solicitud fue aprobada. Entra a tu apartado de ventas desde el Inicio.';
export const MENSAJE_RECHAZO = 'Por ahora no pudimos aprobar tu solicitud para vender. Puedes intentarlo más adelante.';

/** mensaje = texto personalizado; si se deja vacío, se usa el mensaje automático. */
export async function responderSolicitud(solicitud, aprobada, mensaje = '') {
  const texto = String(mensaje || '').trim() || (aprobada ? MENSAJE_APROBADA : MENSAJE_RECHAZO);
  await api.update('solicitudesVendedor', solicitud.id, { estado: aprobada ? 'aprobada' : 'rechazada', fechaRespuesta: new Date().toISOString(), mensajeRespuesta: texto });
  if (aprobada) await api.update('usuarios', solicitud.usuarioId, { rol: 'vendedor', sucursalId: solicitud.sucursalId });
  await notificar(solicitud.usuarioId, aprobada
    ? { titulo: '¡Ya eres vendedor!', mensaje: texto, tipo: 'exito', enlace: '/ventas' }
    : { titulo: 'Solicitud no aprobada', mensaje: texto, tipo: 'error', enlace: '/vender' });
  avisarSolicitud(solicitud, aprobada, texto).catch(() => {});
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

export const HORAS_CITA = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
export const ESTADOS_CITA = {
  pendiente: { nombre: 'Agendada', tono: 'info' },
  atendida: { nombre: 'Atendida', tono: 'exito' },
  cancelada: { nombre: 'Cancelada', tono: 'error' },
};

async function nombreSucursal(id) {
  try { return (await api.get('sucursales', id))?.nombre || ''; } catch { return ''; }
}

/** Cambia el día, la hora o la sucursal de una cita y avisa a la persona. */
export async function reprogramarCita(cita, { fecha, hora, sucursalId }, mensaje = '') {
  const cambios = { fecha, hora, sucursalId: Number(sucursalId || cita.sucursalId), estado: 'pendiente', reprogramada: true, fechaCambio: new Date().toISOString(), mensajeAdmin: String(mensaje || '').trim() || null };
  const act = await api.update('citas', cita.id, cambios);
  const sucursal = await nombreSucursal(act.sucursalId);
  const texto = `Tu visita ahora es el ${fecha} a las ${hora}${sucursal ? ` en ${sucursal}` : ''}.${cambios.mensajeAdmin ? ` ${cambios.mensajeAdmin}` : ''}`;
  if (cita.usuarioId) await notificar(cita.usuarioId, { titulo: 'Tu visita cambió de fecha', mensaje: texto, tipo: 'aviso', enlace: '/financiamiento' });
  avisarCita({ ...cita, ...act }, 'reprogramada', cambios.mensajeAdmin, sucursal).catch(() => {});
  return act;
}

/** Cancela una cita, con un mensaje opcional para la persona. */
export async function cancelarCita(cita, mensaje = '') {
  const texto = String(mensaje || '').trim() || null;
  const act = await api.update('citas', cita.id, { estado: 'cancelada', fechaCambio: new Date().toISOString(), mensajeAdmin: texto });
  const sucursal = await nombreSucursal(cita.sucursalId);
  if (cita.usuarioId) await notificar(cita.usuarioId, { titulo: 'Tu visita fue cancelada', mensaje: `Cancelamos tu visita del ${cita.fecha} a las ${cita.hora}.${texto ? ` ${texto}` : ' Puedes agendar otra cuando quieras.'}`, tipo: 'error', enlace: '/financiamiento' });
  avisarCita(cita, 'cancelada', texto, sucursal).catch(() => {});
  return act;
}

export const marcarCitaAtendida = (cita) => api.update('citas', cita.id, { estado: 'atendida', fechaCambio: new Date().toISOString() });
