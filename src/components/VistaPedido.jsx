// Contenido de un pedido: artículos, entrega, pago/financiamiento y totales.
// Se usa en Confirmación, Mis pedidos, Admin › Pedidos y Ventas.
import { METODOS_PAGO } from '../services/config.js';
import { moneda } from '../utils/formato.js';
import { FilaTotal, ImagenProducto } from './Comunes.jsx';

export default function VistaPedido({ pedido, sucursales = [] }) {
  const suc = sucursales.find((s) => String(s.id) === String(pedido.entrega?.sucursalId));
  const f = pedido.financiamiento;
  return (
    <div className="vista-pedido">
      <div className="tabla-scroll">
        <table className="tabla">
          <thead><tr><th>Artículo</th><th className="num solo-escritorio-celda">Cant.</th><th className="num solo-escritorio-celda">Precio</th><th className="num">Subtotal</th></tr></thead>
          <tbody>
            {pedido.detalles.map((d) => (
              <tr key={d.id}>
                <td><div className="articulo-pedido"><span className="articulo-pedido__img"><ImagenProducto src={d.imagen} alt="" mini /></span><span className="articulo-pedido__texto"><strong>{d.nombreProducto}</strong><small>{d.nombreVariante}<span className="solo-movil-celda"> · {d.cantidad} × {moneda(d.precioUnitario)}</span></small></span></div></td>
                <td className="num solo-escritorio-celda">{d.cantidad}</td>
                <td className="num solo-escritorio-celda">{moneda(d.precioUnitario)}</td>
                <td className="num"><strong>{moneda(d.subtotal)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="vista-pedido__pie">
        <div className="col" style={{ gap: 4 }}>
          <span className="t-micro suave">{pedido.entrega?.metodo === 'domicilio' ? 'Envío a domicilio' : 'Retiro en sucursal'}</span>
          {pedido.entrega?.metodo === 'domicilio'
            ? <p className="t-peq">{pedido.entrega.direccion}, {pedido.entrega.ciudad}{pedido.entrega.referencia ? ` · Ref.: ${pedido.entrega.referencia}` : ''}</p>
            : <p className="t-peq"><strong>{suc?.nombre || 'Sucursal'}</strong>{suc && <><br />{suc.direccion}, {suc.ciudad}<br /><span className="suave">{suc.horario}</span></>}</p>}
          <span className="t-micro suave" style={{ marginTop: 8 }}>Contacto</span>
          <p className="t-peq">{pedido.cliente?.nombre}{pedido.cliente?.telefono ? ` · ${pedido.cliente.telefono}` : ''}{pedido.cliente?.correo ? ` · ${pedido.cliente.correo}` : ''}</p>
          <span className="t-micro suave" style={{ marginTop: 8 }}>Pago</span>
          <p className="t-peq">{METODOS_PAGO[pedido.pago?.metodo] || '—'}{pedido.pago?.ultimos4 ? ` terminada en ${pedido.pago.ultimos4}` : ''}</p>
        </div>
        <div className="totales">
          <FilaTotal etiqueta="Subtotal" valor={moneda(pedido.subtotal)} />
          {pedido.descuento > 0 && <FilaTotal etiqueta={`Descuento${pedido.cupon ? ` (${pedido.cupon})` : ''}`} valor={`−${moneda(pedido.descuento)}`} />}
          <FilaTotal etiqueta="Envío" valor={pedido.envio ? moneda(pedido.envio) : 'Gratis'} />
          <hr className="divisor" />
          <FilaTotal etiqueta={f ? 'Total al contado' : 'Total'} valor={moneda(pedido.total)} fuerte />
          {f && (
            <div className="caja-financiamiento">
              <span className="t-peq-f">Financiamiento · {f.meses} meses</span>
              <FilaTotal etiqueta="Inicial" valor={moneda(f.inicial)} />
              <FilaTotal etiqueta={`${f.meses} cuotas de`} valor={moneda(f.cuota)} />
              <FilaTotal etiqueta="Total financiado" valor={moneda(f.totalFinanciado)} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
