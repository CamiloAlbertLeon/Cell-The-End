// 12 · Configuración de la cuenta (Perfil, Dirección, Notificaciones, Seguridad)
// Preferencias (19) también vive aquí y se puede usar sin sesión.
import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useCargar } from '../../hooks/useCargar.js';
import { listarSucursales } from '../../services/otrosServicios.js';
import { cambiarClave } from '../../services/usuariosService.js';
import { ROLES } from '../../services/config.js';
import { fecha, iniciales } from '../../utils/formato.js';
import { mascaras, reglas, validar } from '../../utils/validacion.js';
import Icono from '../../components/Icono.jsx';
import { Avatar, Campo, CampoClave, Cargando, Etiqueta, Interruptor, MensajeError } from '../../components/Comunes.jsx';

const SECCIONES = [['/cuenta', 'usuario', 'Perfil', true], ['/cuenta/direccion', 'pin', 'Dirección'], ['/cuenta/notificaciones', 'campana', 'Notificaciones'], ['/cuenta/seguridad', 'candado', 'Seguridad'], ['/cuenta/preferencias', 'ajustes', 'Preferencias']];

export default function LayoutCuenta() {
  const { listo, usuario, cerrarSesion, salio } = useAuth();
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const esPref = pathname.startsWith('/cuenta/preferencias');
  if (!listo) return <div className="contenedor pagina"><Cargando /></div>;
  if (!usuario && !esPref) return <Navigate to={salio ? '/login' : `/login?volver=${encodeURIComponent(pathname)}`} replace />;
  const visibles = usuario ? SECCIONES : SECCIONES.filter((s) => s[0] === '/cuenta/preferencias');
  return (
    <div className="contenedor pagina">
      <div className="cabecera"><h1 className="t-h1">{esPref ? 'Preferencias y apariencia' : 'Mi cuenta'}</h1><p className="t-peq suave">{esPref ? 'Personaliza cómo se ve y se comporta la tienda para ti.' : 'Administra tus datos, dirección, notificaciones y seguridad.'}</p></div>
      <div className="lateral-izq">
        <nav className="menu-lateral" aria-label="Mi cuenta">
          {visibles.map(([a, ic, t, exacto]) => <NavLink key={a} to={a} end={exacto} className="menu-lateral__enlace"><Icono nombre={ic} tamano={18} />{t}</NavLink>)}
          {usuario && <><hr className="divisor solo-escritorio" /><button className="menu-lateral__enlace peligro solo-escritorio" onClick={() => { navegar('/login', { replace: true }); cerrarSesion(); }}><Icono nombre="salir" tamano={18} />Cerrar sesión</button></>}
        </nav>
        <div className="col" style={{ gap: 20, minWidth: 0 }}>
          <Outlet />
          {usuario && <button className="btn btn--suave peligro solo-movil" style={{ background: 'var(--error-50)' }} onClick={() => { navegar('/login', { replace: true }); cerrarSesion(); }}><Icono nombre="salir" tamano={18} />Cerrar sesión</button>}
        </div>
      </div>
    </div>
  );
}

function useGuardar() {
  const { actualizar } = useAuth();
  const { mostrar } = useToast();
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const guardar = async (cambios, msg = 'Cambios guardados') => {
    setGuardando(true); setError('');
    try { await actualizar(cambios); mostrar(msg); return true; } catch (e) { setError(e.message); return false; } finally { setGuardando(false); }
  };
  return { guardar, guardando, error };
}

export function Perfil() {
  const { usuario } = useAuth();
  const { guardar, guardando, error } = useGuardar();
  const [f, setF] = useState({ nombre: usuario.nombre, telefono: usuario.telefono || '', correo: usuario.correo });
  const [e, setE] = useState({});
  return (
    <form className="tarjeta" onSubmit={async (ev) => { ev.preventDefault(); const er = validar(f, { nombre: [reglas.nombre], telefono: [reglas.telefono], correo: [reglas.correo] }); setE(er); if (!Object.keys(er).length) await guardar(f); }} noValidate>
      <h2 className="t-h3">Datos personales</h2>
      <div className="fila">
        <Avatar texto={iniciales(usuario.nombre)} tamano={64} />
        <div className="col" style={{ gap: 2, flex: 1 }}><strong className="t-h3">{usuario.nombre}</strong><span className="t-peq suave">Cliente desde {fecha(usuario.fechaRegistro, false)}</span></div>
        <Etiqueta tono="morado">{ROLES[usuario.rol]}</Etiqueta>
      </div>
      {error && <MensajeError texto={error} />}
      <div className="campos">
        <Campo etiqueta="Nombre completo" error={e.nombre}><input value={f.nombre} onChange={(x) => setF({ ...f, nombre: x.target.value })} /></Campo>
        <Campo etiqueta="Teléfono" error={e.telefono}><input inputMode="tel" value={f.telefono} onChange={(x) => setF({ ...f, telefono: mascaras.telefono(x.target.value) })} /></Campo>
        <Campo etiqueta="Correo electrónico" error={e.correo} className="ancho-total"><input type="email" value={f.correo} onChange={(x) => setF({ ...f, correo: x.target.value })} /></Campo>
      </div>
      <div><button className="btn btn--primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button></div>
    </form>
  );
}

export function Direccion() {
  const { usuario } = useAuth();
  const { guardar, guardando } = useGuardar();
  const { datos: sucursales } = useCargar(listarSucursales);
  const d = usuario.direccion || {};
  const [f, setF] = useState({ direccion: d.direccion || '', ciudad: d.ciudad || '', referencia: d.referencia || '', sucursalId: String(usuario.sucursalId || 1) });
  return (
    <form className="tarjeta" onSubmit={async (ev) => { ev.preventDefault(); await guardar({ direccion: { direccion: f.direccion, ciudad: f.ciudad, referencia: f.referencia }, sucursalId: Number(f.sucursalId) }, 'Dirección guardada'); }}>
      <div className="cabecera"><h2 className="t-h3">Dirección de entrega</h2><p className="t-peq suave">Se usa para llenar el checkout automáticamente.</p></div>
      <div className="campos">
        <Campo etiqueta="Dirección" className="ancho-total"><input value={f.direccion} onChange={(x) => setF({ ...f, direccion: x.target.value })} placeholder="Calle, número y sector" /></Campo>
        <Campo etiqueta="Ciudad"><input value={f.ciudad} onChange={(x) => setF({ ...f, ciudad: x.target.value })} /></Campo>
        <Campo etiqueta="Referencia"><input value={f.referencia} onChange={(x) => setF({ ...f, referencia: x.target.value })} placeholder="Ej.: frente al parque" /></Campo>
        <Campo etiqueta="Sucursal preferida" className="ancho-total"><select value={f.sucursalId} onChange={(x) => setF({ ...f, sucursalId: x.target.value })}>{(sucursales || []).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>
      </div>
      <div><button className="btn btn--primario" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar dirección'}</button></div>
    </form>
  );
}

export function Avisos() {
  const { usuario } = useAuth();
  const { guardar } = useGuardar();
  const a = usuario.avisos || { pedidos: true, pagos: true, ofertas: false };
  const c = usuario.correos || { pedidos: true, pagos: true, ofertas: false };
  const cambiar = (k) => (v) => guardar({ avisos: { ...a, [k]: v } }, 'Preferencia de avisos guardada');
  const cambiarCorreo = (k) => (v) => guardar({ correos: { ...c, [k]: v } }, v ? 'Recibirás estos avisos por correo' : 'Ya no recibirás estos avisos por correo');
  return (
    <div className="col" style={{ gap: 16 }}>
    <section className="tarjeta">
      <div className="cabecera"><h2 className="t-h3">Notificaciones</h2><p className="t-peq suave">Elige qué avisos quieres recibir en la app.</p></div>
      <div className="ajustes">
        <Interruptor etiqueta="Estado de mis pedidos" descripcion="Cuando tu pedido se prepare, se envíe o esté listo." activo={a.pedidos} onCambiar={cambiar('pedidos')} />
        <Interruptor etiqueta="Pagos y financiamiento" descripcion="Pagos recibidos y respuesta de tu solicitud de financiamiento." activo={a.pagos} onCambiar={cambiar('pagos')} />
        <Interruptor etiqueta="Ofertas y nuevos modelos" descripcion="Promociones y lanzamientos de la tienda." activo={a.ofertas} onCambiar={cambiar('ofertas')} />
      </div>
    </section>
    <section className="tarjeta">
      <div className="cabecera"><h2 className="t-h3">Avisos por correo</h2><p className="t-peq suave">Llegan a {usuario.correo}. La confirmación de cada compra siempre se envía a tu correo.</p></div>
      <div className="ajustes">
        <Interruptor etiqueta="Estado de mis pedidos" descripcion="Cuando tu pedido se envíe, esté listo para retirar o se entregue." activo={c.pedidos !== false} onCambiar={cambiarCorreo('pedidos')} />
        <Interruptor etiqueta="Pagos y financiamiento" descripcion="Respuesta de tu solicitud de financiamiento." activo={c.pagos !== false} onCambiar={cambiarCorreo('pagos')} />
        <Interruptor etiqueta="Promociones y anuncios" descripcion="Cupones, ofertas y lanzamientos. Puedes darte de baja cuando quieras." activo={!!c.ofertas} onCambiar={cambiarCorreo('ofertas')} />
      </div>
    </section>
    </div>
  );
}

export function Seguridad() {
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  const [f, setF] = useState({ actual: '', nueva: '', repetir: '' });
  const [e, setE] = useState({});
  const [error, setError] = useState('');
  async function enviar(ev) {
    ev.preventDefault(); setError('');
    const er = validar(f, { actual: [reglas.requerido], nueva: [reglas.clave], repetir: [(v, d) => (v === d.nueva ? '' : 'No coincide con la nueva contraseña.')] }); setE(er);
    if (Object.keys(er).length) return;
    try { await cambiarClave(usuario.id, f.actual, f.nueva); setF({ actual: '', nueva: '', repetir: '' }); mostrar('Contraseña actualizada'); } catch (err) { setError(err.message); }
  }
  return (
    <form className="tarjeta" onSubmit={enviar} noValidate>
      <h2 className="t-h3">Seguridad</h2>
      {error && <MensajeError texto={error} />}
      <div className="campos">
        <CampoClave etiqueta="Contraseña actual" error={e.actual} value={f.actual} onChange={(x) => setF({ ...f, actual: x.target.value })} autoComplete="current-password" />
        <div className="solo-escritorio" />
        <CampoClave etiqueta="Nueva contraseña" error={e.nueva} value={f.nueva} onChange={(x) => setF({ ...f, nueva: x.target.value })} autoComplete="new-password" />
        <CampoClave etiqueta="Repetir nueva contraseña" error={e.repetir} value={f.repetir} onChange={(x) => setF({ ...f, repetir: x.target.value })} autoComplete="new-password" />
      </div>
      <div><button className="btn btn--secundario">Cambiar contraseña</button></div>
      <p className="t-etq suave">Usa al menos 6 caracteres y no la repitas en otros sitios.</p>
    </form>
  );
}
