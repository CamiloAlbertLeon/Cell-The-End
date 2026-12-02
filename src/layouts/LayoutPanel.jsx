// Estructura de los paneles (Administrador y Apartado de ventas):
// menú lateral + barra superior. En móvil el menú se abre como cajón.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLES } from '../services/config.js';
import { publicarProgramados } from '../services/anunciosService.js';
import { useToast } from '../context/ToastContext.jsx';
import { iniciales } from '../utils/formato.js';
import Icono from '../components/Icono.jsx';
import { Avatar, Etiqueta, Logo } from '../components/Comunes.jsx';

export default function LayoutPanel({ etiqueta, enlaces }) {
  const { usuario, cerrarSesion } = useAuth();
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const { mostrar } = useToast();
  // Sin servidor: los anuncios programados se publican cuando un admin abre el panel
  useEffect(() => {
    if (usuario?.rol !== 'admin') return;
    publicarProgramados(usuario).then((n) => { if (n) mostrar(`Se publicaron ${n} ${n === 1 ? 'anuncio programado' : 'anuncios programados'}`, 'exito'); }).catch(() => {});
  }, [usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setAbierto(false); window.scrollTo(0, 0); }, [pathname]);

  const menu = (
    <>
      <div className="panel__marca"><Link to="/inicio" aria-label="Ir a la tienda"><Logo /></Link><Etiqueta tono="morado">{etiqueta}</Etiqueta></div>
      <nav className="panel__nav" aria-label={etiqueta}>
        {enlaces.map((e) => <NavLink key={e.a} to={e.a} end={e.exacto} className="panel__enlace"><Icono nombre={e.icono} tamano={18} />{e.texto}</NavLink>)}
      </nav>
      <hr className="divisor" />
      <nav className="panel__nav">
        <NavLink to="/cuenta/preferencias" className="panel__enlace"><Icono nombre="ajustes" tamano={18} />Apariencia</NavLink>
        <Link to="/inicio" className="panel__enlace"><Icono nombre="tienda" tamano={18} />Ver tienda</Link>
        <button className="panel__enlace peligro" onClick={() => { navegar('/login', { replace: true }); cerrarSesion(); }}><Icono nombre="salir" tamano={18} />Cerrar sesión</button>
      </nav>
    </>
  );

  return (
    <div className="panel">
      <aside className="panel__lateral solo-escritorio">{menu}</aside>
      <div className={`cajon ${abierto ? 'esta-abierto' : ''}`} aria-hidden={!abierto}>
        <div className="cajon__velo" onClick={() => setAbierto(false)} />
        <div className="cajon__panel">{menu}</div>
      </div>
      <div className="panel__principal">
        <header className="panel__barra">
          <button className="btn-icono btn-icono--borde solo-movil" onClick={() => setAbierto(true)} aria-label="Abrir menú"><Icono nombre="menu" tamano={22} /></button>
          <span className="solo-movil"><Logo /></span>
          <span className="panel__titulo-barra solo-escritorio t-peq suave">{etiqueta}</span>
          <div className="panel__usuario">
            <Link to="/notificaciones" className="btn-icono" aria-label="Notificaciones"><Icono nombre="campana" tamano={22} /></Link>
            <Avatar texto={iniciales(usuario?.nombre)} />
            <div className="solo-escritorio"><strong className="t-peq-f">{usuario?.nombre}</strong><span className="t-etq suave">Rol: {ROLES[usuario?.rol] || usuario?.rol}</span></div>
          </div>
        </header>
        <main id="contenido" className="panel__contenido" tabIndex={-1}><Outlet /></main>
      </div>
    </div>
  );
}
