// 02 · Iniciar sesión y Crear cuenta
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { reglas, validar, mascaras } from '../utils/validacion.js';
import { ENVIO_GRATIS_DESDE, CORREO_SOPORTE, WHATSAPP_TIENDA } from '../services/config.js';
import { moneda } from '../utils/formato.js';
import Icono from '../components/Icono.jsx';
import { Campo, CampoClave, ImagenProducto, Logo, MensajeError } from '../components/Comunes.jsx';

function Marco({ titulo, texto, children }) {
  return (
    <div className="acceso">
      <aside className="acceso__marca">
        <Link to="/inicio" aria-label="Ir al inicio"><Logo /></Link>
        <div className="col" style={{ gap: 16 }}>
          <h1 className="t-display">{titulo}</h1>
          <p className="t-cuerpo suave">{texto}</p>
        </div>
        <div className="acceso__visual" aria-hidden="true">
          <img className="acceso__ilustracion" src="img/app/bienvenida.webp" alt="" />
        </div>
        <span className="t-etq acento">Envío gratis desde {moneda(ENVIO_GRATIS_DESDE)} · 4 sucursales · Garantía de 12 meses</span>
      </aside>
      <main className="acceso__formulario">
        <div className="acceso__movil-top solo-movil"><Link to="/inicio"><Logo /></Link><Link to="/inicio" className="t-peq-f">Saltar</Link></div>
        <div className="acceso__caja">{children}</div>
      </main>
    </div>
  );
}

function destinoPorRol(u, volver) {
  if (volver) return volver;
  if (u.rol === 'admin') return '/admin';
  return '/inicio';
}

export function Login() {
  const { iniciarSesion } = useAuth();
  const { mostrar } = useToast();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const volver = params.get('volver');
  const [f, setF] = useState({ correo: '', clave: '', recordar: true });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    const er = validar(f, { correo: [reglas.requerido], clave: [reglas.requerido] });
    setErrores(er); if (Object.keys(er).length) return;
    setEnviando(true); setError('');
    try {
      const u = await iniciarSesion(f.correo, f.clave);
      mostrar(`¡Hola, ${u.nombre.split(' ')[0]}!`);
      navegar(destinoPorRol(u, volver), { replace: true });
    } catch (err) { setError(err.message); } finally { setEnviando(false); }
  }

  return (
    <Marco titulo="Tu próximo celular te está esperando." texto="Revisa tus pedidos, guarda tus datos de entrega y paga en segundos.">
      <form className="col" style={{ gap: 16 }} onSubmit={enviar} noValidate>
        <div className="cabecera"><h1 className="t-h1">Iniciar sesión</h1><p className="t-peq suave">Entra para ver tus pedidos y comprar más rápido.</p></div>
        {volver && <div className="alerta alerta--info"><Icono nombre="info" /><p>{/^\/(carrito|checkout|producto|financiamiento)/.test(volver) ? 'Necesitas una cuenta para comprar. Inicia sesión o crea una gratis.' : 'Inicia sesión para continuar.'}</p></div>}
        {error && <MensajeError texto={error} />}
        <Campo etiqueta="Correo o usuario" error={errores.correo}><input type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} value={f.correo} onChange={(e) => setF({ ...f, correo: e.target.value })} placeholder="tu@correo.com o tu usuario" /></Campo>
        <CampoClave etiqueta="Contraseña" error={errores.clave} autoComplete="current-password" value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} placeholder="••••••••" />
        <div className="fila entre">
          <label className="casilla"><input type="checkbox" checked={f.recordar} onChange={(e) => setF({ ...f, recordar: e.target.checked })} />Recordarme</label>
          <button type="button" className="btn btn--texto acento t-peq-f" onClick={() => mostrar(`Escríbenos a ${CORREO_SOPORTE} o por WhatsApp al ${WHATSAPP_TIENDA} y te ayudamos a recuperar tu cuenta.`, 'info')}>¿Olvidaste tu contraseña?</button>
        </div>
        <button className="btn btn--primario btn--bloque" disabled={enviando}>{enviando ? <><span className="spinner spinner--claro" />Entrando…</> : 'Iniciar sesión'}</button>
        <div className="separador-o"><span>o</span></div>
        <Link to="/inicio" className="btn btn--secundario btn--bloque">Ver la tienda sin cuenta</Link>
        <p className="t-peq suave centro">¿No tienes cuenta? <Link to={`/registro${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`}>Crea una</Link></p>
      </form>
    </Marco>
  );
}

export function Registro() {
  const { registrarse } = useAuth();
  const { mostrar } = useToast();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const volver = params.get('volver');
  const [f, setF] = useState({ nombre: '', telefono: '', correo: '', clave: '', clave2: '', acepta: false });
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: k === 'telefono' ? mascaras.telefono(e.target.value) : e.target.value });

  async function enviar(e) {
    e.preventDefault();
    const er = validar(f, {
      nombre: [reglas.nombre], telefono: [reglas.telefono], correo: [reglas.correo], clave: [reglas.clave],
      clave2: [(v, d) => (v === d.clave ? '' : 'Las contraseñas no coinciden.')], acepta: [(v) => (v ? '' : 'Debes aceptar los términos.')],
    });
    setErrores(er); if (Object.keys(er).length) return;
    setEnviando(true); setError('');
    try {
      await registrarse(f);
      mostrar('¡Cuenta creada! Bienvenido a Cel The End.');
      navegar(volver || '/inicio', { replace: true });
    } catch (err) { setError(err.message); } finally { setEnviando(false); }
  }

  return (
    <Marco titulo="Únete y compra más rápido." texto="Guarda tus pedidos, tus direcciones y recibe avisos del estado de tu compra.">
      <form className="col" style={{ gap: 16 }} onSubmit={enviar} noValidate>
        <div className="cabecera"><h1 className="t-h1">Crear cuenta</h1><p className="t-peq suave">Regístrate para guardar tus pedidos y datos de entrega.</p></div>
        {error && <MensajeError texto={error} />}
        <Campo etiqueta="Nombre completo" error={errores.nombre}><input autoComplete="name" value={f.nombre} onChange={set('nombre')} /></Campo>
        <Campo etiqueta="Teléfono" error={errores.telefono}><input inputMode="tel" autoComplete="tel" value={f.telefono} onChange={set('telefono')} placeholder="809-555-1234" /></Campo>
        <Campo etiqueta="Correo electrónico" error={errores.correo}><input type="email" autoComplete="email" value={f.correo} onChange={set('correo')} /></Campo>
        <CampoClave etiqueta="Contraseña" error={errores.clave} ayuda="Mínimo 6 caracteres." autoComplete="new-password" value={f.clave} onChange={set('clave')} />
        <CampoClave etiqueta="Confirmar contraseña" error={errores.clave2} autoComplete="new-password" value={f.clave2} onChange={set('clave2')} />
        <label className="casilla"><input type="checkbox" checked={!!f.promociones} onChange={(e) => setF({ ...f, promociones: e.target.checked })} />Quiero recibir promociones y anuncios por correo</label>
        <label className="casilla"><input type="checkbox" checked={f.acepta} onChange={(e) => setF({ ...f, acepta: e.target.checked })} />Acepto los términos y la política de privacidad</label>
        {errores.acepta && <span className="campo__error">{errores.acepta}</span>}
        <button className="btn btn--primario btn--bloque" disabled={enviando}>{enviando ? 'Creando cuenta…' : 'Crear cuenta'}</button>
        <p className="t-peq suave centro">¿Ya tienes cuenta? <Link to={`/login${volver ? `?volver=${encodeURIComponent(volver)}` : ''}`}>Inicia sesión</Link></p>
      </form>
    </Marco>
  );
}
