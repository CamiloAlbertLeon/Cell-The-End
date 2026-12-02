// Cliente de Supabase (uno solo para toda la tienda).
// Guarda la sesión en el navegador y la renueva sola.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_KEY, USA_SUPABASE } from './config.js';

export const supabase = USA_SUPABASE
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'celtheend-sesion' } })
  : null;

// Mensajes de error de Supabase en español
export function errorLegible(error, porDefecto = 'No se pudo completar la acción.') {
  if (!error) return porDefecto;
  const m = `${error.message || ''} ${error.code || ''}`;
  if (/42501|row-level security|permission denied|no tienes permiso/i.test(m)) return 'No tienes permiso para hacer esto.';
  if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Sin conexión con la base de datos. Revisa tu internet.';
  if (/JWT expired|invalid JWT/i.test(m)) return 'Tu sesión venció. Vuelve a iniciar sesión.';
  return error.message || porDefecto;
}
