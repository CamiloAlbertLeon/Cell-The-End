// ============================================================
// ANUNCIOS Y PROMOCIONES (solo administrador)
//
// Anuncio { id, tipo (anuncio|promocion), titulo, mensaje, imagen,
//   cupon, descuento (%), aplicaA (todo|celulares|tablets|accesorios),
//   desde, hasta (AAAA-MM-DD), botonTexto, enlace,
//   audiencia (todos|suscritos|clientes),
//   canales { app, correo, banner }, estado (borrador|programado|activo|finalizado),
//   programadoPara (ISO), creadoPor, fechaCreacion,
//   envio { fecha, app, correo, enviados, simulados, fallidos } }
// ============================================================
import { api } from './api.js';
import { notificar } from './notificacionesService.js';
import { enviarCorreo, obtenerConfigCorreo, correoConectado } from './correoService.js';
import { correoAnuncio } from './plantillasCorreo.js';
import { compraCompletada } from '../utils/calculos.js';

export const AUDIENCIAS = {
  todos: { nombre: 'Todos los usuarios', descripcion: 'Aviso en la app para todas las cuentas' },
  suscritos: { nombre: 'Suscritos a avisos por correo', descripcion: 'Solo quienes activaron "Promociones y anuncios por correo"' },
  clientes: { nombre: 'Clientes con compras', descripcion: 'Personas con al menos una compra completada' },
};
export const ESTADOS_ANUNCIO = {
  borrador: { nombre: 'Borrador', tono: 'neutro' },
  programado: { nombre: 'Programado', tono: 'aviso' },
  activo: { nombre: 'Activo', tono: 'exito' },
  finalizado: { nombre: 'Finalizado', tono: 'error' },
};

const hoy = () => new Date().toISOString().slice(0, 10);
const soloAdmin = (u) => { if (u?.rol !== 'admin') throw new Error('Solo el administrador puede gestionar anuncios.'); };
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Estado real: una promoción activa cuya fecha "hasta" ya pasó se muestra como finalizada. */
export const estadoReal = (a) => (a.estado === 'activo' && a.hasta && a.hasta < hoy() ? 'finalizado' : a.estado);
export const vigente = (a) => estadoReal(a) === 'activo' && (!a.desde || a.desde <= hoy());

export async function listarAnuncios() {
  return (await api.list('anuncios')).sort((a, b) => new Date(b.fechaCreacion) - new Date(a.fechaCreacion));
}
export const obtenerAnuncio = (id) => api.get('anuncios', id);

export async function guardarAnuncio(datos, usuario) {
  soloAdmin(usuario);
  const limpio = { ...datos, cupon: datos.cupon ? datos.cupon.trim().toUpperCase() : '', descuento: datos.descuento ? Number(datos.descuento) : null };
  if (limpio.cupon) {
    const otros = (await api.list('anuncios')).filter((a) => a.cupon === limpio.cupon && String(a.id) !== String(datos.id) && estadoReal(a) !== 'finalizado');
    if (otros.length) throw new Error(`El cupón ${limpio.cupon} ya está en otra promoción vigente.`);
  }
  if (datos.id) return api.update('anuncios', datos.id, limpio);
  return api.create('anuncios', { ...limpio, creadoPor: usuario.id, fechaCreacion: new Date().toISOString(), envio: null });
}

export async function eliminarAnuncio(id, usuario) { soloAdmin(usuario); return api.remove('anuncios', id); }

export async function duplicarAnuncio(id, usuario) {
  soloAdmin(usuario);
  const { id: _, envio, fechaCreacion, ...resto } = await api.get('anuncios', id);
  return api.create('anuncios', { ...resto, titulo: `${resto.titulo} (copia)`, cupon: '', estado: 'borrador', programadoPara: null, envio: null, creadoPor: usuario.id, fechaCreacion: new Date().toISOString() });
}

// ---------- Audiencia ----------
const quiereCorreoOfertas = (u) => u.correos?.ofertas === true; // los correos promocionales requieren permiso
const quiereAppOfertas = (u) => u.avisos?.ofertas !== false;

export async function destinatarios(anuncio) {
  const usuarios = await api.list('usuarios');
  let base = usuarios;
  if (anuncio.audiencia === 'suscritos') base = usuarios.filter(quiereCorreoOfertas);
  if (anuncio.audiencia === 'clientes') {
    const pagados = new Set((await api.list('pedidos')).filter((p) => compraCompletada(p) && p.clienteId).map((p) => String(p.clienteId)));
    base = usuarios.filter((u) => pagados.has(String(u.id)));
  }
  const esPromo = anuncio.tipo === 'promocion';
  return {
    app: anuncio.canales?.app ? base.filter((u) => !esPromo || quiereAppOfertas(u)) : [],
    correo: anuncio.canales?.correo ? base.filter(quiereCorreoOfertas) : [],
    total: base.length,
  };
}

export async function resumenAudiencias() {
  const usuarios = await api.list('usuarios');
  const pagados = new Set((await api.list('pedidos')).filter((p) => compraCompletada(p) && p.clienteId).map((p) => String(p.clienteId)));
  return { todos: usuarios.length, suscritos: usuarios.filter(quiereCorreoOfertas).length, clientes: usuarios.filter((u) => pagados.has(String(u.id))).length };
}

// ---------- Publicar ----------
/**
 * Publica: crea las notificaciones en la app y envía los correos.
 * onProgreso(hechos, total) sirve para mostrar una barra de progreso.
 */
export async function publicarAnuncio(id, usuario, { onProgreso } = {}) {
  soloAdmin(usuario);
  const a = await api.get('anuncios', id);
  const { app, correo } = await destinatarios(a);
  const cfg = await obtenerConfigCorreo();
  const real = correoConectado(cfg);
  const total = app.length + correo.length; let hechos = 0;
  for (const u of app) {
    await notificar(u.id, { titulo: a.titulo, mensaje: a.tipo === 'promocion' && a.cupon ? `${a.mensaje} Cupón: ${a.cupon}.` : a.mensaje, tipo: a.tipo === 'promocion' ? 'exito' : 'info', enlace: a.enlace || '/inicio' });
    onProgreso?.(++hechos, total);
  }
  const res = { enviados: 0, simulados: 0, fallidos: 0 };
  for (const u of correo) {
    const { asunto, html } = correoAnuncio(a, u);
    const r = await enviarCorreo({ para: u.correo, nombre: u.nombre, asunto, html, tipo: a.tipo, ref: `anuncio-${a.id}` });
    if (r?.estado === 'enviado') res.enviados++; else if (r?.estado === 'simulado') res.simulados++; else res.fallidos++;
    onProgreso?.(++hechos, total);
    if (real) await esperar(1100); // EmailJS admite 1 envío por segundo
  }
  return api.update('anuncios', id, { estado: 'activo', programadoPara: null, envio: { fecha: new Date().toISOString(), app: app.length, correo: correo.length, ...res } });
}

/** Envía el correo del anuncio solo al administrador, para revisarlo. */
export async function enviarPruebaAnuncio(anuncio, usuario) {
  soloAdmin(usuario);
  const { asunto, html } = correoAnuncio(anuncio, usuario);
  return enviarCorreo({ para: usuario.correo, nombre: usuario.nombre, asunto: `[Prueba] ${asunto}`, html, tipo: 'prueba' });
}

/**
 * Sin servidor no hay tareas programadas: los anuncios programados se
 * publican la próxima vez que un administrador abre el panel.
 */
export async function publicarProgramados(usuario) {
  if (usuario?.rol !== 'admin') return 0;
  const pendientes = (await api.list('anuncios')).filter((a) => a.estado === 'programado' && a.programadoPara && new Date(a.programadoPara) <= new Date());
  for (const a of pendientes) await publicarAnuncio(a.id, usuario);
  return pendientes.length;
}

// ---------- Tienda: banner y cupones ----------
export async function bannersActivos() {
  return (await api.list('anuncios')).filter((a) => a.canales?.banner && vigente(a));
}

/** Valida un cupón. Devuelve { codigo, descuento, aplicaA, titulo } o lanza un error con el motivo. */
export async function validarCupon(codigo) {
  const c = String(codigo || '').trim().toUpperCase();
  if (!c) throw new Error('Escribe un cupón.');
  const a = (await api.list('anuncios')).find((x) => x.tipo === 'promocion' && x.cupon === c);
  if (!a || !a.descuento) throw new Error('Ese cupón no existe.');
  if (a.estado === 'borrador' || a.estado === 'programado') throw new Error('Ese cupón todavía no está disponible.');
  if (a.desde && a.desde > hoy()) throw new Error('Ese cupón todavía no está disponible.');
  if (estadoReal(a) === 'finalizado') throw new Error('Ese cupón ya venció.');
  return { codigo: c, descuento: Number(a.descuento), aplicaA: a.aplicaA || 'todo', titulo: a.titulo };
}
