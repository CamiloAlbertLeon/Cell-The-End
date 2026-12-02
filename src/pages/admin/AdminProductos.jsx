// 13 · Productos e inventario (lista) + 15 · Quitar producto (confirmación)
// modo="admin": todos los productos · modo="vendedor": solo los que publicó ese vendedor
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCargar } from '../../hooks/useCargar.js';
import { actualizarProducto, eliminarProducto, obtenerCatalogo, puedeGestionar } from '../../services/productosService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { CATEGORIAS } from '../../services/config.js';
import { moneda } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Cargando, Chip, EstadoVacio, Etiqueta, ImagenProducto, Interruptor, Modal } from '../../components/Comunes.jsx';

export const etiquetaStock = (s) => (s === 0 ? <Etiqueta tono="error">Agotado</Etiqueta> : s <= 5 ? <Etiqueta tono="aviso">Stock bajo</Etiqueta> : <Etiqueta tono="exito">En stock</Etiqueta>);

export function ModalQuitar({ producto, onCerrar, onQuitado }) {
  const [quitando, setQuitando] = useState(false);
  const { mostrar } = useToast();
  const { usuario } = useAuth();
  if (!producto) return null;
  return (
    <Modal abierto titulo={`Quitar ${producto.nombre}`} onCerrar={onCerrar}>
      <span className="modal__icono"><Icono nombre="basura" tamano={24} grosor={2} /></span>
      <h2 className="t-h2">¿Quitar {producto.nombre}?</h2>
      <p className="t-peq suave">Se quitará del catálogo junto con {producto.variantes.length === 1 ? 'su variante' : `sus ${producto.variantes.length} variantes`}. Los pedidos anteriores conservan sus datos. Esta acción no se puede deshacer.</p>
      <div className="producto-mini"><ImagenProducto src={producto.imagenes[0]} mini /><div className="col" style={{ gap: 0 }}><strong className="t-peq-f">{producto.nombre}</strong><span className="t-etq suave">{producto.marca} · {producto.variantes.length} variantes · {producto.stockTotal} unidades</span></div></div>
      <div className="modal__acciones">
        <button className="btn btn--secundario" onClick={onCerrar}>Cancelar</button>
        <button className="btn btn--peligro" disabled={quitando} onClick={async () => { setQuitando(true); try { await eliminarProducto(producto.id, usuario); mostrar(`${producto.nombre} se quitó del catálogo`); onQuitado(); } catch (e) { mostrar(e.message, 'error'); setQuitando(false); } }}>{quitando ? 'Quitando…' : 'Sí, quitar producto'}</button>
      </div>
    </Modal>
  );
}

export default function AdminProductos({ modo = 'admin' }) {
  const { usuario } = useAuth();
  const esVendedor = modo === 'vendedor';
  const base = esVendedor ? '/ventas/productos' : '/admin/productos';
  const { datos: catalogo, cargando, recargar, setDatos } = useCargar(async () => (await obtenerCatalogo({ incluirInactivos: true })).filter((p) => !esVendedor || puedeGestionar(p, usuario)), [usuario?.id, modo]);
  const navegar = useNavigate();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [quitar, setQuitar] = useState(null);
  const { mostrar } = useToast();

  const lista = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (catalogo || []).filter((p) => (!cat || p.categoria === cat) && (!t || `${p.nombre} ${p.marca} ${p.variantes.map((v) => v.sku).join(' ')}`.toLowerCase().includes(t)));
  }, [catalogo, q, cat]);
  const stats = useMemo(() => {
    const c = catalogo || [];
    const vars = c.flatMap((p) => p.variantes);
    return { activos: c.filter((p) => p.activo !== false).length, variantes: vars.length, bajo: vars.filter((v) => v.stock > 0 && v.stock <= 5).length, agotadas: vars.filter((v) => v.stock === 0).length };
  }, [catalogo]);

  async function alternarActivo(p, v) {
    setDatos((l) => l.map((x) => (x.id === p.id ? { ...x, activo: v } : x)));
    try { await actualizarProducto(p.id, { activo: v }, usuario); } catch (e) { mostrar(e.message, 'error'); recargar(); return; }
    mostrar(v ? `${p.nombre} ahora es visible en la tienda` : `${p.nombre} se ocultó de la tienda`, 'info');
  }

  return (
    <div className="col panel-pagina">
      <div className="cabecera-fila">
        <div className="cabecera"><h1 className="t-h1">{esVendedor ? 'Mis productos' : 'Productos e inventario'}</h1><p className="t-peq suave">{catalogo ? `${esVendedor ? 'Publicados por ti · ' : ''}${catalogo.length} productos · ${stats.variantes} variantes · ${stats.bajo} con stock bajo` : ' '}</p></div>
        <Link to={`${base}/nuevo`} className="btn btn--primario"><Icono nombre="mas" tamano={18} grosor={2} />{esVendedor ? 'Publicar producto' : 'Agregar producto'}</Link>
      </div>
      <div className="datos-resumen">
        {[['Productos activos', stats.activos, ''], ['Variantes', stats.variantes, ''], ['Stock bajo', stats.bajo, 'c-aviso'], ['Agotadas', stats.agotadas, 'c-error']].map(([l, v, c]) => <div key={l} className="tarjeta dato"><span className="t-peq suave">{l}</span><strong className={`t-precio-g ${c}`}>{v}</strong></div>)}
      </div>
      <div className="barra-herramientas">
        <div className="buscador buscador--blanco"><Icono nombre="buscar" tamano={18} /><input type="search" aria-label="Buscar productos" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, marca o SKU…" /></div>
        <div className="chips"><Chip activo={!cat} onClick={() => setCat('')}>Todas</Chip>{CATEGORIAS.map((c) => <Chip key={c.id} activo={cat === c.id} onClick={() => setCat(c.id)}>{c.nombre}</Chip>)}</div>
      </div>
      {cargando && !catalogo && <Cargando />}
      {catalogo && !catalogo.length && esVendedor && <EstadoVacio icono="caja" titulo="Aún no publicas productos" texto="Publica tu primer celular o accesorio para venderlo en la tienda y en tu sucursal." accion={{ a: `${base}/nuevo`, texto: 'Publicar producto' }} />}
      {catalogo && catalogo.length > 0 && !lista.length && <EstadoVacio icono="caja" titulo="No hay productos" texto="Prueba con otra búsqueda o agrega uno nuevo." accion={{ a: `${base}/nuevo`, texto: 'Agregar producto' }} />}
      {lista.length > 0 && (
        <>
          <div className="tarjeta tabla-tarjeta solo-escritorio-bloque">
            <div className="tabla-scroll">
              <table className="tabla tabla--panel">
                <thead><tr><th>Producto</th>{!esVendedor && <th>Publicado por</th>}<th>Categoría</th><th>Variantes</th><th>Stock</th><th>Precio desde</th><th>Activo</th><th className="num">Acciones</th></tr></thead>
                <tbody>
                  {lista.map((p) => (
                    <tr key={p.id} className={p.activo === false ? 'fila-inactiva' : ''}>
                      <td><div className="fila" style={{ flexWrap: 'nowrap' }}><span className="miniatura-tabla"><ImagenProducto src={p.imagenes[0]} mini /></span><span><strong>{p.nombre}</strong><small>{p.marca}</small></span></div></td>
                      {!esVendedor && <td>{p.vendedorNombre ? <span className="morado t-peq-f">{p.vendedorNombre}</span> : <span className="suave">Cel The End</span>}</td>}
                      <td>{CATEGORIAS.find((c) => c.id === p.categoria)?.nombre}</td>
                      <td>{p.variantes.length}</td>
                      <td><div className="fila" style={{ gap: 8, flexWrap: 'nowrap' }}><strong>{p.stockTotal}</strong>{etiquetaStock(p.stockTotal)}</div></td>
                      <td>{moneda(p.precioDesde)}</td>
                      <td><Interruptor activo={p.activo !== false} etiqueta={`Activo: ${p.nombre}`} onCambiar={(v) => alternarActivo(p, v)} /></td>
                      <td className="num"><div className="fila" style={{ gap: 8, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                        <button className="btn-icono btn-icono--editar" onClick={() => navegar(`${base}/${p.id}`)} aria-label={`Editar ${p.nombre}`}><Icono nombre="lapiz" tamano={18} /></button>
                        <button className="btn-icono btn-icono--quitar" onClick={() => setQuitar(p)} aria-label={`Quitar ${p.nombre}`}><Icono nombre="basura" tamano={18} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <ul className="lista-movil solo-movil-bloque">
            {lista.map((p) => (
              <li key={p.id} className="tarjeta" style={{ padding: 14, gap: 12 }}>
                <div className="fila" style={{ flexWrap: 'nowrap' }}>
                  <span className="miniatura-tabla miniatura-tabla--56"><ImagenProducto src={p.imagenes[0]} mini /></span>
                  <div className="col" style={{ gap: 0, flex: 1, minWidth: 0 }}><strong className="t-peq-f">{p.nombre}</strong><span className="t-etq suave">{p.marca} · {CATEGORIAS.find((c) => c.id === p.categoria)?.nombre}{!esVendedor ? ` · ${p.vendedorNombre || 'Cel The End'}` : ''}</span><strong className="t-fuerte">{moneda(p.precioDesde)}</strong></div>
                  <Interruptor activo={p.activo !== false} etiqueta={`Activo: ${p.nombre}`} onCambiar={(v) => alternarActivo(p, v)} />
                </div>
                <div className="fila" style={{ flexWrap: 'nowrap', gap: 8 }}>
                  {etiquetaStock(p.stockTotal)}<span className="t-etq suave" style={{ flex: 1 }}>{p.stockTotal} u. · {p.variantes.length} {p.variantes.length === 1 ? 'variante' : 'variantes'}</span>
                  <button className="btn-icono btn-icono--editar" onClick={() => navegar(`${base}/${p.id}`)} aria-label={`Editar ${p.nombre}`}><Icono nombre="lapiz" tamano={18} /></button>
                  <button className="btn-icono btn-icono--quitar" onClick={() => setQuitar(p)} aria-label={`Quitar ${p.nombre}`}><Icono nombre="basura" tamano={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <ModalQuitar producto={quitar} onCerrar={() => setQuitar(null)} onQuitado={() => { setQuitar(null); recargar(); }} />
    </div>
  );
}
