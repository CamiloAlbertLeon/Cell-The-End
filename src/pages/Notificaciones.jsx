// Notificaciones — lista simple guardada en db.json
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCargar } from '../hooks/useCargar.js';
import { eliminarNotificacion, listarNotificaciones, marcarLeida, marcarTodasLeidas } from '../services/notificacionesService.js';
import { fechaRelativa } from '../utils/formato.js';
import Icono from '../components/Icono.jsx';
import { Cargando, EstadoVacio } from '../components/Comunes.jsx';

const ICONO = { info: 'info', exito: 'check', aviso: 'reloj', error: 'alerta' };

export default function Notificaciones() {
  const { usuario } = useAuth();
  const { datos: lista, cargando, recargar } = useCargar(() => listarNotificaciones(usuario.id), [usuario.id]);
  const noLeidas = (lista || []).filter((n) => !n.leida).length;
  return (
    <div className="contenedor angosto pagina">
      <div className="cabecera-fila">
        <div className="cabecera"><h1 className="t-h1">Notificaciones</h1><p className="t-peq suave">{noLeidas ? `${noLeidas} sin leer` : 'Estás al día'}</p></div>
        {noLeidas > 0 && <button className="btn btn--secundario btn--chico" onClick={async () => { await marcarTodasLeidas(usuario.id); recargar(); }}>Marcar todas como leídas</button>}
      </div>
      {cargando && !lista && <Cargando />}
      {lista && !lista.length && <EstadoVacio icono="campana" titulo="No tienes notificaciones" texto="Aquí verás avisos de tus pedidos, pagos y solicitudes." />}
      <ul className="notificaciones">
        {(lista || []).map((n) => (
          <li key={n.id} className={`notificacion ${n.leida ? '' : 'es-nueva'}`}>
            <span className={`icono-caja icono-caja--${n.tipo}`}><Icono nombre={ICONO[n.tipo] || 'info'} tamano={20} /></span>
            <div className="col" style={{ gap: 2, flex: 1, minWidth: 0 }}>
              <div className="fila entre"><strong className="t-fuerte">{n.titulo}</strong><span className="t-etq suave">{fechaRelativa(n.fecha)}</span></div>
              <p className="t-peq suave">{n.mensaje}</p>
              <div className="fila" style={{ gap: 8, marginTop: 4 }}>
                {n.enlace && <Link to={n.enlace} className="btn btn--suave btn--chico" onClick={() => !n.leida && marcarLeida(n.id)}>Ver</Link>}
                {!n.leida && <button className="btn btn--texto btn--chico" onClick={async () => { await marcarLeida(n.id); recargar(); }}>Marcar como leída</button>}
                <button className="btn btn--texto btn--chico" onClick={async () => { await eliminarNotificacion(n.id); recargar(); }} aria-label="Eliminar notificación"><Icono nombre="basura" tamano={16} /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
