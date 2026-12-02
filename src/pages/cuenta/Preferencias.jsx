// 19 · Preferencias y apariencia — todo se aplica al instante.
import { useAuth } from '../../context/AuthContext.jsx';
import { usePreferencias } from '../../context/PreferenciasContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { ACENTOS, TASA_USD } from '../../services/config.js';
import Icono from '../../components/Icono.jsx';
import { Campo, Chip, Interruptor, Segmentado } from '../../components/Comunes.jsx';

const TEMAS = [['claro', 'Claro', 'sol'], ['oscuro', 'Oscuro', 'luna'], ['auto', 'Automático', 'ajustes']];

export default function Preferencias() {
  const { prefs, cambiar, guardarEnCuenta, restablecer } = usePreferencias();
  const { usuario } = useAuth();
  const { mostrar } = useToast();
  return (
    <>
      <section className="tarjeta">
        <div className="cabecera"><h2 className="t-h3">Tema</h2><p className="t-peq suave">Elige cómo se ve la tienda.</p></div>
        <div className="temas" role="radiogroup" aria-label="Tema">
          {TEMAS.map(([v, t, ic]) => (
            <button key={v} type="button" role="radio" aria-checked={prefs.tema === v} className={`tema ${prefs.tema === v ? 'esta-activo' : ''}`} onClick={() => cambiar({ tema: v })}>
              <span className={`tema__vista tema__vista--${v}`}><i /><i /><b /></span>
              <span className="fila" style={{ gap: 6 }}><span className="opcion__radio" /><Icono nombre={ic} tamano={16} />{t}</span>
            </button>
          ))}
        </div>
        <p className="t-etq suave">"Automático" sigue la configuración de tu teléfono o computadora.</p>
      </section>

      <section className="tarjeta">
        <div className="cabecera"><h2 className="t-h3">Color de acento</h2><p className="t-peq suave">Cambia el color de botones, enlaces y elementos activos.</p></div>
        <div className="acentos" role="radiogroup" aria-label="Color de acento">
          {Object.entries(ACENTOS).map(([k, a]) => (
            <button key={k} type="button" role="radio" aria-checked={prefs.acento === k} className={`acento-opcion ${prefs.acento === k ? 'esta-activo' : ''}`} onClick={() => cambiar({ acento: k })}>
              <span className="acento-opcion__punto" style={{ background: a[600] }}>{prefs.acento === k && <Icono nombre="check" tamano={18} grosor={2.5} />}</span>
              <span className="t-etq">{a.nombre}</span>
            </button>
          ))}
        </div>
        <div className="vista-previa"><span className="t-etq suave">Vista previa:</span><span className="btn btn--primario btn--chico">Agregar al carrito</span><span className="chip chip--chico esta-activo">Celulares</span><a href="#/financiamiento">Ver planes</a></div>
      </section>

      <section className="tarjeta">
        <h2 className="t-h3">Texto y lectura</h2>
        <div className="col" style={{ gap: 8 }}>
          <span className="t-peq-f">Tamaño del texto</span>
          <Segmentado etiqueta="Tamaño del texto" valor={prefs.tamanoTexto} onCambiar={(v) => cambiar({ tamanoTexto: v })} opciones={[{ valor: 'pequeno', texto: 'A', aria: 'Pequeño', estilo: { fontSize: 13 } }, { valor: 'normal', texto: 'A', aria: 'Normal', estilo: { fontSize: 17 } }, { valor: 'grande', texto: 'A', aria: 'Grande', estilo: { fontSize: 22 } }]} />
        </div>
        <div className="muestra-texto">Así se verán los textos de la tienda: Galaxy S25 desde RD$54,900.</div>
        <div className="ajustes">
          <Interruptor etiqueta="Alto contraste" descripcion="Oscurece textos y bordes para leer mejor." activo={prefs.altoContraste} onCambiar={(v) => cambiar({ altoContraste: v })} />
          <Interruptor etiqueta="Subrayar enlaces" descripcion="Hace más fácil distinguir los enlaces." activo={prefs.subrayarEnlaces} onCambiar={(v) => cambiar({ subrayarEnlaces: v })} />
        </div>
      </section>

      <section className="tarjeta">
        <h2 className="t-h3">Comodidad y accesibilidad</h2>
        <div className="ajustes">
          <Interruptor etiqueta="Reducir animaciones" descripcion="Quita transiciones y movimientos de la interfaz." activo={prefs.reducirAnimaciones} onCambiar={(v) => cambiar({ reducirAnimaciones: v })} />
          <Interruptor etiqueta="Modo compacto" descripcion="Muestra más productos en la pantalla con menos espacio." activo={prefs.modoCompacto} onCambiar={(v) => cambiar({ modoCompacto: v })} />
          <Interruptor etiqueta="Sonidos de la interfaz" descripcion="Un sonido corto al agregar al carrito." activo={prefs.sonidos} onCambiar={(v) => cambiar({ sonidos: v })} />
          <Interruptor etiqueta="Vibración en el móvil" descripcion="Vibra suave al confirmar acciones (si tu teléfono lo permite)." activo={prefs.vibracion} onCambiar={(v) => cambiar({ vibracion: v })} />
        </div>
      </section>

      <section className="tarjeta">
        <h2 className="t-h3">Preferencias de compra</h2>
        <div className="col" style={{ gap: 8 }}>
          <span className="t-peq-f">Vista del catálogo</span>
          <Segmentado etiqueta="Vista del catálogo" valor={prefs.vistaCatalogo} onCambiar={(v) => cambiar({ vistaCatalogo: v })} opciones={[{ valor: 'cuadricula', texto: 'Cuadrícula', icono: 'cuadricula' }, { valor: 'lista', texto: 'Lista', icono: 'lista' }]} />
        </div>
        <div className="ajustes">
          <Interruptor etiqueta="Mostrar cuotas en el catálogo" descripcion='Ver "o RD$…/mes" debajo de cada precio.' activo={prefs.mostrarCuotas} onCambiar={(v) => cambiar({ mostrarCuotas: v })} />
          <Interruptor etiqueta="Guardar búsquedas recientes" descripcion="Te sugerimos lo que buscaste antes en el catálogo." activo={prefs.guardarBusquedas} onCambiar={(v) => { cambiar({ guardarBusquedas: v }); if (!v) { try { localStorage.removeItem('celtheend_busquedas'); } catch { /* */ } } }} />
        </div>
        <div className="campos">
          <Campo etiqueta="Idioma" ayuda="Más idiomas próximamente."><select value={prefs.idioma} onChange={(e) => cambiar({ idioma: e.target.value })}><option value="es-DO">Español (República Dominicana)</option></select></Campo>
          <div className="campo"><span className="campo__etq">Moneda</span><div className="chips"><Chip activo={prefs.moneda === 'DOP'} onClick={() => cambiar({ moneda: 'DOP' })}>RD$ Peso dominicano</Chip><Chip activo={prefs.moneda === 'USD'} onClick={() => cambiar({ moneda: 'USD' })}>US$</Chip></div><span className="campo__ayuda">Los dólares son referenciales (RD${TASA_USD} por US$1). Siempre se cobra en pesos.</span></div>
        </div>
      </section>

      <div className="fila">
        <button className="btn btn--primario" onClick={async () => { await guardarEnCuenta(); mostrar(usuario ? 'Preferencias guardadas en tu cuenta' : 'Preferencias guardadas en este navegador'); }}>Guardar preferencias</button>
        <button className="btn btn--secundario" onClick={() => { restablecer(); mostrar('Valores restablecidos', 'info'); }}>Restablecer valores</button>
        <span className="t-etq suave" style={{ flex: 1, minWidth: 220 }}>Se aplican al instante y se guardan en este navegador{usuario ? ' y en tu cuenta' : ''}.</span>
      </div>
    </>
  );
}
