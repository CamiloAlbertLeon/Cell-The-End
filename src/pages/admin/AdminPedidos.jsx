// Admin — Pedidos (A5): ver todos, cambiar estado y resolver financiamientos.
import { useMemo, useState } from 'react';
import { useCargar } from '../../hooks/useCargar.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { cambiarEstadoPedido, listarPedidos, resolverFinanciamiento, compraCompletada } from '../../services/pedidosService.js';
import { listarSucursales } from '../../services/otrosServicios.js';
import { useToast } from '../../context/ToastContext.jsx';
import { ESTADOS_PEDIDO } from '../../services/config.js';
import { fecha, moneda } from '../../utils/formato.js';
import DocumentoAdjunto from '../../components/DocumentoAdjunto.jsx';
import VistaPedido from '../../components/VistaPedido.jsx';
import Icono from '../../components/Icono.jsx';
import { Cargando, Chip, EstadoFinanciamiento, EstadoPedido, EstadoVacio } from '../../components/Comunes.jsx';

function datosSolicitante(x) {
  const unir = (...v) => v.filter(Boolean).join(', ');
  return [['Cédula', x.cedula], ['Cédula vence', x.vencimientoCedula], ['Residencia', unir(x.ciudad, x.provincia)], ['Vivienda', x.vivienda], ['Situación', x.situacionLaboral], ['Trabajo', x.lugarTrabajo],
    ['Tiempo en el empleo', x.tiempoEmpleo], ['Ingreso mensual', x.ingresoMensual ? moneda(x.ingresoMensual) : ''], ['Banco', [x.banco, x.tipoCuenta].filter(Boolean).join(' · ')], ['Cuenta', x.cuenta], ['Titular', x.titular], ['Nota', x.nota]].filter(([, v]) => v);
}

// Documentos que subió el cliente (los pedidos viejos solo guardaban el nombre)
function documentosSolicitante(x) {
  const lista = (v) => (Array.isArray(v) ? v : v ? [v] : []);
  const cedula = lista(x.fotosCedula ?? x.fotoCedula);
  const ingresos = lista(x.comprobantesIngreso ?? x.cartaTrabajo);
  return [
    ...cedula.map((d, i) => ({ doc: d, etiqueta: cedula.length > 1 ? `Cédula ${i === 0 ? '(frente)' : '(reverso)'}` : 'Cédula' })),
    ...ingresos.map((d, i) => ({ doc: d, etiqueta: ingresos.length > 1 ? `Comprobante de ingresos ${i + 1}` : 'Comprobante de ingresos' })),
  ];
}

export function ListaPedidosPanel({ pedidos, sucursales, recargar, setDatos, permitirEstado = true }) {
  const [abierto, setAbierto] = useState(null);
  const { mostrar } = useToast();
  const { usuario, esAdmin } = useAuth();
  async function estado(p, e) { setDatos((l) => l.map((x) => (x.id === p.id ? { ...x, estado: e } : x))); await cambiarEstadoPedido(p.id, e); mostrar(`Pedido ${p.codigo}: ${ESTADOS_PEDIDO[e].nombre}`); }
  async function financiar(p, e) { try { await resolverFinanciamiento(p.id, e, usuario); } catch (err) { mostrar(err.message, 'error'); return; } mostrar(e === 'aprobado' ? 'Financiamiento aprobado' : 'Financiamiento rechazado', e === 'aprobado' ? 'exito' : 'info'); recargar(); }
  return (
    <ul className="lista-pedidos">
      {pedidos.map((p) => {
        const open = abierto === p.id;
        return (
          <li key={p.id} className={`pedido ${open ? 'esta-abierto' : ''}`}>
            <button className="pedido__cabecera" onClick={() => setAbierto(open ? null : p.id)} aria-expanded={open}>
              <span className="pedido__codigo"><strong className="t-fuerte">{p.codigo}</strong><small className="t-etq suave">{fecha(p.fecha)} · {p.canal === 'sucursal' ? 'Sucursal' : 'En línea'}</small></span>
              <span className="pedido__unidades t-peq">{p.cliente.nombre}</span>
              <span className="pedido__estados"><EstadoPedido estado={p.estado} />{p.financiamiento && <EstadoFinanciamiento estado={p.financiamiento.estado} />}</span>
              <strong className="pedido__total t-fuerte">{moneda(p.total)}</strong>
              <Icono nombre="chevAbajo" className="pedido__flecha" tamano={18} />
            </button>
            {open && (
              <div className="pedido__cuerpo">
                <div className="acciones-pedido">
                  {permitirEstado && (
                    <label className="campo" style={{ maxWidth: 260 }}><span className="campo__etq">Estado del pedido</span>
                      <select value={p.estado} onChange={(e) => estado(p, e.target.value)}>{Object.entries(ESTADOS_PEDIDO).map(([k, v]) => <option key={k} value={k}>{v.nombre}</option>)}</select>
                    </label>
                  )}
                  {p.financiamiento?.estado === 'en_revision' && !esAdmin && (
                    <span className="etiqueta etiqueta--aviso">Esperando aprobación de administración</span>
                  )}
                  {p.financiamiento?.estado === 'en_revision' && esAdmin && (
                    <div className="fila"><button className="btn btn--primario btn--chico" onClick={() => financiar(p, 'aprobado')}>Aprobar financiamiento</button><button className="btn btn--secundario btn--chico" onClick={() => financiar(p, 'rechazado')}>Rechazar</button></div>
                  )}
                </div>
                {p.financiamiento?.solicitante && (
                  <div className="solicitante">
                    <span className="t-micro suave">Datos de la solicitud</span>
                    <div className="solicitante__datos">
                      {datosSolicitante(p.financiamiento.solicitante).map(([k, v]) => <div key={k}><span className="t-etq suave">{k}</span><strong className="t-peq-f">{v || '—'}</strong></div>)}
                    </div>
                    {(() => {
                      const docs = documentosSolicitante(p.financiamiento.solicitante);
                      if (!docs.length) return <span className="t-etq suave">Documentos: el cliente no subió archivos{p.canal === 'tienda' ? ' (revisados en sucursal)' : ''}.</span>;
                      return (
                        <div className="col" style={{ gap: 6 }}>
                          <span className="t-etq suave">Documentos para verificar</span>
                          {esAdmin
                            ? <div className="fila" style={{ gap: 8, flexWrap: 'wrap' }}>{docs.map(({ doc, etiqueta }, i) => <DocumentoAdjunto key={i} doc={doc} etiqueta={etiqueta} />)}</div>
                            : <span className="t-peq">{docs.length} archivo{docs.length > 1 ? 's' : ''} · solo administración puede abrirlos</span>}
                        </div>
                      );
                    })()}
                  </div>
                )}
                <VistaPedido pedido={p} sucursales={sucursales} />
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function AdminPedidos() {
  const { datos: pedidos, cargando, recargar, setDatos } = useCargar(() => listarPedidos());
  const { datos: sucursales } = useCargar(listarSucursales);
  const [filtro, setFiltro] = useState('');
  const [q, setQ] = useState('');
  const lista = useMemo(() => (pedidos || []).filter((p) => (!filtro || (filtro === 'financiamiento' ? p.financiamiento?.estado === 'en_revision' : p.estado === filtro)) && (!q.trim() || `${p.codigo} ${p.cliente.nombre}`.toLowerCase().includes(q.trim().toLowerCase()))), [pedidos, filtro, q]);
  const ventas = (pedidos || []).filter(compraCompletada).reduce((s, p) => s + p.total, 0);
  return (
    <div className="col panel-pagina">
      <div className="cabecera"><h1 className="t-h1">Pedidos</h1><p className="t-peq suave">{pedidos ? `${pedidos.length} pedidos · ${moneda(ventas)} vendidos` : ' '}</p></div>
      <div className="barra-herramientas">
        <div className="buscador buscador--blanco"><Icono nombre="buscar" tamano={18} /><input type="search" aria-label="Buscar pedidos" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por código o cliente…" /></div>
        <div className="chips">
          <Chip activo={!filtro} onClick={() => setFiltro('')}>Todos</Chip>
          {['pendiente', 'pagado', 'preparando', 'entregado'].map((e) => <Chip key={e} activo={filtro === e} onClick={() => setFiltro(e)}>{ESTADOS_PEDIDO[e].nombre}</Chip>)}
          <Chip activo={filtro === 'financiamiento'} onClick={() => setFiltro('financiamiento')}>Financiamiento por revisar</Chip>
        </div>
      </div>
      {cargando && !pedidos && <Cargando />}
      {pedidos && !lista.length && <EstadoVacio icono="recibo" titulo="No hay pedidos con ese filtro" />}
      <ListaPedidosPanel pedidos={lista} sucursales={sucursales || []} recargar={recargar} setDatos={setDatos} />
    </div>
  );
}
