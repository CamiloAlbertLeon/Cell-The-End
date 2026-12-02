// 20 · Admin — Anuncios y promociones (lista, Figma sección 20)
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCargar } from '../../hooks/useCargar.js';
import { AUDIENCIAS, ESTADOS_ANUNCIO, duplicarAnuncio, eliminarAnuncio, estadoReal, listarAnuncios, publicarAnuncio, resumenAudiencias } from '../../services/anunciosService.js';
import { listarCorreos } from '../../services/correoService.js';
import { fecha, fechaDia } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Cargando, Chip, EstadoVacio, Etiqueta, ImagenProducto, Modal } from '../../components/Comunes.jsx';

export const canalesTexto = (c = {}) => [c.app && 'App', c.correo && 'Correo', c.banner && 'Banner'].filter(Boolean).join(' + ') || '—';
export const tipoEtiqueta = (t) => (t === 'promocion' ? <Etiqueta tono="morado">Promoción</Etiqueta> : <Etiqueta tono="info">Anuncio</Etiqueta>);
export const estadoEtiqueta = (a) => { const e = estadoReal(a); return <Etiqueta tono={ESTADOS_ANUNCIO[e]?.tono || 'info'}>{ESTADOS_ANUNCIO[e]?.nombre || e}</Etiqueta>; };

function textoEnvio(a) {
  const e = estadoReal(a);
  if (a.envio) return `Enviado ${fecha(a.envio.fecha, false)} · ${a.envio.app} en app${a.envio.correo ? ` · ${a.envio.correo} por correo` : ''}`;
  if (e === 'programado') return `Sale ${fecha(a.programadoPara)}`;
  return 'Sin enviar';
}
const subtitulo = (a) => [a.cupon && `Cupón ${a.cupon}${a.descuento ? ` · ${a.descuento} %` : ''}`, (a.desde || a.hasta) && `${a.desde ? fechaDia(a.desde) : ''}${a.hasta ? ` – ${fechaDia(a.hasta)}` : ''}`].filter(Boolean).join(' · ') || (a.tipo === 'promocion' ? 'Promoción sin cupón' : 'Aviso informativo');

export default function AdminAnuncios() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navegar = useNavigate();
  const { datos, cargando, recargar } = useCargar(async () => {
    const [anuncios, aud, correos] = await Promise.all([listarAnuncios(), resumenAudiencias(), listarCorreos()]);
    return { anuncios, aud, correos };
  });
  const [filtro, setFiltro] = useState('todos');
  const [quitar, setQuitar] = useState(null);
  const [enviando, setEnviando] = useState(null); // { titulo, hechos, total }

  const anuncios = datos?.anuncios || [];
  const lista = useMemo(() => anuncios.filter((a) => {
    if (filtro === 'promocion' || filtro === 'anuncio') return a.tipo === filtro;
    if (filtro === 'programado' || filtro === 'borrador') return a.estado === filtro;
    return true;
  }), [anuncios, filtro]);
  const mes = new Date().toISOString().slice(0, 7);
  const kpis = {
    activos: anuncios.filter((a) => estadoReal(a) === 'activo').length,
    promos: anuncios.filter((a) => estadoReal(a) === 'activo' && a.tipo === 'promocion').length,
    programados: anuncios.filter((a) => a.estado === 'programado'),
    correosMes: (datos?.correos || []).filter((c) => c.fecha?.startsWith(mes) && c.estado !== 'error').length,
  };

  async function publicar(a) {
    setEnviando({ titulo: a.titulo, hechos: 0, total: 1 });
    try {
      const r = await publicarAnuncio(a.id, usuario, { onProgreso: (hechos, total) => setEnviando({ titulo: a.titulo, hechos, total }) });
      mostrar(`Publicado: ${r.envio.app} avisos en la app y ${r.envio.correo} correos`, 'exito', { conEfecto: true });
      recargar();
    } catch (e) { mostrar(e.message, 'error'); } finally { setEnviando(null); }
  }
  async function duplicar(a) { const n = await duplicarAnuncio(a.id, usuario); mostrar('Copia creada como borrador'); navegar(`/admin/anuncios/${n.id}`); }

  const acciones = (a) => {
    const e = estadoReal(a);
    return (
      <div className="fila" style={{ gap: 8, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
        {(e === 'borrador' || e === 'programado') && <button className="btn-icono btn-icono--borde" onClick={() => publicar(a)} aria-label={`Publicar ahora: ${a.titulo}`} title="Publicar ahora"><Icono nombre="enviar" tamano={17} /></button>}
        <button className="btn-icono btn-icono--editar" onClick={() => navegar(`/admin/anuncios/${a.id}`)} aria-label={`Editar ${a.titulo}`} title="Editar"><Icono nombre="lapiz" tamano={18} /></button>
        <button className="btn-icono btn-icono--borde" onClick={() => duplicar(a)} aria-label={`Duplicar ${a.titulo}`} title="Duplicar"><Icono nombre="copiar" tamano={17} /></button>
        <button className="btn-icono btn-icono--quitar" onClick={() => setQuitar(a)} aria-label={`Eliminar ${a.titulo}`} title="Eliminar"><Icono nombre="basura" tamano={18} /></button>
      </div>
    );
  };

  return (
    <div className="col panel-pagina">
      <div className="cabecera-fila">
        <div className="cabecera"><h1 className="t-h1">Anuncios y promociones</h1><p className="t-peq suave">Crea avisos y ofertas para todos los usuarios o solo para quienes activaron los avisos por correo.</p></div>
        <Link to="/admin/anuncios/nuevo" className="btn btn--primario"><Icono nombre="mas" tamano={18} grosor={2} />Nuevo anuncio</Link>
      </div>
      {cargando && !datos && <Cargando />}
      {datos && (
        <>
          <div className="datos-resumen">
            <div className="tarjeta dato"><span className="t-peq suave">Activos</span><strong className="t-precio-g">{kpis.activos}</strong><small className="t-etq suave">{kpis.promos} {kpis.promos === 1 ? 'promoción' : 'promociones'} · {kpis.activos - kpis.promos} {kpis.activos - kpis.promos === 1 ? 'anuncio' : 'anuncios'}</small></div>
            <div className="tarjeta dato"><span className="t-peq suave">Programados</span><strong className="t-precio-g">{kpis.programados.length}</strong><small className="t-etq suave">{kpis.programados[0] ? `Próximo: ${fecha(kpis.programados[0].programadoPara, false)}` : 'Ninguno pendiente'}</small></div>
            <div className="tarjeta dato"><span className="t-peq suave">Correos este mes</span><strong className="t-precio-g acento">{kpis.correosMes}</strong><small className="t-etq suave"><Link to="/admin/correos">Ver bandeja de salida</Link></small></div>
            <div className="tarjeta dato"><span className="t-peq suave">Suscritos al correo</span><strong className="t-precio-g morado">{datos.aud.suscritos}</strong><small className="t-etq suave">de {datos.aud.todos} usuarios ({datos.aud.todos ? Math.round(datos.aud.suscritos / datos.aud.todos * 100) : 0} %)</small></div>
          </div>
          <div className="chips">
            {[['todos', 'Todos'], ['promocion', 'Promociones'], ['anuncio', 'Anuncios'], ['programado', 'Programados'], ['borrador', 'Borradores']].map(([k, l]) => <Chip key={k} activo={filtro === k} onClick={() => setFiltro(k)}>{l}</Chip>)}
          </div>
          {!lista.length && <EstadoVacio icono="megafono" titulo="No hay anuncios aquí" texto="Crea un anuncio o una promoción para avisar a tus clientes." accion={{ a: '/admin/anuncios/nuevo', texto: 'Nuevo anuncio' }} />}
          {lista.length > 0 && (
            <>
              <div className="tarjeta tabla-tarjeta solo-escritorio-bloque">
                <div className="tabla-scroll">
                  <table className="tabla tabla--panel tabla--anuncios">
                    <thead><tr><th>Anuncio</th><th>Tipo</th><th>Audiencia</th><th>Canales</th><th>Estado</th><th>Envío</th><th className="num">Acciones</th></tr></thead>
                    <tbody>
                      {lista.map((a) => (
                        <tr key={a.id}>
                          <td><div className="fila" style={{ flexWrap: 'nowrap' }}><span className="miniatura-tabla"><ImagenProducto src={a.imagen} mini /></span><span><strong>{a.titulo}</strong><small>{subtitulo(a)}</small></span></div></td>
                          <td>{tipoEtiqueta(a.tipo)}</td>
                          <td>{AUDIENCIAS[a.audiencia]?.nombre}</td>
                          <td className="suave">{canalesTexto(a.canales)}</td>
                          <td>{estadoEtiqueta(a)}</td>
                          <td className="t-etq suave">{textoEnvio(a)}</td>
                          <td className="num">{acciones(a)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <ul className="lista-movil solo-movil-bloque">
                {lista.map((a) => (
                  <li key={a.id} className="tarjeta col" style={{ gap: 10 }}>
                    <div className="fila" style={{ gap: 8 }}>{tipoEtiqueta(a.tipo)}{estadoEtiqueta(a)}</div>
                    <div className="fila" style={{ flexWrap: 'nowrap' }}><span className="miniatura-tabla miniatura-tabla--56"><ImagenProducto src={a.imagen} mini /></span><span className="col" style={{ gap: 2 }}><strong className="t-fuerte">{a.titulo}</strong><small className="t-etq suave">{AUDIENCIAS[a.audiencia]?.nombre} · {canalesTexto(a.canales)}</small></span></div>
                    <div className="fila entre"><span className="t-etq suave">{textoEnvio(a)}</span>{acciones(a)}</div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
      <Modal abierto={!!quitar} titulo="Eliminar anuncio" onCerrar={() => setQuitar(null)}>
        {quitar && (
          <div className="col" style={{ gap: 16 }}>
            <h2 className="t-h2">¿Eliminar "{quitar.titulo}"?</h2>
            <p className="t-peq suave">Se borra del panel{quitar.cupon ? ` y el cupón ${quitar.cupon} deja de funcionar` : ''}. Las notificaciones y correos ya enviados no se borran.</p>
            <div className="fila" style={{ justifyContent: 'flex-end' }}>
              <button className="btn btn--secundario" onClick={() => setQuitar(null)}>Cancelar</button>
              <button className="btn btn--peligro" onClick={async () => { await eliminarAnuncio(quitar.id, usuario); setQuitar(null); mostrar('Anuncio eliminado'); recargar(); }}>Sí, eliminar</button>
            </div>
          </div>
        )}
      </Modal>
      <ModalEnvio estado={enviando} />
    </div>
  );
}

export function ModalEnvio({ estado }) {
  return (
    <Modal abierto={!!estado} titulo="Enviando" onCerrar={() => {}}>
      {estado && (
        <div className="col" style={{ gap: 14 }}>
          <h2 className="t-h3">Publicando "{estado.titulo}"</h2>
          <div className="progreso" aria-hidden="true"><span style={{ width: `${Math.round((estado.hechos / Math.max(estado.total, 1)) * 100)}%` }} /></div>
          <p className="t-peq suave" role="status">{estado.hechos} de {estado.total} avisos y correos. No cierres esta pestaña.</p>
        </div>
      )}
    </Modal>
  );
}
