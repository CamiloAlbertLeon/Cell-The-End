const API = 'http://localhost:3001';

async function peticion(ruta, opciones = {}) {
  const res = await fetch(`${API}${ruta}`, {
    headers: { 'Content-Type': 'application/json', ...(opciones.headers || {}) },
    ...opciones,
  });
  if (!res.ok) throw new Error(`Error HTTP ${res.status}`);
  return res.json();
}

// --- SESIÓN Y USUARIOS ---
export async function obtenerUsuario(id) {
  if (!id) return null;
  return peticion(`/usuarios/${id}`);
}

export async function recuperarSesion(id) {
  if (!id) return null;
  try {
    return await obtenerUsuario(id);
  } catch {
    return null;
  }
}

export async function iniciarSesion(correo, clave) {
  const correoLimpio = String(correo || '').trim().toLowerCase();
  const lista = await peticion('/usuarios');
  const encontrado = lista.find(
    (u) => String(u.correo || '').toLowerCase() === correoLimpio && String(u.clave) === String(clave)
  );
  if (!encontrado) throw new Error('Correo o contraseña incorrectos.');
  if (encontrado.activo === false) throw new Error('Usuario inactivo.');
  return encontrado;
}

export async function registrarse({ nombre, correo, clave, telefono = '', direccion = '' }) {
  const correoLimpio = String(correo || '').trim().toLowerCase();
  const lista = await peticion('/usuarios');
  if (lista.some((u) => String(u.correo || '').toLowerCase() === correoLimpio)) {
    throw new Error('Ese correo ya está registrado.');
  }

  const nuevoUsuario = await peticion('/usuarios', {
    method: 'POST',
    body: JSON.stringify({
      nombre: String(nombre || '').trim(),
      correo: correoLimpio,
      clave: String(clave || ''),
      rol: 'cliente',
      activo: true,
    }),
  });

  await peticion('/clientes', {
    method: 'POST',
    body: JSON.stringify({
      usuarioId: nuevoUsuario.id,
      nombre: nuevoUsuario.nombre,
      correo: nuevoUsuario.correo,
      telefono,
      direccion,
      sucursalId: 1,
    }),
  });

  await peticion('/notificaciones', {
    method: 'POST',
    body: JSON.stringify({
      usuarioId: nuevoUsuario.id,
      titulo: 'Bienvenido a Celumax RD',
      mensaje: 'Tu registro se completó correctamente.',
      leida: false,
      fecha: new Date().toISOString(),
    }),
  });

  return nuevoUsuario;
}

export function cerrarSesion() {
  // Sesión simulada gestionada en AuthContext
}

export async function actualizarUsuario(id, cambios) {
  return peticion(`/usuarios/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cambios),
  });
}

// --- CLIENTES (A10) Y SUCURSAL FIJA ---
export async function listarClientes() {
  return peticion('/clientes');
}

export async function obtenerClientePorUsuario(usuarioId) {
  if (!usuarioId) return null;
  const lista = await peticion(`/clientes?usuarioId=${usuarioId}`);
  return lista[0] || null;
}

export async function actualizarCliente(id, cambios) {
  return peticion(`/clientes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cambios),
  });
}

export async function obtenerSucursalFija() {
  try {
    const lista = await peticion('/sucursales');
    return lista[0] || { id: 1, nombre: 'Sucursal Principal', ciudad: 'Bonao', fija: true };
  } catch {
    return { id: 1, nombre: 'Sucursal Principal', ciudad: 'Bonao', fija: true };
  }
}

// --- NOTIFICACIONES ---
export async function listarNotificaciones(usuarioId) {
  const todos = await peticion('/notificaciones');
  if (!usuarioId) return todos;
  return todos.filter((n) => !n.usuarioId || String(n.usuarioId) === String(usuarioId));
}

export async function marcarNotificacionLeida(id, leida = true) {
  return peticion(`/notificaciones/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ leida }),
  });
}

// --- PRODUCTOS E INVENTARIO POR VARIANTE (A3) ---
export async function listarProductos() {
  return peticion('/productos');
}

export async function obtenerProducto(id) {
  return peticion(`/productos/${id}`);
}

export async function crearProducto(producto) {
  return peticion('/productos', {
    method: 'POST',
    body: JSON.stringify({
      ...producto,
      activo: producto.activo ?? true,
      destacado: producto.destacado ?? false,
      fechaCreacion: new Date().toISOString(),
    }),
  });
}

export async function editarProducto(id, cambios) {
  return peticion(`/productos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(cambios),
  });
}

export async function listarVariantes(productoId = null) {
  const query = productoId ? `?productoId=${productoId}` : '';
  return peticion(`/variantes${query}`);
}

export async function crearVariante(variante) {
  return peticion('/variantes', {
    method: 'POST',
    body: JSON.stringify({
      ...variante,
      precio: Number(variante.precio) || 0,
      stock: Math.max(0, Number(variante.stock) || 0),
    }),
  });
}

export async function actualizarVariante(id, cambios) {
  const payload = { ...cambios };
  if ('stock' in payload) payload.stock = Math.max(0, Number(payload.stock) || 0);
  if ('precio' in payload) payload.precio = Number(payload.precio) || 0;
  return peticion(`/variantes/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// --- PEDIDOS (A5) ---
export async function listarPedidos() {
  return peticion('/pedidos');
}

export async function cambiarEstadoPedido(id, estado) {
  return peticion(`/pedidos/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ estado }),
  });
}