// Pasar los datos de db.json a Supabase (se usa una sola vez, desde tu computadora)
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { USA_SUPABASE, SUPABASE_URL } from '../services/config.js';
import { leerFuente, estadoSupabase, migrar, nombreColeccion } from '../services/migracion.js';
import Icono from '../components/Icono.jsx';
import { Logo, Etiqueta } from '../components/Comunes.jsx';

export default function Migrar() {
  const [fuente, setFuente] = useState(null);
  const [estado, setEstado] = useState(null);
  const [error, setError] = useState('');
  const [pasos, setPasos] = useState([]);
  const [progreso, setProgreso] = useState(null);
  const [corriendo, setCorriendo] = useState(false);
  const [resultado, setResultado] = useState(null);

  async function revisar() {
    setError('');
    try {
      const [f, e] = await Promise.all([leerFuente(), USA_SUPABASE ? estadoSupabase() : null]);
      setFuente(f); setEstado(e);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { revisar(); }, []);

  async function empezar() {
    setCorriendo(true); setError(''); setPasos([]); setResultado(null);
    try {
      const r = await migrar(fuente.datos, (p) => {
        if (p.texto) setPasos((l) => [...l, p.texto]);
        else setProgreso(p);
      });
      setResultado(r);
      setEstado(await estadoSupabase());
    } catch (e) { setError(e.message); }
    setCorriendo(false); setProgreso(null);
  }

  const conteo = fuente ? Object.entries(fuente.datos).filter(([, v]) => v?.length) : [];
  const fotos = fuente ? (JSON.stringify(fuente.datos).match(/data:image\//g) || []).length : 0;
  const yaTieneDatos = estado && (estado.productos > 0 || estado.hayAdmin);

  return (
    <main className="migrar">
      <div className="migrar__caja col" style={{ gap: 20 }}>
        <Link to="/inicio"><Logo /></Link>
        <div className="col" style={{ gap: 6 }}>
          <h1 className="t-h2">Pasar los datos a Supabase</h1>
          <p className="t-cuerpo suave">Copia productos, variantes, pedidos, usuarios, anuncios y fotos a la base de datos en línea, para que todos los visitantes vean lo mismo. Se hace una sola vez.</p>
        </div>

        {!USA_SUPABASE && (
          <div className="tarjeta aviso-migrar">
            <strong>Supabase no está configurado.</strong>
            <span className="t-peq suave">Pon la Project URL y la clave pública en <code>.env</code> (VITE_SUPABASE_URL y VITE_SUPABASE_KEY) o en <code>src/services/config.js</code>, y recarga.</span>
          </div>
        )}

        {USA_SUPABASE && (
          <section className="tarjeta">
            <div className="fila" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <h2 className="t-h3">1 · Base de datos</h2>
              {estado ? <Etiqueta tono={yaTieneDatos ? 'aviso' : 'exito'}>{yaTieneDatos ? 'Con datos' : 'Lista y vacía'}</Etiqueta> : !error && <span className="t-peq suave">Revisando…</span>}
            </div>
            <span className="t-peq suave" style={{ wordBreak: 'break-all' }}>{SUPABASE_URL}</span>
            {estado && <span className="t-peq">{estado.productos} productos · {estado.usuarios} usuarios en Supabase</span>}
          </section>
        )}

        {fuente && (
          <section className="tarjeta">
            <h2 className="t-h3">2 · Datos que se van a copiar</h2>
            <span className="t-peq suave">Desde <strong>{fuente.origen}</strong>{fuente.origen === 'db.semilla.json' ? ' (no se encontró json-server: abre la tienda con npm run dev para copiar tu db.json)' : ''}</span>
            <ul className="migrar__lista">
              {conteo.map(([c, v]) => <li key={c}><span>{nombreColeccion(c)}</span><strong>{v.length}</strong></li>)}
              <li><span>Fotos subidas desde el panel</span><strong>{fotos}</strong></li>
            </ul>
            <span className="t-etq suave">Cada usuario conserva su contraseña (por ejemplo admin123 / admin123). Las contraseñas quedan cifradas en Supabase Auth y ya no se guardan en los datos.</span>
          </section>
        )}

        {error && <div className="tarjeta aviso-migrar aviso-migrar--error"><strong>No se pudo completar</strong><span className="t-peq">{error}</span></div>}

        {USA_SUPABASE && fuente && estado && !resultado && (
          <div className="col" style={{ gap: 8 }}>
            {yaTieneDatos && <p className="t-peq suave">Supabase ya tiene una parte de los datos (quizás una copia anterior se cortó). Al continuar solo se agregan los registros que faltan; no se duplica nada.</p>}
            <button className="btn btn--primario btn--grande" disabled={corriendo} onClick={empezar}>
              <Icono nombre="subir" tamano={18} grosor={2} />{corriendo ? 'Copiando…' : yaTieneDatos ? 'Continuar la copia' : 'Copiar todo a Supabase'}
            </button>
          </div>
        )}

        {(corriendo || pasos.length > 0) && (
          <section className="tarjeta">
            <h2 className="t-h3">Progreso</h2>
            {progreso && <div className="t-peq">{nombreColeccion(progreso.coleccion)}: {progreso.hechos} de {progreso.total}</div>}
            <ol className="migrar__pasos">{pasos.map((p, i) => <li key={i} className="t-peq">{p}</li>)}</ol>
          </section>
        )}

        {resultado && (
          <section className="tarjeta aviso-migrar aviso-migrar--ok">
            <strong>¡Listo! Los datos ya están en Supabase.</strong>
            <span className="t-peq">{resultado.usuarios} cuentas creadas. Tu sesión de admin ya está abierta.</span>
            {resultado.sinCuenta.length > 0 && (
              <span className="t-peq">Estas cuentas no se pudieron crear y tendrán que registrarse de nuevo: {resultado.sinCuenta.map((x) => `${x.correo} (${x.motivo})`).join(' · ')}</span>
            )}
            <a className="btn btn--primario" href="./#/admin/productos" onClick={() => setTimeout(() => window.location.reload(), 50)}>Ir al panel admin</a>
          </section>
        )}
      </div>
    </main>
  );
}
