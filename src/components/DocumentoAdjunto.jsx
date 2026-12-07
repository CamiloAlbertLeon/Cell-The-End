// Documento adjunto (hoja de vida, cédula, carta de trabajo): se abre con un
// enlace temporal de la carpeta privada de Supabase, o se descarga (db.json).
import { useState } from 'react';
import { useToast } from '../context/ToastContext.jsx';
import { enlaceDocumento } from '../services/otrosServicios.js';
import Icono from './Icono.jsx';

export default function DocumentoAdjunto({ doc, etiqueta }) {
  const { mostrar } = useToast();
  const [abriendo, setAbriendo] = useState(false);
  if (!doc) return <strong className="t-peq-f">No adjuntó</strong>;
  if (typeof doc === 'string') return <span className="t-peq">{etiqueta ? `${etiqueta}: ` : ''}{doc} <small className="suave">(enviado antes de que se guardaran los archivos)</small></span>;
  async function abrir() {
    const ventana = doc.datos ? null : window.open('', '_blank');
    setAbriendo(true);
    try {
      const url = await enlaceDocumento(doc);
      if (!url) throw new Error('No se encontró el archivo.');
      if (ventana) { ventana.location.href = url; } else {
        const a = document.createElement('a'); a.href = url; a.download = doc.nombre || 'hoja-de-vida'; document.body.appendChild(a); a.click(); a.remove();
      }
    } catch (e) { ventana?.close(); mostrar(e.message, 'error'); }
    setAbriendo(false);
  }
  return (
    <button type="button" className="btn btn--suave btn--chico documento" onClick={abrir} disabled={abriendo} title={doc.nombre}>
      <Icono nombre="recibo" tamano={16} /><span className="documento__nombre">{abriendo ? 'Abriendo…' : (etiqueta || doc.nombre)}</span><small className="suave">{Math.max(1, Math.round((doc.tamano || 0) / 1024))} KB</small>
    </button>
  );
}
