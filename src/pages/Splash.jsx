// 01 · Splash — pasa sola a "Iniciar sesión" (o al Inicio si ya hay sesión).
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from '../components/Comunes.jsx';

export default function Splash() {
  const navegar = useNavigate();
  const { listo, estaLogueado } = useAuth();
  const destino = estaLogueado ? '/inicio' : '/login';
  useEffect(() => {
    if (!listo) return undefined;
    const t = setTimeout(() => navegar(destino, { replace: true }), 2500);
    return () => clearTimeout(t);
  }, [listo, destino, navegar]);
  return (
    <div className="splash">
      <span className="splash__deco splash__deco--1" aria-hidden="true" />
      <span className="splash__deco splash__deco--2" aria-hidden="true" />
      <div className="splash__contenido">
        <div className="splash__logo"><Logo grande /></div>
        <p className="t-h2 suave">Tu próximo celular, a un toque.</p>
        <div className="splash__barra" aria-hidden="true"><span /></div>
        <button className="btn btn--primario" onClick={() => navegar(destino, { replace: true })}>Entrar a la tienda</button>
        <span className="t-etq suave">Pasa solo en 2.5 s</span>
      </div>
    </div>
  );
}
