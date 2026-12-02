// 21 · Admin — Crear o editar anuncio / promoción con vista previa del correo
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCargar } from '../../hooks/useCargar.js';
import { AUDIENCIAS, destinatarios, enviarPruebaAnuncio, guardarAnuncio, obtenerAnuncio, publicarAnuncio, resumenAudiencias } from '../../services/anunciosService.js';
import { correoConectado, obtenerConfigCorreo } from '../../services/correoService.js';
import { correoAnuncio } from '../../services/plantillasCorreo.js';
import { obtenerCatalogo } from '../../services/productosService.js';
import { comprimirImagen } from '../../services/otrosServicios.js';
import { CATEGORIAS } from '../../services/config.js';
import Icono from '../../components/Icono.jsx';
import { Alerta, Campo, Cargando, Chip, EstadoVacio, ImagenProducto, Interruptor, MensajeError } from '../../components/Comunes.jsx';
import { ModalEnvio } from './AdminAnuncios.jsx';

const hoy = () => new Date().toISOString().slice(0, 10);
const VACIO = { tipo: 'promocion', titulo: '', mensaje: '', imagen: '', cupon: '', descuento: '', aplicaA: 'todo', desde: hoy(), hasta: '', botonTexto: 'Ver ofertas', enlace: '/catalogo', audiencia: 'todos', canales: { app: true, correo: true, banner: false }, cuando: 'ahora', programadoPara: '' };

function Paso({ n, titulo, children }) {
  return (
    <section className="tarjeta paso">
      <h2 className="paso__titulo t-h3"><span className="paso__numero">{n}</span>{titulo}</h2>
      {children}
    </section>
  );
}

export default function AdminAnuncioForm() {
  const { id } = useParams();
  const editando = Boolean(id);
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const navegar = useNavigate();
  const [f, setF] = useState(VACIO);
  const [cargando, setCargando] = useState(editando);
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [enviando, setEnviando] = useState(null);
  const [conteo, setConteo] = useState(null);
  const { datos: aud } = useCargar(resumenAudiencias);
  const { datos: cfg } = useCargar(obtenerConfigCorreo);
  const { datos: catalogo } = useCargar(obtenerCatalogo);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setCanal = (k) => (v) => setF((x) => ({ ...x, canales: { ...x.canales, [k]: v } }));
  const esPromo = f.tipo === 'promocion';

  useEffect(() => {
    if (!editando) return;
    obtenerAnuncio(id).then((a) => setF({ ...VACIO, ...a, descuento: a.descuento ?? '', cuando: a.estado === 'programado' ? 'programar' : 'ahora', programadoPara: a.programadoPara ? a.programadoPara.slice(0, 16) : '' }))
      .catch(() => setError('No se encontró el anuncio.')).finally(() => setCargando(false));
  }, [id, editando]);

  // Cuántas personas lo recibirán con la audiencia y canales actuales
  useEffect(() => { let vivo = true; destinatarios(f).then((d) => vivo && setConteo({ app: d.app.length, correo: d.correo.length })); return () => { vivo = false; }; }, [f.audiencia, f.tipo, f.canales]); // eslint-disable-line react-hooks/exhaustive-deps

  const vista = useMemo(() => correoAnuncio({ ...f, titulo: f.titulo || 'Título del anuncio', mensaje: f.mensaje || 'Aquí va el mensaje para tus clientes.' }, usuario).html, [f, usuario]);
  const fotos = useMemo(() => (catalogo || []).filter((p) => p.imagenes?.length).slice(0, 18), [catalogo]);

  function validarForm() {
    const e = {};
    if (f.titulo.trim().length < 4) e.titulo = 'Escribe un título (mínimo 4 letras).';
    if (f.mensaje.trim().length < 10) e.mensaje = 'Escribe el mensaje (mínimo 10 letras).';
    if (esPromo && f.cupon && !(Number(f.descuento) > 0 && Number(f.descuento) <= 90)) e.descuento = 'Pon un descuento entre 1 % y 90 %.';
    if (esPromo && f.cupon && !/^[A-Z0-9]{4,15}$/.test(f.cupon.toUpperCase())) e.cupon = 'Usa de 4 a 15 letras o números, sin espacios.';
    if (f.hasta && f.desde && f.hasta < f.desde) e.hasta = 'Debe ser igual o después de "Desde".';
    if (!f.canales.app && !f.canales.correo && !f.canales.banner) e.canales = 'Elige al menos un canal.';
    if (f.cuando === 'programar' && (!f.programadoPara || new Date(f.programadoPara) <= new Date())) e.programadoPara = 'Elige una fecha y hora futuras.';
    setErrores(e);
    return !Object.keys(e).length;
  }
  const datosGuardar = (estado) => {
    const { cuando, ...resto } = f;
    return { ...resto, titulo: f.titulo.trim(), mensaje: f.mensaje.trim(), cupon: esPromo ? f.cupon : '', descuento: esPromo ? f.descuento : null, aplicaA: esPromo ? f.aplicaA : 'todo', estado, programadoPara: estado === 'programado' ? new Date(f.programadoPara).toISOString() : null };
  };

  async function guardar(accion) {
    setError('');
    if (accion !== 'borrador' && !validarForm()) { document.querySelector('.campo__error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    if (accion === 'borrador' && f.titulo.trim().length < 2) { setErrores({ titulo: 'Escribe al menos un título para guardar el borrador.' }); return; }
    setOcupado(true);
    try {
      const estado = accion === 'borrador' ? 'borrador' : f.cuando === 'programar' ? 'programado' : (f.estado === 'activo' && editando ? 'activo' : 'borrador');
      const a = await guardarAnuncio({ ...datosGuardar(estado), id: editando ? id : undefined }, usuario);
      if (accion === 'publicar' && f.cuando === 'ahora' && !(editando && f.envio)) {
        setEnviando({ titulo: a.titulo, hechos: 0, total: 1 });
        const r = await publicarAnuncio(a.id, usuario, { onProgreso: (hechos, total) => setEnviando({ titulo: a.titulo, hechos, total }) });
        mostrar(`Publicado: ${r.envio.app} avisos en la app y ${r.envio.correo} correos`, 'exito', { conEfecto: true });
      } else if (accion === 'publicar' && f.cuando === 'programar') mostrar('Anuncio programado. Se publica cuando un administrador abra el panel después de esa hora.', 'exito');
      else mostrar(accion === 'borrador' ? 'Borrador guardado' : 'Cambios guardados');
      navegar('/admin/anuncios');
    } catch (e) { setError(e.message); } finally { setOcupado(false); setEnviando(null); }
  }

  async function prueba() {
    if (!validarForm()) return;
    const r = await enviarPruebaAnuncio(datosGuardar('borrador'), usuario);
    mostrar(r?.estado === 'enviado' ? `Correo de prueba enviado a ${usuario.correo}` : r?.estado === 'error' ? 'No se pudo enviar. Revisa Correos.' : `Guardado en Correos (modo de prueba) para ${usuario.correo}`, r?.estado === 'error' ? 'error' : 'exito');
  }

  async function subirImagen(e) {
    const archivo = e.target.files?.[0]; e.target.value = '';
    if (!archivo) return;
    try { setF((x) => ({ ...x, imagen: '' })); const url = await comprimirImagen(archivo, 1100, 0.8); setF((x) => ({ ...x, imagen: url })); }
    catch { mostrar('No se pudo leer la imagen', 'error'); }
  }

  if (cargando) return <Cargando />;
  if (error && editando && f === VACIO) return <EstadoVacio icono="megafono" titulo="Anuncio no encontrado" texto={error} accion={{ a: '/admin/anuncios', texto: 'Volver a anuncios' }} />;
  const yaEnviado = editando && f.envio;
  const textoPublicar = yaEnviado ? 'Guardar cambios' : f.cuando === 'programar' ? 'Programar envío' : `Publicar${conteo && f.canales.correo ? ` y enviar a ${conteo.correo} ${conteo.correo === 1 ? 'persona' : 'personas'}` : ''}`;

  return (
    <div className="col panel-pagina">
      <nav className="migas" aria-label="Ruta"><Link to="/admin/anuncios">Anuncios</Link><span>/</span><span aria-current="page">{editando ? 'Editar' : 'Nuevo anuncio'}</span></nav>
      <div className="cabecera"><h1 className="t-h1">{editando ? 'Editar anuncio' : 'Nuevo anuncio o promoción'}</h1><p className="t-peq suave">Se publica en la app y, si lo activas, se envía por correo a la audiencia que elijas.</p></div>
      {yaEnviado && <Alerta tono="info">Este anuncio ya se envió el {new Date(f.envio.fecha).toLocaleDateString('es-DO')}. Los cambios se ven en la app y en el banner, pero no se vuelve a enviar por correo. Para enviarlo otra vez, usa "Duplicar" en la lista.</Alerta>}
      <div className="dos-col dos-col--380">
        <div className="col" style={{ gap: 16 }}>
          <Paso n={1} titulo="Tipo y contenido">
            <div className="col" style={{ gap: 8 }}><span className="t-peq-f">Tipo</span><div className="chips"><Chip activo={!esPromo} onClick={() => setF({ ...f, tipo: 'anuncio', botonTexto: f.botonTexto === 'Ver ofertas' ? 'Ver más' : f.botonTexto })}>Anuncio</Chip><Chip activo={esPromo} onClick={() => setF({ ...f, tipo: 'promocion' })}>Promoción</Chip></div></div>
            <Campo etiqueta="Título" error={errores.titulo}><input value={f.titulo} onChange={set('titulo')} maxLength={80} placeholder="Ej.: Black Friday: hasta 20 % en celulares" /></Campo>
            <Campo etiqueta="Mensaje" error={errores.mensaje} ayuda={`${f.mensaje.length}/400`}><textarea rows={4} value={f.mensaje} onChange={set('mensaje')} maxLength={400} placeholder="Cuéntales qué hay de nuevo o en qué consiste la oferta." /></Campo>
            <div className="subir">
              <span className="subir__img">{f.imagen ? <ImagenProducto src={f.imagen} mini /> : <Icono nombre="imagen" tamano={24} />}</span>
              <span className="subir__texto"><strong className="t-peq-f">Imagen del anuncio</strong><small className="t-etq suave">Sube una imagen (JPG, PNG o WebP) o elige la foto de un producto.</small></span>
              <label className="btn btn--secundario btn--chico">Subir<input type="file" accept="image/*" hidden onChange={subirImagen} /></label>
              {f.imagen && <button type="button" className="btn btn--texto t-etq" onClick={() => setF({ ...f, imagen: '' })}>Quitar</button>}
            </div>
            {fotos.length > 0 && (
              <div className="fotos-elegir" role="list" aria-label="Fotos de productos">
                {fotos.map((p) => <button key={p.id} type="button" role="listitem" className={`fotos-elegir__btn ${f.imagen === p.imagenes[0] ? 'esta-activa' : ''}`} onClick={() => setF({ ...f, imagen: p.imagenes[0] })} aria-label={`Usar foto de ${p.nombre}`} title={p.nombre}><ImagenProducto src={p.imagenes[0]} mini /></button>)}
              </div>
            )}
          </Paso>
          {esPromo && (
            <Paso n={2} titulo="Detalles de la promoción">
              <div className="campos">
                <Campo etiqueta="Código del cupón (opcional)" error={errores.cupon} ayuda="Los clientes lo escriben en el checkout"><input value={f.cupon} onChange={(e) => setF({ ...f, cupon: e.target.value.toUpperCase().replace(/\s/g, '') })} placeholder="BLACK20" maxLength={15} /></Campo>
                <Campo etiqueta="Descuento (%)" error={errores.descuento}><input type="number" min="1" max="90" value={f.descuento} onChange={set('descuento')} placeholder="20" disabled={!f.cupon} /></Campo>
              </div>
              <div className="col" style={{ gap: 8 }}><span className="t-peq-f">Aplica a</span><div className="chips"><Chip activo={f.aplicaA === 'todo'} onClick={() => setF({ ...f, aplicaA: 'todo' })}>Toda la tienda</Chip>{CATEGORIAS.map((c) => <Chip key={c.id} activo={f.aplicaA === c.id} onClick={() => setF({ ...f, aplicaA: c.id })}>{c.nombre}</Chip>)}</div></div>
              <div className="campos">
                <Campo etiqueta="Desde"><input type="date" value={f.desde} onChange={set('desde')} /></Campo>
                <Campo etiqueta="Hasta (opcional)" error={errores.hasta}><input type="date" value={f.hasta} onChange={set('hasta')} min={f.desde} /></Campo>
              </div>
            </Paso>
          )}
          <Paso n={esPromo ? 3 : 2} titulo="Botón del correo">
            <div className="campos">
              <Campo etiqueta="Texto del botón"><input value={f.botonTexto} onChange={set('botonTexto')} maxLength={30} /></Campo>
              <Campo etiqueta="Lleva a"><select value={f.enlace} onChange={set('enlace')}>
                <option value="/inicio">Inicio</option><option value="/catalogo">Catálogo completo</option>
                {CATEGORIAS.map((c) => <option key={c.id} value={`/catalogo?categoria=${c.id}`}>Catálogo · {c.nombre}</option>)}
                <option value="/financiamiento">Planes de financiamiento</option><option value="/sucursales">Sucursales</option>
                {(catalogo || []).map((p) => <option key={p.id} value={`/producto/${p.id}`}>Producto · {p.nombre}</option>)}
              </select></Campo>
            </div>
          </Paso>
          <Paso n={esPromo ? 4 : 3} titulo="Audiencia">
            {Object.entries(AUDIENCIAS).map(([k, a]) => (
              <button key={k} type="button" className={`opcion opcion--ancha ${f.audiencia === k ? 'esta-activa' : ''}`} onClick={() => setF({ ...f, audiencia: k })} aria-pressed={f.audiencia === k}>
                <span className="opcion__radio" /><span className="opcion__texto"><strong className="t-peq-f">{a.nombre}</strong><small className="t-etq suave">{a.descripcion}</small></span>
                <span className="t-peq-f suave">{aud ? `${aud[k]} ${aud[k] === 1 ? 'persona' : 'personas'}` : ''}</span>
              </button>
            ))}
            <Alerta tono="aviso">Por correo solo se envía a quienes activaron "Promociones y anuncios por correo" en su cuenta. El resto lo verá únicamente en la app.</Alerta>
          </Paso>
          <Paso n={esPromo ? 5 : 4} titulo="Canales y envío">
            <div className="ajustes">
              <Interruptor etiqueta="Notificación en la app" descripcion={`Aparece en la campana${conteo ? ` · ${conteo.app} ${conteo.app === 1 ? 'persona' : 'personas'}` : ''}`} activo={f.canales.app} onCambiar={setCanal('app')} />
              <Interruptor etiqueta="Enviar por correo" descripcion={`Plantilla con tu imagen${esPromo ? ' y cupón' : ''}${conteo ? ` · ${conteo.correo} ${conteo.correo === 1 ? 'persona' : 'personas'}` : ''}`} activo={f.canales.correo} onCambiar={setCanal('correo')} />
              <Interruptor etiqueta="Banner en el Inicio" descripcion="Se muestra arriba en la página principal mientras esté vigente" activo={f.canales.banner} onCambiar={setCanal('banner')} />
            </div>
            {errores.canales && <p className="campo__error">{errores.canales}</p>}
            {!yaEnviado && (
              <>
                <div className="col" style={{ gap: 8 }}><span className="t-peq-f">Cuándo enviar</span><div className="chips"><Chip activo={f.cuando === 'ahora'} onClick={() => setF({ ...f, cuando: 'ahora' })}>Enviar ahora</Chip><Chip activo={f.cuando === 'programar'} onClick={() => setF({ ...f, cuando: 'programar' })}>Programar fecha y hora</Chip></div></div>
                {f.cuando === 'programar' && <Campo etiqueta="Fecha y hora de envío" error={errores.programadoPara} ayuda="Se publica la próxima vez que un administrador abra el panel después de esa hora."><input type="datetime-local" value={f.programadoPara} onChange={set('programadoPara')} /></Campo>}
              </>
            )}
            {cfg && !correoConectado(cfg) && f.canales.correo && <Alerta tono="info">El correo está en modo de prueba: los mensajes quedan en <Link to="/admin/correos">Correos</Link> pero no se envían. Conecta EmailJS para enviarlos de verdad.</Alerta>}
          </Paso>
          {error && <MensajeError texto={error} />}
          <div className="acciones-form">
            <button type="button" className="btn btn--secundario" disabled={ocupado} onClick={() => guardar('borrador')}>Guardar borrador</button>
            <button type="button" className="btn btn--suave" disabled={ocupado} onClick={prueba}><Icono nombre="correo" tamano={18} />Enviarme una prueba</button>
            <button type="button" className="btn btn--primario" disabled={ocupado} onClick={() => guardar('publicar')}>{ocupado ? <><span className="spinner spinner--claro" />Guardando…</> : textoPublicar}</button>
          </div>
        </div>
        <aside className="col pegajoso" style={{ gap: 16 }}>
          <div className="tarjeta col" style={{ gap: 10 }}>
            <div className="fila entre"><h2 className="t-h3">Vista previa del correo</h2><span className="etiqueta etiqueta--info">Correo</span></div>
            <p className="t-etq suave">Asunto: {f.titulo || 'Título del anuncio'}</p>
            <iframe className="vista-correo" title="Vista previa del correo" srcDoc={vista} sandbox="" />
          </div>
          <div className="tarjeta col" style={{ gap: 10 }}>
            <h2 className="t-h3">Así se verá en la app</h2>
            <div className="notificacion es-nueva">
              <span className={`icono-caja ${esPromo ? 'icono-caja--morado' : ''}`}><Icono nombre={esPromo ? 'cupon' : 'megafono'} tamano={20} /></span>
              <div className="col" style={{ gap: 2 }}><strong className="t-peq-f">{f.titulo || 'Título del anuncio'}</strong><span className="t-etq suave">{f.mensaje.slice(0, 90) || 'Mensaje'}{esPromo && f.cupon ? ` Cupón: ${f.cupon}.` : ''}</span><small className="t-etq suave">ahora</small></div>
            </div>
          </div>
        </aside>
      </div>
      <ModalEnvio estado={enviando} />
    </div>
  );
}
