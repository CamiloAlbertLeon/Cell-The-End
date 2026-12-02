// 10 · Sucursales — mapa (clic en un pin resalta la sucursal) + lista.
import { useState } from 'react';
import { useCargar } from '../hooks/useCargar.js';
import { listarSucursales } from '../services/otrosServicios.js';
import Mapa from '../components/Mapa.jsx';
import Icono from '../components/Icono.jsx';
import { Cargando } from '../components/Comunes.jsx';

export default function Sucursales() {
  const { datos: sucursales, cargando } = useCargar(listarSucursales);
  const [activa, setActiva] = useState(null);
  return (
    <div className="contenedor pagina">
      <div className="cabecera"><h1 className="t-h1">Sucursales</h1><p className="t-peq suave">Visítanos, retira tu pedido, habla sobre financiamiento o recibe asesoría en persona. La instalación del protector de pantalla es gratis.</p></div>
      {cargando && <Cargando />}
      <div className="sucursales">
        <figure className="tarjeta tarjeta--grande mapa-caja"><Mapa sucursales={sucursales || []} activa={activa} onElegir={setActiva} /><figcaption className="t-etq suave">Mapa ilustrativo, no a escala. Toca un punto para ver la sucursal.</figcaption></figure>
        <ul className="col" style={{ gap: 12, listStyle: 'none', margin: 0, padding: 0 }}>
          {(sucursales || []).map((s) => (
            <li key={s.id} className={`tarjeta sucursal ${activa === s.id ? 'esta-activa' : ''}`} onMouseEnter={() => setActiva(s.id)}>
              {s.imagen && <img className="sucursal__foto" src={s.imagen} alt={`Fachada de ${s.nombre}`} loading="lazy" />}
              <h2 className="t-h3">{s.nombre}</h2>
              <p><Icono nombre="pin" tamano={18} />{s.direccion}, {s.ciudad}, {s.provincia}</p>
              <p><Icono nombre="reloj" tamano={18} />{s.horario}</p>
              <p><Icono nombre="telefono" tamano={18} /><a href={`tel:+1${s.telefono.replace(/\D/g, '')}`}>{s.telefono}</a></p>
              <p><Icono nombre="chat" tamano={18} /><a href={`https://wa.me/1${s.whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">WhatsApp {s.whatsapp}</a></p>
            </li>
          ))}
        </ul>
      </div>
      <section className="tarjeta tarjeta--grande">
        <h2 className="t-h2">En todas las sucursales puedes</h2>
        <ul className="servicios">
          {[['bolsa', 'Retirar tus pedidos en línea sin costo'], ['escudo', 'Gestionar garantías y revisiones técnicas'], ['check', 'Probar los equipos antes de comprar'], ['tarjeta', 'Solicitar financiamiento con un asesor']].map(([ic, t]) => <li key={t}><span className="icono-caja icono-caja--morado"><Icono nombre={ic} tamano={18} /></span>{t}</li>)}
        </ul>
      </section>
    </div>
  );
}
