import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  actualizarCliente,
  listarNotificaciones,
  marcarNotificacionLeida,
  obtenerClientePorUsuario,
  obtenerSucursalFija,
} from '../services/parte2Service.js';

export function VistaPerfil() {
  const { usuario, actualizar, cerrarSesion } = useAuth();
  const [cliente, setCliente] = useState(null);
  const [sucursal, setSucursal] = useState(null);
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    obtenerSucursalFija().then(setSucursal);
    if (!usuario) return;
    setNombre(usuario.nombre || '');
    obtenerClientePorUsuario(usuario.id).then((c) => {
      setCliente(c);
      if (c) {
        setTelefono(c.telefono || '');
        setDireccion(c.direccion || '');
      }
    });
  }, [usuario]);

  const guardar = async (e) => {
    e.preventDefault();
    setMensaje('');
    await actualizar({ nombre });
    if (cliente) {
      const editado = await actualizarCliente(cliente.id, { nombre, telefono, direccion });
      setCliente(editado);
    }
    setMensaje('Perfil actualizado.');
  };

  if (!usuario) return null;

  return (
    <div className="contenedor pagina" style={{ maxWidth: 520 }}>
      <h2>Mi Perfil</h2>
      <p>
        <strong>Rol actual:</strong> {usuario.rol} · <strong>Correo:</strong> {usuario.correo}
      </p>
      {sucursal && (
        <p>
          <strong>Sucursal asignada (fija):</strong> {sucursal.nombre} ({sucursal.ciudad})
        </p>
      )}
      {mensaje && <p style={{ color: 'green' }}>{mensaje}</p>}

      <form onSubmit={guardar} style={{ display: 'grid', gap: 10, marginTop: 12 }}>
        <label>
          Nombre
          <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} style={{ width: '100%' }} />
        </label>
        <label>
          Teléfono
          <input type="text" value={telefono} onChange={(e) => setTelefono(e.target.value)} style={{ width: '100%' }} />
        </label>
        <label>
          Dirección
          <input type="text" value={direccion} onChange={(e) => setDireccion(e.target.value)} style={{ width: '100%' }} />
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit">Guardar cambios</button>
          <button type="button" onClick={cerrarSesion}>Cerrar sesión</button>
        </div>
      </form>
    </div>
  );
}

export function VistaNotificaciones() {
  const { usuario } = useAuth();
  const [items, setItems] = useState([]);

  useEffect(() => {
    listarNotificaciones(usuario?.id)
      .then(setItems)
      .catch(() => setItems([]));
  }, [usuario?.id]);

  const alternarLeida = async (notif) => {
    const actualizada = await marcarNotificacionLeida(notif.id, !notif.leida);
    setItems((prev) => prev.map((n) => (n.id === notif.id ? actualizada : n)));
  };

  return (
    <div className="contenedor pagina">
      <h2>Notificaciones</h2>
      {items.length === 0 ? (
        <p>No tienes notificaciones.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, display: 'grid', gap: 10 }}>
          {items.map((n) => (
            <li
              key={n.id}
              style={{
                border: '1px solid #ddd',
                borderRadius: 8,
                padding: 12,
                opacity: n.leida ? 0.65 : 1,
              }}
            >
              <strong>{n.titulo}</strong> {n.leida ? '(Leída)' : '(Nueva)'}
              <p style={{ margin: '6px 0' }}>{n.mensaje}</p>
              <button type="button" onClick={() => alternarLeida(n)}>
                {n.leida ? 'Marcar como no leída' : 'Marcar como leída'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}