// Admin — Citas en sucursal: ver, cambiar día y hora, cancelar o marcar como atendidas.
import { useMemo, useState } from 'react';
import { useCargar } from '../../hooks/useCargar.js';
import { listarCitas, listarSucursales, reprogramarCita, cancelarCita, marcarCitaAtendida, HORAS_CITA, ESTADOS_CITA } from '../../services/otrosServicios.js';
import { useToast } from '../../context/ToastContext.jsx';
import { fecha as fechaHora } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Campo, Cargando, Chip, EstadoVacio, Etiqueta, Modal } from '../../components/Comunes.jsx';

const hoy = () => new Date().toISOString().slice(0, 10);
const diaCorto = (ymd) => new Date(`${ymd}T12:00`).toLocaleDateString('es-DO', { weekday: 'short', day: '2-digit', month: 'short' });
const estadoDe = (c) => c.estado || 'pendiente';

const FILTROS = [
  ['proximas', 'Próximas', (c) => estadoDe(c) === 'pendiente' && c.fecha >= hoy()],
  ['vencidas', 'Sin atender', (c) => estadoDe(c) === 'pendiente' && c.fecha < hoy()],
  ['atendidas', 'Atendidas', (c) => estadoDe(c) === 'atendida'],
  ['canceladas', 'Canceladas', (c) => estadoDe(c) === 'cancelada'],
  ['todas', 'Todas', () => true],
];

export function ModalReprogramar({ cita, sucursales, onCerrar, onListo }) {
  const { mostrar } = useToast();
  const [f, setF] = useState({ fecha: cita.fecha < hoy() ? hoy() : cita.fecha, hora: cita.hora, sucursalId: String(cita.sucursalId || ''), mensaje: '' });
  const [guardando, setGuardando] = useState(false);
  const sinCambios = f.fecha === cita.fecha && f.hora === cita.hora && String(f.sucursalId) === String(cita.sucursalId) && estadoDe(cita) === 'pendiente';
  async function guardar() {
    if (!f.fecha || f.fecha < hoy()) { mostrar('Elige una fecha de hoy en adelante.', 'error'); return; }
    setGuardando(true);
    try { await reprogramarCita(cita, f, f.mensaje); mostrar(`Cita de ${cita.nombre} movida al ${diaCorto(f.fecha)} a las ${f.hora}`, 'exito'); onListo(); }
    catch (e) { mostrar(e.message, 'error'); setGuardando(false); }
  }
  return (
    <Modal abierto titulo="Cambiar día y hora" onCerrar={onCerrar} ancho={520}>
      <h2 className="t-h2">Mover la cita de {cita.nombre}</h2>
      <p className="t-peq suave">Ahora: {diaCorto(cita.fecha)} a las {cita.hora}. {cita.usuarioId || cita.correo ? 'Le avisamos del cambio por notificación' + (cita.correo ? ' y por correo.' : '.') : `No tiene cuenta: avísale por teléfono al ${cita.telefono}.`}</p>
      <div className="form-grid">
        <Campo etiqueta="Nuevo día"><input type="date" min={hoy()} value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} /></Campo>
        <Campo etiqueta="Nueva hora"><select value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })}>{[...new Set([...HORAS_CITA, cita.hora])].sort().map((h) => <option key={h}>{h}</option>)}</select></Campo>
      </div>
      <Campo etiqueta="Sucursal"><select value={f.sucursalId} onChange={(e) => setF({ ...f, sucursalId: e.target.value })}>{(sucursales || []).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>
      <Campo etiqueta="Mensaje para la persona (opcional)"><textarea rows={3} maxLength={500} value={f.mensaje} onChange={(e) => setF({ ...f, mensaje: e.target.value })} placeholder="Ej.: El asesor de crédito no estará ese día; te esperamos el jueves." /></Campo>
      <div className="modal__acciones">
        <button className="btn btn--secundario" onClick={onCerrar}>Cancelar</button>
        <button className="btn btn--primario" disabled={guardando || sinCambios} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar y avisar'}</button>
      </div>
    </Modal>
  );
}

export function ModalCancelar({ cita, onCerrar, onListo }) {
  const { mostrar } = useToast();
  const [mensaje, setMensaje] = useState('');
  const [guardando, setGuardando] = useState(false);
  async function cancelar() {
    setGuardando(true);
    try { await cancelarCita(cita, mensaje); mostrar(`Cita de ${cita.nombre} cancelada`); onListo(); }
    catch (e) { mostrar(e.message, 'error'); setGuardando(false); }
  }
  return (
    <Modal abierto titulo="Cancelar cita" onCerrar={onCerrar} ancho={500}>
      <span className="modal__icono"><Icono nombre="calendario" tamano={24} grosor={2} /></span>
      <h2 className="t-h2">¿Cancelar la cita de {cita.nombre}?</h2>
      <p className="t-peq suave">{diaCorto(cita.fecha)} a las {cita.hora} · {cita.motivo}. {cita.usuarioId || cita.correo ? 'Le avisamos de la cancelación.' : `No tiene cuenta: avísale por teléfono al ${cita.telefono}.`}</p>
      <Campo etiqueta="Mensaje para la persona (opcional)" ayuda="Si lo dejas vacío, se envía el aviso automático de cancelación.">
        <textarea rows={3} maxLength={500} value={mensaje} onChange={(e) => setMensaje(e.target.value)} placeholder="Ej.: La sucursal cerrará ese día por inventario. Agenda otro día cuando quieras." />
      </Campo>
      <div className="modal__acciones">
        <button className="btn btn--secundario" onClick={onCerrar}>Volver</button>
        <button className="btn btn--peligro" disabled={guardando} onClick={cancelar}>{guardando ? 'Cancelando…' : 'Sí, cancelar cita'}</button>
      </div>
    </Modal>
  );
}

export default function AdminCitas() {
  const { mostrar } = useToast();
  const { datos: citas, recargar } = useCargar(listarCitas);
  const { datos: sucursales } = useCargar(listarSucursales);
  const [filtro, setFiltro] = useState('proximas');
  const [sucursal, setSucursal] = useState('');
  const [q, setQ] = useState('');
  const [moviendo, setMoviendo] = useState(null);
  const [cancelando, setCancelando] = useState(null);

  const cuenta = (fn) => (citas || []).filter(fn).length;
  const lista = useMemo(() => {
    const fn = FILTROS.find((x) => x[0] === filtro)[2];
    const t = q.trim().toLowerCase();
    return (citas || [])
      .filter((c) => fn(c) && (!sucursal || String(c.sucursalId) === sucursal) && (!t || `${c.nombre} ${c.telefono} ${c.motivo}`.toLowerCase().includes(t)))
      .sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`) * (filtro === 'proximas' ? 1 : -1));
  }, [citas, filtro, sucursal, q]);
  const nombreSuc = (id) => sucursales?.find((s) => String(s.id) === String(id))?.nombre || '—';

  async function atendida(c) {
    try { await marcarCitaAtendida(c); mostrar(`Cita de ${c.nombre} marcada como atendida`, 'exito'); recargar(); }
    catch (e) { mostrar(e.message, 'error'); }
  }

  return (
    <div className="col panel-pagina">
      <div className="cabecera"><h1 className="t-h1">Citas en sucursal</h1><p className="t-peq suave">{citas ? `${cuenta(FILTROS[0][2])} próximas · ${cuenta(FILTROS[1][2])} sin atender` : ' '}</p></div>
      <div className="fila" style={{ gap: 12, flexWrap: 'wrap' }}>
        <div className="buscador buscador--blanco" style={{ flex: '1 1 260px', maxWidth: 420 }}><Icono nombre="buscar" tamano={18} /><input type="search" aria-label="Buscar citas" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, teléfono o motivo…" /></div>
        <label className="campo" style={{ minWidth: 200 }}><span className="sr-only">Sucursal</span>
          <select value={sucursal} onChange={(e) => setSucursal(e.target.value)} aria-label="Sucursal"><option value="">Todas las sucursales</option>{(sucursales || []).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select>
        </label>
      </div>
      <div className="chips">{FILTROS.map(([k, t, fn]) => <Chip key={k} activo={filtro === k} onClick={() => setFiltro(k)}>{t}{citas ? ` (${cuenta(fn)})` : ''}</Chip>)}</div>

      {!citas && <Cargando />}
      {citas && !lista.length && <EstadoVacio icono="calendario" titulo="No hay citas aquí" texto="Las personas agendan visitas desde la página de Financiamiento." />}
      <ul className="col" style={{ gap: 12, listStyle: 'none', padding: 0, margin: 0 }}>
        {lista.map((c) => {
          const est = ESTADOS_CITA[estadoDe(c)] || ESTADOS_CITA.pendiente;
          const tel = String(c.telefono || '').replace(/\D/g, '');
          return (
            <li key={c.id} className="tarjeta cita-admin">
              <span className="cita__fecha"><strong>{new Date(`${c.fecha}T12:00`).toLocaleDateString('es-DO', { day: '2-digit', month: 'short' })}</strong><small>{c.hora}</small></span>
              <div className="col" style={{ gap: 2, flex: 1, minWidth: 200 }}>
                <div className="fila" style={{ gap: 8, flexWrap: 'wrap' }}><strong className="t-fuerte">{c.nombre}</strong><Etiqueta tono={est.tono}>{est.nombre}</Etiqueta>{c.reprogramada && estadoDe(c) === 'pendiente' && <Etiqueta tono="neutro">Reprogramada</Etiqueta>}</div>
                <span className="t-peq">{c.motivo} · {nombreSuc(c.sucursalId)}</span>
                <span className="t-etq suave">{c.telefono}{c.correo ? ` · ${c.correo}` : ''}{c.usuarioId ? '' : ' · sin cuenta'} · agendada {fechaHora(c.creada)}</span>
                {c.mensajeAdmin && <span className="t-etq suave">Mensaje enviado: “{c.mensajeAdmin}”</span>}
              </div>
              <div className="fila cita-admin__acciones">
                {tel && <a className="btn btn--suave btn--chico" href={`https://wa.me/1${tel}`} target="_blank" rel="noreferrer">WhatsApp</a>}
                {tel && <a className="btn btn--suave btn--chico" href={`tel:+1${tel}`}>Llamar</a>}
                {estadoDe(c) !== 'atendida' && <button className="btn btn--secundario btn--chico" onClick={() => setMoviendo(c)}><Icono nombre="calendario" tamano={16} />{estadoDe(c) === 'cancelada' ? 'Reactivar' : 'Cambiar día y hora'}</button>}
                {estadoDe(c) === 'pendiente' && <button className="btn btn--primario btn--chico" onClick={() => atendida(c)}><Icono nombre="check" tamano={16} grosor={2.5} />Atendida</button>}
                {estadoDe(c) === 'pendiente' && <button className="btn btn--suave btn--chico peligro" onClick={() => setCancelando(c)}>Cancelar</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {moviendo && <ModalReprogramar cita={moviendo} sucursales={sucursales} onCerrar={() => setMoviendo(null)} onListo={() => { setMoviendo(null); recargar(); }} />}
      {cancelando && <ModalCancelar cita={cancelando} onCerrar={() => setCancelando(null)} onListo={() => { setCancelando(null); recargar(); }} />}
    </div>
  );
}
