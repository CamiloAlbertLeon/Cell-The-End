// 07 · Checkout (contado y financiamiento)
// Paso 3 "Forma de pago": Contado → datos de tarjeta · Financiamiento → plazo + solicitud.
// PAGO SIMULADO: no se cobra nada. De la tarjeta, cédula y cuenta solo se guardan
// los últimos dígitos (db.json se sube a GitHub).
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useCarrito } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCargar } from '../hooks/useCargar.js';
import { listarPlanes, listarSucursales, revisarDocumento, guardarDocumento } from '../services/otrosServicios.js';
import { useToast } from '../context/ToastContext.jsx';
import { crearPedido, pagarPedido } from '../services/pedidosService.js';
import { validarCupon } from '../services/anunciosService.js';
import { obtenerCatalogo } from '../services/productosService.js';
import { CATEGORIAS } from '../services/config.js';
import { calcularPlan, calcularTotales } from '../utils/calculos.js';
import { moneda, enmascarar } from '../utils/formato.js';
import { reglas, validar, mascaras } from '../utils/validacion.js';
import Icono from '../components/Icono.jsx';
import { Alerta, Campo, Chip, FilaTotal, ImagenProducto, MensajeError } from '../components/Comunes.jsx';

const BANCOS = ['Banreservas', 'Banco Popular', 'BHD', 'Scotiabank', 'Banco Santa Cruz', 'APAP', 'Banco Caribe', 'Otro'];
const wa = (n, txt) => `https://wa.me/1${n.replace(/\D/g, '')}?text=${encodeURIComponent(txt)}`;

function Paso({ n, titulo, children }) {
  return <section className="tarjeta paso"><h2 className="paso__titulo"><span className="paso__numero">{n}</span><span className="t-h3">{titulo}</span></h2>{children}</section>;
}
function Opcion({ activa, icono, titulo, sub, onClick }) {
  return (
    <button type="button" className={`opcion ${activa ? 'esta-activa' : ''}`} onClick={onClick} aria-pressed={activa}>
      <span className="opcion__radio" /><Icono nombre={icono} tamano={22} className="acento" />
      <span className="opcion__texto"><strong className="t-peq-f">{titulo}</strong><small className="t-etq suave">{sub}</small></span>
    </button>
  );
}
function Grupo({ icono, titulo, sub, children }) {
  return (
    <div className="grupo">
      <div className="grupo__cabeza"><span className="icono-caja icono-caja--blanca"><Icono nombre={icono} tamano={18} /></span><div><strong className="t-peq-f">{titulo}</strong>{sub && <span className="t-etq suave">{sub}</span>}</div></div>
      {children}
    </div>
  );
}
// Varios archivos (fotos de la cédula, carta de trabajo). Se suben al confirmar.
function Archivos({ titulo, sub, archivos, max = 2, error, onCambiar }) {
  const { mostrar } = useToast();
  function elegir(lista) {
    const nuevos = [];
    for (const a of lista) {
      const problema = revisarDocumento(a);
      if (problema) { mostrar(`${a.name}: ${problema}`, 'error'); continue; }
      nuevos.push(a);
    }
    const todos = [...archivos, ...nuevos].slice(0, max);
    if (archivos.length + nuevos.length > max) mostrar(`Máximo ${max} archivos aquí.`, 'error');
    onCambiar(todos);
  }
  return (
    <div className="col" style={{ gap: 6 }}>
      <label className={`subir ${error ? 'subir--error' : ''}`}>
        <Icono nombre={archivos.length ? 'check' : 'subir'} tamano={20} className="acento" />
        <span className="subir__texto"><strong className="t-peq-f">{titulo}</strong><small className="t-etq suave">{archivos.length ? `${archivos.length} de ${max} archivo${max > 1 ? 's' : ''}` : sub}</small></span>
        <span className="btn btn--suave btn--chico">{archivos.length >= max ? 'Completo' : archivos.length ? 'Agregar otro' : 'Subir'}</span>
        <input type="file" multiple={max > 1} disabled={archivos.length >= max} accept="image/*,application/pdf" className="sr-only" onChange={(e) => { elegir([...(e.target.files || [])]); e.target.value = ''; }} />
      </label>
      {archivos.length > 0 && (
        <ul className="archivos-elegidos">
          {archivos.map((a, i) => (
            <li key={`${a.name}-${i}`}><Icono nombre="recibo" tamano={16} /><span>{a.name}</span><small className="suave">{Math.max(1, Math.round(a.size / 1024))} KB</small>
              <button type="button" className="btn-icono" aria-label={`Quitar ${a.name}`} onClick={() => onCambiar(archivos.filter((_, j) => j !== i))}><Icono nombre="cerrar" tamano={14} grosor={2.4} /></button></li>
          ))}
        </ul>
      )}
      {error && <span className="campo__error">{error}</span>}
    </div>
  );
}

export default function Checkout() {
  const { items, vaciar } = useCarrito();
  const { usuario } = useAuth();
  const navegar = useNavigate();
  const [params] = useSearchParams();
  const { datos: sucursales } = useCargar(listarSucursales);
  const { datos: planes } = useCargar(listarPlanes);
  const { datos: catalogo } = useCargar(obtenerCatalogo);
  const [cuponTxt, setCuponTxt] = useState(() => params.get('cupon') || '');
  const [cupon, setCupon] = useState(null);
  const [cuponMsg, setCuponMsg] = useState('');

  const [f, setF] = useState(() => ({
    nombre: usuario?.nombre || '', telefono: usuario?.telefono || '', correo: usuario?.correo || '',
    metodo: 'retiro', sucursalId: usuario?.sucursalId ? String(usuario.sucursalId) : '',
    direccion: usuario?.direccion?.direccion || '', ciudad: usuario?.direccion?.ciudad || '', referencia: usuario?.direccion?.referencia || '',
    pago: params.get('pago') === 'financiamiento' ? 'financiamiento' : 'contado',
    tarjeta: '', nombreTarjeta: '', vencimiento: '', cvv: '',
    planId: params.get('plan') || '',
    cedula: '', vencCedula: '', fotosCedula: [], residencia: usuario?.direccion?.direccion || '', ciudadRes: usuario?.direccion?.ciudad || '', provincia: '', vivienda: 'Propia',
    situacion: 'Empleado', trabajo: '', ingreso: '', tiempo: '', cartas: [],
    banco: '', tipoCuenta: 'Ahorro', cuenta: '', titular: '', autorizo: false,
  }));
  const [errores, setErrores] = useState({});
  const [procesando, setProcesando] = useState(false);
  const [errorPago, setErrorPago] = useState('');
  const set = (k, mascara) => (e) => setF((x) => ({ ...x, [k]: mascara ? mascara(e.target.value) : e.target.value }));
  const fin = f.pago === 'financiamiento';

  useEffect(() => { if (planes?.length && !f.planId) setF((x) => ({ ...x, planId: String(planes.find((p) => p.meses === 12)?.id || planes[0].id) })); }, [planes]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = planes?.find((p) => String(p.id) === String(f.planId));
  // Categoría de cada artículo (para saber a cuáles aplica el cupón)
  const itemsCat = items.map((i) => ({ ...i, categoria: i.categoria || catalogo?.find((p) => String(p.id) === String(i.productoId))?.categoria }));
  const totales = calcularTotales(itemsCat, f.metodo, cupon);
  async function aplicarCupon() {
    setCuponMsg('');
    try {
      const c = await validarCupon(cuponTxt);
      const prueba = calcularTotales(itemsCat, f.metodo, c);
      if (!prueba.descuento) { setCupon(null); setCuponMsg(`El cupón ${c.codigo} solo aplica a ${CATEGORIAS.find((x) => x.id === c.aplicaA)?.nombre.toLowerCase() || 'otros productos'}.`); return; }
      setCupon(c); setCuponTxt(c.codigo);
    } catch (err) { setCupon(null); setCuponMsg(err.message); }
  }
  const calc = useMemo(() => calcularPlan(totales.total, plan), [totales.total, plan]);
  const suc = sucursales?.find((s) => String(s.id) === String(f.sucursalId)) || sucursales?.[0];

  if (!items.length && !procesando) return <Navigate to="/carrito" replace />;

  function esquema() {
    const e = { nombre: [reglas.nombre], telefono: [reglas.telefono], correo: [reglas.correo] };
    if (f.metodo === 'retiro') e.sucursalId = [(v) => (v ? '' : 'Elige una sucursal.')];
    else { e.direccion = [reglas.requerido]; e.ciudad = [reglas.requerido]; }
    if (!fin) Object.assign(e, { tarjeta: [reglas.tarjeta], nombreTarjeta: [reglas.nombre], vencimiento: [reglas.vencimientoTarjeta], cvv: [reglas.cvv] });
    else Object.assign(e, {
      fotosCedula: [(v) => (v?.length ? '' : 'Sube la foto de tu cédula (frente y reverso).')],
      cedula: [reglas.cedula], vencCedula: [reglas.requerido, (v) => (new Date(v) > new Date() ? '' : 'La cédula debe estar vigente.')],
      residencia: [reglas.requerido], ciudadRes: [reglas.requerido], provincia: [reglas.requerido],
      trabajo: [reglas.requerido], ingreso: [reglas.numeroPositivo], tiempo: [reglas.requerido],
      banco: [reglas.requerido], cuenta: [(v) => (String(v).replace(/\D/g, '').length >= 6 ? '' : 'Número de cuenta no válido.')], titular: [reglas.nombre],
      autorizo: [(v) => (v ? '' : 'Debes autorizar el débito de las cuotas.')],
    });
    return e;
  }

  async function pagar(e) {
    e.preventDefault();
    if (fin && !usuario) return;
    const er = validar(f, esquema()); setErrores(er);
    if (Object.keys(er).length) { document.querySelector('.campo--error, .campo__error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    setProcesando(true); setErrorPago('');
    let pedido = null;
    try {
      // Documentos del financiamiento: se suben a la carpeta privada antes de crear el pedido
      let fotosCedula = [], cartas = [];
      if (fin) {
        fotosCedula = await Promise.all(f.fotosCedula.map((a) => guardarDocumento(a, 'cedula')));
        cartas = await Promise.all(f.cartas.map((a) => guardarDocumento(a, 'ingresos')));
      }
      pedido = await crearPedido({
        clienteId: usuario?.id ?? null,
        cliente: { nombre: f.nombre.trim(), telefono: f.telefono.trim(), correo: f.correo.trim() },
        entrega: f.metodo === 'retiro' ? { metodo: 'retiro', sucursalId: Number(f.sucursalId) } : { metodo: 'domicilio', direccion: f.direccion.trim(), ciudad: f.ciudad.trim(), referencia: f.referencia.trim() },
        items,
        pago: fin ? { metodo: 'financiamiento', ultimos4: null } : { metodo: 'tarjeta', ultimos4: f.tarjeta.replace(/\D/g, '').slice(-4) },
        plan: fin ? plan : null,
        cupon: totales.descuento ? cupon.codigo : null,
        solicitante: fin ? {
          cedula: enmascarar(f.cedula, 3), vencimientoCedula: f.vencCedula.slice(0, 7), fotosCedula,
          ciudad: f.ciudadRes, provincia: f.provincia, vivienda: f.vivienda, situacionLaboral: f.situacion, lugarTrabajo: f.trabajo,
          ingresoMensual: Number(f.ingreso), tiempoEmpleo: f.tiempo, comprobantesIngreso: cartas,
          banco: f.banco, tipoCuenta: f.tipoCuenta, cuenta: enmascarar(f.cuenta, 4), titular: f.titular,
        } : null,
      });
      await new Promise((r) => setTimeout(r, 900)); // la "pasarela" tarda un poco
      await pagarPedido(pedido.id);
      vaciar();
      navegar(`/pedido/${pedido.id}/confirmacion`, { replace: true });
    } catch (err) {
      if (pedido) { vaciar(); navegar(`/pedido/${pedido.id}/confirmacion`, { replace: true }); }
      else { setErrorPago(err.message); setProcesando(false); }
    }
  }

  const E = errores;
  return (
    <div className="contenedor pagina">
      <div className="cabecera"><Link to="/carrito" className="fila t-peq-f" style={{ gap: 6 }}><Icono nombre="atras" tamano={16} grosor={2} />Volver al carrito</Link><h1 className="t-h1">Finalizar compra</h1></div>
      <form className="dos-col" onSubmit={pagar} noValidate>
        <div className="col" style={{ gap: 18, minWidth: 0 }}>
          <Paso n={1} titulo="Tus datos">
            <div className="campos">
              <Campo etiqueta="Nombre completo" error={E.nombre}><input autoComplete="name" value={f.nombre} onChange={set('nombre')} /></Campo>
              <Campo etiqueta="Teléfono" error={E.telefono}><input inputMode="tel" autoComplete="tel" value={f.telefono} onChange={set('telefono', mascaras.telefono)} placeholder="809-555-1234" /></Campo>
              <Campo etiqueta="Correo electrónico" error={E.correo} className="ancho-total"><input type="email" autoComplete="email" value={f.correo} onChange={set('correo')} /></Campo>
            </div>
          </Paso>

          <Paso n={2} titulo="Entrega">
            <div className="opciones">
              <Opcion activa={f.metodo === 'retiro'} icono="tienda" titulo="Retiro en sucursal" sub="Gratis · listo en 24 horas" onClick={() => setF({ ...f, metodo: 'retiro' })} />
              <Opcion activa={f.metodo === 'domicilio'} icono="camion" titulo="Envío a domicilio" sub={`${calcularTotales(items, 'domicilio').envio ? moneda(calcularTotales(items, 'domicilio').envio) : 'Gratis'} · 1 a 3 días hábiles`} onClick={() => setF({ ...f, metodo: 'domicilio' })} />
            </div>
            {f.metodo === 'retiro' ? (
              <Campo etiqueta="Sucursal" error={E.sucursalId}>
                <select value={f.sucursalId} onChange={set('sucursalId')}><option value="">Selecciona una sucursal…</option>{(sucursales || []).map((s) => <option key={s.id} value={s.id}>{s.nombre} — {s.direccion}</option>)}</select>
              </Campo>
            ) : (
              <div className="campos">
                <Campo etiqueta="Dirección" error={E.direccion} className="ancho-total"><input autoComplete="street-address" value={f.direccion} onChange={set('direccion')} placeholder="Calle, número y sector" /></Campo>
                <Campo etiqueta="Ciudad" error={E.ciudad}><input value={f.ciudad} onChange={set('ciudad')} /></Campo>
                <Campo etiqueta="Referencia (opcional)"><input value={f.referencia} onChange={set('referencia')} placeholder="Ej.: frente al parque" /></Campo>
              </div>
            )}
          </Paso>

          <Paso n={3} titulo="Forma de pago">
            <div className="opciones">
              <Opcion activa={!fin} icono="tarjeta" titulo="Contado" sub={`Pagas todo hoy · ${moneda(totales.total)}`} onClick={() => setF({ ...f, pago: 'contado' })} />
              <Opcion activa={fin} icono="grafico" titulo="Financiamiento" sub={planes ? `Desde ${moneda(Math.min(...planes.map((p) => calcularPlan(totales.total, p).cuota)))}/mes` : 'Cuotas fijas'} onClick={() => setF({ ...f, pago: 'financiamiento' })} />
            </div>

            {!fin && (
              <div className="col" style={{ gap: 14 }}>
                <div className="fila" style={{ gap: 8 }}><Icono nombre="tarjeta" className="acento" /><strong className="t-peq-f">Tarjeta de crédito o débito</strong>{['VISA', 'Mastercard', 'AMEX'].map((m) => <span key={m} className="marca-tarjeta">{m}</span>)}</div>
                <div className="campos">
                  <Campo etiqueta="Número de tarjeta" error={E.tarjeta} className="ancho-total"><input inputMode="numeric" autoComplete="off" value={f.tarjeta} onChange={set('tarjeta', mascaras.tarjeta)} placeholder="0000 0000 0000 0000" /></Campo>
                  <Campo etiqueta="Nombre como aparece en la tarjeta" error={E.nombreTarjeta} className="ancho-total"><input autoComplete="off" value={f.nombreTarjeta} onChange={set('nombreTarjeta')} placeholder="Nombre y apellido" /></Campo>
                  <Campo etiqueta="Vencimiento" error={E.vencimiento}><input inputMode="numeric" autoComplete="off" value={f.vencimiento} onChange={set('vencimiento', mascaras.vencimiento)} placeholder="MM/AA" /></Campo>
                  <Campo etiqueta="Código de seguridad (CVV)" error={E.cvv}><input inputMode="numeric" autoComplete="off" type="password" value={f.cvv} onChange={set('cvv', (v) => mascaras.soloNumeros(v, 4))} placeholder="•••" /></Campo>
                </div>
                <div className="nota-privacidad"><Icono nombre="candado" tamano={18} /><span>Pago seguro y cifrado. No guardamos los datos completos de tu tarjeta.</span></div>
              </div>
            )}

            {fin && !usuario && (
              <Alerta tono="info" icono="usuario">Para financiar necesitas una cuenta, así te avisamos cuando se apruebe. <Link to="/login?volver=%2Fcheckout%3Fpago%3Dfinanciamiento">Inicia sesión</Link> o <Link to="/registro?volver=%2Fcheckout%3Fpago%3Dfinanciamiento">crea una cuenta</Link>.</Alerta>
            )}

            {fin && usuario && (
              <div className="col" style={{ gap: 16 }}>
                <div className="col" style={{ gap: 8 }}>
                  <span className="t-peq-f">Plazo</span>
                  <div className="chips">{(planes || []).map((p) => <Chip key={p.id} activo={String(p.id) === String(f.planId)} onClick={() => setF({ ...f, planId: String(p.id) })}>{p.meses} meses{p.recargo === 0 ? ' · 0%' : ''}</Chip>)}</div>
                </div>
                {plan && (
                  <div className="calculo">
                    <div><span className="t-etq">Inicial hoy ({Math.round(plan.inicial * 100)}%)</span><strong className="t-precio">{moneda(calc.inicial)}</strong></div>
                    <div><span className="t-etq">{plan.meses} cuotas de</span><strong className="t-precio-g">{moneda(calc.cuota)}</strong></div>
                    <div><span className="t-etq">Total financiado</span><strong className="t-precio">{moneda(calc.totalFinanciado)}</strong></div>
                  </div>
                )}
                <div className="cabecera"><h3 className="t-h3">Datos para tu solicitud</h3><p className="t-peq suave">Los usamos solo para evaluar tu financiamiento.</p></div>
                <Grupo icono="cedula" titulo="Cédula de identidad" sub="Debe estar vigente">
                  <div className="campos">
                    <Campo etiqueta="Número de cédula" error={E.cedula}><input inputMode="numeric" autoComplete="off" value={f.cedula} onChange={set('cedula', mascaras.cedula)} placeholder="000-0000000-0" /></Campo>
                    <Campo etiqueta="Fecha de vencimiento" error={E.vencCedula}><input type="date" value={f.vencCedula} onChange={set('vencCedula')} /></Campo>
                  </div>
                  <Archivos titulo="Foto de la cédula" sub="Frente y reverso · imagen o PDF, máximo 5 MB cada uno" archivos={f.fotosCedula} max={2} error={E.fotosCedula} onCambiar={(l) => { setF({ ...f, fotosCedula: l }); if (l.length) setErrores((er) => ({ ...er, fotosCedula: '' })); }} />
                </Grupo>
                <Grupo icono="casa" titulo="Lugar de residencia">
                  <div className="campos">
                    <Campo etiqueta="Dirección" error={E.residencia} className="ancho-total"><input value={f.residencia} onChange={set('residencia')} placeholder="Calle, número y sector" /></Campo>
                    <Campo etiqueta="Ciudad" error={E.ciudadRes}><input value={f.ciudadRes} onChange={set('ciudadRes')} /></Campo>
                    <Campo etiqueta="Provincia" error={E.provincia}><input value={f.provincia} onChange={set('provincia')} placeholder="Ej.: Monseñor Nouel" /></Campo>
                  </div>
                  <div className="col" style={{ gap: 6 }}><span className="t-peq-f">Tipo de vivienda</span><div className="chips">{['Propia', 'Alquilada', 'Familiar'].map((v) => <Chip key={v} activo={f.vivienda === v} onClick={() => setF({ ...f, vivienda: v })}>{v}</Chip>)}</div></div>
                </Grupo>
                <Grupo icono="maletin" titulo="Fuente de ingresos">
                  <div className="col" style={{ gap: 6 }}><span className="t-peq-f">Situación laboral</span><div className="chips">{['Empleado', 'Independiente', 'Pensionado', 'Otro'].map((v) => <Chip key={v} activo={f.situacion === v} onClick={() => setF({ ...f, situacion: v })}>{v}</Chip>)}</div></div>
                  <div className="campos">
                    <Campo etiqueta={f.situacion === 'Independiente' ? 'Negocio o actividad' : 'Lugar de trabajo'} error={E.trabajo}><input value={f.trabajo} onChange={set('trabajo')} placeholder="Nombre de la empresa" /></Campo>
                    <Campo etiqueta="Ingreso mensual (RD$)" error={E.ingreso}><input type="number" min="0" inputMode="numeric" value={f.ingreso} onChange={set('ingreso')} placeholder="0" /></Campo>
                    <Campo etiqueta="Tiempo en el empleo" error={E.tiempo} className="ancho-total"><input value={f.tiempo} onChange={set('tiempo')} placeholder="Ej.: 2 años" /></Campo>
                  </div>
                  <Archivos titulo="Carta de trabajo o comprobante de ingresos (opcional)" sub="PDF o imagen · máximo 5 MB, hasta 3 archivos" archivos={f.cartas} max={3} onCambiar={(l) => setF({ ...f, cartas: l })} />
                </Grupo>
                <Grupo icono="banco" titulo="Cuenta bancaria" sub="Para el débito automático de las cuotas">
                  <div className="campos">
                    <Campo etiqueta="Banco" error={E.banco}><select value={f.banco} onChange={set('banco')}><option value="">Selecciona tu banco</option>{BANCOS.map((b) => <option key={b}>{b}</option>)}</select></Campo>
                    <Campo etiqueta="Número de cuenta" error={E.cuenta}><input inputMode="numeric" autoComplete="off" value={f.cuenta} onChange={set('cuenta', (v) => v.replace(/[^\d-]/g, '').slice(0, 20))} placeholder="000-000000-0" /></Campo>
                  </div>
                  <div className="col" style={{ gap: 6 }}><span className="t-peq-f">Tipo de cuenta</span><div className="chips">{['Ahorro', 'Corriente'].map((v) => <Chip key={v} activo={f.tipoCuenta === v} onClick={() => setF({ ...f, tipoCuenta: v })}>{v}</Chip>)}</div></div>
                  <Campo etiqueta="Titular de la cuenta" error={E.titular}><input value={f.titular} onChange={set('titular')} placeholder="Igual que en la cédula" /></Campo>
                  <label className="casilla"><input type="checkbox" checked={f.autorizo} onChange={(e) => setF({ ...f, autorizo: e.target.checked })} />Autorizo el débito automático de las cuotas mensuales</label>
                  {E.autorizo && <span className="campo__error">{E.autorizo}</span>}
                </Grupo>
                <div className="nota-privacidad"><Icono nombre="candado" tamano={18} /><span>Tus datos están protegidos y solo se usan para evaluar tu crédito.</span></div>
                <Alerta tono="aviso" icono="info">Revisamos tu solicitud en hasta 24 horas y te avisamos en Notificaciones. Al retirar, presenta tu cédula original.</Alerta>
                <div className="contacto-sucursal">
                  <span className="icono-caja icono-caja--morado"><Icono nombre="chat" tamano={20} grosor={2} /></span>
                  <div className="col" style={{ gap: 0, flex: 1 }}><strong className="t-peq-f">¿Dudas sobre el financiamiento?</strong><span className="t-etq suave">Habla con un asesor de {suc?.nombre || 'tu sucursal'} antes de enviar tu solicitud.</span></div>
                  <div className="fila" style={{ gap: 8 }}>
                    <a className="btn btn--acento btn--chico" href={wa(suc?.whatsapp || '8295250101', `Hola, tengo dudas sobre el financiamiento de mi compra en ${suc?.nombre || 'Cel The End'}.`)} target="_blank" rel="noreferrer">WhatsApp</a>
                    <a className="btn btn--secundario btn--chico" href={`tel:+1${(suc?.telefono || '8095250101').replace(/\D/g, '')}`}>Llamar</a>
                  </div>
                </div>
              </div>
            )}
          </Paso>
        </div>

        <aside className="tarjeta pegajoso">
          <h2 className="t-h3">Tu pedido</h2>
          <ul className="resumen-items">
            {items.map((i) => (
              <li key={i.varianteId}>
                <span className="resumen-items__img"><ImagenProducto src={i.imagen} mini /><span className="burbuja">{i.cantidad}</span></span>
                <span className="resumen-items__texto"><strong className="t-peq-f">{i.nombre}</strong><small className="t-etq suave">{i.nombreVariante}</small></span>
                <span className="t-peq-f">{moneda(i.precio * i.cantidad)}</span>
              </li>
            ))}
          </ul>
          <div className="cupon">
            {cupon && totales.descuento ? (
              <div className="cupon__aplicado"><Icono nombre="check" tamano={16} grosor={2.4} /><span><strong>{cupon.codigo}</strong> · {cupon.descuento} % de descuento</span><button type="button" className="btn btn--texto t-etq" onClick={() => { setCupon(null); setCuponTxt(''); }}>Quitar</button></div>
            ) : (
              <div className="cupon__form">
                <input aria-label="Cupón de descuento" placeholder="Cupón de descuento" value={cuponTxt} onChange={(e) => setCuponTxt(e.target.value.toUpperCase())} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); aplicarCupon(); } }} />
                <button type="button" className="btn btn--secundario btn--chico" onClick={aplicarCupon}>Aplicar</button>
              </div>
            )}
            {cuponMsg && <p className="campo__error" role="alert">{cuponMsg}</p>}
          </div>
          <div className="totales">
            <FilaTotal etiqueta="Subtotal" valor={moneda(totales.subtotal)} />
            {totales.descuento > 0 && <FilaTotal etiqueta={`Descuento (${totales.cuponAplicado})`} valor={`−${moneda(totales.descuento)}`} />}
            <FilaTotal etiqueta="Envío" valor={totales.envio ? moneda(totales.envio) : 'Gratis'} />
            <hr className="divisor" />
            <FilaTotal etiqueta={fin ? 'Total al contado' : 'Total'} valor={moneda(totales.total)} fuerte />
            <p className="totales__nota">Incluye ITBIS de {moneda(totales.itbisIncluido)}</p>
            {fin && plan && (
              <div className="caja-financiamiento">
                <span className="t-peq-f">Financiamiento · {plan.meses} meses</span>
                <FilaTotal etiqueta="Hoy pagas (inicial)" valor={moneda(calc.inicial)} />
                <FilaTotal etiqueta={`${plan.meses} cuotas de`} valor={moneda(calc.cuota)} />
                <FilaTotal etiqueta="Total financiado" valor={moneda(calc.totalFinanciado)} />
              </div>
            )}
          </div>
          {errorPago && <MensajeError texto={errorPago} />}
          {Object.keys(errores).length > 0 && <p className="campo__error">Revisa los campos marcados en rojo.</p>}
          <button type="submit" className="btn btn--acento btn--bloque" disabled={procesando || (fin && !usuario)}>
            {procesando ? <><span className="spinner spinner--claro" />Procesando pago…</> : fin ? `Pagar inicial ${moneda(calc.inicial)}` : `Pagar ${moneda(totales.total)}`}
          </button>
        </aside>
      </form>
    </div>
  );
}
