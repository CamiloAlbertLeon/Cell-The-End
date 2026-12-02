// 14 · Agregar / editar producto (admin: cualquiera · vendedor: solo los suyos)
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { obtenerCatalogo, obtenerProducto, guardarProductoCompleto, marcasDe, puedeGestionar, claveColor } from '../../services/productosService.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { comprimirImagen } from '../../services/otrosServicios.js';
import { useToast } from '../../context/ToastContext.jsx';
import { CATEGORIAS } from '../../services/config.js';
import { moneda, fecha } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Campo, Cargando, EstadoVacio, Etiqueta, ImagenProducto, Interruptor, MensajeError } from '../../components/Comunes.jsx';
import { ModalQuitar } from './AdminProductos.jsx';

const VACIO = { nombre: '', marca: '', categoria: 'celulares', descripcion: '', destacado: false, activo: true, imagenes: [] };
const MAX_FOTOS_COLOR = 6;
const varVacia = () => ({ clave: Math.random().toString(36).slice(2), color: '', colorHex: '#1F2230', almacenamiento: '', precio: '', stock: '', sku: '' });

export default function AdminProductoForm({ modo = 'admin' }) {
  const { usuario } = useAuth();
  const esVendedor = modo === 'vendedor';
  const base = esVendedor ? '/ventas/productos' : '/admin/productos';
  const [ajeno, setAjeno] = useState(false);
  const { id } = useParams();
  const editando = Boolean(id);
  const navegar = useNavigate();
  const { mostrar } = useToast();
  const [cargando, setCargando] = useState(editando);
  const [noExiste, setNoExiste] = useState(false);
  const [p, setP] = useState(VACIO);
  const [specs, setSpecs] = useState([{ k: 'Pantalla', v: '' }]);
  const [variantes, setVariantes] = useState([varVacia()]);
  const [eliminadas, setEliminadas] = useState([]);
  const [marcas, setMarcas] = useState([]);
  const [errores, setErrores] = useState({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [subiendo, setSubiendo] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [quitar, setQuitar] = useState(false);
  const [urlImg, setUrlImg] = useState('');
  const [original, setOriginal] = useState(null);
  // Fotos de cada color: { 'negro': [img, img], 'azul hielo': [img] }
  const [fotosColor, setFotosColor] = useState({});
  const [colorDestino, setColorDestino] = useState(null);
  const [colorSubiendo, setColorSubiendo] = useState(null);
  const [eligiendo, setEligiendo] = useState(null);
  const inputRef = useRef(null);
  const inputColorRef = useRef(null);

  useEffect(() => { obtenerCatalogo({ incluirInactivos: true }).then((c) => setMarcas(marcasDe(c))).catch(() => {}); }, []);
  useEffect(() => {
    if (!editando) return;
    obtenerProducto(id).then((pr) => {
      if (!puedeGestionar(pr, usuario)) { setAjeno(true); return; }
      setOriginal(pr);
      setP({ nombre: pr.nombre, marca: pr.marca, categoria: pr.categoria, descripcion: pr.descripcion || '', destacado: !!pr.destacado, activo: pr.activo !== false, imagenes: pr.imagenesPropias || [] });
      // Fotos por color guardadas; en productos anteriores, la foto que tenía cada variante
      const fc = {};
      (pr.fotosColor || []).forEach((c) => { const k = claveColor(c.color); if (k && c.imagenes?.length) fc[k] = [...c.imagenes]; });
      pr.variantes.forEach((v) => { const k = claveColor(v.color); if (k && !fc[k] && v.imagen) fc[k] = [v.imagen]; });
      setFotosColor(fc);
      const s = Object.entries(pr.especificaciones || {}).map(([k, v]) => ({ k, v }));
      setSpecs(s.length ? s : [{ k: '', v: '' }]);
      setVariantes(pr.variantes.map((v) => ({ ...v, clave: String(v.id), almacenamiento: v.almacenamiento || '', precio: String(v.precio), stock: String(v.stock) })));
    }).catch(() => setNoExiste(true)).finally(() => setCargando(false));
  }, [id, editando]);

  const stockTotal = useMemo(() => variantes.reduce((s, v) => s + (Number(v.stock) || 0), 0), [variantes]);
  const precioDesde = useMemo(() => { const ps = variantes.map((v) => Number(v.precio)).filter((n) => n > 0); return ps.length ? Math.min(...ps) : 0; }, [variantes]);

  async function agregarArchivos(archivos) {
    const lista = [...archivos].slice(0, 8 - p.imagenes.length);
    if (!lista.length) { mostrar('Máximo 8 imágenes por producto.', 'error'); return; }
    setSubiendo(true);
    const nuevas = [];
    for (const a of lista) { try { nuevas.push(await comprimirImagen(a)); } catch (e) { mostrar(`${a.name}: ${e.message}`, 'error'); } }
    setP((x) => ({ ...x, imagenes: [...x.imagenes, ...nuevas] }));
    setSubiendo(false);
    if (nuevas.length) mostrar(`${nuevas.length} ${nuevas.length === 1 ? 'imagen agregada' : 'imágenes agregadas'}`);
  }
  const quitarImagen = (i) => setP((x) => ({ ...x, imagenes: x.imagenes.filter((_, j) => j !== i) }));
  const hacerPrincipal = (i) => setP((x) => { const im = [...x.imagenes]; const [a] = im.splice(i, 1); return { ...x, imagenes: [a, ...im] }; });
  // Colores distintos que hay en las variantes (128 GB y 256 GB en Negro comparten fotos)
  const colores = useMemo(() => {
    const m = new Map();
    variantes.forEach((v) => { const k = claveColor(v.color); if (k && !m.has(k)) m.set(k, { k, nombre: v.color.trim(), hex: v.colorHex }); });
    return [...m.values()];
  }, [variantes]);
  const totalFotosColor = colores.reduce((s, c) => s + (fotosColor[c.k]?.length || 0), 0);

  function cambiarVar(clave, campo, valor) {
    // Si renombras un color que solo usa esta variante, sus fotos se van con el nuevo nombre
    if (campo === 'color') {
      const actual = variantes.find((x) => x.clave === clave);
      const viejo = claveColor(actual?.color), nuevo = claveColor(valor);
      const otrosLoUsan = variantes.some((x) => x.clave !== clave && claveColor(x.color) === viejo);
      if (viejo && nuevo && viejo !== nuevo && !otrosLoUsan) {
        setFotosColor((f) => {
          if (!f[viejo]?.length || f[nuevo]?.length) return f;
          const { [viejo]: fotos, ...resto } = f;
          return { ...resto, [nuevo]: fotos };
        });
      }
    }
    setVariantes((l) => l.map((v) => (v.clave === clave ? { ...v, [campo]: valor } : v)));
  }

  async function agregarFotosColor(k, archivos) {
    const ya = fotosColor[k]?.length || 0;
    const lista = [...archivos].slice(0, MAX_FOTOS_COLOR - ya);
    if (!lista.length) { mostrar(`Máximo ${MAX_FOTOS_COLOR} fotos por color.`, 'error'); return; }
    setColorSubiendo(k);
    const nuevas = [];
    for (const a of lista) { try { nuevas.push(await comprimirImagen(a)); } catch (e) { mostrar(`${a.name}: ${e.message}`, 'error'); } }
    setFotosColor((f) => ({ ...f, [k]: [...(f[k] || []), ...nuevas] }));
    setColorSubiendo(null);
    if (nuevas.length) mostrar(`${nuevas.length} ${nuevas.length === 1 ? 'foto agregada' : 'fotos agregadas'} al color`);
  }
  function alternarFotoColor(k, src) {
    setFotosColor((f) => {
      const l = f[k] || [];
      if (l.includes(src)) return { ...f, [k]: l.filter((x) => x !== src) };
      if (l.length >= MAX_FOTOS_COLOR) { mostrar(`Máximo ${MAX_FOTOS_COLOR} fotos por color.`, 'error'); return f; }
      return { ...f, [k]: [...l, src] };
    });
  }
  const quitarFotoColor = (k, i) => setFotosColor((f) => ({ ...f, [k]: (f[k] || []).filter((_, j) => j !== i) }));
  const principalColor = (k, i) => setFotosColor((f) => { const l = [...(f[k] || [])]; const [a] = l.splice(i, 1); return { ...f, [k]: [a, ...l] }; });
  const quitarVar = (v) => { setVariantes((l) => l.filter((x) => x.clave !== v.clave)); if (v.id) setEliminadas((e) => [...e, v.id]); };

  function validarTodo() {
    const e = {};
    if (p.nombre.trim().length < 2) e.nombre = 'Escribe el nombre del producto.';
    if (!p.marca.trim()) e.marca = 'Escribe la marca.';
    if (!variantes.length) e.variantes = 'Agrega al menos una variante.';
    variantes.forEach((v) => {
      if (!v.color.trim()) e[`color-${v.clave}`] = 'Color';
      if (!(Number(v.precio) > 0)) e[`precio-${v.clave}`] = 'Precio';
      if (!(Number.isInteger(Number(v.stock)) && Number(v.stock) >= 0 && v.stock !== '')) e[`stock-${v.clave}`] = 'Stock';
    });
    return e;
  }

  async function guardar(ev) {
    ev?.preventDefault();
    const e = validarTodo(); setErrores(e); setErrorGeneral('');
    if (Object.keys(e).length) { setErrorGeneral('Revisa los campos marcados.'); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    setGuardando(true);
    try {
      const especificaciones = Object.fromEntries(specs.filter((s) => s.k.trim() && s.v.trim()).map((s) => [s.k.trim(), s.v.trim()]));
      // Solo se guardan las fotos de los colores que siguen en las variantes
      const fotosPorColor = colores.filter((c) => fotosColor[c.k]?.length).map((c) => ({ color: c.nombre, colorHex: c.hex, imagenes: fotosColor[c.k] }));
      await guardarProductoCompleto({
        id: editando ? id : null,
        producto: { nombre: p.nombre.trim(), marca: p.marca.trim(), categoria: p.categoria, descripcion: p.descripcion.trim(), destacado: p.destacado, activo: p.activo, imagenes: p.imagenes, fotosColor: fotosPorColor, especificaciones },
        // Cada variante guarda la primera foto de su color (se usa en el carrito y en los pedidos)
        variantes: variantes.map((v) => ({ id: v.id, imagen: fotosColor[claveColor(v.color)]?.[0] || null, color: v.color.trim(), colorHex: v.colorHex, almacenamiento: v.almacenamiento.trim(), precio: v.precio, stock: v.stock, sku: v.sku, nombre: [v.almacenamiento.trim(), v.color.trim()].filter(Boolean).join(' · ') })),
        eliminadas,
        usuario,
      });
      mostrar(editando ? 'Producto actualizado' : esVendedor ? 'Tu producto ya está publicado en la tienda' : 'Producto agregado al catálogo');
      navegar(base);
    } catch (err) { setErrorGeneral(err.message); } finally { setGuardando(false); }
  }

  if (ajeno) return <EstadoVacio icono="candado" titulo="No puedes editar este producto" texto="Lo publicó otro vendedor. Solo puedes modificar los productos que tú publicaste." accion={{ a: base, texto: 'Ver mis productos' }} />;
  if (cargando) return <Cargando />;
  if (noExiste) return <EstadoVacio icono="caja" titulo="Este producto no existe" accion={{ a: base, texto: 'Volver a productos' }} />;
  const E = errores;

  return (
    <form className="col panel-pagina" onSubmit={guardar} noValidate>
      <nav className="migas"><Link to={base}>{esVendedor ? 'Mis productos' : 'Productos'}</Link><span>/</span><span>{editando ? 'Editar producto' : 'Agregar producto'}</span></nav>
      <div className="cabecera-fila">
        <div className="cabecera"><h1 className="t-h1">{editando ? 'Editar producto' : 'Agregar producto'}</h1><p className="t-peq suave">{editando ? `${original?.nombre} · creado el ${fecha(original?.fechaCreacion, false)}` : (esVendedor ? 'Completa los datos del celular o accesorio que vas a vender. Se publica a tu nombre.' : 'Completa los datos del celular o accesorio que se va a vender.')}</p></div>
        <div className="fila solo-escritorio"><Link to={base} className="btn btn--secundario">Cancelar</Link><button className="btn btn--primario" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Publicar producto'}</button></div>
      </div>
      {errorGeneral && <MensajeError texto={errorGeneral} />}
      <div className="dos-col dos-col--300">
        <div className="col" style={{ gap: 20, minWidth: 0 }}>
          <section className="tarjeta">
            <div className="cabecera"><h2 className="t-h3">Imágenes generales</h2><p className="t-peq suave">La primera es la principal del catálogo. Toca una miniatura para hacerla principal. Las fotos de cada color se agregan más abajo, después de las variantes.</p></div>
            <div className={`zona-subir ${arrastrando ? 'esta-arrastrando' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }} onDragLeave={() => setArrastrando(false)}
              onDrop={(e) => { e.preventDefault(); setArrastrando(false); agregarArchivos(e.dataTransfer.files); }}>
              <span className="zona-subir__icono"><Icono nombre="subir" tamano={22} grosor={2} /></span>
              <strong className="t-peq-f solo-escritorio">Arrastra imágenes aquí o haz clic para subir</strong>
              <strong className="t-peq-f solo-movil">Toca para subir imágenes</strong>
              <span className="t-etq suave">PNG, JPG o WEBP · se comprimen y se guardan en db.json</span>
              <button type="button" className="btn btn--suave btn--chico" onClick={() => inputRef.current?.click()} disabled={subiendo}>{subiendo ? 'Procesando…' : 'Elegir archivos'}</button>
              <input ref={inputRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { agregarArchivos(e.target.files); e.target.value = ''; }} />
            </div>
            {p.imagenes.length > 0 && (
              <div className="miniaturas-admin">
                {p.imagenes.map((src, i) => (
                  <div key={i} className={`miniatura-admin ${i === 0 ? 'es-principal' : ''}`}>
                    <button type="button" className="miniatura-admin__img" onClick={() => hacerPrincipal(i)} aria-label={i === 0 ? 'Imagen principal' : 'Hacer principal'}><ImagenProducto src={src} mini /></button>
                    {i === 0 && <span className="miniatura-admin__principal"><Etiqueta tono="destacado">Principal</Etiqueta></span>}
                    <button type="button" className="miniatura-admin__quitar" onClick={() => quitarImagen(i)} aria-label={`Quitar imagen ${i + 1}`}><Icono nombre="cerrar" tamano={14} grosor={2.4} /></button>
                  </div>
                ))}
              </div>
            )}
            <div className="fila" style={{ flexWrap: 'nowrap' }}>
              <input className="control" value={urlImg} onChange={(e) => setUrlImg(e.target.value)} placeholder="…o pega la ruta de una imagen (ej. ./img/galaxy-s25.jpg)" aria-label="Ruta de imagen" />
              <button type="button" className="btn btn--secundario btn--chico" onClick={() => { if (urlImg.trim()) { setP((x) => ({ ...x, imagenes: [...x.imagenes, urlImg.trim()] })); setUrlImg(''); } }}>Agregar</button>
            </div>
          </section>

          <section className="tarjeta">
            <h2 className="t-h3">Información del producto</h2>
            <Campo etiqueta="Nombre del producto" error={E.nombre}><input value={p.nombre} onChange={(e) => setP({ ...p, nombre: e.target.value })} placeholder="Ej.: Galaxy S25" /></Campo>
            <div className="campos">
              <Campo etiqueta="Marca" error={E.marca}><input list="marcas" value={p.marca} onChange={(e) => setP({ ...p, marca: e.target.value })} placeholder="Ej.: Samsung" /><datalist id="marcas">{marcas.map((m) => <option key={m} value={m} />)}</datalist></Campo>
              <Campo etiqueta="Categoría"><select value={p.categoria} onChange={(e) => setP({ ...p, categoria: e.target.value })}>{CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
            </div>
            <Campo etiqueta="Descripción"><textarea value={p.descripcion} onChange={(e) => setP({ ...p, descripcion: e.target.value })} placeholder="Lo más importante del equipo en una o dos frases." /></Campo>
          </section>

          <section className="tarjeta">
            <div className="cabecera"><h2 className="t-h3">Especificaciones</h2><p className="t-peq suave">Aparecen en la tabla del detalle del producto.</p></div>
            {specs.map((s, i) => (
              <div key={i} className="fila-spec">
                <Campo etiqueta="Nombre"><input value={s.k} onChange={(e) => setSpecs((l) => l.map((x, j) => (j === i ? { ...x, k: e.target.value } : x)))} placeholder="Pantalla" /></Campo>
                <Campo etiqueta="Valor"><input value={s.v} onChange={(e) => setSpecs((l) => l.map((x, j) => (j === i ? { ...x, v: e.target.value } : x)))} placeholder='6.2" AMOLED 120 Hz' /></Campo>
                <button type="button" className="btn-icono btn-icono--quitar" onClick={() => setSpecs((l) => l.filter((_, j) => j !== i))} aria-label="Quitar especificación"><Icono nombre="basura" tamano={18} /></button>
              </div>
            ))}
            <button type="button" className="btn btn--texto acento t-peq-f" style={{ alignSelf: 'flex-start' }} onClick={() => setSpecs((l) => [...l, { k: '', v: '' }])}><Icono nombre="mas" tamano={16} grosor={2} />Agregar especificación</button>
          </section>

          <section className="tarjeta">
            <div className="cabecera"><h2 className="t-h3">Variantes</h2><p className="t-peq suave">Cada variante tiene su propio precio y stock.</p></div>
            {E.variantes && <span className="campo__error">{E.variantes}</span>}
            <div className="variantes-admin">
              {variantes.map((v) => (
                <div key={v.clave} className="variante-admin">
                  <label className="variante-admin__color" title="Color"><input type="color" value={v.colorHex} onChange={(e) => cambiarVar(v.clave, 'colorHex', e.target.value)} aria-label="Color de muestra" /></label>
                  <Campo etiqueta="Color" error={E[`color-${v.clave}`] && 'Obligatorio'}><input value={v.color} onChange={(e) => cambiarVar(v.clave, 'color', e.target.value)} placeholder="Negro" /></Campo>
                  <Campo etiqueta="Almacenamiento"><input value={v.almacenamiento} onChange={(e) => cambiarVar(v.clave, 'almacenamiento', e.target.value)} placeholder="128 GB" /></Campo>
                  <Campo etiqueta="Precio (RD$)" error={E[`precio-${v.clave}`] && '> 0'}><input type="number" min="1" inputMode="numeric" value={v.precio} onChange={(e) => cambiarVar(v.clave, 'precio', e.target.value)} /></Campo>
                  <Campo etiqueta="Stock" error={E[`stock-${v.clave}`] && 'Entero ≥ 0'}><input type="number" min="0" step="1" inputMode="numeric" value={v.stock} onChange={(e) => cambiarVar(v.clave, 'stock', e.target.value)} /></Campo>
                  <Campo etiqueta="SKU"><input value={v.sku} onChange={(e) => cambiarVar(v.clave, 'sku', e.target.value)} placeholder="Automático" /></Campo>
                  <button type="button" className="btn-icono btn-icono--quitar variante-admin__quitar" onClick={() => quitarVar(v)} aria-label="Quitar variante"><Icono nombre="basura" tamano={18} /></button>
                </div>
              ))}
            </div>
            <button type="button" className="btn btn--suave" style={{ alignSelf: 'flex-start' }} onClick={() => setVariantes((l) => [...l, varVacia()])}><Icono nombre="mas" tamano={18} grosor={2} />Agregar variante</button>
          </section>

          <section className="tarjeta">
            <div className="cabecera"><h2 className="t-h3">Fotos por color</h2><p className="t-peq suave">Cuando el cliente elige un color en la tienda, ve estas fotos. Si un color no tiene fotos, se muestran las imágenes generales.</p></div>
            {colores.length === 0 ? (
              <p className="aviso-suave t-peq suave">Escribe el color de cada variante y aquí podrás subir fotos para cada uno.</p>
            ) : (
              <div className="fotos-color">
                {colores.map((c) => {
                  const fotos = fotosColor[c.k] || [];
                  const usan = variantes.filter((v) => claveColor(v.color) === c.k).length;
                  return (
                    <div key={c.k} className="fotos-color__item"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files?.length) agregarFotosColor(c.k, e.dataTransfer.files); }}>
                      <div className="fotos-color__cabecera">
                        <span className="fotos-color__muestra" style={{ background: c.hex }} />
                        <div className="col" style={{ gap: 0, minWidth: 0, flex: 1 }}>
                          <strong className="t-peq-f">{c.nombre}</strong>
                          <span className="t-etq suave">{fotos.length ? `${fotos.length} de ${MAX_FOTOS_COLOR} fotos` : 'Sin fotos · usa las generales'}{usan > 1 ? ` · ${usan} variantes` : ''}</span>
                        </div>
                        <div className="fila fotos-color__acciones">
                          {p.imagenes.length > 0 && <button type="button" className={`btn btn--secundario btn--chico ${eligiendo === c.k ? 'esta-activo' : ''}`} onClick={() => setEligiendo(eligiendo === c.k ? null : c.k)} aria-expanded={eligiendo === c.k}>{eligiendo === c.k ? 'Listo' : 'Elegir de las generales'}</button>}
                          <button type="button" className="btn btn--suave btn--chico" disabled={colorSubiendo === c.k || fotos.length >= MAX_FOTOS_COLOR} onClick={() => { setColorDestino(c.k); inputColorRef.current?.click(); }}><Icono nombre="subir" tamano={16} grosor={2} />{colorSubiendo === c.k ? 'Procesando…' : 'Subir fotos'}</button>
                        </div>
                      </div>
                      {eligiendo === c.k && (
                        <div className="col" style={{ gap: 6 }}>
                          <span className="t-etq suave">Toca las imágenes generales que muestran este color:</span>
                          <div className="fotos-elegir">
                            {p.imagenes.map((src, i) => (
                              <button key={i} type="button" className={`fotos-elegir__btn ${fotos.includes(src) ? 'esta-activa' : ''}`} onClick={() => alternarFotoColor(c.k, src)} aria-pressed={fotos.includes(src)} aria-label={`Imagen general ${i + 1}`}><ImagenProducto src={src} mini /></button>
                            ))}
                          </div>
                        </div>
                      )}
                      {fotos.length > 0 ? (
                        <div className="miniaturas-admin">
                          {fotos.map((src, i) => (
                            <div key={`${i}-${src.slice(-24)}`} className={`miniatura-admin ${i === 0 ? 'es-principal' : ''}`}>
                              <button type="button" className="miniatura-admin__img" onClick={() => principalColor(c.k, i)} aria-label={i === 0 ? `Foto principal de ${c.nombre}` : 'Hacer principal'}><ImagenProducto src={src} mini /></button>
                              {i === 0 && <span className="miniatura-admin__principal"><Etiqueta tono="destacado">Principal</Etiqueta></span>}
                              <button type="button" className="miniatura-admin__quitar" onClick={() => quitarFotoColor(c.k, i)} aria-label={`Quitar foto ${i + 1} de ${c.nombre}`}><Icono nombre="cerrar" tamano={14} grosor={2.4} /></button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="t-etq suave solo-escritorio">También puedes arrastrar fotos a este recuadro.</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <input ref={inputColorRef} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { if (colorDestino) agregarFotosColor(colorDestino, e.target.files); e.target.value = ''; }} />
          </section>
        </div>

        <aside className="col pegajoso" style={{ gap: 20 }}>
          <section className="tarjeta">
            <h2 className="t-h3">Publicación</h2>
            <div className="ajustes">
              <Interruptor etiqueta="Activo" descripcion="Visible en la tienda" activo={p.activo} onCambiar={(v) => setP({ ...p, activo: v })} />
              {!esVendedor && <Interruptor etiqueta="Destacado" descripcion="Aparece en el Inicio" activo={p.destacado} onCambiar={(v) => setP({ ...p, destacado: v })} />}
            </div>
          </section>
          <section className="tarjeta">
            <h2 className="t-h3">Resumen</h2>
            <div className="totales">
              <div className="fila-total"><span>Variantes</span><span>{variantes.length}</span></div>
              <div className="fila-total"><span>Stock total</span><span>{stockTotal} unidades</span></div>
              <div className="fila-total"><span>Precio desde</span><span>{precioDesde ? moneda(precioDesde) : '—'}</span></div>
              <div className="fila-total"><span>Imágenes generales</span><span>{p.imagenes.length}</span></div>
              <div className="fila-total"><span>Fotos por color</span><span>{totalFotosColor ? `${totalFotosColor} en ${colores.filter((c) => fotosColor[c.k]?.length).length} de ${colores.length} colores` : '—'}</span></div>
            </div>
            <button className="btn btn--primario btn--bloque solo-escritorio" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Publicar producto'}</button>
          </section>
          {editando && (
            <section className="tarjeta zona-peligro">
              <h2 className="t-h3 c-error">Quitar producto</h2>
              <p className="t-peq suave">Se quita del catálogo con sus variantes. Los pedidos anteriores conservan sus datos.</p>
              <button type="button" className="btn btn--peligro btn--bloque" onClick={() => setQuitar(true)}>Quitar producto</button>
            </section>
          )}
        </aside>
      </div>
      <div className="barra-fija solo-movil"><Link to={base} className="btn btn--secundario">Cancelar</Link><button className="btn btn--primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar'}</button></div>
      {quitar && original && <ModalQuitar producto={{ ...original, imagenes: p.imagenes, variantes, stockTotal }} onCerrar={() => setQuitar(false)} onQuitado={() => navegar(base)} />}
    </form>
  );
}
