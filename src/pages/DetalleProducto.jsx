// 05 · Detalle del producto — galería de fotos, variantes, cantidad, cuota de financiamiento.
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useCargar } from '../hooks/useCargar.js';
import { obtenerCatalogo, obtenerProducto, fotosDeColor, claveColor } from '../services/productosService.js';
import { listarPlanes } from '../services/otrosServicios.js';
import { useCarrito } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { usePreferencias } from '../context/PreferenciasContext.jsx';
import { CATEGORIAS } from '../services/config.js';
import { moneda } from '../utils/formato.js';
import { cuotaDesde } from '../utils/calculos.js';
import TarjetaProducto from '../components/TarjetaProducto.jsx';
import Icono from '../components/Icono.jsx';
import { Cargando, EstadoVacio, ImagenProducto, SelectorCantidad } from '../components/Comunes.jsx';

export default function DetalleProducto() {
  const { id } = useParams();
  const navegar = useNavigate();
  const pedirSesion = () => { mostrar('Inicia sesión o crea una cuenta para comprar.', 'info'); navegar(`/login?volver=${encodeURIComponent(`/producto/${id}`)}`); };
  const { items, agregar } = useCarrito();
  const { mostrar } = useToast();
  const { prefs } = usePreferencias();
  const { datos: producto, cargando, error } = useCargar(() => obtenerProducto(id), [id]);
  const { datos: catalogo } = useCargar(() => obtenerCatalogo());
  const { datos: planes } = useCargar(listarPlanes);
  const [varianteId, setVarianteId] = useState(null);
  const [cantidad, setCantidad] = useState(1);
  const [foto, setFoto] = useState(0);

  useEffect(() => {
    if (producto) { setVarianteId((producto.variantes.find((v) => v.stock > 0) || producto.variantes[0])?.id ?? null); setCantidad(1); setFoto(0); }
  }, [producto]);

  const variante = producto?.variantes.find((v) => v.id === varianteId);
  // Galería: primero las fotos del color elegido y después las imágenes generales,
  // sin repetir y sin las fotos que pertenecen a otro color
  const galeria = useMemo(() => {
    const base = producto?.imagenes || [];
    const delColor = (variante && fotosDeColor(producto, variante.color)) || (variante?.imagen ? [variante.imagen] : []);
    const deOtros = new Set((producto?.fotosColor || []).filter((c) => !variante || claveColor(c.color) !== claveColor(variante.color)).flatMap((c) => c.imagenes || []));
    const lista = [...delColor, ...base.filter((x) => !deOtros.has(x))];
    return [...new Set(lista.filter(Boolean))];
  }, [producto, variante]);
  useEffect(() => { setFoto(0); }, [variante?.color]);
  const enCarrito = items.find((i) => i.varianteId === varianteId)?.cantidad || 0;
  const disponible = variante ? Math.max(variante.stock - enCarrito, 0) : 0;
  const relacionados = useMemo(() => (catalogo && producto ? catalogo.filter((p) => p.categoria === producto.categoria && p.id !== producto.id).slice(0, 4) : []), [catalogo, producto]);

  if (cargando) return <div className="contenedor pagina"><Cargando /></div>;
  if (error || !producto || producto.activo === false) return <div className="contenedor pagina"><EstadoVacio icono="buscar" titulo="Producto no encontrado" texto="Puede que ya no esté disponible." accion={{ a: '/catalogo', texto: 'Volver al catálogo' }} /></div>;

  const item = () => ({ varianteId: variante.id, productoId: producto.id, nombre: producto.nombre, nombreVariante: variante.nombre, marca: producto.marca, categoria: producto.categoria, imagen: variante.imagen || producto.imagenes[0] || null, colorHex: variante.colorHex, precio: variante.precio, stock: variante.stock });
  const cuota = variante && planes ? cuotaDesde(variante.precio, planes) : 0;
  const cat = CATEGORIAS.find((c) => c.id === producto.categoria);

  return (
    <div className="contenedor pagina">
      <nav className="migas" aria-label="Ruta"><Link to="/catalogo">Catálogo</Link><span>/</span><Link to={`/catalogo?categoria=${producto.categoria}`}>{cat?.nombre}</Link><span>/</span><span aria-current="page">{producto.nombre}</span></nav>
      <article className="detalle">
        <div className="detalle__galeria">
          <div className="detalle__foto"><ImagenProducto src={galeria[foto]} alt={`${producto.nombre}${variante ? ` · ${variante.color}` : ''}`} grande /></div>
          {galeria.length > 1 && (
            <div className="miniaturas">
              {galeria.map((src, i) => (
                <button key={i} className={`miniatura ${i === foto ? 'esta-activa' : ''}`} onClick={() => setFoto(i)} aria-label={`Ver foto ${i + 1}`}><ImagenProducto src={src} mini /></button>
              ))}
            </div>
          )}
        </div>
        <div className="detalle__info">
          <span className="t-micro morado">{producto.marca}</span>
          <h1 className="t-h1">{producto.nombre}</h1>
          <p className="t-cuerpo suave">{producto.descripcion}</p>
          <div className="col" style={{ gap: 2 }}>
            <span className="t-precio-g">{variante ? moneda(variante.precio) : '—'}</span>
            <span className="t-etq suave">Precio al contado · ITBIS incluido</span>
            {cuota > 0 && <span className="t-peq-f morado">o desde {moneda(cuota)}/mes con financiamiento · <Link to={`/financiamiento?producto=${producto.id}&variante=${variante?.id}`}>Ver planes</Link></span>}
          </div>
          <fieldset className="variantes">
            <legend className="t-peq-f">Elige una opción <span className="suave">({producto.variantes.length} disponibles)</span></legend>
            <div className="variantes__lista">
              {producto.variantes.map((v) => (
                <button key={v.id} type="button" aria-pressed={v.id === varianteId} className={`variante ${v.id === varianteId ? 'esta-activa' : ''} ${v.stock === 0 ? 'esta-agotada' : ''}`} onClick={() => { setVarianteId(v.id); setCantidad(1); }}>
                  <span className="variante__color" style={{ background: v.colorHex }} />
                  <span className="variante__texto"><strong>{v.nombre}</strong><small>{v.stock === 0 ? 'Agotado' : moneda(v.precio)}</small></span>
                  {v.id === varianteId && <Icono nombre="check" tamano={18} grosor={2.5} className="acento" />}
                </button>
              ))}
            </div>
          </fieldset>
          {variante && <p className={`t-peq-f ${variante.stock === 0 ? 'c-error' : variante.stock <= 3 ? 'c-aviso' : 'c-exito'}`}>{variante.stock === 0 ? 'Sin existencias por ahora' : variante.stock <= 3 ? `¡Solo quedan ${variante.stock}!` : `${variante.stock} unidades disponibles`}{enCarrito > 0 && ` · ${enCarrito} ya en tu carrito`}</p>}
          <div className="detalle__comprar">
            <SelectorCantidad valor={cantidad} max={Math.max(disponible, 1)} onCambiar={setCantidad} />
            <button className="btn btn--primario" disabled={!disponible} onClick={() => { if (!agregar(item(), cantidad)) { pedirSesion(); return; } mostrar(`Agregaste ${cantidad} × ${producto.nombre} al carrito`, 'exito', { conEfecto: true }); setCantidad(1); }}><Icono nombre="carrito" tamano={18} />Agregar al carrito</button>
            <button className="btn btn--acento" disabled={!disponible} onClick={() => { if (!agregar(item(), cantidad)) { pedirSesion(); return; } navegar('/carrito'); }}>Comprar ahora</button>
          </div>
          {!disponible && variante?.stock > 0 && <p className="t-peq suave">Ya tienes en el carrito todas las unidades disponibles de esta opción.</p>}
          <ul className="garantias">
            <li><Icono nombre="usuario" tamano={18} />Vendido por <strong className="tinta">{producto.vendedorNombre || 'Cel The End'}</strong></li>
            <li><Icono nombre="escudo" tamano={18} />Garantía de 12 meses en equipos nuevos</li>
            <li><Icono nombre="tienda" tamano={18} />Retiro gratis en cualquier sucursal</li>
            <li><Icono nombre="tarjeta" tamano={18} />Financiamiento sin tarjeta de crédito</li>
          </ul>
        </div>
      </article>
      {Object.keys(producto.especificaciones || {}).length > 0 && (
        <section className="col" style={{ gap: 16 }}>
          <h2 className="t-h2">Especificaciones</h2>
          <table className="tabla-specs"><tbody>
            {Object.entries(producto.especificaciones).map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}
            {variante?.sku && <tr><th scope="row">SKU</th><td>{variante.sku}</td></tr>}
          </tbody></table>
        </section>
      )}
      {relacionados.length > 0 && (
        <section className="col" style={{ gap: 16 }}>
          <h2 className="t-h2">También te puede interesar</h2>
          <div className="rejilla">{relacionados.map((p) => <TarjetaProducto key={p.id} producto={p} planes={planes || []} mostrarCuotas={prefs.mostrarCuotas} />)}</div>
        </section>
      )}
    </div>
  );
}
