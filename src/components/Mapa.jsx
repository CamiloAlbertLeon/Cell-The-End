// Mapa ilustrativo de República Dominicana con las sucursales (igual que en el Figma).
const ISLA = 'M80 38 L160 42 L280 57 L360 72 L440 86 L470 133 L500 146 L590 156 L550 171 L500 167 L500 190 L610 213 L680 238 L754 285 L746 314 L720 333 L670 352 L626 319 L560 314 L440 312 L390 352 L350 352 L280 327 L230 352 L200 361 L170 418 L136 475 L100 447 L70 393 L76 323 L30 276 L70 209 L90 152 L70 76 Z';
const HAITI = 'M0 30 L80 38 L70 76 L90 152 L70 209 L30 276 L76 323 L70 393 L0 410 Z';
const ETIQUETAS = { Bonao: [16, 5, 'start'], 'La Vega': [16, 5, 'start'], Santiago: [-16, -12, 'end'], 'Santo Domingo': [0, -22, 'middle'] };

export default function Mapa({ sucursales = [], activa, onElegir }) {
  return (
    <svg className="mapa" viewBox="0 0 800 500" role="img" aria-label="Mapa de República Dominicana con las sucursales">
      <rect width="800" height="500" fill="var(--azul-50)" />
      <path d={HAITI} fill="var(--borde)" opacity=".7" />
      <path d={ISLA} fill="var(--blanco)" stroke="var(--tinta)" strokeWidth="2.5" strokeLinejoin="round" />
      <text x="540" y="40" fontSize="16" fill="var(--texto-suave)">Océano Atlántico</text>
      <text x="560" y="450" fontSize="16" fill="var(--texto-suave)">Mar Caribe</text>
      {sucursales.map((s) => {
        const [dx, dy, anchor] = ETIQUETAS[s.ciudad] || [16, 5, 'start'];
        const on = activa === s.id;
        return (
          <g key={s.id} transform={`translate(${s.mapa.x} ${s.mapa.y})`} className="mapa__pin" onClick={() => onElegir?.(s.id)} style={{ cursor: onElegir ? 'pointer' : 'default' }}>
            <circle r={on ? 22 : 16} fill="var(--morado-600)" opacity=".2" />
            <circle r="8" fill="var(--morado-600)" stroke="var(--blanco)" strokeWidth="2.5" />
            <text x={dx} y={dy} textAnchor={anchor} fontSize="17" fontWeight="700" fill="var(--tinta)">{s.ciudad}</text>
          </g>
        );
      })}
    </svg>
  );
}
