// Protección de rutas por sesión y por rol.
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Cargando, EstadoVacio } from './Comunes.jsx';

// Solo usuarios con sesión. Si no hay, va al login y luego regresa.
export function RequiereSesion({ children }) {
  const { listo, estaLogueado, salio } = useAuth();
  const loc = useLocation();
  if (!listo) return <div className="contenedor pagina"><Cargando /></div>;
  if (!estaLogueado) return <Navigate to={salio ? '/login' : `/login?volver=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}

// Solo ciertos roles (p. ej. ['admin'] o ['vendedor','admin'])
export function RequiereRol({ roles, children }) {
  const { listo, estaLogueado, usuario, salio } = useAuth();
  const loc = useLocation();
  if (!listo) return <div className="contenedor pagina"><Cargando /></div>;
  if (!estaLogueado) return <Navigate to={salio ? '/login' : `/login?volver=${encodeURIComponent(loc.pathname)}`} replace />;
  if (!roles.includes(usuario.rol)) {
    return (
      <div className="contenedor pagina">
        <EstadoVacio icono="candado" titulo="No tienes acceso a esta sección" texto={`Tu cuenta tiene el rol "${usuario.rol}".`} accion={{ a: '/inicio', texto: 'Volver a la tienda' }} />
      </div>
    );
  }
  return children;
}
