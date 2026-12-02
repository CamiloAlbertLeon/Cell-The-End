// 11 · Soporte — canales generales (sin "En persona") y preguntas frecuentes.
import { Link } from 'react-router-dom';
import { CORREO_SOPORTE, COSTO_ENVIO, ENVIO_GRATIS_DESDE, HORARIO, TELEFONO_TIENDA, WHATSAPP_TIENDA } from '../services/config.js';
import { moneda } from '../utils/formato.js';
import Icono from '../components/Icono.jsx';

const FAQ = [
  ['Compras y pagos', [
    ['¿Cómo compro en línea?', 'Elige el producto, selecciona la variante (color o capacidad), agrégalo al carrito y pulsa "Continuar con la compra". Completa tus datos, elige cómo recibirlo y la forma de pago.'],
    ['¿Qué formas de pago aceptan?', 'Al contado con tarjeta de crédito o débito, o con financiamiento en cuotas.'],
    ['¿Los precios incluyen ITBIS?', 'Sí. Todos los precios mostrados ya incluyen el ITBIS (18 %).'],
    ['Mi pedido aparece como "Pendiente de pago", ¿qué hago?', 'Entra a "Mis pedidos", abre el pedido y pulsa "Pagar".'],
  ]],
  ['Financiamiento', [
    ['¿Necesito tarjeta de crédito para financiar?', 'No. Pagas una inicial y el resto en cuotas fijas mensuales que se debitan de tu cuenta bancaria.'],
    ['¿Qué documentos necesito?', 'Cédula vigente, carta de trabajo o comprobante de ingresos y una cuenta bancaria. Todo se envía desde el checkout.'],
    ['¿Cuánto tarda la aprobación?', 'Hasta 24 horas. Te avisamos en Notificaciones y puedes ver el estado en "Mis pedidos".'],
  ]],
  ['Entregas', [
    ['¿Cuánto cuesta el envío?', `El envío a domicilio cuesta ${moneda(COSTO_ENVIO)} y es gratis en compras desde ${moneda(ENVIO_GRATIS_DESDE)}. Retirar en sucursal siempre es gratis.`],
    ['¿Cuánto tarda en llegar mi pedido?', 'Los envíos llegan en 1 a 3 días hábiles. Los retiros en sucursal están listos en 24 horas.'],
    ['¿Qué necesito para retirar en sucursal?', 'Tu código de pedido (ej. CTE-261130-1234) y tu cédula.'],
  ]],
  ['Garantía y devoluciones', [
    ['¿Qué garantía tienen los equipos?', 'Los equipos nuevos tienen 12 meses de garantía por defectos de fábrica. Los accesorios, entre 30 días y 6 meses.'],
    ['¿Puedo devolver un producto?', 'Sí, dentro de los 7 días siguientes a la entrega, sin uso y con su caja y accesorios completos.'],
    ['¿La garantía cubre pantallas rotas o daños por agua?', 'No. Cubre defectos de fábrica. Golpes y líquidos se revisan como servicio técnico con costo.'],
  ]],
];

export default function Soporte() {
  return (
    <div className="contenedor angosto pagina">
      <div className="cabecera-ilustrada"><img src="img/app/soporte.webp" alt="" /><div className="cabecera"><h1 className="t-h1">Soporte</h1><p className="t-peq suave">¿Tienes dudas? Revisa las preguntas frecuentes o escríbenos. El soporte atiende a todas las sucursales.</p></div></div>
      <ul className="canales">
        <li className="tarjeta"><span className="icono-caja"><Icono nombre="chat" tamano={22} /></span><strong className="t-peq-f">WhatsApp</strong><a className="t-etq" href={`https://wa.me/1${WHATSAPP_TIENDA.replace(/\D/g, '')}`} target="_blank" rel="noreferrer">{WHATSAPP_TIENDA}</a><span className="t-etq suave">Respuesta en minutos</span></li>
        <li className="tarjeta"><span className="icono-caja"><Icono nombre="telefono" tamano={22} /></span><strong className="t-peq-f">Teléfono</strong><a className="t-etq" href={`tel:+1${TELEFONO_TIENDA.replace(/\D/g, '')}`}>{TELEFONO_TIENDA}</a><span className="t-etq suave">{HORARIO}</span></li>
        <li className="tarjeta"><span className="icono-caja"><Icono nombre="correo" tamano={22} /></span><strong className="t-peq-f">Correo</strong><a className="t-etq" href={`mailto:${CORREO_SOPORTE}`}>{CORREO_SOPORTE}</a><span className="t-etq suave">Respuesta en 24 horas</span></li>
      </ul>
      <section className="col" style={{ gap: 20 }}>
        <h2 className="t-h2">Preguntas frecuentes</h2>
        {FAQ.map(([g, items], gi) => (
          <div key={g} className="col" style={{ gap: 8 }}>
            <h3 className="t-micro morado">{g}</h3>
            {items.map(([q, r], i) => <details key={q} className="faq" open={gi === 0 && i === 0}><summary className="t-fuerte">{q}</summary><p className="t-peq suave">{r}</p></details>)}
          </div>
        ))}
        <p className="t-peq suave">¿Quieres hablar en persona? Visita cualquiera de nuestras <Link to="/sucursales">sucursales</Link>.</p>
      </section>
    </div>
  );
}
