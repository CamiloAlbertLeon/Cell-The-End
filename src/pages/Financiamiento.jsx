// 16 · Planes de financiamiento — conectado con el checkout y con la sucursal.
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useCargar } from '../hooks/useCargar.js';
import { obtenerCatalogo } from '../services/productosService.js';
import { agendarCita, listarPlanes, listarSucursales } from '../services/otrosServicios.js';
import { useCarrito } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { calcularPlan } from '../utils/calculos.js';
import { moneda } from '../utils/formato.js';
import { mascaras, reglas, validar } from '../utils/validacion.js';
import Icono from '../components/Icono.jsx';
import { Campo, Cargando, Chip, Etiqueta, ImagenProducto, Modal } from '../components/Comunes.jsx';

export default function Financiamiento() {
  const [params] = useSearchParams();
  const navegar = useNavigate();
  const { usuario } = useAuth();
  const { items, agregar } = useCarrito();
  const { mostrar } = useToast();
  const { datos: planes, cargando } = useCargar(listarPlanes);
  const { datos: catalogo } = useCargar(() => obtenerCatalogo());
  const { datos: sucursales } = useCargar(listarSucursales);
  const [productoId, setProductoId] = useState(params.get('producto') || '');
  const [varianteId, setVarianteId] = useState(params.get('variante') || '');
  const [planId, setPlanId] = useState('');
  const [sucursalId, setSucursalId] = useState(String(usuario?.sucursalId || 1));
  const [cita, setCita] = useState(false);

  const disponibles = useMemo(() => (catalogo || []).filter((p) => p.stockTotal > 0), [catalogo]);
  useEffect(() => { if (disponibles.length && !productoId) setProductoId(String(disponibles.find((p) => p.nombre === 'Galaxy S25')?.id || disponibles[0].id)); }, [disponibles]); // eslint-disable-line react-hooks/exhaustive-deps
  const producto = disponibles.find((p) => String(p.id) === String(productoId));
  useEffect(() => { if (producto && !producto.variantes.some((v) => String(v.id) === String(varianteId) && v.stock > 0)) setVarianteId(String(producto.variantes.find((v) => v.stock > 0)?.id || '')); }, [producto]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (planes?.length && !planId) setPlanId(String(planes.find((p) => p.meses === 12)?.id || planes[0].id)); }, [planes, planId]);
  const variante = producto?.variantes.find((v) => String(v.id) === String(varianteId));
  const plan = planes?.find((p) => String(p.id) === String(planId));
  const precio = variante?.precio || 0;
  const calc = calcularPlan(precio, plan);
  const ejemplo = 59900;
  const suc = sucursales?.find((s) => String(s.id) === sucursalId);

  function comprarConPlan(p = plan) {
    if (!producto || !variante) return;
    if (!usuario) { navegar(`/login?volver=${encodeURIComponent('/financiamiento')}`); return; }
    if (!items.some((i) => i.varianteId === variante.id)) {
      agregar({ varianteId: variante.id, productoId: producto.id, nombre: producto.nombre, nombreVariante: variante.nombre, marca: producto.marca, categoria: producto.categoria, imagen: variante.imagen || producto.imagenes[0] || null, colorHex: variante.colorHex, precio: variante.precio, stock: variante.stock }, 1);
    }
    navegar(`/checkout?pago=financiamiento&plan=${p.id}`);
  }

  return (
    <>
      <section className="presentacion">
        <div className="contenedor presentacion__grid">
          <div className="col" style={{ gap: 12 }}>
          <Etiqueta tono="morado">Sin tarjeta de crédito</Etiqueta>
          <h1 className="t-display">Planes de financiamiento</h1>
          <p className="t-cuerpo suave" style={{ maxWidth: 680 }}>Llévate tu celular hoy con una inicial y paga el resto en cuotas fijas mensuales. Respuesta en 24 horas.</p>
          </div>
          <img className="presentacion__img" src="img/app/financiamiento.webp" alt="Cuotas fijas mensuales en tu celular" />
        </div>
      </section>
      <div className="contenedor pagina">
        <section className="col" style={{ gap: 16 }}>
          <h2 className="t-h2">Elige tu plan</h2>
          {cargando && <Cargando />}
          <div className="planes">
            {(planes || []).map((p) => {
              const c = calcularPlan(ejemplo, p);
              return (
                <article key={p.id} className={`tarjeta tarjeta--grande plan ${p.destacado ? 'plan--destacado' : ''}`}>
                  <div className="fila entre"><span className="t-micro morado">{p.nombre}</span>{p.destacado && <Etiqueta tono="destacado">Sin intereses</Etiqueta>}</div>
                  <h3 className="t-h1">{p.meses} meses</h3>
                  <div><span className="t-etq suave">Cuota desde</span><div className="fila" style={{ gap: 4, alignItems: 'baseline' }}><strong className="t-precio acento">{moneda(c.cuota)}</strong><span className="t-peq suave">/mes</span></div></div>
                  <hr className="divisor" />
                  <div className="totales">
                    <div className="fila-total"><span>Inicial</span><span>{Math.round(p.inicial * 100)}%</span></div>
                    <div className="fila-total"><span>Recargo total</span><span>{Math.round(p.recargo * 100)}%</span></div>
                    <div className="fila-total"><span>Ejemplo</span><span>Galaxy S25</span></div>
                  </div>
                  <button className={`btn btn--bloque ${p.destacado ? 'btn--acento' : 'btn--secundario'}`} onClick={() => { setPlanId(String(p.id)); document.getElementById('calculadora')?.scrollIntoView({ behavior: 'smooth' }); }}>Elegir plan</button>
                </article>
              );
            })}
          </div>
          <p className="t-etq suave">Cuotas de referencia calculadas sobre un Galaxy S25 de RD$59,900. Toda solicitud está sujeta a aprobación.</p>
        </section>

        <div className="dos-col dos-col--380">
          <section className="tarjeta tarjeta--grande" id="calculadora">
            <h2 className="t-h2">Calcula tu cuota</h2>
            <div className="campos">
              <Campo etiqueta="Producto"><select value={productoId} onChange={(e) => setProductoId(e.target.value)}>{disponibles.map((p) => <option key={p.id} value={p.id}>{p.marca} {p.nombre}</option>)}</select></Campo>
              <Campo etiqueta="Opción"><select value={varianteId} onChange={(e) => setVarianteId(e.target.value)}>{(producto?.variantes || []).filter((v) => v.stock > 0).map((v) => <option key={v.id} value={v.id}>{v.nombre} — {moneda(v.precio)}</option>)}</select></Campo>
            </div>
            {producto && <div className="producto-mini"><ImagenProducto src={variante?.imagen || producto.imagenes[0]} mini /><div className="col" style={{ gap: 0, flex: 1 }}><strong className="t-peq-f">{producto.nombre} · {variante?.nombre}</strong><span className="t-etq suave">Precio al contado {moneda(precio)}</span></div></div>}
            <div className="col" style={{ gap: 8 }}><span className="t-peq-f">Plazo</span><div className="chips">{(planes || []).map((p) => <Chip key={p.id} activo={String(p.id) === planId} onClick={() => setPlanId(String(p.id))}>{p.meses} meses</Chip>)}</div></div>
            {plan && (
              <div className="calculo">
                <div><span className="t-etq">Inicial ({Math.round(plan.inicial * 100)}%)</span><strong className="t-precio">{moneda(calc.inicial)}</strong></div>
                <div><span className="t-etq">Cuota mensual · {plan.meses} meses</span><strong className="t-precio-g">{moneda(calc.cuota)}</strong></div>
                <div><span className="t-etq">Total a pagar</span><strong className="t-precio">{moneda(calc.totalFinanciado)}</strong></div>
              </div>
            )}
            <button className="btn btn--acento" onClick={() => comprarConPlan()} disabled={!variante}>Comprar con este plan</button>
            <p className="t-etq suave">Te lleva al checkout con el plan de {plan?.meses} meses ya elegido en "Forma de pago".</p>
          </section>
          <div className="col" style={{ gap: 20 }}>
            <section className="tarjeta tarjeta--grande">
              <h2 className="t-h3">Requisitos</h2>
              <ul className="lista-check">{['Cédula de identidad vigente', 'Ser mayor de 18 años', 'Carta de trabajo o comprobante de ingresos', 'Una cuenta bancaria para el débito'].map((t) => <li key={t}><span className="check-circulo"><Icono nombre="check" tamano={14} grosor={2.5} /></span>{t}</li>)}</ul>
            </section>
            <section className="tarjeta tarjeta--grande">
              <h2 className="t-h3">Cómo funciona</h2>
              <ol className="pasos-lista">{['Elige tu celular y el plazo', 'Envía la solicitud en línea o en tu sucursal', 'Te respondemos en 24 horas', 'Paga la inicial y llévatelo'].map((t, i) => <li key={t}><span className="paso__numero">{i + 1}</span>{t}</li>)}</ol>
            </section>
            <section className="tarjeta tarjeta--grande">
              <div className="fila"><span className="icono-caja icono-caja--morado"><Icono nombre="chat" tamano={20} grosor={2} /></span><h2 className="t-h3">Habla con tu sucursal</h2></div>
              <p className="t-peq suave">Un asesor de financiamiento te explica los planes, los requisitos y el estado de tu solicitud.</p>
              <Campo etiqueta="Sucursal"><select value={sucursalId} onChange={(e) => setSucursalId(e.target.value)}>{(sucursales || []).map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}</select></Campo>
              <a className="btn btn--acento btn--bloque" href={`https://wa.me/1${(suc?.whatsapp || '8295250101').replace(/\D/g, '')}?text=${encodeURIComponent(`Hola, quiero información sobre los planes de financiamiento en ${suc?.nombre || 'Cel The End'}.`)}`} target="_blank" rel="noreferrer">Escribir por WhatsApp</a>
              <div className="fila" style={{ flexWrap: 'nowrap' }}>
                <a className="btn btn--secundario" style={{ flex: 1 }} href={`tel:+1${(suc?.telefono || '8095250101').replace(/\D/g, '')}`}>Llamar</a>
                <button className="btn btn--suave" style={{ flex: 1 }} onClick={() => setCita(true)}>Agendar visita</button>
              </div>
              <span className="t-etq suave">{suc?.horario} · {suc?.telefono}</span>
            </section>
          </div>
        </div>
      </div>
      <ModalCita abierto={cita} onCerrar={() => setCita(false)} sucursal={suc} usuario={usuario} onListo={() => { setCita(false); mostrar('Visita agendada. Te esperamos en la sucursal.'); }} />
    </>
  );
}

function ModalCita({ abierto, onCerrar, sucursal, usuario, onListo }) {
  const manana = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [f, setF] = useState({ nombre: usuario?.nombre || '', telefono: usuario?.telefono || '', fecha: manana, hora: '10:00', motivo: 'Financiamiento' });
  const [e, setE] = useState({});
  const [enviando, setEnviando] = useState(false);
  async function enviar(ev) {
    ev.preventDefault();
    const er = validar(f, { nombre: [reglas.nombre], telefono: [reglas.telefono], fecha: [reglas.requerido], hora: [reglas.requerido] }); setE(er);
    if (Object.keys(er).length) return;
    setEnviando(true);
    try { await agendarCita({ ...f, usuarioId: usuario?.id || null, correo: usuario?.correo || null, sucursalId: sucursal?.id }); onListo(); } finally { setEnviando(false); }
  }
  return (
    <Modal abierto={abierto} titulo="Agendar visita" onCerrar={onCerrar}>
      <form className="col" style={{ gap: 14 }} onSubmit={enviar} noValidate>
        <div className="cabecera"><h2 className="t-h2">Agendar visita</h2><p className="t-peq suave">{sucursal?.nombre} · {sucursal?.direccion}</p></div>
        <div className="campos">
          <Campo etiqueta="Nombre" error={e.nombre} className="ancho-total"><input value={f.nombre} onChange={(x) => setF({ ...f, nombre: x.target.value })} /></Campo>
          <Campo etiqueta="Teléfono" error={e.telefono} className="ancho-total"><input inputMode="tel" value={f.telefono} onChange={(x) => setF({ ...f, telefono: mascaras.telefono(x.target.value) })} /></Campo>
          <Campo etiqueta="Fecha" error={e.fecha}><input type="date" min={manana} value={f.fecha} onChange={(x) => setF({ ...f, fecha: x.target.value })} /></Campo>
          <Campo etiqueta="Hora" error={e.hora}><select value={f.hora} onChange={(x) => setF({ ...f, hora: x.target.value })}>{['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'].map((h) => <option key={h}>{h}</option>)}</select></Campo>
          <Campo etiqueta="Motivo" className="ancho-total"><select value={f.motivo} onChange={(x) => setF({ ...f, motivo: x.target.value })}>{['Financiamiento', 'Estado de mi solicitud', 'Comprar en persona', 'Garantía'].map((m) => <option key={m}>{m}</option>)}</select></Campo>
        </div>
        <div className="modal__acciones"><button type="button" className="btn btn--secundario" onClick={onCerrar}>Cancelar</button><button className="btn btn--primario" disabled={enviando}>{enviando ? 'Agendando…' : 'Agendar visita'}</button></div>
      </form>
    </Modal>
  );
}
