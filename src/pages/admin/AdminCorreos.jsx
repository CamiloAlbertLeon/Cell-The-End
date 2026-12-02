// 22 · Admin — Correos: conexión con EmailJS, correos automáticos y bandeja de salida
import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCargar } from '../../hooks/useCargar.js';
import { AUTOMATICOS, correoConectado, enviarPrueba, guardarConfigCorreo, listarCorreos, obtenerConfigCorreo, reintentarCorreo } from '../../services/correoService.js';
import { fecha } from '../../utils/formato.js';
import Icono from '../../components/Icono.jsx';
import { Alerta, Campo, Cargando, Chip, EstadoVacio, Etiqueta, Interruptor, Modal } from '../../components/Comunes.jsx';

const ESTADOS = { enviado: ['Enviado', 'exito'], simulado: ['Modo de prueba', 'neutro'], error: ['Error', 'error'], pendiente: ['Sin terminar', 'aviso'] };
const TIPOS = { compra: 'Compra', estado: 'Estado del pedido', financiamiento: 'Financiamiento', bienvenida: 'Bienvenida', promocion: 'Promoción', anuncio: 'Anuncio', prueba: 'Prueba', general: 'General' };

export default function AdminCorreos() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const { datos, cargando, recargar } = useCargar(async () => {
    const [cfg, correos] = await Promise.all([obtenerConfigCorreo(), listarCorreos()]);
    return { cfg, correos };
  });
  const [form, setForm] = useState({ serviceId: '', templateId: '', publicKey: '', remitente: '' });
  const [filtro, setFiltro] = useState('todos');
  const [ver, setVer] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  useEffect(() => { if (datos?.cfg && datos.cfg.origen !== 'entorno') setForm({ serviceId: datos.cfg.serviceId, templateId: datos.cfg.templateId, publicKey: datos.cfg.publicKey, remitente: datos.cfg.remitente }); }, [datos?.cfg]);

  if (cargando && !datos) return <Cargando />;
  const { cfg, correos } = datos;
  const conectado = correoConectado(cfg);
  const lista = correos.filter((c) => filtro === 'todos' || c.estado === filtro);
  const cuenta = (e) => correos.filter((c) => c.estado === e).length;

  async function guardarClaves(e) {
    e.preventDefault(); setOcupado(true);
    try { await guardarConfigCorreo({ serviceId: form.serviceId.trim(), templateId: form.templateId.trim(), publicKey: form.publicKey.trim(), remitente: form.remitente.trim() || 'Cel The End' }, usuario); mostrar('Configuración de correo guardada'); recargar(); }
    catch (err) { mostrar(err.message, 'error'); } finally { setOcupado(false); }
  }
  async function probar() {
    setOcupado(true);
    const r = await enviarPrueba(usuario);
    setOcupado(false); recargar();
    mostrar(r?.estado === 'enviado' ? `Correo de prueba enviado a ${usuario.correo}` : r?.estado === 'error' ? `Error: ${r.error}` : 'Guardado en la bandeja (modo de prueba)', r?.estado === 'error' ? 'error' : 'exito');
  }
  async function cambiarAuto(k, v) { await guardarConfigCorreo({ automaticos: { ...cfg.automaticos, [k]: v } }, usuario); recargar(); }
  async function reintentar(c) {
    try { await reintentarCorreo(c.id); mostrar('Correo enviado', 'exito'); } catch (e) { mostrar(e.message, 'error'); }
    recargar();
  }

  return (
    <div className="col panel-pagina">
      <div className="cabecera"><h1 className="t-h1">Correos</h1><p className="t-peq suave">Correos automáticos de compras y pedidos, conexión con el servicio de envío y bandeja de salida.</p></div>
      <div className={`tarjeta estado-correo ${conectado ? 'estado-correo--ok' : ''}`}>
        <span className={`icono-caja ${conectado ? 'icono-caja--exito' : 'icono-caja--aviso'}`}><Icono nombre={conectado ? 'check' : 'alerta'} tamano={22} /></span>
        <div className="col" style={{ gap: 2, flex: 1 }}>
          <strong className="t-fuerte">{conectado ? 'Conectado con EmailJS: los correos se envían de verdad' : 'Modo de prueba: los correos se guardan aquí, pero no se envían'}</strong>
          <span className="t-etq suave">{cfg.origen === 'entorno' ? 'Claves tomadas de las variables de entorno (VITE_EMAILJS_…). Funciona en GitHub Pages para todos los visitantes.' : cfg.origen === 'panel' ? 'Claves guardadas en este panel (solo para este navegador o este db.json).' : 'Conecta una cuenta gratuita de EmailJS para enviar correos reales (200 al mes gratis).'}</span>
        </div>
        <div className="estado-correo__datos">
          <span><strong>{cuenta('enviado')}</strong><small>enviados</small></span><span><strong>{cuenta('simulado')}</strong><small>de prueba</small></span><span><strong className={cuenta('error') ? 'c-error' : ''}>{cuenta('error')}</strong><small>con error</small></span>
        </div>
      </div>

      <div className="dos-col dos-col--380">
        <div className="col" style={{ gap: 16 }}>
          <section className="tarjeta">
            <div className="cabecera"><h2 className="t-h3">Correos automáticos</h2><p className="t-peq suave">Se envían solos al cliente. Los de estado y financiamiento respetan lo que cada cliente eligió en Mi cuenta › Notificaciones.</p></div>
            <div className="ajustes">
              {Object.entries(AUTOMATICOS).map(([k, a]) => <Interruptor key={k} etiqueta={a.nombre} descripcion={a.descripcion} activo={cfg.automaticos[k]} onCambiar={(v) => cambiarAuto(k, v)} />)}
            </div>
          </section>

          <section className="tarjeta col" style={{ gap: 14 }}>
            <div className="cabecera-fila"><div className="cabecera"><h2 className="t-h3">Bandeja de salida</h2><p className="t-peq suave">Últimos {correos.length} correos. Toca "Ver" para revisar el contenido.</p></div></div>
            <div className="chips">{[['todos', 'Todos'], ['enviado', 'Enviados'], ['simulado', 'Modo de prueba'], ['error', 'Con error']].map(([k, l]) => <Chip key={k} activo={filtro === k} onClick={() => setFiltro(k)}>{l}</Chip>)}</div>
            {!lista.length && <EstadoVacio icono="correo" titulo="No hay correos aquí" texto="Cuando alguien compre o publiques un anuncio, los correos aparecerán en esta lista." />}
            {lista.length > 0 && (
              <ul className="bandeja">
                {lista.slice(0, 60).map((c) => (
                  <li key={c.id} className="bandeja__fila">
                    <span className="icono-caja icono-caja--blanca"><Icono nombre={c.tipo === 'promocion' ? 'cupon' : c.tipo === 'anuncio' ? 'megafono' : 'correo'} tamano={18} /></span>
                    <span className="bandeja__texto"><strong className="t-peq-f">{c.asunto}</strong><small className="t-etq suave">{c.para} · {TIPOS[c.tipo] || c.tipo} · {fecha(c.fecha)}</small>{c.error && <small className="t-etq c-error">{c.error}</small>}</span>
                    <Etiqueta tono={ESTADOS[c.estado]?.[1] || 'info'}>{ESTADOS[c.estado]?.[0] || c.estado}</Etiqueta>
                    <span className="fila" style={{ gap: 6, flexWrap: 'nowrap' }}>
                      <button className="btn btn--suave btn--chico" onClick={() => setVer(c)}>Ver</button>
                      {conectado && c.estado !== 'enviado' && <button className="btn-icono btn-icono--borde" title="Enviar ahora" aria-label={`Enviar ahora: ${c.asunto}`} onClick={() => reintentar(c)}><Icono nombre="reintentar" tamano={16} /></button>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="col" style={{ gap: 16 }}>
          <form className="tarjeta col" style={{ gap: 14 }} onSubmit={guardarClaves}>
            <div className="cabecera"><h2 className="t-h3">Conexión con EmailJS</h2><p className="t-peq suave">Servicio gratuito que envía correos desde la página, sin servidor.</p></div>
            {cfg.origen === 'entorno' ? <Alerta tono="exito" icono="check">Las claves vienen de las variables de entorno del proyecto. Para cambiarlas, edita el archivo .env o las variables del repositorio en GitHub.</Alerta> : (
              <>
                <Campo etiqueta="Service ID"><input value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })} placeholder="service_xxxxxxx" autoComplete="off" /></Campo>
                <Campo etiqueta="Template ID"><input value={form.templateId} onChange={(e) => setForm({ ...form, templateId: e.target.value })} placeholder="template_xxxxxxx" autoComplete="off" /></Campo>
                <Campo etiqueta="Public Key"><input value={form.publicKey} onChange={(e) => setForm({ ...form, publicKey: e.target.value })} placeholder="Tu clave pública" autoComplete="off" /></Campo>
                <Campo etiqueta="Nombre del remitente"><input value={form.remitente} onChange={(e) => setForm({ ...form, remitente: e.target.value })} placeholder="Cel The End" /></Campo>
                <button className="btn btn--primario btn--bloque" disabled={ocupado}>Guardar conexión</button>
              </>
            )}
            <button type="button" className="btn btn--secundario btn--bloque" disabled={ocupado} onClick={probar}><Icono nombre="enviar" tamano={17} />Enviarme un correo de prueba</button>
          </form>
          <details className="tarjeta guia">
            <summary className="t-fuerte">Cómo conectar EmailJS (5 minutos)</summary>
            <ol className="t-peq">
              <li>Crea una cuenta gratis en <b>emailjs.com</b>.</li>
              <li>En <b>Email Services</b>, agrega tu correo (por ejemplo Gmail) y copia el <b>Service ID</b>.</li>
              <li>En <b>Email Templates</b>, crea una plantilla con:<br />Asunto: <code>{'{{asunto}}'}</code><br />Para (To Email): <code>{'{{para}}'}</code><br />Nombre del remitente: <code>{'{{remitente}}'}</code><br />Responder a: <code>{'{{responder_a}}'}</code><br />Contenido (en modo código): <code>{'{{{html}}}'}</code> (con tres llaves)<br />Guarda y copia el <b>Template ID</b>.</li>
              <li>En <b>Account › General</b>, copia la <b>Public Key</b>.</li>
              <li>Para GitHub Pages, ponlas como variables del repositorio (ver README). Para probar aquí, pégalas en este formulario.</li>
              <li>En <b>Account › Security</b>, limita los dominios a tu página de GitHub Pages.</li>
            </ol>
          </details>
        </aside>
      </div>

      <Modal abierto={!!ver} titulo="Correo" onCerrar={() => setVer(null)} ancho={680}>
        {ver && (
          <div className="col" style={{ gap: 10 }}>
            <h2 className="t-h3">{ver.asunto}</h2>
            <p className="t-etq suave">Para: {ver.nombre ? `${ver.nombre} · ` : ''}{ver.para} · {fecha(ver.fecha)}</p>
            <iframe className="vista-correo vista-correo--grande" title={`Correo: ${ver.asunto}`} srcDoc={ver.html} sandbox="" />
          </div>
        )}
      </Modal>
    </div>
  );
}
