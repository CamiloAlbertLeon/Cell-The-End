// 09 · Mis pedidos — de la cuenta (con sesión) o de este navegador (invitado).
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCargar } from '../hooks/useCargar.js';
import { idsPedidosInvitado, listarPedidos, pagarPedido } from '../services/pedidosService.js';
import { listarSucursales } from '../services/otrosServicios.js';
import { fecha, moneda } from '../utils/formato.js';
import VistaPedido from '../components/VistaPedido.jsx';
import Icono from '../components/Icono.jsx';
import { Cargando, EstadoFinanciamiento, EstadoPedido, EstadoVacio, MensajeError } from '../components/Comunes.jsx';

export default function MisPedidos() {
  const { usuario } = useAuth();
  const { datos: pedidos, cargando, error, recargar } = useCargar(() => (usuario ? listarPedidos({ clienteId: usuario.id }) : listarPedidos({ ids: idsPedidosInvitado() })), [usuario?.id]);
  const { datos: sucursales } = useCargar(listarSucursales);
  const [abierto, setAbierto] = useState(null);
  const [pagandoId, setPagandoId] = useState(null);
  const [errorPago, setErrorPago] = useState('');
  async function pagar(id) { setPagandoId(id); setErrorPago(''); try { await new Promise((r) => setTimeout(r, 700)); await pagarPedido(id); await recargar(); } catch (e) { setErrorPago(e.message); } finally { setPagandoId(null); } }
  return (
    <div className="contenedor angosto pagina">
      <div className="cabecera"><h1 className="t-h1">Mis pedidos</h1><p className="t-peq suave">{usuario ? `Pedidos de la cuenta de ${usuario.nombre}.` : <>Compraste como invitado: aquí ves los pedidos hechos desde este navegador. <Link to="/login?volver=/mis-pedidos">Inicia sesión</Link> para ver los de tu cuenta.</>}</p></div>
      {cargando && !pedidos && <Cargando texto="Cargando pedidos…" />}
      {error && <MensajeError texto={error} onReintentar={recargar} />}
      {errorPago && <MensajeError texto={errorPago} />}
      {pedidos && !pedidos.length && <EstadoVacio titulo="Aún no tienes pedidos" texto="Cuando completes una compra la verás aquí." accion={{ a: '/catalogo', texto: 'Explorar el catálogo' }} />}
      {pedidos?.length > 0 && (
        <ul className="lista-pedidos">
          {pedidos.map((p) => {
            const open = abierto === p.id;
            const unidades = p.detalles.reduce((s, d) => s + d.cantidad, 0);
            return (
              <li key={p.id} className={`pedido ${open ? 'esta-abierto' : ''}`}>
                <button className="pedido__cabecera" onClick={() => setAbierto(open ? null : p.id)} aria-expanded={open}>
                  <span className="pedido__codigo"><strong className="t-fuerte">{p.codigo}</strong><small className="t-etq suave">{fecha(p.fecha)}</small></span>
                  <span className="pedido__unidades t-peq suave">{unidades} {unidades === 1 ? 'artículo' : 'artículos'}</span>
                  <span className="pedido__estados"><EstadoPedido estado={p.estado} />{p.financiamiento && <EstadoFinanciamiento estado={p.financiamiento.estado} />}</span>
                  <strong className="pedido__total t-fuerte">{moneda(p.total)}</strong>
                  <Icono nombre="chevAbajo" className="pedido__flecha" tamano={18} />
                </button>
                {open && (
                  <div className="pedido__cuerpo">
                    <VistaPedido pedido={p} sucursales={sucursales || []} />
                    <div className="fila">
                      {!p.pagado && <button className="btn btn--acento" onClick={() => pagar(p.id)} disabled={pagandoId === p.id}>{pagandoId === p.id ? 'Procesando…' : `Pagar ${moneda(p.financiamiento ? p.financiamiento.inicial : p.total)}`}</button>}
                      <Link to={`/pedido/${p.id}/confirmacion`} className="btn btn--secundario">Ver resumen completo</Link>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
