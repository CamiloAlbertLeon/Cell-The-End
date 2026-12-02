import { EstadoVacio } from '../components/Comunes.jsx';

export default function NoEncontrado() {
  return <div className="contenedor pagina"><EstadoVacio icono="buscar" titulo="Página no encontrada" texto="El enlace puede estar roto o la página ya no existe." accion={{ a: '/inicio', texto: 'Ir al inicio' }} /></div>;
}
