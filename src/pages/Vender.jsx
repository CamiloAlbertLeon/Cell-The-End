// 17 · Solicitud para vender
// Flujo: si la cuenta ya es vendedor/admin → apartado de ventas directo.
//        Si ya envió una solicitud → muestra su estado. Si no → formulario.
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useCargar } from '../hooks/useCargar.js';
import { revisarDocumento, crearSolicitud, listarSucursales, solicitudDeUsuario } from '../services/otrosServicios.js';
import { enmascarar, fecha } from '../utils/formato.js';
import { mascaras, reglas, validar } from '../utils/validacion.js';
import Icono from '../components/Icono.jsx';
import { Campo, Cargando, Chip, Etiqueta } from '../components/Comunes.jsx';

const EXPERIENCIA = ['Ninguna', 'Menos de 1 año', '1 a 3 años', 'Más de 3 años'];

export default function Vender() {
  const { usuario, esVendedor, recargar } = useAuth();
  const { mostrar } = useToast();
  const { datos: solicitud, cargando, setDatos } = useCargar(() => solicitudDeUsuario(usuario.id), [usuario.id]);
  const { datos: sucursales } = useCargar(listarSucursales);
  const [f, setF] = useState({ nombre: usuario.nombre, cedula: '', telefono: usuario.telefono || '', correo: usuario.correo, sucursalId: String(usuario.sucursalId || 1), experiencia: 'Menos de 1 año', motivo: '', archivo: null, acepta: false });
  const [e, setE] = useState({});
  const [enviando, setEnviando] = useState(false);
  const [reenviar, setReenviar] = useState(false);

  // Si un admin aprobó la solicitud, refrescar el rol de la sesión
  useEffect(() => { if (solicitud?.estado === 'aprobada') recargar(); }, [solicitud?.estado]); // eslint-disable-line react-hooks/exhaustive-deps

  if (esVendedor) return <Navigate to="/ventas" replace />;
  if (cargando) return <div className="contenedor pagina"><Cargando /></div>;

  async function enviar(ev) {
    ev.preventDefault();
    const er = validar(f, { nombre: [reglas.nombre], cedula: [reglas.cedula], telefono: [reglas.telefono], correo: [reglas.correo], motivo: [(v) => (String(v).trim().length >= 10 ? '' : 'Cuéntanos un poco más (mín. 10 caracteres).')], acepta: [(v) => (v ? '' : 'Debes confirmar tus datos.')] });
    setE(er); if (Object.keys(er).length) return;
    setEnviando(true);
    try {
      const s = await crearSolicitud({ usuarioId: usuario.id, nombre: f.nombre, telefono: f.telefono, correo: f.correo, cedula: enmascarar(f.cedula, 3), sucursalId: Number(f.sucursalId), experiencia: f.experiencia, motivo: f.motivo.trim() }, f.archivo);
      setDatos(s); setReenviar(false); mostrar('Solicitud enviada. Te avisaremos en Notificaciones.');
      window.scrollTo(0, 0);
    } catch (err) { mostrar(err.message, 'error'); } finally { setEnviando(false); }
  }

  const beneficios = (
    <div className="beneficios-vender">
      {[['tarjeta', 'Comisión por venta', '3% de cada equipo vendido'], ['grafico', 'Financiamiento', 'Ofrece cuotas a tus clientes'], ['escuela', 'Capacitación', 'Aprende sobre cada modelo']].map(([ic, t, s]) => (
        <div key={t} className="tarjeta fila" style={{ flexWrap: 'nowrap', padding: 16 }}><span className="icono-caja icono-caja--morado"><Icono nombre={ic} tamano={20} /></span><div className="col" style={{ gap: 0 }}><strong className="t-peq-f">{t}</strong><span className="t-etq suave">{s}</span></div></div>
      ))}
    </div>
  );

  if (solicitud && !reenviar) {
    const est = { pendiente: ['aviso', 'En revisión', 'reloj', 'Un administrador está revisando tu solicitud. Normalmente tarda de 24 a 48 horas.'], rechazada: ['error', 'No aprobada', 'alerta', 'Por ahora no pudimos aprobar tu solicitud. Puedes enviar una nueva más adelante.'], aprobada: ['exito', 'Aprobada', 'check', 'Tu solicitud fue aprobada. Cierra sesión y vuelve a entrar si no ves el apartado de ventas.'] }[solicitud.estado];
    return (
      <div className="contenedor angosto pagina">
        <nav className="migas"><Link to="/inicio">Inicio</Link><span>/</span><span>Vender con Cel The End</span></nav>
        <section className="tarjeta tarjeta--grande confirmacion">
          <span className={`confirmacion__icono confirmacion__icono--${est[0]}`}><Icono nombre={est[2]} tamano={34} grosor={2.5} /></span>
          <h1 className="t-h1">Solicitud para vender</h1>
          <Etiqueta tono={est[0]}>{est[1]}</Etiqueta>
          <p className="t-cuerpo suave" style={{ whiteSpace: 'pre-line' }}>{solicitud.estado !== 'pendiente' && solicitud.mensajeRespuesta ? solicitud.mensajeRespuesta : est[3]}</p>
          <p className="t-peq suave">Enviada el {fecha(solicitud.fecha)} · Sucursal: {sucursales?.find((s) => s.id === solicitud.sucursalId)?.nombre}</p>
          <div className="fila" style={{ justifyContent: 'center' }}>
            <Link to="/inicio" className="btn btn--secundario">Volver al inicio</Link>
            {solicitud.estado === 'rechazada' && <button className="btn btn--acento" onClick={() => setReenviar(true)}>Enviar nueva solicitud</button>}
            {solicitud.estado === 'aprobada' && <Link to="/ventas" className="btn btn--acento">Ir al apartado de ventas</Link>}
          </div>
        </section>
        {beneficios}
      </div>
    );
  }

  return (
    <div className="contenedor angosto pagina">
      <nav className="migas"><Link to="/inicio">Inicio</Link><span>/</span><span>Vender con Cel The End</span></nav>
      <div className="cabecera-ilustrada"><img src="img/app/vender.webp" alt="" /><div className="cabecera"><h1 className="t-h1">Quiero vender con Cel The End</h1><p className="t-peq suave">Completa el formulario y un administrador revisará tu solicitud. Si tu cuenta ya es de vendedor, este paso se salta y entras directo a tu apartado de ventas.</p></div></div>
      {beneficios}
      <form className="tarjeta tarjeta--grande" onSubmit={enviar} noValidate>
        <h2 className="t-h3">Datos personales</h2>
        <div className="campos">
          <Campo etiqueta="Nombre completo" error={e.nombre}><input value={f.nombre} onChange={(x) => setF({ ...f, nombre: x.target.value })} /></Campo>
          <Campo etiqueta="Cédula" error={e.cedula} ayuda="Solo guardamos los últimos dígitos."><input inputMode="numeric" value={f.cedula} onChange={(x) => setF({ ...f, cedula: mascaras.cedula(x.target.value) })} placeholder="000-0000000-0" /></Campo>
          <Campo etiqueta="Teléfono" error={e.telefono}><input inputMode="tel" value={f.telefono} onChange={(x) => setF({ ...f, telefono: mascaras.telefono(x.target.value) })} /></Campo>
          <Campo etiqueta="Correo electrónico" error={e.correo}><input type="email" value={f.correo} onChange={(x) => setF({ ...f, correo: x.target.value })} /></Campo>
        </div>
        <hr className="divisor" />
        <h2 className="t-h3">Tu experiencia</h2>
        <Campo etiqueta="Sucursal donde trabajarás"><select value={f.sucursalId} onChange={(x) => setF({ ...f, sucursalId: x.target.value })}>{(sucursales || []).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>
        <div className="col" style={{ gap: 8 }}><span className="t-peq-f">Experiencia en ventas</span><div className="chips">{EXPERIENCIA.map((x) => <Chip key={x} activo={f.experiencia === x} onClick={() => setF({ ...f, experiencia: x })}>{x}</Chip>)}</div></div>
        <Campo etiqueta="¿Por qué quieres vender con nosotros?" error={e.motivo}><textarea value={f.motivo} onChange={(x) => setF({ ...f, motivo: x.target.value })} placeholder="Cuéntanos en pocas líneas…" /></Campo>
        <label className="subir">
          <Icono nombre={f.archivo ? 'check' : 'subir'} tamano={20} className="acento" />
          <span className="subir__texto"><strong className="t-peq-f">Sube tu hoja de vida (opcional)</strong><small className="t-etq suave">{f.archivo ? `${f.archivo.name} · ${Math.max(1, Math.round(f.archivo.size / 1024))} KB` : 'PDF o imagen, máximo 5 MB'}</small></span>
          <span className="btn btn--suave btn--chico">{f.archivo ? 'Cambiar archivo' : 'Elegir archivo'}</span>
          <input type="file" className="sr-only" accept=".pdf,image/*" onChange={(x) => { const a = x.target.files?.[0] || null; const problema = revisarDocumento(a); setE((er) => ({ ...er, archivo: problema })); setF({ ...f, archivo: problema ? null : a }); x.target.value = ''; }} />
        </label>
        {e.archivo && <span className="campo__error">{e.archivo}</span>}
        <label className="casilla"><input type="checkbox" checked={f.acepta} onChange={(x) => setF({ ...f, acepta: x.target.checked })} />Confirmo que mis datos son correctos y acepto las condiciones para vendedores</label>
        {e.acepta && <span className="campo__error">{e.acepta}</span>}
        <div className="fila"><button className="btn btn--acento" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button><span className="t-etq suave" style={{ flex: 1, minWidth: 200 }}>Un administrador revisará tu solicitud en 24 a 48 horas y te avisaremos en Notificaciones.</span></div>
      </form>
    </div>
  );
}
