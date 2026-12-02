// Iconos SVG en línea (mismos trazos que en el Figma). Sin librerías externas.
const RUTAS = {
  carrito: 'M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2 M10 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M18 21a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  menu: 'M4 7h16 M4 12h16 M4 17h16', cerrar: 'M6 6l12 12 M18 6L6 18',
  usuario: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0',
  usuarios: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M16 3a4 4 0 0 1 0 8 M18 14a6 6 0 0 1 4 7',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4', filtro: 'M4 5h16 M7 12h10 M10 19h4',
  camion: 'M3 7h11v9H3z M14 10h4l3 3v3h-7 M7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z M17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  escudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M9 12l2 2 4-4',
  tienda: 'M4 9l1.5-5h13L20 9 M4 9h16v11H4z M9 20v-6h6v6',
  soporte: 'M4 13v-1a8 8 0 0 1 16 0v1 M4 13h3v6H5a1 1 0 0 1-1-1z M20 13h-3v6h2a1 1 0 0 0 1-1z',
  check: 'M5 12l5 5L20 7', basura: 'M5 7h14 M10 11v6 M14 11v6 M6 7l1 13h10l1-13 M9 7V4h6v3',
  flecha: 'M5 12h14 M13 6l6 6-6 6', atras: 'M19 12H5 M11 6l-6 6 6 6',
  chevAbajo: 'M6 9l6 6 6-6', chevDer: 'M9 6l6 6-6 6',
  telefono: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z',
  reloj: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2',
  pin: 'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  correo: 'M3 6h18v12H3z M3 7l9 6 9-6',
  megafono: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z M15.5 9a3.5 3.5 0 0 1 0 6 M18.5 6a7.5 7.5 0 0 1 0 12',
  cupon: 'M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z M7.5 6.5h.01',
  enviar: 'M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z',
  copiar: 'M9 9h11v11H9z M5 15H4V4h11v1',
  reintentar: 'M3 12a9 9 0 0 1 15.5-6.3L21 8 M21 3v5h-5 M21 12a9 9 0 0 1-15.5 6.3L3 16 M3 21v-5h5', tarjeta: 'M3 6h18v12H3z M3 10h18 M7 15h4',
  bolsa: 'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2', chat: 'M4 5h16v11H9l-5 4z',
  campana: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 20a2 2 0 0 0 4 0',
  candado: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3', salir: 'M10 5H5v14h5 M14 8l4 4-4 4 M18 12H9',
  ajustes: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M16 4v4 M10 10v4 M18 16v4',
  mas: 'M12 5v14 M5 12h14', menos: 'M5 12h14', lapiz: 'M4 20h4L19 9l-4-4L4 16z M14 6l4 4',
  subir: 'M12 16V4 M7 9l5-5 5 5 M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  imagen: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  caja: 'M3 7l9-4 9 4-9 4z M3 7v10l9 4 9-4V7 M12 11v10', recibo: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6',
  grafico: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 11v5 M12 8h.01',
  alerta: 'M12 3l10 18H2z M12 10v4 M12 17h.01', casa: 'M3 11l9-7 9 7 M5 10v10h14V10',
  maletin: 'M4 8h16v12H4z M9 8V5h6v3', banco: 'M3 10l9-6 9 6 M5 10v8 M9 10v8 M15 10v8 M19 10v8 M3 20h18',
  cedula: 'M3 5h18v14H3z M7 15c1-2 5-2 6 0 M10 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M15 9h3 M15 13h3',
  calendario: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4', escuela: 'M2 9l10-5 10 5-10 5z M6 11v5c3 2 9 2 12 0v-5',
  cuadricula: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z', lista: 'M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01',
  ojo: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  ojoNo: 'M3 3l18 18 M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.8 M6.5 7.6C3.8 9.4 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.2-1 M10 10a3 3 0 0 0 4 4',
  estrella: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  luna: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z', sol: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10z M12 1v2 M12 21v2 M4.2 4.2l1.4 1.4 M18.4 18.4l1.4 1.4 M1 12h2 M21 12h2 M4.2 19.8l1.4-1.4 M18.4 5.6l1.4-1.4',
};

export default function Icono({ nombre, tamano = 20, grosor = 1.8, className = '' }) {
  return (
    <svg className={`icono ${className}`} width={tamano} height={tamano} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={RUTAS[nombre] || ''} />
    </svg>
  );
}
