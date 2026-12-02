// ============================================================
// PRODUCTOS y VARIANTES
// ============================================================
// Producto { id, nombre, marca, categoria, descripcion, especificaciones{},
//            imagenes[] (data URL o ruta /img/...), destacado, activo, fechaCreacion,
//            vendedorId, vendedorNombre }   ← null = producto de la tienda (admin)
//            fotosColor[] { color, colorHex, imagenes[] }  ← fotos propias de cada color
// Variante { id, productoId, nombre, color, colorHex, almacenamiento, precio, stock, sku,
//            imagen (primera foto de su color, para carrito y pedidos) }
import { api } from './api.js';

// "Azul Hielo " y "azul hielo" son el mismo color
export const claveColor = (color) => String(color || '').trim().toLowerCase();

// Fotos que se muestran para un color: las suyas, o null si no tiene
export function fotosDeColor(producto, color) {
  const k = claveColor(color);
  const f = k && (producto?.fotosColor || []).find((c) => claveColor(c.color) === k);
  return f?.imagenes?.length ? f.imagenes : null;
}

function unir(producto, variantes) {
  const propias = variantes.filter((v) => String(v.productoId) === String(producto.id)).sort((a, b) => a.precio - b.precio);
  const precios = propias.map((v) => v.precio);
  const generales = producto.imagenes || [];
  // Si el producto no tiene imágenes generales, el catálogo usa la primera foto de cada color
  const deColores = [...new Set([...(producto.fotosColor || []).map((c) => c.imagenes?.[0]), ...propias.map((v) => v.imagen)].filter(Boolean))];
  return {
    ...producto,
    imagenes: generales.length ? generales : deColores,
    imagenesPropias: generales,
    fotosColor: producto.fotosColor || [],
    variantes: propias,
    precioDesde: precios.length ? Math.min(...precios) : 0,
    stockTotal: propias.reduce((s, v) => s + (Number(v.stock) || 0), 0),
  };
}

// incluirInactivos: true para el panel de administración
export async function obtenerCatalogo({ incluirInactivos = false } = {}) {
  const [productos, variantes] = await Promise.all([api.list('productos'), api.list('variantes')]);
  return productos.filter((p) => incluirInactivos || p.activo !== false).map((p) => unir(p, variantes));
}

export async function obtenerProducto(id) {
  const [producto, variantes] = await Promise.all([api.get('productos', id), api.list('variantes', { productoId: id })]);
  return unir(producto, variantes);
}

export const marcasDe = (catalogo) => [...new Set(catalogo.map((p) => p.marca))].sort((a, b) => a.localeCompare(b));

// ---------- Permisos ----------
// El admin gestiona todo; un vendedor solo los productos que él publicó.
export const puedeGestionar = (producto, usuario) =>
  Boolean(usuario && producto) && (usuario.rol === 'admin' || (usuario.rol === 'vendedor' && String(producto.vendedorId) === String(usuario.id)));

async function verificarDueno(id, usuario) {
  const p = await api.get('productos', id);
  if (!puedeGestionar(p, usuario)) throw new Error('Solo puedes modificar los productos que tú publicaste.');
  return p;
}
// Campos que solo el admin puede tocar
function limpiarParaVendedor(datos, usuario) {
  if (usuario.rol === 'admin') return datos;
  const { destacado, vendedorId, vendedorNombre, ...resto } = datos;
  return resto;
}

export async function actualizarProducto(id, cambios, usuario) {
  await verificarDueno(id, usuario);
  return api.update('productos', id, limpiarParaVendedor(cambios, usuario));
}

/**
 * Guarda un producto con todas sus variantes (crear o editar).
 * variantes: lista del formulario (las que tienen id existen; las otras son nuevas)
 * eliminadas: ids de variantes que se quitaron · usuario: quien guarda (permisos)
 */
export async function guardarProductoCompleto({ id, producto, variantes, eliminadas = [], usuario }) {
  if (!usuario || !['admin', 'vendedor'].includes(usuario.rol)) throw new Error('No tienes permiso para publicar productos.');
  const datos = limpiarParaVendedor(producto, usuario);
  let guardado;
  if (id) {
    await verificarDueno(id, usuario);
    guardado = await api.update('productos', id, datos);
  } else {
    const dueno = usuario.rol === 'admin' ? { vendedorId: null, vendedorNombre: null } : { vendedorId: usuario.id, vendedorNombre: usuario.nombre };
    guardado = await api.create('productos', { activo: true, destacado: false, fechaCreacion: new Date().toISOString(), ...datos, ...dueno });
  }
  const propias = (await api.list('variantes', { productoId: guardado.id })).map((v) => String(v.id));
  const prefijo = (producto.marca || 'GEN').slice(0, 3).toUpperCase();
  for (const vid of eliminadas) if (propias.includes(String(vid))) await api.remove('variantes', vid);
  for (const v of variantes) {
    const datosV = {
      productoId: guardado.id,
      nombre: v.nombre || [v.almacenamiento, v.color].filter(Boolean).join(' · ') || 'Única',
      color: v.color, colorHex: v.colorHex || '#3A3D45', almacenamiento: v.almacenamiento || null,
      precio: Number(v.precio), stock: Number(v.stock), imagen: v.imagen || null,
      sku: v.sku || `${prefijo}-${String(guardado.id).padStart(3, '0')}-${Math.floor(100 + Math.random() * 900)}`,
    };
    if (v.id && propias.includes(String(v.id))) await api.update('variantes', v.id, datosV);
    else await api.create('variantes', datosV);
  }
  return guardado;
}

// Quita el producto y sus variantes. Los pedidos viejos conservan sus datos
// porque cada DetallePedido guarda una copia del nombre y del precio.
export async function eliminarProducto(id, usuario) {
  await verificarDueno(id, usuario);
  const variantes = await api.list('variantes', { productoId: id });
  for (const v of variantes) await api.remove('variantes', v.id);
  await api.remove('productos', id);
}
