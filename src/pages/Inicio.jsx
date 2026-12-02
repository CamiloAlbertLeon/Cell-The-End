// 03 · Inicio
import { Link, useNavigate } from 'react-router-dom';
import { useCargar } from '../hooks/useCargar.js';
import { obtenerCatalogo } from '../services/productosService.js';
import { listarPlanes } from '../services/otrosServicios.js';
import { bannersActivos } from '../services/anunciosService.js';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePreferencias } from '../context/PreferenciasContext.jsx';
import { CATEGORIAS, ENVIO_GRATIS_DESDE } from '../services/config.js';
import { moneda, fechaDia } from '../utils/formato.js';
import TarjetaProducto from '../components/TarjetaProducto.jsx';
import Icono from '../components/Icono.jsx';
import { Cargando, Etiqueta, ImagenProducto, MensajeError } from '../components/Comunes.jsx';

// Botón "Vender con Cel The End": vendedor → apartado de ventas; si no → formulario
export function useIrAVender() {
  const { estaLogueado, esVendedor } = useAuth();
  const navegar = useNavigate();
  return () => {
    if (!estaLogueado) navegar('/login?volver=/vender');
    else if (esVendedor) navegar('/ventas');
    else navegar('/vender');
  };
}

export default function Inicio() {
  const { datos: catalogo, cargando, error, recargar } = useCargar(() => obtenerCatalogo());
  const { datos: planes } = useCargar(listarPlanes);
  const { prefs } = usePreferencias();
  const irAVender = useIrAVender();
  const { datos: banners } = useCargar(bannersActivos);
  const [cerrados, setCerrados] = useState(() => { try { return JSON.parse(sessionStorage.getItem('celtheend_banners_cerrados')) || []; } catch { return []; } });
  const banner = (banners || []).find((b) => !cerrados.includes(b.id));
  const cerrarBanner = () => { const n = [...cerrados, banner.id]; setCerrados(n); try { sessionStorage.setItem('celtheend_banners_cerrados', JSON.stringify(n)); } catch { /* */ } };
  const destacados = (catalogo || []).filter((p) => p.destacado).slice(0, 10);
  const conFoto = (catalogo || []).filter((p) => p.imagenes?.length);
  const contar = (cat) => (catalogo || []).filter((p) => p.categoria === cat).length;

  return (
    <>
      {banner && (
        <section className="contenedor banner-promo-caja" aria-label="Promoción destacada">
          <div className={`banner-promo ${banner.tipo === 'promocion' ? 'banner-promo--oferta' : ''}`}>
            {banner.imagen && <span className="banner-promo__img"><ImagenProducto src={banner.imagen} alt="" /></span>}
            <div className="banner-promo__texto">
              <Etiqueta tono={banner.tipo === 'promocion' ? 'morado' : 'info'}>{banner.tipo === 'promocion' ? 'Promoción' : 'Anuncio'}{banner.hasta ? ` · hasta el ${fechaDia(banner.hasta)}` : ''}</Etiqueta>
              <h2 className="t-h2">{banner.titulo}</h2>
              <p className="t-peq suave">{banner.mensaje}</p>
            </div>
            <div className="banner-promo__accion">
              {banner.cupon && <span className="banner-promo__cupon"><small>Cupón</small><strong>{banner.cupon}</strong>{banner.descuento ? <small>{banner.descuento} % de descuento</small> : null}</span>}
              {banner.botonTexto && <Link to={banner.enlace || '/catalogo'} className={`btn ${banner.tipo === 'promocion' ? 'btn--acento' : 'btn--primario'}`}>{banner.botonTexto}</Link>}
            </div>
            <button type="button" className="banner-promo__cerrar btn-icono" onClick={cerrarBanner} aria-label="Cerrar promoción"><Icono nombre="cerrar" tamano={18} /></button>
          </div>
        </section>
      )}
      <section className="hero">
        <div className="contenedor hero__grid">
          <div className="hero__texto">
            <Etiqueta tono="morado">Nuevos modelos 2026</Etiqueta>
            <h1 className="t-display">Estrena celular <span className="acento">hoy</span>, pagando al contado o en cuotas.</h1>
            <p className="t-cuerpo suave">Samsung, Apple, Xiaomi y Motorola con garantía. Compra en línea, financia sin tarjeta de crédito y retira en tu sucursal o recíbelo en casa.</p>
            <div className="fila">
              <Link to="/catalogo?categoria=celulares" className="btn btn--primario">Ver celulares</Link>
              <Link to="/financiamiento" className="btn btn--secundario">Planes de financiamiento</Link>
            </div>
          </div>
          <div className="hero__visual" aria-hidden="true">
            <div className="hero__equipo hero__equipo--1"><ImagenProducto src={conFoto[0]?.imagenes[0]} /></div>
            <div className="hero__equipo hero__equipo--2"><ImagenProducto src={conFoto[1]?.imagenes[0]} /></div>
          </div>
        </div>
      </section>

      <div className="contenedor pagina">
        <section className="col" style={{ gap: 16 }}>
          <h2 className="t-h2">Compra por categoría</h2>
          <div className="categorias">
            {CATEGORIAS.map((c) => (
              <Link key={c.id} to={`/catalogo?categoria=${c.id}`} className="categoria">
                <ImagenProducto src={(catalogo || []).find((p) => p.categoria === c.id && p.imagenes?.length)?.imagenes[0]} mini className="categoria__img" />
                <span className="categoria__texto"><strong className="t-h3">{c.nombre}</strong><span className="t-peq suave">{contar(c.id)} {c.id === 'accesorios' ? 'productos' : 'modelos'}</span></span>
                <Icono nombre="flecha" className="acento" />
              </Link>
            ))}
          </div>
        </section>

        <section className="col" style={{ gap: 16 }}>
          <div className="cabecera-fila"><h2 className="t-h2">Destacados</h2><Link to="/catalogo" className="t-peq-f">Ver todo</Link></div>
          {cargando && <Cargando />}
          {error && <MensajeError texto={error} onReintentar={recargar} />}
          {!cargando && !error && (
            <div className={`rejilla ${prefs.vistaCatalogo === 'lista' ? 'rejilla--lista' : ''}`}>
              {destacados.map((p) => <TarjetaProducto key={p.id} producto={p} vista={prefs.vistaCatalogo} planes={planes || []} mostrarCuotas={prefs.mostrarCuotas} />)}
            </div>
          )}
        </section>

        <section className="banner-vender">
          <span className="banner-vender__icono"><Icono nombre="tienda" tamano={28} grosor={2} /></span>
          <div className="col" style={{ gap: 6, flex: 1 }}>
            <span className="t-micro" style={{ color: 'var(--morado-700)' }}>Para vendedores</span>
            <h2 className="t-h2">¿Vendes celulares? Únete al equipo de ventas</h2>
            <p className="t-peq suave">Registra ventas, ofrece financiamiento a tus clientes y gana comisiones. Si ya tienes acceso de vendedor, te llevamos directo a tu apartado.</p>
          </div>
          <button className="btn btn--acento" onClick={irAVender}>Vender con Cel The End</button>
          <img className="banner-vender__img" src="img/app/vender.webp" alt="" />
        </section>

        <ul className="beneficios">
          {[['camion', 'Envío gratis', `En compras desde ${moneda(ENVIO_GRATIS_DESDE)}`], ['escudo', 'Garantía de 12 meses', 'En todos los equipos nuevos'], ['tarjeta', 'Financiamiento', 'Cuotas fijas sin tarjeta de crédito'], ['soporte', 'Soporte por WhatsApp', 'Te ayudamos antes y después de comprar']].map(([ic, t, s]) => (
            <li key={t}><span className="icono-caja"><Icono nombre={ic} tamano={22} /></span><div><strong className="t-fuerte">{t}</strong><span className="t-peq suave">{s}</span></div></li>
          ))}
        </ul>
      </div>
    </>
  );
}
