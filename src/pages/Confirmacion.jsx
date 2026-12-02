// 08 · Confirmación del pedido
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useCargar } from '../hooks/useCargar.js';
import { obtenerPedido, pagarPedido } from '../services/pedidosService.js';
import { listarSucursales } from '../services/otrosServicios.js';
import { fecha, moneda } from '../utils/formato.js';
import VistaPedido from '../components/VistaPedido.jsx';
import Icono from '../components/Icono.jsx';
import { Cargando, EstadoFinanciamiento, EstadoPedido, EstadoVacio, MensajeError } from '../components/Comunes.jsx';

export default function Confirmacion() {
  const { id } = useParams();
  const { datos: p, cargando, error, recargar } = useCargar(() => obtenerPedido(id), [id]);
  const { datos: sucursales } = useCargar(listarSucursales);
  const [pagando, setPagando] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  if (cargando && !p) return <div className="contenedor pagina"><Cargando texto="Cargando tu pedido…" /></div>;
  if (error || !p) return <div className="contenedor pagina"><EstadoVacio titulo="No encontramos este pedido" accion={{ a: '/mis-pedidos', texto: 'Ver mis pedidos' }} /></div>;
  const fin = p.financiamiento;
  async function pagar() { setPagando(true); setErrorPago(''); try { await new Promise((r) => setTimeout(r, 700)); await pagarPedido(id); await recargar(); } catch (e) { setErrorPago(e.message); } finally { setPagando(false); } }
  return (
    <div className="contenedor angosto pagina">
      <section className={`tarjeta tarjeta--grande confirmacion ${p.pagado ? '' : 'confirmacion--pendiente'}`}>
        <span className="confirmacion__icono"><Icono nombre={p.pagado ? 'check' : 'reloj'} tamano={36} grosor={2.5} /></span>
        <h1 className="t-h1">{!p.pagado ? 'Tu pedido está pendiente de pago' : fin ? '¡Solicitud enviada!' : '¡Gracias por tu compra!'}</h1>
        <p className="t-cuerpo suave">
          {!p.pagado ? 'Guardamos tu pedido, pero aún no se ha pagado. Puedes completar el pago ahora.'
            : fin ? `Recibimos tu inicial de ${moneda(fin.inicial)}. Revisaremos tu financiamiento en hasta 24 horas y te avisaremos en Notificaciones.`
              : `Recibimos tu pago de ${moneda(p.total)}.${p.cliente.correo ? ` Te enviaremos novedades a ${p.cliente.correo}.` : ''}`}
        </p>
        <div className="confirmacion__datos">
          <div><span className="t-micro suave">Pedido</span><strong>{p.codigo}</strong></div>
          <div><span className="t-micro suave">Fecha</span><strong>{fecha(p.fecha)}</strong></div>
          <div><span className="t-micro suave">Estado</span><EstadoPedido estado={p.estado} /></div>
          {fin && <div><span className="t-micro suave">Crédito</span><EstadoFinanciamiento estado={fin.estado} /></div>}
        </div>
        {!p.pagado && <>{errorPago && <MensajeError texto={errorPago} />}<button className="btn btn--acento" onClick={pagar} disabled={pagando}>{pagando ? 'Procesando pago…' : `Pagar ${moneda(fin ? fin.inicial : p.total)}`}</button></>}
      </section>
      <section className="tarjeta tarjeta--grande"><h2 className="t-h2">Detalle del pedido</h2><VistaPedido pedido={p} sucursales={sucursales || []} /></section>
      <div className="fila" style={{ justifyContent: 'center' }}><Link to="/mis-pedidos" className="btn btn--secundario">Ver mis pedidos</Link><Link to="/catalogo" className="btn btn--primario">Seguir comprando</Link></div>
    </div>
  );
}
