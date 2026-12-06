import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from '../services/parte2Service.js';

const CLAVE_SESION = 'celtheend_sesion';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [listo, setListo] = useState(false);
  const [salio, setSalio] = useState(false);

  useEffect(() => {
    let id = null;
    try {
      id = localStorage.getItem(CLAVE_SESION);
    } catch {
      /* sin localStorage */
    }
    api
      .recuperarSesion(id)
      .then((u) => setUsuario(u || null))
      .catch(() => {
        try {
          localStorage.removeItem(CLAVE_SESION);
        } catch {
          /* */
        }
      })
      .finally(() => setListo(true));
  }, []);

  const guardarSesion = (u) => {
    setUsuario(u);
    setSalio(!u);
    try {
      if (u) localStorage.setItem(CLAVE_SESION, String(u.id));
      else localStorage.removeItem(CLAVE_SESION);
    } catch {
      /* */
    }
  };

  const iniciarSesion = useCallback(async (correo, clave) => {
    const u = await api.iniciarSesion(correo, clave);
    guardarSesion(u);
    return u;
  }, []);

  const registrarse = useCallback(async (datos) => {
    const u = await api.registrarse(datos);
    guardarSesion(u);
    return u;
  }, []);

  const cerrarSesion = useCallback(() => {
    api.cerrarSesion();
    guardarSesion(null);
  }, []);

  const actualizar = useCallback(
    async (cambios) => {
      if (!usuario) return null;
      const u = await api.actualizarUsuario(usuario.id, cambios);
      setUsuario(u);
      return u;
    },
    [usuario]
  );

  const recargar = useCallback(async () => {
    if (usuario) setUsuario(await api.obtenerUsuario(usuario.id));
  }, [usuario]);

  const valor = useMemo(
    () => ({
      usuario,
      listo,
      estaLogueado: Boolean(usuario),
      rol: usuario?.rol || 'invitado',
      esAdmin: usuario?.rol === 'admin',
      esVendedor: ['vendedor', 'admin'].includes(usuario?.rol),
      tieneRol: (...roles) => roles.includes(usuario?.rol),
      iniciarSesion,
      registrarse,
      cerrarSesion,
      actualizar,
      recargar,
      salio,
    }),
    [usuario, listo, salio, iniciarSesion, registrarse, cerrarSesion, actualizar, recargar]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return ctx;
}