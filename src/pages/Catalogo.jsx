// 04 · Catálogo — filtros por categoría, marca y precio (en la URL), búsqueda,
// orden, vista cuadrícula/lista y búsquedas recientes (según Preferencias).
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useCargar } from '../hooks/useCargar.js';
import { obtenerCatalogo, marcasDe } from '../services/productosService.js';
import { listarPlanes } from '../services/otrosServicios.js';
import { usePreferencias } from '../context/PreferenciasContext.jsx';
import { CATEGORIAS } from '../services/config.js';
import { moneda } from '../utils/formato.js';
import TarjetaProducto from '../components/TarjetaProducto.jsx';
import Icono from '../components/Icono.jsx';
import { Cargando, Chip, EstadoVacio, MensajeError, Segmentado } from '../components/Comunes.jsx';

const ORDENES = { relevancia: 'Relevancia', 'precio-asc': 'Precio: menor a mayor', 'precio-desc': 'Precio: mayor a menor', nombre: 'Nombre (A-Z)' };
const RANGOS = [['Hasta RD$5,000', '', '5000'], ['RD$5,000 – 20,000', '5000', '20000'], ['RD$20,000 – 40,000', '20000', '40000'], ['Más de RD$40,000', '40000', '']];
const CLAVE_RECIENTES = 'celtheend_busquedas';

export default function Catalogo() {
  const { datos: catalogo, cargando, error, recargar } = useCargar(() => obtenerCatalogo());
  const { datos: planes } = useCargar(listarPlanes);
  const { prefs, cambiar: cambiarPref } = usePreferencias();
  const [params, setParams] = useSearchParams();
  const [panel, setPanel] = useState(false);
  const [recientes, setRecientes] = useState(() => { try { return JSON.parse(localStorage.getItem(CLAVE_RECIENTES)) || []; } catch { return []; } });

  const categoria = params.get('categoria') || '';
  const marcas = params.get('marca') ? params.get('marca').split(',') : [];
  const min = params.get('min') || '';
  const max = params.get('max') || '';
  const q = params.get('q') || '';
  const orden = params.get('orden') || 'relevancia';
  const [texto, setTexto] = useState(q);
  useEffect(() => setTexto(q), [q]);
  useEffect(() => { document.body.style.overflow = panel ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [panel]);

  function cambiar(cambios) {
    const n = new URLSearchParams(params);
    Object.entries(cambios).forEach(([k, v]) => { if (v === '' || v == null || (Array.isArray(v) && !v.length)) n.delete(k); else n.set(k, Array.isArray(v) ? v.join(',') : v); });
    setParams(n, { replace: true });
  }
  const alternarMarca = (m) => cambiar({ marca: marcas.includes(m) ? marcas.filter((x) => x !== m) : [...marcas, m] });

  function buscar(e) {
    e?.preventDefault();
    const t = texto.trim();
    cambiar({ q: t });
    if (t && prefs.guardarBusquedas) {
      const nuevas = [t, ...recientes.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 6);
      setRecientes(nuevas); try { localStorage.setItem(CLAVE_RECIENTES, JSON.stringify(nuevas)); } catch { /* */ }
    }
  }

  const marcasDisp = useMemo(() => (catalogo ? marcasDe(categoria ? catalogo.filter((p) => p.categoria === categoria) : catalogo) : []), [catalogo, categoria]);
  const resultados = useMemo(() => {
    if (!catalogo) return [];
    const t = q.trim().toLowerCase();
    const l = catalogo.filter((p) => (!categoria || p.categoria === categoria) && (!marcas.length || marcas.includes(p.marca))
      && (!min || p.variantes.some((v) => v.precio >= +min)) && (!max || p.variantes.some((v) => v.precio <= +max))
      && (!t || `${p.nombre} ${p.marca} ${p.categoria}`.toLowerCase().includes(t)));
    const o = [...l];
    if (orden === 'precio-asc') o.sort((a, b) => a.precioDesde - b.precioDesde);
    else if (orden === 'precio-desc') o.sort((a, b) => b.precioDesde - a.precioDesde);
    else if (orden === 'nombre') o.sort((a, b) => a.nombre.localeCompare(b.nombre));
    else o.sort((a, b) => Number(b.destacado) - Number(a.destacado) || (b.stockTotal > 0) - (a.stockTotal > 0));
    return o;
  }, [catalogo, categoria, marcas.join(','), min, max, q, orden]); // eslint-disable-line react-hooks/exhaustive-deps

  const hayFiltros = categoria || marcas.length || min || max || q;
  const nombreCat = CATEGORIAS.find((c) => c.id === categoria)?.nombre;

  const filtros = (
    <>
      <div className="fila entre"><h2 className="t-h3">Filtros</h2><button className="btn-icono solo-movil" onClick={() => setPanel(false)} aria-label="Cerrar filtros"><Icono nombre="cerrar" tamano={22} /></button></div>
      <fieldset className="filtro"><legend className="t-peq-f">Categoría</legend>
        <div className="chips"><Chip activo={!categoria} onClick={() => cambiar({ categoria: '', marca: '' })}>Todas</Chip>{CATEGORIAS.map((c) => <Chip key={c.id} activo={categoria === c.id} onClick={() => cambiar({ categoria: c.id, marca: '' })}>{c.nombre}</Chip>)}</div>
      </fieldset>
      <fieldset className="filtro"><legend className="t-peq-f">Marca</legend>
        {marcasDisp.map((m) => <label key={m} className="casilla"><input type="checkbox" checked={marcas.includes(m)} onChange={() => alternarMarca(m)} />{m}</label>)}
      </fieldset>
      <fieldset className="filtro"><legend className="t-peq-f">Precio (RD$)</legend>
        <div className="fila" style={{ flexWrap: 'nowrap' }}>
          <input className="control" type="number" min="0" step="500" placeholder="Mín." aria-label="Precio mínimo" value={min} onChange={(e) => cambiar({ min: e.target.value })} />
          <span>–</span>
          <input className="control" type="number" min="0" step="500" placeholder="Máx." aria-label="Precio máximo" value={max} onChange={(e) => cambiar({ max: e.target.value })} />
        </div>
        <div className="chips">{RANGOS.map(([t, a, b]) => <Chip key={t} chico activo={min === a && max === b} onClick={() => (min === a && max === b ? cambiar({ min: '', max: '' }) : cambiar({ min: a, max: b }))}>{t}</Chip>)}</div>
      </fieldset>
      <button className="btn btn--primario btn--bloque solo-movil" onClick={() => setPanel(false)}>Ver {resultados.length} resultados</button>
      {hayFiltros && <button className="btn btn--secundario btn--bloque" onClick={() => setParams(new URLSearchParams(), { replace: true })}>Limpiar filtros</button>}
    </>
  );

  return (
    <div className="contenedor pagina">
      <div className="cabecera"><h1 className="t-h1">{q ? `Resultados para "${q}"` : nombreCat || 'Catálogo'}</h1><p className="t-peq suave">{catalogo ? `${resultados.length} de ${catalogo.length} productos` : ' '}</p></div>
      <div className="catalogo">
        <aside className="filtros solo-escritorio" aria-label="Filtros">{filtros}</aside>
        <section className="col" style={{ gap: 14, minWidth: 0 }}>
          <div className="barra-herramientas">
            <form className="buscador buscador--blanco" onSubmit={buscar} role="search">
              <Icono nombre="buscar" tamano={18} /><label className="sr-only" htmlFor="q">Buscar</label>
              <input id="q" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar por nombre o marca…" />
            </form>
            <button className="btn btn--secundario solo-movil" onClick={() => setPanel(true)}><Icono nombre="filtro" tamano={18} />Filtros</button>
            <label className="ordenar"><span className="sr-only">Ordenar</span>
              <select className="control" value={orden} onChange={(e) => cambiar({ orden: e.target.value === 'relevancia' ? '' : e.target.value })}>
                {Object.entries(ORDENES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
            <Segmentado etiqueta="Vista" valor={prefs.vistaCatalogo} onCambiar={(v) => cambiarPref({ vistaCatalogo: v })} opciones={[{ valor: 'cuadricula', icono: 'cuadricula', texto: '', aria: 'Vista en cuadrícula' }, { valor: 'lista', icono: 'lista', texto: '', aria: 'Vista en lista' }]} />
          </div>
          {prefs.guardarBusquedas && recientes.length > 0 && !q && (
            <div className="fila" style={{ gap: 8 }}><span className="t-etq suave">Recientes:</span>{recientes.map((r) => <Chip key={r} chico onClick={() => { setTexto(r); cambiar({ q: r }); }}>{r}</Chip>)}</div>
          )}
          {hayFiltros && (
            <div className="fila" style={{ gap: 8 }}>
              {categoria && <button className="pastilla" onClick={() => cambiar({ categoria: '' })}>{nombreCat} <Icono nombre="cerrar" tamano={14} grosor={2} /></button>}
              {marcas.map((m) => <button key={m} className="pastilla" onClick={() => alternarMarca(m)}>{m} <Icono nombre="cerrar" tamano={14} grosor={2} /></button>)}
              {(min || max) && <button className="pastilla" onClick={() => cambiar({ min: '', max: '' })}>{min ? moneda(min) : 'RD$0'} – {max ? moneda(max) : 'sin tope'} <Icono nombre="cerrar" tamano={14} grosor={2} /></button>}
              {q && <button className="pastilla" onClick={() => cambiar({ q: '' })}>"{q}" <Icono nombre="cerrar" tamano={14} grosor={2} /></button>}
            </div>
          )}
          {cargando && <Cargando texto="Cargando productos…" />}
          {error && <MensajeError texto={error} onReintentar={recargar} />}
          {!cargando && !error && !resultados.length && <EstadoVacio icono="buscar" titulo="No encontramos productos" texto="Prueba con otra marca o amplía el rango de precio." />}
          {!cargando && !error && resultados.length > 0 && (
            <div className={`rejilla ${prefs.vistaCatalogo === 'lista' ? 'rejilla--lista' : ''}`}>
              {resultados.map((p) => <TarjetaProducto key={p.id} producto={p} vista={prefs.vistaCatalogo} planes={planes || []} mostrarCuotas={prefs.mostrarCuotas} />)}
            </div>
          )}
        </section>
      </div>
      <div className={`cajon cajon--filtros ${panel ? 'esta-abierto' : ''}`} aria-hidden={!panel}>
        <div className="cajon__velo" onClick={() => setPanel(false)} />
        <div className="cajon__panel filtros">{filtros}</div>
      </div>
    </div>
  );
}
