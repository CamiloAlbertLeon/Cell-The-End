// ============================================================
// Importa fotos REALES de productos desde la carpeta /fotos
//
//   npm run fotos            → importa y conecta las fotos
//   npm run fotos -- --lista → muestra qué carpetas y nombres usar
//
// Estructura (una carpeta por producto, con el "slug" del nombre):
//   fotos/
//     galaxy-s26-ultra/
//       violeta-cobalto.jpg   ← foto del COLOR (se usa en esa variante)
//       negro.png
//       1.jpg, 2.jpg, ...     ← fotos extra de la galería (cualquier otro nombre)
//
// También sirve el id del producto como nombre de carpeta (p. ej. fotos/19/).
// Formatos: .jpg .jpeg .png .webp .avif
// Si tienes instalado "sharp" (npm i -D sharp), las fotos se reducen a 1000 px
// y se convierten a WebP; si no, se copian tal cual.
// ============================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR_FOTOS = path.join(RAIZ, 'fotos');
const DIR_SALIDA = path.join(RAIZ, 'public', 'img', 'reales');
const ARCHIVOS_DB = ['db.semilla.json', 'db.json'].map((f) => path.join(RAIZ, f));
const CONFIG = path.join(RAIZ, 'src', 'services', 'config.js');
const EXT = ['.jpg', '.jpeg', '.png', '.webp', '.avif'];

export const slug = (t) => String(t).replace(/\+/g, ' plus').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const leerJSON = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const semilla = leerJSON(ARCHIVOS_DB[0]);

if (process.argv.includes('--lista')) {
  console.log('\nCrea estas carpetas dentro de /fotos (solo las de los productos que tengas):\n');
  for (const p of semilla.productos) {
    const colores = [...new Set(semilla.variantes.filter((v) => v.productoId === p.id).map((v) => slug(v.color)))];
    console.log(`  fotos/${slug(p.nombre)}/   →  ${colores.map((c) => c + '.jpg').join(', ')}  (+ 1.jpg, 2.jpg… opcionales)`);
  }
  console.log('');
  process.exit(0);
}

if (!fs.existsSync(DIR_FOTOS)) {
  console.log('No existe la carpeta /fotos. Créala y pon una subcarpeta por producto. Usa "npm run fotos -- --lista" para ver los nombres.');
  process.exit(0);
}

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { /* opcional */ }

async function guardar(origen, destinoSinExt) {
  fs.mkdirSync(path.dirname(destinoSinExt), { recursive: true });
  if (sharp) {
    const dest = destinoSinExt + '.webp';
    await sharp(origen).resize({ width: 1000, height: 1000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(dest);
    return dest;
  }
  const dest = destinoSinExt + path.extname(origen).toLowerCase();
  fs.copyFileSync(origen, dest);
  return dest;
}
const rutaWeb = (abs) => path.relative(path.join(RAIZ, 'public'), abs).split(path.sep).join('/');

// Carpeta → producto
const carpetas = fs.readdirSync(DIR_FOTOS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const cambios = new Map(); // productoId → { imagenes, porColor }
for (const carpeta of carpetas) {
  const p = semilla.productos.find((x) => slug(x.nombre) === slug(carpeta) || String(x.id) === carpeta.split('-')[0] && /^\d+/.test(carpeta));
  if (!p) { console.warn(`⚠ La carpeta "fotos/${carpeta}" no coincide con ningún producto (usa --lista).`); continue; }
  const archivos = fs.readdirSync(path.join(DIR_FOTOS, carpeta)).filter((f) => EXT.includes(path.extname(f).toLowerCase())).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  if (!archivos.length) continue;
  const colores = new Map(semilla.variantes.filter((v) => v.productoId === p.id).map((v) => [slug(v.color), v.color]));
  const porColor = {}; const extra = [];
  const destino = path.join(DIR_SALIDA, slug(p.nombre));
  fs.rmSync(destino, { recursive: true, force: true });
  for (const f of archivos) {
    const base = slug(path.parse(f).name);
    const ruta = rutaWeb(await guardar(path.join(DIR_FOTOS, carpeta, f), path.join(destino, base)));
    if (colores.has(base)) porColor[base] = ruta; else extra.push(ruta);
  }
  const ordenColores = [...colores.keys()].filter((c) => porColor[c]).map((c) => porColor[c]);
  cambios.set(p.id, { imagenes: [...ordenColores, ...extra], porColor });
  console.log(`✓ ${p.nombre}: ${archivos.length} foto(s)${Object.keys(porColor).length ? ` · colores: ${Object.keys(porColor).join(', ')}` : ''}`);
}

if (!cambios.size) { console.log('No se encontraron fotos para importar.'); process.exit(0); }

// Actualiza db.semilla.json y db.json (solo productos e imágenes; no toca pedidos ni usuarios)
for (const archivo of ARCHIVOS_DB) {
  if (!fs.existsSync(archivo)) continue;
  const db = leerJSON(archivo);
  for (const [id, c] of cambios) {
    const p = db.productos.find((x) => x.id === id);
    if (!p) continue;
    p.imagenes = c.imagenes;
    for (const v of db.variantes.filter((x) => x.productoId === id)) {
      const ruta = c.porColor[slug(v.color)];
      if (ruta) v.imagen = ruta;
      else if (v.imagen && !v.imagen.startsWith('img/reales/')) v.imagen = c.imagenes[0];
    }
  }
  fs.writeFileSync(archivo, JSON.stringify(db, null, 2) + '\n');
}

// Sube la versión de datos locales para que GitHub Pages cargue las fotos nuevas
const cfg = fs.readFileSync(CONFIG, 'utf8').replace(/VERSION_DB_LOCAL = (\d+)/, (_, n) => `VERSION_DB_LOCAL = ${Number(n) + 1}`);
fs.writeFileSync(CONFIG, cfg);
console.log(`\nListo: ${cambios.size} producto(s) actualizados en db.semilla.json y db.json.${sharp ? '' : '\n(Las fotos se copiaron sin comprimir. Para reducirlas: npm i -D sharp y vuelve a ejecutar.)'}`);
