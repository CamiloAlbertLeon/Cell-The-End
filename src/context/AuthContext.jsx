// ============================================================
// SESIÓN (login simulado con roles)
// ============================================================
// Guarda el id del usuario en localStorage y recarga sus datos de db.json
// al abrir la app. Expone el usuario, su rol y las acciones de sesión.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as usuarios from '../services/usuariosService.js';

const CLAVE_SESION = 'celtheend_sesion';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [listo, setListo] = useState(false); // ya se intentó recuperar la sesión

  useEffect(() => {
    let id = null;
    try { id = localStorage.getItem(CLAVE_SESION); } catch { /* sin localStorage */ }
    if (!id) { setListo(true); return; }
    usuarios.obtenerUsuario(id).then(setUsuario).catch(() => {
      try { localStorage.removeItem(CLAVE_SESION); } catch { /* */ }
    }).finally(() => setListo(true));
  }, []);

  // salio = true cuando el usuario cerró sesión a propósito (no se guarda a dónde volver)
  const [salio, setSalio] = useState(false);
  const guardarSesion = (u) => {
    setUsuario(u);
    setSalio(!u);
    try { if (u) localStorage.setItem(CLAVE_SESION, String(u.id)); else localStorage.removeItem(CLAVE_SESION); } catch { /* */ }
  };

  const iniciarSesion = useCallback(async (correo, clave) => { const u = await usuarios.iniciarSesion(correo, clave); guardarSesion(u); return u; }, []);
  const registrarse = useCallback(async (datos) => { const u = await usuarios.registrarse(datos); guardarSesion(u); return u; }, []);
  const cerrarSesion = useCallback(() => guardarSesion(null), []);
  const actualizar = useCallback(async (cambios) => {
    if (!usuario) return null;
    const u = await usuarios.actualizarUsuario(usuario.id, cambios); setUsuario(u); return u;
  }, [usuario]);
  const recargar = useCallback(async () => { if (usuario) setUsuario(await usuarios.obtenerUsuario(usuario.id)); }, [usuario]);

  const valor = useMemo(() => ({
    usuario, listo,
    estaLogueado: Boolean(usuario),
    rol: usuario?.rol || 'invitado',
    esAdmin: usuario?.rol === 'admin',
    esVendedor: ['vendedor', 'admin'].includes(usuario?.rol),
    tieneRol: (...roles) => roles.includes(usuario?.rol),
    iniciarSesion, registrarse, cerrarSesion, actualizar, recargar, salio,
  }), [usuario, listo, salio, iniciarSesion, registrarse, cerrarSesion, actualizar, recargar]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}
