// Avisos emergentes ("toasts") + sonido y vibración según Preferencias.
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePreferencias } from './PreferenciasContext.jsx';
import Icono from '../components/Icono.jsx';

const ToastContext = createContext(null);

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.06;
    o.connect(g); g.connect(ctx.destination); o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18); o.stop(ctx.currentTime + 0.2);
  } catch { /* sin audio */ }
}

export function ToastProvider({ children }) {
  const { prefs } = usePreferencias();
  const [lista, setLista] = useState([]);
  const mostrar = useCallback((mensaje, tipo = 'exito', { conEfecto = false } = {}) => {
    const id = Math.random().toString(36).slice(2);
    setLista((l) => [...l, { id, mensaje, tipo }]);
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), 3800);
    if (conEfecto) {
      if (prefs.sonidos) beep();
      if (prefs.vibracion && navigator.vibrate) navigator.vibrate(30);
    }
  }, [prefs.sonidos, prefs.vibracion]);
  const valor = useMemo(() => ({ mostrar }), [mostrar]);
  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="toasts" aria-live="polite" role="status">
        {lista.map((t) => (
          <div key={t.id} className={`toast toast--${t.tipo}`}>
            <Icono nombre={t.tipo === 'error' ? 'alerta' : 'check'} tamano={18} />
            <span>{t.mensaje}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
