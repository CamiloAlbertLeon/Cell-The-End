import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const CUENTAS_RAPIDAS = [
  { etiqueta: 'Cliente Demo', correo: 'cliente@celumax.do', clave: '123', rol: 'cliente' },
  { etiqueta: 'Admin (A1)', correo: 'admin@celumax.do', clave: '123', rol: 'admin' },
  { etiqueta: 'Vendedor', correo: 'laura@celumax.do', clave: '123', rol: 'vendedor' },
  { etiqueta: 'Analista', correo: 'analista@celumax.do', clave: '123', rol: 'analista' },
  { etiqueta: 'Cobrador', correo: 'cobrador@celumax.do', clave: '123', rol: 'cobrador' },
];

export function VistaAcceso({ modo = 'login', soloStaff = false }) {
  const { iniciarSesion, registrarse } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const volver = params.get('volver');

  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [clave, setClave] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const redirigirPorRol = (rol) => {
    if (volver) return navigate(volver, { replace: true });
    if (rol === 'admin') return navigate('/admin', { replace: true });
    if (rol === 'vendedor') return navigate('/ventas', { replace: true });
    return navigate('/cuenta', { replace: true });
  };

  const ejecutarLogin = async (emailLogin, passLogin) => {
    setError('');
    setCargando(true);
    try {
      const user = await iniciarSesion(emailLogin, passLogin);
      if (soloStaff && user.rol === 'cliente') {
        throw new Error('Esta entrada es para roles internos (admin, vendedor, analista, cobrador).');
      }
      redirigirPorRol(user.rol);
    } catch (err) {
      setError(err.message || 'Error al iniciar sesión.');
    } finally {
      setCargando(false);
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (modo === 'registro') {
      setError('');
      setCargando(true);
      try {
        const user = await registrarse({ nombre, correo, clave, telefono, direccion });
        redirigirPorRol(user.rol);
      } catch (err) {
        setError(err.message || 'No se pudo registrar la cuenta.');
      } finally {
        setCargando(false);
      }
      return;
    }
    await ejecutarLogin(correo, clave);
  };

  return (
    <div className="contenedor pagina" style={{ maxWidth: 480 }}>
      <h2>
        {modo === 'registro'
          ? 'Registro de cliente'
          : soloStaff
          ? 'Login del panel / roles (A1)'
          : 'Iniciar sesión'}
      </h2>

      {error && <p style={{ color: 'crimson', marginBottom: 12 }}>{error}</p>}

      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 10 }}>
        {modo === 'registro' && (
          <>
            <input
              type="text"
              placeholder="Nombre completo"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
            />
            <input
              type="tel"
              placeholder="Teléfono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
            <input
              type="text"
              placeholder="Dirección"
              value={direccion}
              onChange={(e) => setDireccion(e.target.value)}
            />
          </>
        )}

        <input
          type="email"
          placeholder="Correo electrónico"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Contraseña"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          required
        />

        <button type="submit" disabled={cargando}>
          {cargando ? 'Cargando...' : modo === 'registro' ? 'Registrarme' : 'Entrar'}
        </button>
      </form>

      {modo === 'login' && (
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: '1px solid #ddd' }}>
          <small style={{ display: 'block', marginBottom: 8 }}>
            Acceso rápido simulado (sin SMS, JWT ni 2FA):
          </small>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {CUENTAS_RAPIDAS.filter((c) => (!soloStaff ? true : c.rol !== 'cliente')).map((c) => (
              <button
                key={c.correo}
                type="button"
                disabled={cargando}
                onClick={() => {
                  setCorreo(c.correo);
                  setClave(c.clave);
                  ejecutarLogin(c.correo, c.clave);
                }}
              >
                {c.etiqueta}
              </button>
            ))}
          </div>
        </div>
      )}

      <p style={{ marginTop: 14 }}>
        {modo === 'registro' ? (
          <>
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </>
        ) : (
          <>
            ¿Nuevo cliente? <Link to="/registro">Crear cuenta</Link>
          </>
        )}
      </p>
    </div>
  );
}