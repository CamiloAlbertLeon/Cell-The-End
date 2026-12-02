import { useCallback, useEffect, useState } from 'react';

// Hook reutilizable para cargar datos de la API.
// Devuelve { datos, cargando, error, recargar }.
//
//   const { datos: catalogo, cargando } = useCargar(obtenerCatalogo);
//   const { datos: producto } = useCargar(() => obtenerProducto(id), [id]);
export function useCargar(funcion, dependencias = []) {
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ejecutar = useCallback(funcion, dependencias);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      setDatos(await ejecutar());
    } catch (e) {
      setError(e.message || 'Ocurrió un error');
    } finally {
      setCargando(false);
    }
  }, [ejecutar]);

  useEffect(() => {
    recargar();
  }, [recargar]);

  return { datos, cargando, error, recargar, setDatos };
}
