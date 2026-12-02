// ============================================================
// CARRITO (estado global, guardado en este navegador)
// ============================================================
import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { calcularTotales } from '../utils/calculos.js';
import { useAuth } from './AuthContext.jsx';

const CLAVE = 'celtheend_carrito';
const CartContext = createContext(null);

// Item: { varianteId, productoId, nombre, nombreVariante, marca, categoria, imagen, colorHex, precio, stock, cantidad }
function reducer(items, a) {
  switch (a.tipo) {
    case 'agregar': {
      const ex = items.find((i) => i.varianteId === a.item.varianteId);
      if (ex) return items.map((i) => (i.varianteId === a.item.varianteId ? { ...i, ...a.item, cantidad: Math.min(i.cantidad + a.cantidad, a.item.stock) } : i));
      return [...items, { ...a.item, cantidad: Math.min(a.cantidad, a.item.stock) }];
    }
    case 'cantidad': return items.map((i) => (i.varianteId === a.varianteId ? { ...i, cantidad: Math.max(1, Math.min(a.cantidad, i.stock)) } : i));
    case 'quitar': return items.filter((i) => i.varianteId !== a.varianteId);
    case 'vaciar': return [];
    default: return items;
  }
}
const inicial = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(reducer, [], inicial);
  const { listo, usuario, salio } = useAuth();
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch { /* */ } }, [items]);
  // Sin sesión no hay carrito: al cerrar sesión (o si no hay usuario) se vacía
  useEffect(() => { if (listo && !usuario) dispatch({ tipo: 'vaciar' }); }, [listo, usuario, salio]);
  const valor = useMemo(() => ({
    items,
    totales: calcularTotales(items),
    puedeComprar: Boolean(usuario),
    agregar: (item, cantidad = 1) => { if (!usuario) return false; dispatch({ tipo: 'agregar', item, cantidad }); return true; },
    cambiarCantidad: (varianteId, cantidad) => dispatch({ tipo: 'cantidad', varianteId, cantidad }),
    quitar: (varianteId) => dispatch({ tipo: 'quitar', varianteId }),
    vaciar: () => dispatch({ tipo: 'vaciar' }),
  }), [items, usuario]);
  return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}

export function useCarrito() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCarrito debe usarse dentro de <CartProvider>');
  return ctx;
}
