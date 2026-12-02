// "Tarjeta producto" del Figma. Admite vista cuadrícula o lista (Preferencias).
import { Link } from 'react-router-dom';
import { ImagenProducto, Etiqueta } from './Comunes.jsx';
import { moneda } from '../utils/formato.js';
import { cuotaDesde } from '../utils/calculos.js';

export default function TarjetaProducto({ producto, vista = 'cuadricula', planes = [], mostrarCuotas = false }) {
  const agotado = producto.stockTotal === 0;
  const colores = [...new Map(producto.variantes.map((v) => [v.colorHex, v])).values()].slice(0, 4);
  const cuota = mostrarCuotas && planes.length ? cuotaDesde(producto.precioDesde, planes) : 0;
  return (
    <Link to={`/producto/${producto.id}`} className={`tarjeta-producto tarjeta-producto--${vista} ${agotado ? 'es-agotado' : ''}`}>
      <div className="tarjeta-producto__imagen">
        <ImagenProducto src={producto.imagenes?.[0]} alt={producto.nombre} />
        {agotado ? <span className="tarjeta-producto__insignia"><Etiqueta tono="error">Agotado</Etiqueta></span>
          : producto.destacado ? <span className="tarjeta-producto__insignia"><Etiqueta tono="destacado">Destacado</Etiqueta></span> : null}
      </div>
      <div className="tarjeta-producto__info">
        <span className="t-micro morado">{producto.marca}</span>
        <h3 className="t-h3">{producto.nombre}</h3>
        <div className="tarjeta-producto__pie">
          <div className="tarjeta-producto__precio">
            {producto.variantes.length > 1 && <span className="t-etq suave">Desde</span>}
            <span className="t-precio">{moneda(producto.precioDesde)}</span>
            {cuota > 0 && <span className="t-etq acento">o {moneda(cuota)}/mes</span>}
          </div>
          <span className="puntos-color" aria-label={`${colores.length} colores`}>
            {colores.map((v) => <span key={v.colorHex} style={{ background: v.colorHex }} title={v.color} />)}
          </span>
        </div>
      </div>
    </Link>
  );
}
