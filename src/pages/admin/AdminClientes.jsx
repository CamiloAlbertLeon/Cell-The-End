// Admin — Clientes (A10): usuarios y roles + solicitudes para vender.
import { useMemo, useState } from 'react';
import { useCargar } from '../../hooks/useCargar.js';
import { cambiarRol, listarUsuarios } from '../../services/usuariosService.js';
import { listarSolicitudes, listarSucursales, responderSolicitud, enlaceDocumento, MENSAJE_APROBADA, MENSAJE_RECHAZO } from '../../services/otrosServicios.js';
import { listarPedidos, compraCompletada } from '../../services/pedidosService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ROLES } from '../../services/config.js';
import { fecha, iniciales, moneda } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Avatar, Cargando, EstadoVacio, Etiqueta, Modal, Segmentado } from '../../components/Comunes.jsx';

// Hoja de vida adjunta: se abre con un enlace temporal (Supabase) o se descarga (db.json)
function DocumentoAdjunto({ doc }) {
  const { mostrar } = useToast();
  const [abriendo, setAbriendo] = useState(false);
  if (!doc) return <strong className="t-peq-f">No adjuntó</strong>;
  if (typeof doc === 'string') return <span className="t-peq">{doc} <small className="suave">(enviada antes de que se guardaran los archivos)</small></span>;
  async function abrir() {
    const ventana = doc.datos ? null : window.open('', '_blank');
    setAbriendo(true);
    try {
      const url = await enlaceDocumento(doc);
      if (!url) throw new Error('No se encontró el archivo.');
      if (ventana) { ventana.location.href = url; } else {
        const a = document.createElement('a'); a.href = url; a.download = doc.nombre || 'hoja-de-vida'; document.body.appendChild(a); a.click(); a.remove();
      }
    } catch (e) { ventana?.close(); mostrar(e.message, 'error'); }
    setAbriendo(false);
  }
  return (
    <button type="button" className="btn btn--suave btn--chico documento" onClick={abrir} disabled={abriendo} title={doc.nombre}>
      <Icono nombre="recibo" tamano={16} /><span className="documento__nombre">{abriendo ? 'Abriendo…' : doc.nombre}</span><small className="suave">{Math.max(1, Math.round((doc.tamano || 0) / 1024))} KB</small>
    </button>
  );
}

// Responder una solicitud con el mensaje automático o uno escrito por el admin
function ModalResponder({ solicitud, aprobar, onCerrar, onListo }) {
  const { mostrar } = useToast();
  const [tipo, setTipo] = useState('automatico');
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (!solicitud) return null;
  const automatico = aprobar ? MENSAJE_APROBADA : MENSAJE_RECHAZO;
  async function enviar() {
    if (tipo === 'personalizado' && texto.trim().length < 5) { mostrar('Escribe el mensaje para la persona.', 'error'); return; }
    setEnviando(true);
    try {
      await responderSolicitud(solicitud, aprobar, tipo === 'personalizado' ? texto : '');
      mostrar(aprobar ? `${solicitud.nombre} ahora es vendedor` : 'Solicitud rechazada y mensaje enviado', aprobar ? 'exito' : 'info');
      onListo();
    } catch (e) { mostrar(e.message, 'error'); setEnviando(false); }
  }
  return (
    <Modal abierto titulo={aprobar ? 'Aprobar solicitud' : 'Rechazar solicitud'} onCerrar={onCerrar} ancho={520}>
      <h2 className="t-h2">{aprobar ? `Aprobar a ${solicitud.nombre}` : `Rechazar la solicitud de ${solicitud.nombre}`}</h2>
      <p className="t-peq suave">El mensaje le llega como notificación en la tienda y por correo a {solicitud.correo}.</p>
      <div className="col" style={{ gap: 8 }} role="radiogroup" aria-label="Mensaje">
        <label className={`opcion ${tipo === 'automatico' ? 'esta-activa' : ''}`}><input type="radio" name="tipo-mensaje" checked={tipo === 'automatico'} onChange={() => setTipo('automatico')} /><span className="col" style={{ gap: 2 }}><strong className="t-peq-f">Mensaje automático</strong><span className="t-etq suave">{automatico}</span></span></label>
        <label className={`opcion ${tipo === 'personalizado' ? 'esta-activa' : ''}`}><input type="radio" name="tipo-mensaje" checked={tipo === 'personalizado'} onChange={() => setTipo('personalizado')} /><span className="col" style={{ gap: 2 }}><strong className="t-peq-f">Mensaje personalizado</strong><span className="t-etq suave">Explica el motivo o qué le falta.</span></span></label>
      </div>
      {tipo === 'personalizado' && (
        <label className="campo"><span className="campo__etq">Mensaje</span>
          <textarea rows={5} autoFocus value={texto} maxLength={800} onChange={(e) => setTexto(e.target.value)} placeholder={aprobar ? 'Ej.: ¡Bienvenido! Pasa el lunes a las 9:00 por la sucursal para tu capacitación.' : 'Ej.: Necesitamos al menos 1 año de experiencia en ventas. Puedes volver a aplicar en 6 meses.'} />
          <small className="t-etq suave">{texto.length}/800</small>
        </label>
      )}
      <div className="modal__acciones">
        <button className="btn btn--secundario" onClick={onCerrar}>Cancelar</button>
        <button className={`btn ${aprobar ? 'btn--primario' : 'btn--peligro'}`} disabled={enviando} onClick={enviar}>{enviando ? 'Enviando…' : aprobar ? 'Aprobar y avisar' : 'Rechazar y avisar'}</button>
      </div>
    </Modal>
  );
}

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
  const compras = (id) => (pedidos || []).filter((p) => String(p.clienteId) === String(id) && compraCompletada(p));

  async function rol(u, r) {
    setUsuarios((l) => l.map((x) => (x.id === u.id ? { ...x, rol: r } : x)));
    await cambiarRol(u.id, r); mostrar(`${u.nombre} ahora es ${ROLES[r].toLowerCase()}`);
  }
  const [respondiendo, setRespondiendo] = useState(null); // { solicitud, aprobar }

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
                  <div><span className="t-etq suave">Hoja de vida</span><DocumentoAdjunto doc={s.hojaDeVida} /></div>
                  <div><span className="t-etq suave">Enviada</span><strong className="t-peq-f">{fecha(s.fecha)}</strong></div>
                </div>
                <p className="t-peq">“{s.motivo}”</p>
                {s.estado !== 'pendiente' && s.mensajeRespuesta && <p className="t-etq suave" style={{ whiteSpace: 'pre-line' }}><strong>Respuesta enviada{s.fechaRespuesta ? ` el ${fecha(s.fechaRespuesta)}` : ''}:</strong> {s.mensajeRespuesta}</p>}
                {s.estado === 'pendiente' && <div className="fila"><button className="btn btn--primario btn--chico" onClick={() => setRespondiendo({ solicitud: s, aprobar: true })}><Icono nombre="check" tamano={16} grosor={2.5} />Aprobar y dar rol vendedor</button><button className="btn btn--secundario btn--chico" onClick={() => setRespondiendo({ solicitud: s, aprobar: false })}>Rechazar…</button></div>}
              </li>
            ))}
          </ul>
        </>
      )}
      <ModalResponder solicitud={respondiendo?.solicitud} aprobar={respondiendo?.aprobar} onCerrar={() => setRespondiendo(null)} onListo={() => { setRespondiendo(null); recargarS(); recargarU(); }} />
    </div>
  );
}
