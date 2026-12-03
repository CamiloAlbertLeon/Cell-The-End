// 18 · Apartado de ventas (rol vendedor o admin)
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCargar } from '../../hooks/useCargar.js';
import { crearPedido, listarPedidos, pagarPedido, cambiarEstadoPedido, compraCompletada } from '../../services/pedidosService.js';
import { obtenerCatalogo, puedeGestionar } from '../../services/productosService.js';
import { listarCitas, listarPlanes, listarSucursales, marcarCitaAtendida } from '../../services/otrosServicios.js';
import { COMISION_VENDEDOR, META_EQUIPOS_MES, METODOS_PAGO } from '../../services/config.js';
import { calcularPlan } from '../../utils/calculos.js';
import { enmascarar, fecha, moneda } from '../../utils/formato.js';
import { mascaras, reglas, validar } from '../../utils/validacion.js';
import Icono from '../../components/Icono.jsx';
import { Alerta, Campo, Cargando, Chip, EstadoFinanciamiento, EstadoPedido, EstadoVacio, ImagenProducto, MensajeError, SelectorCantidad } from '../../components/Comunes.jsx';
import { ListaPedidosPanel } from '../admin/AdminPedidos.jsx';
import { ModalReprogramar, ModalCancelar } from '../admin/AdminCitas.jsx';

// Ventas del usuario (vendedor) o todas las de sucursal (admin)
function useMisVentas() {
  const { usuario } = useAuth();
  return useCargar(async () => {
    // Admin: todas las ventas de sucursal · Vendedor: sus ventas en sucursal + compras en línea de sus productos
    if (usuario.rol === 'admin') return (await listarPedidos()).filter((p) => p.canal === 'sucursal');
    return listarPedidos({ vendedorId: usuario.id });
  }, [usuario.id]);
}
const mismoMes = (iso, ref) => { const d = new Date(iso); return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth(); };
const unidades = (p) => p.detalles.reduce((s, d) => s + d.cantidad, 0);
const monto = (p) => p.montoVendedor ?? p.total;

export function VentasResumen() {
  const { usuario } = useAuth();
  const { datos: ventas, cargando } = useMisVentas();
  const hoy = new Date();
  const mesPasado = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 15);
  const r = useMemo(() => {
    const v = (ventas || []).filter(compraCompletada);
    const mes = v.filter((p) => mismoMes(p.fecha, hoy));
    const antes = v.filter((p) => mismoMes(p.fecha, mesPasado));
    const total = mes.reduce((s, p) => s + monto(p), 0);
    const totalAntes = antes.reduce((s, p) => s + monto(p), 0);
    const equipos = mes.reduce((s, p) => s + unidades(p), 0);
    // Financiamientos del mes, también los que esperan aprobación (esos aún no suman a ventas)
    const fin = (ventas || []).filter((p) => p.financiamiento && p.pagado && mismoMes(p.fecha, hoy));
    const semanas = [0, 0, 0, 0, 0];
    mes.forEach((p) => { semanas[Math.min(4, Math.floor((new Date(p.fecha).getDate() - 1) / 7))] += monto(p); });
    return { total, cambio: totalAntes ? Math.round(((total - totalAntes) / totalAntes) * 100) : null, equipos, comision: Math.round(total * COMISION_VENDEDOR), fin: fin.length, finPend: fin.filter((p) => p.financiamiento.estado === 'en_revision').length, semanas };
  }, [ventas]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxSem = Math.max(...r.semanas, 1);
  const semanaActual = Math.min(4, Math.floor((hoy.getDate() - 1) / 7));
  const nombreMes = hoy.toLocaleDateString('es-DO', { month: 'long', year: 'numeric' });
  return (
    <div className="col panel-pagina">
      <div className="cabecera-fila">
        <div className="cabecera"><h1 className="t-h1">Hola, {usuario.nombre.split(' ')[0]}</h1><p className="t-peq suave">{usuario.rol === 'admin' ? 'Todas las sucursales' : 'Tus ventas'} · {nombreMes}</p></div>
        <div className="fila"><Link to="/ventas/productos/nuevo" className="btn btn--secundario"><Icono nombre="caja" tamano={18} />Publicar producto</Link><Link to="/ventas/nueva" className="btn btn--acento"><Icono nombre="mas" tamano={18} grosor={2} />Nueva venta</Link></div>
      </div>
      {cargando && !ventas && <Cargando />}
      <div className="datos-resumen">
        <div className="tarjeta dato"><span className="t-etq suave">Ventas del mes</span><strong className="t-precio-g">{moneda(r.total)}</strong><span className={`t-etq ${r.cambio >= 0 ? 'c-exito' : 'c-error'}`}>{r.cambio == null ? 'Sin datos del mes pasado' : `${r.cambio >= 0 ? '+' : ''}${r.cambio}% vs. mes pasado`}</span></div>
        <div className="tarjeta dato"><span className="t-etq suave">Equipos vendidos</span><strong className="t-precio-g">{r.equipos}</strong><span className="t-etq suave">Meta: {META_EQUIPOS_MES}</span></div>
        <div className="tarjeta dato"><span className="t-etq suave">Comisión estimada</span><strong className="t-precio-g">{moneda(r.comision)}</strong><span className="t-etq suave">{Math.round(COMISION_VENDEDOR * 100)}% de tus ventas</span></div>
        <div className="tarjeta dato"><span className="t-etq suave">Financiamientos</span><strong className="t-precio-g">{r.fin}</strong><span className="t-etq c-aviso">{r.finPend} esperando aprobación</span></div>
      </div>
      <div className="dos-col dos-col--320">
        <section className="tarjeta">
          <h2 className="t-h3">Ventas por semana</h2>
          <div className="barras" role="img" aria-label="Gráfico de ventas por semana">
            {r.semanas.map((v, i) => (
              <div key={i} className={`barra ${i === semanaActual ? 'es-actual' : ''}`}>
                <span className="t-etq">{v ? moneda(v) : '—'}</span>
                <span className="barra__relleno" style={{ height: `${Math.max(4, (v / maxSem) * 160)}px` }} />
                <span className="t-etq suave">Sem {i + 1}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="tarjeta">
          <h2 className="t-h3">Meta del mes</h2>
          <div className="fila" style={{ gap: 6, alignItems: 'baseline' }}><strong className="t-precio-g acento">{r.equipos}</strong><span className="t-peq suave">de {META_EQUIPOS_MES} equipos</span></div>
          <div className="progreso"><span style={{ width: `${Math.min(100, (r.equipos / META_EQUIPOS_MES) * 100)}%` }} /></div>
          <p className="t-peq suave">{r.equipos >= META_EQUIPOS_MES ? '¡Cumpliste tu meta! Ganaste el bono de RD$5,000.' : `Te faltan ${META_EQUIPOS_MES - r.equipos} equipos para tu meta. Al cumplirla ganas un bono de RD$5,000.`}</p>
        </section>
      </div>
      <section className="col" style={{ gap: 12 }}>
        <div className="cabecera-fila"><h2 className="t-h2">Ventas recientes</h2><Link to="/ventas/historial" className="t-peq-f">Ver todas</Link></div>
        {ventas && !ventas.length && <EstadoVacio icono="recibo" titulo="Aún no registras ventas" accion={{ a: '/ventas/nueva', texto: 'Registrar mi primera venta' }} />}
        {ventas?.length > 0 && (
          <div className="tarjeta tabla-tarjeta">
            <div className="tabla-scroll">
              <table className="tabla tabla--panel">
                <thead><tr><th>Código</th><th>Cliente</th><th className="solo-escritorio-celda">Producto</th><th className="solo-escritorio-celda">Pago</th><th className="num">Total</th><th className="solo-escritorio-celda">Estado</th></tr></thead>
                <tbody>
                  {ventas.slice(0, 6).map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.codigo}</strong><small>{fecha(p.fecha, false)}</small></td>
                      <td>{p.cliente.nombre}<small className="solo-movil-celda">{p.detalles[0]?.nombreProducto}</small></td>
                      <td className="solo-escritorio-celda">{p.detalles[0]?.nombreProducto}{p.detalles.length > 1 ? ` + ${p.detalles.length - 1}` : ''}</td>
                      <td className="solo-escritorio-celda">{p.financiamiento ? <span className="morado t-peq-f">Financiado · {p.financiamiento.meses} m</span> : METODOS_PAGO[p.pago?.metodo]}</td>
                      <td className="num"><strong>{moneda(monto(p))}</strong></td>
                      <td className="solo-escritorio-celda">{p.financiamiento ? <EstadoFinanciamiento estado={p.financiamiento.estado} /> : <EstadoPedido estado={p.estado} />}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function VentasNueva() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navegar = useNavigate();
  const { datos: catalogo } = useCargar(async () => (await obtenerCatalogo()).filter((p) => puedeGestionar(p, usuario)), [usuario.id]);
  const { datos: planes } = useCargar(listarPlanes);
  const { datos: sucursales } = useCargar(listarSucursales);
  const [q, setQ] = useState('');
  const [lineas, setLineas] = useState([]);
  const [c, setC] = useState({ nombre: '', telefono: '', correo: '', pago: 'efectivo', ultimos4: '', planId: '2', cedula: '' });
  const [e, setE] = useState({});
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);
  const resultados = useMemo(() => { const t = q.trim().toLowerCase(); return (catalogo || []).filter((p) => !t || `${p.nombre} ${p.marca}`.toLowerCase().includes(t)).slice(0, t ? 8 : 6); }, [catalogo, q]);
  const total = lineas.reduce((s, l) => s + l.precio * l.cantidad, 0);
  const plan = planes?.find((p) => String(p.id) === c.planId);
  const calc = calcularPlan(total, plan);
  const suc = sucursales?.find((s) => s.id === usuario.sucursalId) || sucursales?.[0];

  function agregar(p, v) {
    setLineas((l) => { const ex = l.find((x) => x.varianteId === v.id); if (ex) return l.map((x) => (x.varianteId === v.id ? { ...x, cantidad: Math.min(x.cantidad + 1, v.stock) } : x)); return [...l, { varianteId: v.id, productoId: p.id, nombre: p.nombre, nombreVariante: v.nombre, marca: p.marca, imagen: v.imagen || p.imagenes[0] || null, precio: v.precio, stock: v.stock, cantidad: 1 }]; });
    setQ('');
  }
  async function registrar(ev) {
    ev.preventDefault();
    const esq = { nombre: [reglas.nombre], telefono: [reglas.telefono] };
    if (c.pago === 'tarjeta') esq.ultimos4 = [(v) => (/^\d{4}$/.test(v) ? '' : '4 dígitos')];
    if (c.pago === 'financiamiento') esq.cedula = [reglas.cedula];
    const er = validar(c, esq); setE(er);
    if (!lineas.length) { setError('Agrega al menos un producto.'); return; }
    if (Object.keys(er).length) return;
    setGuardando(true); setError('');
    try {
      const fin = c.pago === 'financiamiento';
      const p = await crearPedido({
        cliente: { nombre: c.nombre.trim(), telefono: c.telefono, correo: c.correo.trim() }, entrega: { metodo: 'retiro', sucursalId: suc?.id || 1 },
        items: lineas, vendedorId: usuario.id, canal: 'sucursal',
        pago: { metodo: c.pago, ultimos4: c.pago === 'tarjeta' ? c.ultimos4 : null }, plan: fin ? plan : null,
        solicitante: fin ? { cedula: enmascarar(c.cedula, 3), nota: 'Documentos revisados en sucursal' } : null,
      });
      await pagarPedido(p.id);
      if (!fin) await cambiarEstadoPedido(p.id, 'entregado');
      mostrar(fin ? `Venta ${p.codigo} registrada · crédito enviado a administración` : `Venta ${p.codigo} registrada`, 'exito', { conEfecto: true });
      navegar('/ventas/historial');
    } catch (err) { setError(err.message); } finally { setGuardando(false); }
  }

  return (
    <form className="col panel-pagina" onSubmit={registrar} noValidate>
      <div className="cabecera"><h1 className="t-h1">Nueva venta</h1><p className="t-peq suave">Registra una venta de tus productos en {suc?.nombre || 'tu sucursal'}. Se descuenta el stock al guardar.</p></div>
      {error && <MensajeError texto={error} />}
      <div className="dos-col">
        <div className="col" style={{ gap: 20, minWidth: 0 }}>
          <section className="tarjeta">
            <h2 className="t-h3">Productos</h2>
            <div className="buscador buscador--blanco"><Icono nombre="buscar" tamano={18} /><input type="search" aria-label="Buscar producto" value={q} onChange={(x) => setQ(x.target.value)} placeholder="Busca uno de tus productos…" /></div>
            {catalogo && !catalogo.length && <Alerta tono="info" icono="caja">Todavía no tienes productos publicados. <Link to="/ventas/productos/nuevo">Publica tu primer producto</Link> para poder venderlo.</Alerta>}
            {catalogo && catalogo.length > 0 && !resultados.length && <p className="t-peq suave">Ninguno de tus productos coincide con “{q}”.</p>}
            {resultados.length > 0 && <span className="t-etq suave">Toca una variante para agregarla a la venta</span>}
            {resultados.length > 0 && (
              <ul className="resultados-pos">
                {resultados.map((p) => p.variantes.map((v) => (
                  <li key={v.id}><button type="button" disabled={!v.stock} onClick={() => agregar(p, v)}>
                    <span className="miniatura-tabla"><ImagenProducto src={p.imagenes[0]} mini /></span>
                    <span className="col" style={{ gap: 0, flex: 1, textAlign: 'left' }}><strong className="t-peq-f">{p.nombre}</strong><small className="t-etq suave">{v.nombre} · {v.stock ? `${v.stock} en stock` : 'Agotado'}</small></span>
                    <strong className="t-peq-f">{moneda(v.precio)}</strong>
                  </button></li>
                )))}
              </ul>
            )}
            {!lineas.length ? null : (
              <>
              <h3 className="t-peq-f" style={{ marginTop: 8 }}>En esta venta ({lineas.reduce((n, l) => n + l.cantidad, 0)})</h3>
              <ul className="lista-carrito lista-carrito--plana">
                {lineas.map((l) => (
                  <li key={l.varianteId} className="linea-carrito">
                    <span className="linea-carrito__img"><ImagenProducto src={l.imagen} mini /></span>
                    <div className="linea-carrito__info"><strong className="t-peq-f">{l.nombre}</strong><span className="t-etq suave">{l.nombreVariante} · {moneda(l.precio)}</span></div>
                    <div className="linea-carrito__acciones">
                      <SelectorCantidad chico valor={l.cantidad} max={l.stock} onCambiar={(n) => setLineas((x) => x.map((y) => (y.varianteId === l.varianteId ? { ...y, cantidad: Math.max(1, Math.min(n, y.stock)) } : y)))} />
                      <strong className="linea-carrito__sub">{moneda(l.precio * l.cantidad)}</strong>
                      <button type="button" className="btn-icono" onClick={() => setLineas((x) => x.filter((y) => y.varianteId !== l.varianteId))} aria-label={`Quitar ${l.nombre}`}><Icono nombre="basura" /></button>
                    </div>
                  </li>
                ))}
              </ul>
              </>
            )}
          </section>
          <section className="tarjeta">
            <h2 className="t-h3">Cliente</h2>
            <div className="campos">
              <Campo etiqueta="Nombre completo" error={e.nombre}><input value={c.nombre} onChange={(x) => setC({ ...c, nombre: x.target.value })} /></Campo>
              <Campo etiqueta="Teléfono" error={e.telefono}><input inputMode="tel" value={c.telefono} onChange={(x) => setC({ ...c, telefono: mascaras.telefono(x.target.value) })} placeholder="809-555-1234" /></Campo>
              <Campo etiqueta="Correo (opcional)" className="ancho-total"><input type="email" value={c.correo} onChange={(x) => setC({ ...c, correo: x.target.value })} /></Campo>
            </div>
          </section>
        </div>
        <aside className="tarjeta pegajoso">
          <h2 className="t-h3">Pago</h2>
          <div className="chips">{['efectivo', 'tarjeta', 'financiamiento'].map((m) => <Chip key={m} activo={c.pago === m} onClick={() => setC({ ...c, pago: m })}>{METODOS_PAGO[m]}</Chip>)}</div>
          {c.pago === 'tarjeta' && <Campo etiqueta="Últimos 4 dígitos de la tarjeta" error={e.ultimos4}><input inputMode="numeric" value={c.ultimos4} onChange={(x) => setC({ ...c, ultimos4: mascaras.soloNumeros(x.target.value, 4) })} placeholder="0000" /></Campo>}
          {c.pago === 'financiamiento' && (
            <>
              <Campo etiqueta="Plan"><select value={c.planId} onChange={(x) => setC({ ...c, planId: x.target.value })}>{(planes || []).map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.meses} meses</option>)}</select></Campo>
              <Campo etiqueta="Cédula del cliente" error={e.cedula} ayuda="Solo se guardan los últimos dígitos."><input inputMode="numeric" value={c.cedula} onChange={(x) => setC({ ...c, cedula: mascaras.cedula(x.target.value) })} placeholder="000-0000000-0" /></Campo>
              {plan && total > 0 && <div className="caja-financiamiento"><div className="fila-total"><span>Inicial</span><span>{moneda(calc.inicial)}</span></div><div className="fila-total"><span>{plan.meses} cuotas de</span><span>{moneda(calc.cuota)}</span></div><div className="fila-total"><span>Total financiado</span><span>{moneda(calc.totalFinanciado)}</span></div></div>}
            </>
          )}
          <hr className="divisor" />
          <div className="fila-total fila-total--fuerte"><span>Total</span><span>{moneda(total)}</span></div>
          <p className="t-etq suave">Comisión estimada: {moneda(Math.round(total * COMISION_VENDEDOR))}</p>
          <button className="btn btn--acento btn--bloque" disabled={guardando}>{guardando ? 'Registrando…' : 'Registrar venta'}</button>
        </aside>
      </div>
    </form>
  );
}

export function VentasHistorial() {
  const { datos: ventas, cargando, recargar, setDatos } = useMisVentas();
  const { datos: sucursales } = useCargar(listarSucursales);
  return (
    <div className="col panel-pagina">
      <div className="cabecera-fila"><div className="cabecera"><h1 className="t-h1">Mis ventas</h1><p className="t-peq suave">{ventas ? `${ventas.length} ventas · ${moneda(ventas.filter(compraCompletada).reduce((s, p) => s + monto(p), 0))}` : ' '}</p></div><Link to="/ventas/nueva" className="btn btn--acento"><Icono nombre="mas" tamano={18} grosor={2} />Nueva venta</Link></div>
      {cargando && !ventas && <Cargando />}
      {ventas && !ventas.length && <EstadoVacio icono="recibo" titulo="Aún no registras ventas" accion={{ a: '/ventas/nueva', texto: 'Registrar venta' }} />}
      {ventas?.length > 0 && <ListaPedidosPanel pedidos={ventas} sucursales={sucursales || []} recargar={recargar} setDatos={setDatos} />}
    </div>
  );
}

export function VentasFinanciamientos() {
  const { usuario, esAdmin } = useAuth();
  const { datos: pedidos, cargando, recargar, setDatos } = useCargar(async () => (await listarPedidos(esAdmin ? {} : { vendedorId: usuario.id })).filter((p) => p.financiamiento), [usuario?.id, esAdmin]);
  const { datos: sucursales } = useCargar(listarSucursales);
  const [filtro, setFiltro] = useState('en_revision');
  const lista = (pedidos || []).filter((p) => !filtro || p.financiamiento.estado === filtro);
  return (
    <div className="col panel-pagina">
      <div className="cabecera"><h1 className="t-h1">Financiamientos</h1><p className="t-peq suave">{esAdmin ? 'Solicitudes de la tienda en línea y de las sucursales. Revisa los datos y aprueba o rechaza.' : 'Sigue el estado de los créditos de tus clientes.'}</p></div>
      {!esAdmin && <Alerta tono="info" icono="info">La aprobación de cada crédito la hace administración. Te avisaremos en Notificaciones cuando se resuelva.</Alerta>}
      <div className="chips">{[['en_revision', 'Por revisar'], ['aprobado', 'Aprobados'], ['rechazado', 'Rechazados'], ['', 'Todos']].map(([k, t]) => <Chip key={t} activo={filtro === k} onClick={() => setFiltro(k)}>{t} {pedidos ? `(${(pedidos || []).filter((p) => !k || p.financiamiento.estado === k).length})` : ''}</Chip>)}</div>
      {cargando && !pedidos && <Cargando />}
      {pedidos && !lista.length && <EstadoVacio icono="tarjeta" titulo="No hay financiamientos con ese filtro" />}
      <ListaPedidosPanel pedidos={lista} sucursales={sucursales || []} recargar={recargar} setDatos={setDatos} permitirEstado={false} />
    </div>
  );
}

export function VentasClientes() {
  const { datos: ventas } = useMisVentas();
  const { datos: citas, recargar: recargarCitas } = useCargar(listarCitas);
  const { datos: sucursales } = useCargar(listarSucursales);
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const [moviendo, setMoviendo] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  async function atendida(c) {
    try { await marcarCitaAtendida(c); mostrar(`Visita de ${c.nombre} marcada como atendida`, 'exito'); recargarCitas(); }
    catch (e) { mostrar(e.message, 'error'); }
  }
  const clientes = useMemo(() => {
    const m = new Map();
    (ventas || []).filter(compraCompletada).forEach((p) => { const k = p.cliente.telefono || p.cliente.nombre; const c = m.get(k) || { ...p.cliente, compras: 0, total: 0, ultima: p.fecha }; c.compras += 1; c.total += monto(p); if (p.fecha > c.ultima) c.ultima = p.fecha; m.set(k, c); });
    return [...m.values()].sort((a, b) => b.ultima.localeCompare(a.ultima));
  }, [ventas]);
  const proximas = (citas || []).filter((c) => (c.estado || 'pendiente') === 'pendiente' && c.fecha >= new Date().toISOString().slice(0, 10)).sort((a, b) => `${a.fecha}${a.hora}`.localeCompare(`${b.fecha}${b.hora}`));
  return (
    <div className="col panel-pagina">
      <div className="cabecera"><h1 className="t-h1">Mis clientes</h1><p className="t-peq suave">{clientes.length} clientes · {proximas.length} visitas agendadas</p></div>
      <section className="tarjeta">
        <div className="fila" style={{ justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}><h2 className="t-h3">Visitas agendadas</h2>{usuario?.rol === 'admin' && <Link to="/admin/citas" className="btn btn--texto acento t-peq-f">Ver todas las citas</Link>}</div>
        {!proximas.length ? <p className="t-peq suave">No hay visitas próximas. Los clientes pueden agendar desde "Planes de financiamiento".</p> : (
          <ul className="col" style={{ gap: 10, listStyle: 'none', margin: 0, padding: 0 }}>
            {proximas.map((c) => <li key={c.id} className="cita"><span className="cita__fecha"><strong>{new Date(`${c.fecha}T12:00`).toLocaleDateString('es-DO', { day: '2-digit', month: 'short' })}</strong><small>{c.hora}</small></span><div className="col" style={{ gap: 0, flex: 1 }}><strong className="t-peq-f">{c.nombre} · {c.motivo}</strong><span className="t-etq suave">{c.telefono} · {sucursales?.find((s) => String(s.id) === String(c.sucursalId))?.nombre}{c.reprogramada ? ' · reprogramada' : ''}</span></div><div className="fila cita-admin__acciones"><a className="btn btn--suave btn--chico" href={`tel:+1${String(c.telefono || '').replace(/\D/g, '')}`}>Llamar</a><button className="btn btn--secundario btn--chico" onClick={() => setMoviendo(c)}><Icono nombre="calendario" tamano={16} />Cambiar día y hora</button><button className="btn btn--primario btn--chico" onClick={() => atendida(c)}><Icono nombre="check" tamano={16} grosor={2.5} />Atendida</button><button className="btn btn--suave btn--chico peligro" onClick={() => setCancelando(c)}>Cancelar</button></div></li>)}
          </ul>
        )}
      </section>
      <div className="tarjeta tabla-tarjeta">
        <div className="tabla-scroll">
          <table className="tabla tabla--panel">
            <thead><tr><th>Cliente</th><th className="solo-escritorio-celda">Teléfono</th><th>Compras</th><th className="num">Total</th><th className="solo-escritorio-celda">Última compra</th></tr></thead>
            <tbody>{clientes.map((c) => <tr key={c.telefono + c.nombre}><td><strong>{c.nombre}</strong><small className="solo-movil-celda">{c.telefono}</small></td><td className="solo-escritorio-celda">{c.telefono}</td><td>{c.compras}</td><td className="num">{moneda(c.total)}</td><td className="solo-escritorio-celda">{fecha(c.ultima, false)}</td></tr>)}</tbody>
          </table>
        </div>
      </div>
      {moviendo && <ModalReprogramar cita={moviendo} sucursales={sucursales} onCerrar={() => setMoviendo(null)} onListo={() => { setMoviendo(null); recargarCitas(); }} />}
      {cancelando && <ModalCancelar cita={cancelando} onCerrar={() => setCancelando(null)} onListo={() => { setCancelando(null); recargarCitas(); }} />}
    </div>
  );
}
