// 06 · Carrito
import { Link, useNavigate } from 'react-router-dom';
import { useCarrito } from '../context/CartContext.jsx';
import { ENVIO_GRATIS_DESDE } from '../services/config.js';
import { moneda } from '../utils/formato.js';
import Icono from '../components/Icono.jsx';
import { EstadoVacio, FilaTotal, ImagenProducto, SelectorCantidad } from '../components/Comunes.jsx';

export default function Carrito() {
  const { items, totales, cambiarCantidad, quitar, vaciar } = useCarrito();
  const navegar = useNavigate();
  if (!items.length) return <div className="contenedor pagina"><EstadoVacio icono="carrito" titulo="Tu carrito está vacío" texto="Explora el catálogo y agrega tu próximo equipo." accion={{ a: '/catalogo', texto: 'Ir al catálogo' }} /></div>;
  const falta = ENVIO_GRATIS_DESDE - totales.subtotal;
  return (
    <div className="contenedor pagina">
      <div className="cabecera"><h1 className="t-h1">Carrito</h1><p className="t-peq suave">{totales.cantidad} {totales.cantidad === 1 ? 'artículo' : 'artículos'}</p></div>
      <div className="dos-col">
        <section className="col" style={{ gap: 14 }}>
          <ul className="lista-carrito">
            {items.map((it) => (
              <li key={it.varianteId} className="linea-carrito">
                <Link to={`/producto/${it.productoId}`} className="linea-carrito__img"><ImagenProducto src={it.imagen} alt={it.nombre} mini /></Link>
                <div className="linea-carrito__info">
                  <span className="t-micro morado">{it.marca}</span>
                  <Link to={`/producto/${it.productoId}`} className="t-h3" style={{ color: 'var(--tinta)' }}>{it.nombre}</Link>
                  <span className="t-peq suave">{it.nombreVariante}</span>
                  <span className="t-etq suave">{moneda(it.precio)} c/u</span>
                </div>
                <div className="linea-carrito__acciones">
                  <SelectorCantidad chico valor={it.cantidad} max={it.stock} onCambiar={(n) => cambiarCantidad(it.varianteId, n)} />
                  <strong className="linea-carrito__sub">{moneda(it.precio * it.cantidad)}</strong>
                  <button className="btn-icono" onClick={() => quitar(it.varianteId)} aria-label={`Quitar ${it.nombre}`}><Icono nombre="basura" /></button>
                </div>
              </li>
            ))}
          </ul>
          <div className="fila entre"><Link to="/catalogo" className="fila t-peq-f" style={{ gap: 6 }}><Icono nombre="atras" tamano={16} grosor={2} />Seguir comprando</Link><button className="btn btn--texto" onClick={vaciar}>Vaciar carrito</button></div>
        </section>
        <aside className="tarjeta pegajoso">
          <h2 className="t-h3">Resumen</h2>
          <div className="totales"><FilaTotal etiqueta="Subtotal" valor={moneda(totales.subtotal)} /><hr className="divisor" /><FilaTotal etiqueta="Total" valor={moneda(totales.subtotal)} fuerte /></div>
          <p className="t-peq suave">{falta > 0 ? `El envío a domicilio es gratis si agregas ${moneda(falta)} más. Retirar en sucursal siempre es gratis.` : 'Tu pedido tiene envío gratis.'}</p>
          <p className="t-peq-f morado">También puedes pagarlo en cuotas en el siguiente paso.</p>
          <button className="btn btn--primario btn--bloque" onClick={() => navegar('/checkout')}>Continuar con la compra</button>
        </aside>
      </div>
    </div>
  );
}
