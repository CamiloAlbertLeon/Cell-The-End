// ============================================================
// Componentes base (equivalen a los componentes del Figma)
// Botón → clases .btn · Campo · Interruptor · Chip · Etiqueta · Logo · Imagen producto …
// ============================================================
import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import Icono from './Icono.jsx';
import { ESTADOS_FINANCIAMIENTO, ESTADOS_PEDIDO } from '../services/config.js';
import { moneda } from '../utils/formato.js';

export function Logo({ grande = false }) {
  return (
    <span className={`logo ${grande ? 'logo--grande' : ''}`}>
      <span className="logo__marca" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M11 18h2" /></svg></span>
      <span className="logo__texto">Cel The <b>End</b></span>
    </span>
  );
}

// "Imagen producto": la foto subida por el admin o el espacio vacío del diseño
export function ImagenProducto({ src, alt = '', className = '', grande = false, mini = false }) {
  const [fallo, setFallo] = useState(false);
  useEffect(() => setFallo(false), [src]);
  if (src && !fallo) return <img className={`imagen-producto ${className}`} src={src} alt={alt} loading="lazy" onError={() => setFallo(true)} />;
  return (
    <div className={`imagen-producto imagen-producto--vacia ${className}`} role="img" aria-label={alt ? `${alt} (sin foto)` : 'Imagen del producto'}>
      <Icono nombre="imagen" tamano={grande ? 44 : 28} grosor={1.6} />
      {!mini && <span>Imagen del producto</span>}
    </div>
  );
}

export function Etiqueta({ tono = 'info', children }) { return <span className={`etiqueta etiqueta--${tono}`}>{children}</span>; }
export function EstadoPedido({ estado }) { const e = ESTADOS_PEDIDO[estado] || { nombre: estado, tono: 'info' }; return <Etiqueta tono={e.tono}>{e.nombre}</Etiqueta>; }
export function EstadoFinanciamiento({ estado }) { const e = ESTADOS_FINANCIAMIENTO[estado] || { nombre: estado, tono: 'info' }; return <Etiqueta tono={e.tono}>Financiamiento: {e.nombre.toLowerCase()}</Etiqueta>; }

export function Chip({ activo, onClick, children, chico = false, type = 'button' }) {
  return <button type={type} className={`chip ${activo ? 'esta-activo' : ''} ${chico ? 'chip--chico' : ''}`} onClick={onClick} aria-pressed={!!activo}>{children}</button>;
}

// Interruptor accesible (role="switch")
export function Interruptor({ activo, onCambiar, etiqueta, descripcion, disabled }) {
  const id = useId();
  const control = (
    <button type="button" role="switch" id={id} aria-checked={!!activo} aria-label={etiqueta}
      className={`interruptor ${activo ? 'esta-encendido' : ''}`} onClick={() => onCambiar(!activo)} disabled={disabled}>
      <span className="interruptor__perilla" />
    </button>
  );
  if (!etiqueta || !descripcion) return control;
  return (
    <div className="ajuste">
      <label htmlFor={id} className="ajuste__texto"><span className="t-fuerte">{etiqueta}</span><span className="t-peq suave">{descripcion}</span></label>
      {control}
    </div>
  );
}

export function Campo({ etiqueta, error, ayuda, children, className = '' }) {
  return (
    <label className={`campo ${error ? 'campo--error' : ''} ${className}`}>
      <span className="campo__etq">{etiqueta}</span>
      {children}
      {error ? <span className="campo__error">{error}</span> : ayuda ? <span className="campo__ayuda">{ayuda}</span> : null}
    </label>
  );
}

export function CampoClave({ etiqueta, error, ayuda, ...props }) {
  const [ver, setVer] = useState(false);
  return (
    <Campo etiqueta={etiqueta} error={error} ayuda={ayuda}>
      <span className="campo-clave">
        <input type={ver ? 'text' : 'password'} {...props} />
        <button type="button" className="btn-icono" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Ocultar contraseña' : 'Mostrar contraseña'}><Icono nombre={ver ? 'ojoNo' : 'ojo'} /></button>
      </span>
    </Campo>
  );
}

export function Segmentado({ opciones, valor, onCambiar, etiqueta }) {
  return (
    <div className="segmentado" role="radiogroup" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button key={o.valor} type="button" role="radio" aria-checked={valor === o.valor} className={valor === o.valor ? 'esta-activo' : ''} onClick={() => onCambiar(o.valor)} style={o.estilo} aria-label={o.aria || undefined}>
          {o.icono && <Icono nombre={o.icono} tamano={16} />}{o.texto}
        </button>
      ))}
    </div>
  );
}

export function Cargando({ texto = 'Cargando…' }) {
  return <div className="cargando" role="status"><span className="spinner" aria-hidden="true" /><span>{texto}</span></div>;
}

export function MensajeError({ texto, onReintentar }) {
  return (
    <div className="alerta alerta--error" role="alert">
      <Icono nombre="alerta" /><p style={{ whiteSpace: 'pre-line' }}>{texto}</p>
      {onReintentar && <button className="btn btn--secundario btn--chico" onClick={onReintentar}>Reintentar</button>}
    </div>
  );
}

export function Alerta({ tono = 'info', icono = 'info', children }) {
  return <div className={`alerta alerta--${tono}`}><Icono nombre={icono} /><div>{children}</div></div>;
}

export function EstadoVacio({ icono = 'bolsa', titulo, texto, accion }) {
  return (
    <div className="estado-vacio">
      <div className="estado-vacio__icono"><Icono nombre={icono} tamano={34} /></div>
      <h2 className="t-h2">{titulo}</h2>
      {texto && <p className="suave">{texto}</p>}
      {accion && <Link to={accion.a} className="btn btn--primario">{accion.texto}</Link>}
    </div>
  );
}

export function SelectorCantidad({ valor, max, onCambiar, chico = false }) {
  return (
    <div className={`cantidad ${chico ? 'cantidad--chica' : ''}`}>
      <button type="button" onClick={() => onCambiar(valor - 1)} disabled={valor <= 1} aria-label="Restar uno">−</button>
      <span aria-live="polite">{valor}</span>
      <button type="button" onClick={() => onCambiar(valor + 1)} disabled={valor >= max} aria-label="Sumar uno">+</button>
    </div>
  );
}

export function FilaTotal({ etiqueta, valor, fuerte = false }) {
  return <div className={`fila-total ${fuerte ? 'fila-total--fuerte' : ''}`}><span>{etiqueta}</span><span>{valor}</span></div>;
}

export function ResumenTotales({ subtotal, envio, total, itbisIncluido, mostrarEnvio = true }) {
  return (
    <div className="totales">
      <FilaTotal etiqueta="Subtotal" valor={moneda(subtotal)} />
      {mostrarEnvio && <FilaTotal etiqueta="Envío" valor={envio > 0 ? moneda(envio) : 'Gratis'} />}
      <hr className="divisor" />
      <FilaTotal etiqueta="Total" valor={moneda(total)} fuerte />
      {itbisIncluido !== undefined && <p className="totales__nota">Incluye ITBIS de {moneda(itbisIncluido)}</p>}
    </div>
  );
}

export function Modal({ abierto, titulo, onCerrar, children, ancho = 460 }) {
  useEffect(() => {
    if (!abierto) return undefined;
    const fn = (e) => { if (e.key === 'Escape') onCerrar(); };
    document.addEventListener('keydown', fn);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', fn); document.body.style.overflow = ''; };
  }, [abierto, onCerrar]);
  if (!abierto) return null;
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="modal__velo" onClick={onCerrar} />
      <div className="modal__caja" style={{ maxWidth: ancho }}>
        <span className="modal__asa" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

export function Avatar({ texto, tamano = 36 }) {
  return <span className="avatar" style={{ width: tamano, height: tamano, fontSize: tamano / 2.6 }}>{texto}</span>;
}
