// Ícono del logo: una bolsa de compras con un celular que se rompe y suelta
// fragmentos y una etiqueta de precio. El mismo dibujo está en public/favicon.svg
// y en public/img/app/logo-*.png (correos).
import { useId } from 'react';

export default function LogoIcono({ tamano = 36, className = '' }) {
  const u = `cte${useId().replace(/:/g, '')}`; // ids únicos si hay varios logos en la página
  return (
    <svg className={`logo-icono ${className}`} viewBox="0 0 64 64" width={tamano} height={tamano} aria-hidden="true" focusable="false">
      <defs>
      <linearGradient id={`${u}-fondo`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2B59E8"/><stop offset="1" stopColor="#7B3FE4"/></linearGradient>
      <linearGradient id={`${u}-pantalla`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1D2C70"/><stop offset="1" stopColor="#121A3D"/></linearGradient>
      <linearGradient id={`${u}-etiqueta`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFD24A"/><stop offset="1" stopColor="#FF9F1A"/></linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${u}-fondo)`}/>
      <g transform="translate(-3 -2.5)">
      <path d="M19.5 22.5v-2.5a5.5 5 0 0 1 11 0v2.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/>
      <path d="M23 22.5v-1.5a4 3.6 0 0 1 8 0v1.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".55"/>
      <path d="M15.5 21H35L37.5 27L33 32.5L38.5 39L33.5 45L36.5 52.5L35.5 56H16a3 3 0 0 1-3-3.2L13 24a3 3 0 0 1 2.5-3Z" fill="#fff"/>
      <path d="M13.2 25.2H36.2" stroke="#C9D2F2" strokeWidth="1"/>
      <circle cx="19.5" cy="23.6" r=".9" fill="#9AA6D6"/><circle cx="30.5" cy="23.6" r=".9" fill="#9AA6D6"/>
      <rect x="19.5" y="27" width="11" height="20" rx="2.6" fill={`url(#${u}-pantalla)`}/>
      <rect x="23" y="28.6" width="4" height="1.1" rx=".5" fill="#fff" opacity=".7"/>
      <path d="M19.5 29.5h5l-5 8z" fill="#fff" opacity=".14"/>
      <g className="cte-fragmentos">
      <path className="cte-f cte-f1" d="M38.5 21.5l5.6 2-3.4 5-2.4-3.4z" fill="#fff"/>
      <path className="cte-f cte-f3" d="M40.5 42l5.2 2.8-4 4.2-2.2-3.2z" fill="#fff"/>
      <path className="cte-f cte-f5" d="M48 24.5l4 1.8-3 2.4z" fill="#fff" opacity=".8"/>
      <path className="cte-f cte-f7" d="M49.5 48l3.4 1.2-2.4 2.4z" fill="#fff" opacity=".6"/>
      <path className="cte-f cte-f9" d="M56 32l2.4 1-1.8 1.8z" fill="#fff" opacity=".5"/>
      <rect className="cte-f cte-f10" x="54.5" y="18" width="1.6" height="1.6" rx=".3" fill="#fff" opacity=".45"/>
      <g className="cte-f cte-f2"><g transform="translate(40.5 29.5) rotate(-12) scale(1.05)">
      <path d="M1.5 0H11L16 6L11 12H1.5A1.5 1.5 0 0 1 0 10.5V1.5A1.5 1.5 0 0 1 1.5 0Z" fill={`url(#${u}-etiqueta)`} stroke="#fff" strokeWidth="1.1" strokeLinejoin="round"/>
      <circle cx="12.3" cy="6" r="1.3" fill="#7B3FE4"/>
      <circle cx="3.6" cy="3.8" r="1.35" fill="#121A3D"/><circle cx="7.6" cy="8.2" r="1.35" fill="#121A3D"/>
      <path d="M8.2 3L3 9" stroke="#121A3D" strokeWidth="1.2" strokeLinecap="round"/>
      </g></g>
      </g>
      </g>
    </svg>
  );
}
