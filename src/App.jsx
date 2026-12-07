// ============================================================
// Mapa de rutas (cada sección del Figma es una ruta)
// ============================================================
import { Navigate, Route, Routes } from 'react-router-dom';
import LayoutTienda from './layouts/LayoutTienda.jsx';
import LayoutPanel from './layouts/LayoutPanel.jsx';
import { RequiereRol, RequiereSesion } from './components/Rutas.jsx';
// 01–02
import Splash from './pages/Splash.jsx';
import { Login, Registro, Recuperar } from './pages/Acceso.jsx';
// 03–11 tienda
import Inicio from './pages/Inicio.jsx';
import Catalogo from './pages/Catalogo.jsx';
import DetalleProducto from './pages/DetalleProducto.jsx';
import Carrito from './pages/Carrito.jsx';
import Checkout from './pages/Checkout.jsx';
import Confirmacion from './pages/Confirmacion.jsx';
import MisPedidos from './pages/MisPedidos.jsx';
import Sucursales from './pages/Sucursales.jsx';
import Soporte from './pages/Soporte.jsx';
// 12 y 19 cuenta
import LayoutCuenta, { Perfil, Direccion, Avisos, Seguridad } from './pages/cuenta/Cuenta.jsx';
import Preferencias from './pages/cuenta/Preferencias.jsx';
import Notificaciones from './pages/Notificaciones.jsx';
// 16–17
import Financiamiento from './pages/Financiamiento.jsx';
import Vender from './pages/Vender.jsx';
// 13–15 administrador
import AdminProductos from './pages/admin/AdminProductos.jsx';
import AdminProductoForm from './pages/admin/AdminProductoForm.jsx';
import AdminPedidos from './pages/admin/AdminPedidos.jsx';
import AdminClientes from './pages/admin/AdminClientes.jsx';
// 20–22 anuncios, promociones y correos
import AdminAnuncios from './pages/admin/AdminAnuncios.jsx';
import AdminAnuncioForm from './pages/admin/AdminAnuncioForm.jsx';
import AdminCorreos from './pages/admin/AdminCorreos.jsx';
import AdminCitas from './pages/admin/AdminCitas.jsx';
// 18 ventas
import { VentasResumen, VentasNueva, VentasHistorial, VentasFinanciamientos, VentasClientes } from './pages/ventas/Ventas.jsx';
import NoEncontrado from './pages/NoEncontrado.jsx';
import Migrar from './pages/Migrar.jsx';

const MENU_ADMIN = [
  { a: '/admin/productos', icono: 'caja', texto: 'Productos' },
  { a: '/admin/pedidos', icono: 'recibo', texto: 'Pedidos' },
  { a: '/admin/clientes', icono: 'usuarios', texto: 'Clientes' },
  { a: '/admin/citas', icono: 'calendario', texto: 'Citas' },
  { a: '/admin/anuncios', icono: 'megafono', texto: 'Anuncios' },
  { a: '/admin/correos', icono: 'correo', texto: 'Correos' },
];
const MENU_VENTAS = [
  { a: '/ventas', icono: 'grafico', texto: 'Resumen', exacto: true },
  { a: '/ventas/productos', icono: 'caja', texto: 'Mis productos' },
  { a: '/ventas/nueva', icono: 'mas', texto: 'Nueva venta' },
  { a: '/ventas/historial', icono: 'recibo', texto: 'Mis ventas' },
  { a: '/ventas/financiamientos', icono: 'tarjeta', texto: 'Financiamientos' },
  { a: '/ventas/clientes', icono: 'usuarios', texto: 'Mis clientes' },
];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Splash />} />
      <Route path="/migrar" element={<Migrar />} />
      <Route path="/login" element={<Login />} />
      <Route path="/registro" element={<Registro />} />
      <Route path="/recuperar" element={<Recuperar />} />

      <Route element={<LayoutTienda />}>
        <Route path="/inicio" element={<Inicio />} />
        <Route path="/catalogo" element={<Catalogo />} />
        <Route path="/producto/:id" element={<DetalleProducto />} />
        <Route path="/carrito" element={<RequiereSesion><Carrito /></RequiereSesion>} />
        <Route path="/checkout" element={<RequiereSesion><Checkout /></RequiereSesion>} />
        <Route path="/pedido/:id/confirmacion" element={<Confirmacion />} />
        <Route path="/mis-pedidos" element={<MisPedidos />} />
        <Route path="/sucursales" element={<Sucursales />} />
        <Route path="/soporte" element={<Soporte />} />
        <Route path="/financiamiento" element={<Financiamiento />} />
        <Route path="/vender" element={<RequiereSesion><Vender /></RequiereSesion>} />
        <Route path="/notificaciones" element={<RequiereSesion><Notificaciones /></RequiereSesion>} />
        <Route path="/cuenta" element={<LayoutCuenta />}>
          <Route index element={<Perfil />} />
          <Route path="direccion" element={<Direccion />} />
          <Route path="notificaciones" element={<Avisos />} />
          <Route path="seguridad" element={<Seguridad />} />
          <Route path="preferencias" element={<Preferencias />} />
        </Route>
        <Route path="*" element={<NoEncontrado />} />
      </Route>

      <Route path="/admin" element={<RequiereRol roles={['admin']}><LayoutPanel etiqueta="Panel admin" enlaces={MENU_ADMIN} /></RequiereRol>}>
        <Route index element={<Navigate to="productos" replace />} />
        <Route path="productos" element={<AdminProductos />} />
        <Route path="productos/nuevo" element={<AdminProductoForm key="nuevo" />} />
        <Route path="productos/:id" element={<AdminProductoForm key="editar" />} />
        <Route path="pedidos" element={<AdminPedidos />} />
        <Route path="clientes" element={<AdminClientes />} />
        <Route path="anuncios" element={<AdminAnuncios />} />
        <Route path="anuncios/nuevo" element={<AdminAnuncioForm />} />
        <Route path="anuncios/:id" element={<AdminAnuncioForm key="editar-anuncio" />} />
        <Route path="correos" element={<AdminCorreos />} />
        <Route path="citas" element={<AdminCitas />} />
      </Route>

      <Route path="/ventas" element={<RequiereRol roles={['vendedor', 'admin']}><LayoutPanel etiqueta="Apartado de ventas" enlaces={MENU_VENTAS} /></RequiereRol>}>
        <Route index element={<VentasResumen />} />
        <Route path="productos" element={<AdminProductos modo="vendedor" />} />
        <Route path="productos/nuevo" element={<AdminProductoForm key="nuevo-vendedor" modo="vendedor" />} />
        <Route path="productos/:id" element={<AdminProductoForm key="editar-vendedor" modo="vendedor" />} />
        <Route path="nueva" element={<VentasNueva />} />
        <Route path="historial" element={<VentasHistorial />} />
        <Route path="financiamientos" element={<VentasFinanciamientos />} />
        <Route path="clientes" element={<VentasClientes />} />
      </Route>
    </Routes>
  );
}
