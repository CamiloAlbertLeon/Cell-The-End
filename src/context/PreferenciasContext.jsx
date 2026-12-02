// ============================================================
// PREFERENCIAS Y APARIENCIA
// ============================================================
// Aplica las preferencias en vivo sobre <html>:
//   data-tema="claro|oscuro", data-texto, data-contraste, data-compacto,
//   data-subrayar, data-sin-animaciones  +  variables CSS del color de acento.
// Se guardan en este navegador y, si hay sesión, en usuario.preferencias.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ACENTOS, PREFERENCIAS_POR_DEFECTO } from '../services/config.js';
import { fijarMoneda } from '../utils/formato.js';
import { useAuth } from './AuthContext.jsx';

const CLAVE = 'celtheend_preferencias';
const PreferenciasContext = createContext(null);
const leer = () => { try { return { ...PREFERENCIAS_POR_DEFECTO, ...(JSON.parse(localStorage.getItem(CLAVE)) || {}) }; } catch { return { ...PREFERENCIAS_POR_DEFECTO }; } };

export function PreferenciasProvider({ children }) {
  const { usuario, actualizar } = useAuth();
  const [prefs, setPrefs] = useState(leer);
  const [oscuroSistema, setOscuroSistema] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false);

  // Al iniciar sesión, usar las preferencias guardadas en su cuenta
  useEffect(() => { if (usuario?.preferencias) setPrefs((p) => ({ ...p, ...usuario.preferencias })); }, [usuario?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq) return undefined;
    const fn = (e) => setOscuroSistema(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  // Aplicar al documento
  useEffect(() => {
    const html = document.documentElement;
    const temaReal = prefs.tema === 'auto' ? (oscuroSistema ? 'oscuro' : 'claro') : prefs.tema;
    html.dataset.tema = temaReal;
    html.dataset.texto = prefs.tamanoTexto;
    html.dataset.contraste = prefs.altoContraste ? 'alto' : 'normal';
    html.dataset.compacto = prefs.modoCompacto ? 'si' : 'no';
    html.dataset.subrayar = prefs.subrayarEnlaces ? 'si' : 'no';
    html.dataset.sinAnimaciones = prefs.reducirAnimaciones ? 'si' : 'no';
    const a = ACENTOS[prefs.acento] || ACENTOS.azul;
    const oscuro = temaReal === 'oscuro';
    // --azul-600: relleno de botones · --enlace: texto de enlaces · --azul-700: texto sobre tintes
    html.style.setProperty('--azul-600', a[600]);
    html.style.setProperty('--enlace', oscuro ? `color-mix(in srgb, ${a[600]} 50%, #ffffff)` : a[600]);
    html.style.setProperty('--azul-700', oscuro ? `color-mix(in srgb, ${a[600]} 40%, #ffffff)` : a[700]);
    html.style.setProperty('--azul-100', oscuro ? `color-mix(in srgb, ${a[600]} 35%, #1B2450)` : a[100]);
    html.style.setProperty('--azul-50', oscuro ? `color-mix(in srgb, ${a[600]} 22%, #161E44)` : a[50]);
    html.lang = 'es';
    fijarMoneda(prefs.moneda);
    try { localStorage.setItem(CLAVE, JSON.stringify(prefs)); } catch { /* */ }
  }, [prefs, oscuroSistema]);

  const cambiar = useCallback((cambios) => setPrefs((p) => ({ ...p, ...cambios })), []);
  const guardarEnCuenta = useCallback(async () => { if (usuario) await actualizar({ preferencias: prefs }); }, [usuario, actualizar, prefs]);
  const restablecer = useCallback(() => setPrefs({ ...PREFERENCIAS_POR_DEFECTO }), []);

  const valor = useMemo(() => ({ prefs, cambiar, guardarEnCuenta, restablecer }), [prefs, cambiar, guardarEnCuenta, restablecer]);
  return <PreferenciasContext.Provider value={valor}>{children}</PreferenciasContext.Provider>;
}

export function usePreferencias() {
  const ctx = useContext(PreferenciasContext);
  if (!ctx) throw new Error('usePreferencias debe usarse dentro de <PreferenciasProvider>');
  return ctx;
}
