// Admin — Clientes (A10): usuarios y roles + solicitudes para vender.
import { useMemo, useState } from 'react';
import { useCargar } from '../../hooks/useCargar.js';
import { cambiarRol, listarUsuarios } from '../../services/usuariosService.js';
import { listarSolicitudes, listarSucursales, responderSolicitud } from '../../services/otrosServicios.js';
import { listarPedidos } from '../../services/pedidosService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLES } from '../../services/config.js';
import { fecha, iniciales, moneda } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Avatar, Cargando, EstadoVacio, Etiqueta, Segmentado } from '../../components/Comunes.jsx';

export default function AdminClientes() {
  const { usuario: yo } = useAuth();
  const { mostrar } = useToast();
  const { datos: usuarios, setDatos: setUsuarios, recargar: recargarU } = useCargar(listarUsuarios);
  const { datos: solicitudes, recargar: recargarS } = useCargar(listarSolicitudes);
  const { datos: pedidos } = useCargar(() => listarPedidos());
  const { datos: sucursales } = useCargar(listarSucursales);
  const [vista, setVista] = useState('usuarios');
  const [q, setQ] = useState('');
  const pendientes = (solicitudes || []).filter((s) => s.estado === 'pendiente');
  const lista = useMemo(() => (usuarios || []).filter((u) => !q.trim() || `${u.nombre} ${u.correo}`.toLowerCase().includes(q.trim().toLowerCase())), [usuarios, q]);
  const compras = (id) => (pedidos || []).filter((p) => p.clienteId === id && p.pagado);

  async function rol(u, r) {
    setUsuarios((l) => l.map((x) => (x.id === u.id ? { ...x, rol: r } : x)));
    await cambiarRol(u.id, r); mostrar(`${u.nombre} ahora es ${ROLES[r].toLowerCase()}`);
  }
  async function responder(s, ok) { await responderSolicitud(s, ok); mostrar(ok ? `${s.nombre} ahora es vendedor` : 'Solicitud rechazada', ok ? 'exito' : 'info'); recargarS(); recargarU(); }

  return (
    <div className="col panel-pagina">
      <div className="cabecera-fila">
        <div className="cabecera"><h1 className="t-h1">Clientes</h1><p className="t-peq suave">{usuarios ? `${usuarios.length} cuentas · ${pendientes.length} solicitudes para vender pendientes` : ' '}</p></div>
        <Segmentado etiqueta="Vista" valor={vista} onCambiar={setVista} opciones={[{ valor: 'usuarios', texto: 'Usuarios' }, { valor: 'solicitudes', texto: `Solicitudes${pendientes.length ? ` (${pendientes.length})` : ''}` }]} />
      </div>
      {vista === 'usuarios' && (
        <>
          <div className="buscador buscador--blanco" style={{ maxWidth: 420 }}><Icono nombre="buscar" tamano={18} /><input type="search" aria-label="Buscar clientes" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre o correo…" /></div>
          {!usuarios && <Cargando />}
          <ul className="lista-usuarios">
            {lista.map((u) => {
              const c = compras(u.id);
              return (
                <li key={u.id} className="tarjeta usuario-fila">
                  <Avatar texto={iniciales(u.nombre)} tamano={44} />
                  <div className="col" style={{ gap: 0, flex: 1, minWidth: 180 }}><strong className="t-fuerte">{u.nombre}</strong><span className="t-etq suave">{u.correo} · {u.telefono}</span><span className="t-etq suave">Desde {fecha(u.fechaRegistro, false)}</span></div>
                  <div className="col" style={{ gap: 0, minWidth: 120 }}><span className="t-etq suave">Compras</span><strong className="t-peq-f">{c.length} · {moneda(c.reduce((s, p) => s + p.total, 0))}</strong></div>
                  <label className="campo" style={{ minWidth: 170 }}><span className="campo__etq">Rol</span>
                    <select value={u.rol} disabled={u.id === yo.id} onChange={(e) => rol(u, e.target.value)}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  </label>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {vista === 'solicitudes' && (
        <>
          {solicitudes && !solicitudes.length && <EstadoVacio icono="usuarios" titulo="No hay solicitudes" texto="Cuando alguien pida vender con Cel The End, aparecerá aquí." />}
          <ul className="col" style={{ gap: 12, listStyle: 'none', padding: 0, margin: 0 }}>
            {(solicitudes || []).map((s) => (
              <li key={s.id} className="tarjeta">
                <div className="fila entre"><div className="fila"><Avatar texto={iniciales(s.nombre)} tamano={44} /><div className="col" style={{ gap: 0 }}><strong className="t-fuerte">{s.nombre}</strong><span className="t-etq suave">{s.correo} · {s.telefono} · Cédula {s.cedula}</span></div></div>
                  <Etiqueta tono={{ pendiente: 'aviso', aprobada: 'exito', rechazada: 'error' }[s.estado]}>{{ pendiente: 'Pendiente', aprobada: 'Aprobada', rechazada: 'Rechazada' }[s.estado]}</Etiqueta></div>
                <div className="solicitante__datos">
                  <div><span className="t-etq suave">Sucursal</span><strong className="t-peq-f">{sucursales?.find((x) => x.id === s.sucursalId)?.nombre}</strong></div>
                  <div><span className="t-etq suave">Experiencia</span><strong className="t-peq-f">{s.experiencia}</strong></div>
                  <div><span className="t-etq suave">Hoja de vida</span><strong className="t-peq-f">{s.hojaDeVida || 'No adjuntó'}</strong></div>
                  <div><span className="t-etq suave">Enviada</span><strong className="t-peq-f">{fecha(s.fecha)}</strong></div>
                </div>
                <p className="t-peq">“{s.motivo}”</p>
                {s.estado === 'pendiente' && <div className="fila"><button className="btn btn--primario btn--chico" onClick={() => responder(s, true)}><Icono nombre="check" tamano={16} grosor={2.5} />Aprobar y dar rol vendedor</button><button className="btn btn--secundario btn--chico" onClick={() => responder(s, false)}>Rechazar</button></div>}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
