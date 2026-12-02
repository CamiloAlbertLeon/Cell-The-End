# Fotos reales de los productos

Pon aquí las fotos reales y ejecuta `npm run fotos`. El script las copia a `public/img/reales/`
y las conecta con cada producto y color en `db.semilla.json` y `db.json`.

1. Crea una carpeta por producto con el nombre de la lista de abajo (por ejemplo `fotos/galaxy-s26-ultra/`).
2. Nombra cada foto con el **color** (`negro.jpg`, `azul-cielo.png`…) para que aparezca al elegir ese color.
3. Otras fotos (`1.jpg`, `2.jpg`, `lateral.jpg`…) se agregan a la galería.
4. Ejecuta `npm run fotos` y luego `npm run dev`.

Usa fotos que tengas derecho a usar: las tuyas, las del kit de prensa del fabricante o las que te entregue tu distribuidor.
Opcional: `npm i -D sharp` para que el script las reduzca a 1000 px y las convierta a WebP.

## Carpetas y nombres

```
  fotos/galaxy-s25/   →  negro.jpg, azul-hielo.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-a56/   →  grafito.jpg, lila.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-a16/   →  negro.jpg, verde.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/iphone-16/   →  negro.jpg, ultramar.jpg, blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/iphone-15/   →  negro.jpg, rosado.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/redmi-note-14/   →  negro.jpg, azul.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/xiaomi-14t/   →  gris-titanio.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/moto-g85/   →  azul-cobalto.jpg, verde-olivo.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/edge-50-fusion/   →  rosa.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-tab-a9-plus/   →  gris.jpg, plata.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/ipad-10-a-generacion/   →  azul.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/cargador-usb-c-25-w/   →  blanco.jpg, negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-buds-fe/   →  grafito.jpg, blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/airpods-4/   →  blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/power-bank-10000-mah/   →  negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/redmi-watch-5-active/   →  negro.jpg, plata.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/funda-de-silicona/   →  negro.jpg, azul.jpg, rojo.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/protector-de-pantalla-de-vidrio/   →  transparente.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-s26-ultra/   →  violeta-cobalto.jpg, negro.jpg, azul-cielo.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-s26/   →  negro.jpg, blanco.jpg, azul-cielo.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-a57-5g/   →  azul-marino.jpg, lila.jpg, azul-hielo.jpg, gris.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-a37-5g/   →  lavanda.jpg, carbon.jpg, gris-verde.jpg, blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/iphone-18-pro/   →  burgundy.jpg, negro.jpg, plata.jpg, glacier.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/iphone-18-pro-max/   →  negro.jpg, plata.jpg, glacier.jpg, burgundy.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/iphone-17/   →  lavanda.jpg, salvia.jpg, azul-neblina.jpg, negro.jpg, blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/iphone-air/   →  azul-cielo.jpg, oro-claro.jpg, blanco-nube.jpg, negro-espacial.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/redmi-note-15-pro-5g/   →  negro.jpg, azul-glaciar.jpg, titanio.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/redmi-note-15-pro-plus-5g/   →  azul-glaciar.jpg, cafe-moca.jpg, negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/xiaomi-17t-pro/   →  azul-profundo.jpg, violeta-profundo.jpg, negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/motorola-razr-70/   →  hematita.jpg, violeta-hielo.jpg, verde-deportivo.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/moto-g-stylus-2026/   →  azul-cobalto.jpg, gris-pizarra.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/ipad-a16/   →  azul.jpg, rosado.jpg, amarillo.jpg, plata.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-tab-s10-fe/   →  gris.jpg, plata.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-buds4-pro/   →  blanco.jpg, negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/galaxy-buds4/   →  blanco.jpg, negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/airpods-pro-3/   →  blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/cargador-inalambrico-15-w/   →  blanco.jpg, negro.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/cable-usb-c-a-usb-c-trenzado-1-m/   →  negro.jpg, azul.jpg, blanco.jpg  (+ 1.jpg, 2.jpg… opcionales)
  fotos/xiaomi-watch-s5/   →  negro.jpg, plata.jpg  (+ 1.jpg, 2.jpg… opcionales)
```
