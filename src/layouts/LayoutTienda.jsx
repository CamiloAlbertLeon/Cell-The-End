// Estructura de la tienda: Encabezado (escritorio y móvil) + página + Pie.
// Equivale a los componentes "Encabezado / Escritorio", "Encabezado / Móvil" y "Pie" del Figma.
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useCarrito } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { listarNotificaciones } from '../services/notificacionesService.js';
import { CORREO_SOPORTE, HORARIO, TELEFONO_TIENDA, ENVIO_GRATIS_DESDE } from '../services/config.js';
import { moneda, iniciales } from '../utils/formato.js';
import Icono from '../components/Icono.jsx';
import { Avatar, Logo } from '../components/Comunes.jsx';

const ENLACES = [
  ['/inicio', 'Inicio'], ['/catalogo', 'Catálogo'], ['/financiamiento', 'Financiamiento'],
  ['/mis-pedidos', 'Mis pedidos'], ['/sucursales', 'Sucursales'], ['/soporte', 'Soporte'],
];

function useNoLeidas(usuario, pathname) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!usuario) { setN(0); return; }
    listarNotificaciones(usuario.id).then((l) => setN(l.filter((x) => !x.leida).length)).catch(() => {});
  }, [usuario, pathname]);
  return n;
}

function Buscador({ alBuscar }) {
  const navegar = useNavigate();
  const [q, setQ] = useState('');
  return (
    <form className="buscador" role="search" onSubmit={(e) => { e.preventDefault(); navegar(`/catalogo${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); alBuscar?.(); }}>
      <Icono nombre="buscar" tamano={18} />
      <label className="sr-only" htmlFor="buscar-global">Buscar productos</label>
      <input id="buscar-global" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar celulares, marcas o accesorios…" />
    </form>
  );
}

function MenuCuenta({ usuario, onCerrar }) {
  const { cerrarSesion, esAdmin, esVendedor } = useAuth();
  const navegar = useNavigate();
  return (
    <div className="menu-cuenta" role="menu">
      <div className="menu-cuenta__cabeza"><Avatar texto={iniciales(usuario.nombre)} /><div><strong className="t-peq-f">{usuario.nombre}</strong><span className="t-etq suave">{usuario.correo}</span></div></div>
      <Link role="menuitem" to="/cuenta" onClick={onCerrar}><Icono nombre="usuario" tamano={18} />Mi cuenta</Link>
      <Link role="menuitem" to="/cuenta/preferencias" onClick={onCerrar}><Icono nombre="ajustes" tamano={18} />Preferencias</Link>
      <Link role="menuitem" to="/notificaciones" onClick={onCerrar}><Icono nombre="campana" tamano={18} />Notificaciones</Link>
      {esVendedor && <Link role="menuitem" to="/ventas" onClick={onCerrar}><Icono nombre="grafico" tamano={18} />Apartado de ventas</Link>}
      {esAdmin && <Link role="menuitem" to="/admin" onClick={onCerrar}><Icono nombre="caja" tamano={18} />Panel de administración</Link>}
      <button role="menuitem" className="peligro" onClick={() => { onCerrar(); navegar('/login', { replace: true }); cerrarSesion(); }}><Icono nombre="salir" tamano={18} />Cerrar sesión</button>
    </div>
  );
}

function Encabezado() {
  const { totales } = useCarrito();
  const { usuario } = useAuth();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [cuenta, setCuenta] = useState(false);
  const noLeidas = useNoLeidas(usuario, pathname);
  const refCuenta = useRef(null);

  useEffect(() => { setMenu(false); setCuenta(false); }, [pathname]);
  useEffect(() => {
    if (!cuenta) return undefined;
    const fn = (e) => { if (refCuenta.current && !refCuenta.current.contains(e.target)) setCuenta(false); };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [cuenta]);
  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; }, [menu]);

  return (
    <header className="encabezado">
      <div className="encabezado__aviso">
        <span className="solo-escritorio">Envío gratis desde {moneda(ENVIO_GRATIS_DESDE)} · Retiro gratis en Bonao, La Vega, Santiago y Santo Domingo</span>
        <span className="solo-movil">Envío gratis desde {moneda(ENVIO_GRATIS_DESDE)}</span>
      </div>
      <div className="contenedor encabezado__barra">
        <button className="btn-icono btn-icono--borde solo-movil" onClick={() => setMenu(true)} aria-label="Abrir menú"><Icono nombre="menu" tamano={22} /></button>
        <Link to="/inicio" className="encabezado__logo" aria-label="Cel The End, inicio"><Logo /></Link>
        <div className="solo-escritorio encabezado__busqueda"><Buscador /></div>
        <div className="encabezado__acciones">
          {usuario ? (
            <>
              <Link to="/notificaciones" className="btn-icono encabezado__campana" aria-label={`Notificaciones${noLeidas ? `, ${noLeidas} sin leer` : ''}`}>
                <Icono nombre="campana" tamano={22} />{noLeidas > 0 && <span className="burbuja burbuja--morado">{noLeidas}</span>}
              </Link>
              <div className="encabezado__cuenta-wrap" ref={refCuenta}>
                <button className="encabezado__cuenta esta-logueado" onClick={() => setCuenta((v) => !v)} aria-expanded={cuenta} aria-haspopup="menu">
                  <Avatar texto={iniciales(usuario.nombre)} tamano={30} /><span className="solo-escritorio">{usuario.nombre.split(' ')[0]}</span><Icono nombre="chevAbajo" tamano={16} className="solo-escritorio" />
                </button>
                {cuenta && <MenuCuenta usuario={usuario} onCerrar={() => setCuenta(false)} />}
              </div>
            </>
          ) : (
            <Link to="/login" className="encabezado__cuenta solo-escritorio"><Icono nombre="usuario" /><span>Iniciar sesión</span></Link>
          )}
          <Link to="/carrito" className="encabezado__carrito" aria-label={`Carrito, ${totales.cantidad} artículos`}>
            <Icono nombre="carrito" tamano={22} grosor={2} />{totales.cantidad > 0 && <span className="burbuja burbuja--morado">{totales.cantidad}</span>}
          </Link>
        </div>
      </div>
      <div className="contenedor solo-movil encabezado__busqueda-movil"><Buscador /></div>
      <nav className="contenedor encabezado__nav solo-escritorio" aria-label="Principal">
        {ENLACES.map(([a, t]) => <NavLink key={a} to={a} className="nav-pildora">{t}</NavLink>)}
      </nav>

      {/* Menú móvil (cajón) */}
      <div className={`cajon ${menu ? 'esta-abierto' : ''}`} aria-hidden={!menu}>
        <div className="cajon__velo" onClick={() => setMenu(false)} />
        <nav className="cajon__panel" aria-label="Menú">
          <div className="fila entre"><Logo /><button className="btn-icono" onClick={() => setMenu(false)} aria-label="Cerrar menú"><Icono nombre="cerrar" tamano={22} /></button></div>
          {usuario ? (
            <div className="cajon__usuario"><Avatar texto={iniciales(usuario.nombre)} /><div><strong className="t-peq-f">{usuario.nombre}</strong><span className="t-etq suave">{usuario.correo}</span></div></div>
          ) : (
            <div className="fila"><Link to="/login" className="btn btn--primario btn--chico">Iniciar sesión</Link><Link to="/registro" className="btn btn--secundario btn--chico">Crear cuenta</Link></div>
          )}
          {ENLACES.map(([a, t]) => <NavLink key={a} to={a} className="cajon__enlace">{t}</NavLink>)}
          {usuario && (
            <>
              <hr className="divisor" />
              <NavLink to="/cuenta" end className="cajon__enlace">Mi cuenta</NavLink>
              <NavLink to="/cuenta/preferencias" className="cajon__enlace">Preferencias</NavLink>
              <NavLink to="/notificaciones" className="cajon__enlace">Notificaciones {noLeidas > 0 && `(${noLeidas})`}</NavLink>
              {['vendedor', 'admin'].includes(usuario.rol) && <NavLink to="/ventas" className="cajon__enlace">Apartado de ventas</NavLink>}
              {usuario.rol === 'admin' && <NavLink to="/admin" className="cajon__enlace">Panel de administración</NavLink>}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function Pie() {
  return (
    <footer className="pie">
      <div className="contenedor pie__columnas">
        <div className="pie__marca"><Logo /><p className="t-peq suave">Celulares, tablets y accesorios con garantía. Compra en línea, financia y retira en tu sucursal más cercana.</p></div>
        <div><h4 className="t-peq-f">Tienda</h4><Link to="/catalogo?categoria=celulares">Celulares</Link><Link to="/catalogo?categoria=tablets">Tablets</Link><Link to="/catalogo?categoria=accesorios">Accesorios</Link><Link to="/financiamiento">Financiamiento</Link></div>
        <div><h4 className="t-peq-f">Ayuda</h4><Link to="/soporte">Preguntas frecuentes</Link><Link to="/sucursales">Sucursales</Link><Link to="/mis-pedidos">Mis pedidos</Link><Link to="/vender">Vender con nosotros</Link></div>
        <div><h4 className="t-peq-f">Contacto</h4><span>{TELEFONO_TIENDA}</span><span>{CORREO_SOPORTE}</span><span>{HORARIO}</span></div>
      </div>
      <div className="contenedor pie__legal">© {new Date().getFullYear()} Cel The End · Todos los derechos reservados.</div>
    </footer>
  );
}

export default function LayoutTienda() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div className="app">
      <a href="#contenido" className="saltar" onClick={(e) => { e.preventDefault(); document.getElementById('contenido')?.focus(); }}>Saltar al contenido</a>
      <Encabezado />
      <main id="contenido" className="principal" tabIndex={-1}><Outlet /></main>
      <Pie />
    </div>
  );
}
