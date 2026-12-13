// Catálogo oficial de Riot (riftbound-content-v1): las cartas de la app y sus imágenes.
// 1. Baja el catálogo y lo convierte al formato de la app (src/data/riot.ts) en public/riot-cards.json.
// 2. Descarga la imagen de cada carta (PNG de 744×1039, ~0.9 MB), la convierte a webp de 400 px (~35 KB)
//    y la deja en public/cards/<CÓDIGO>.webp, con la lista en public/card-images.json.
// Las imágenes salen de riftviewer.com: pesan poco y el navegador deja leer sus píxeles (video y escáner),
// porque el servidor de Riot no manda permisos CORS. La app nunca llama a Riot: la clave es secreta.
//
// La clave va en .env.local como RIOT_API_KEY=... (nunca con VITE_: no debe llegar al navegador) y en GitHub como secreto.
// Sin clave (o si Riot falla) no toca nada: se queda lo de la corrida anterior y, si no hay, la app arma el catálogo con OpenRift.
// Uso: npm run riot   (también va dentro de npm run catalogo, después de OpenRift: de ahí salen los nombres de las etiquetas)
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { riotCards } from '../src/data/riot.ts';
import { norm } from '../src/data/text.ts';

const key = process.env.RIOT_API_KEY?.trim();
if (!key) {
  console.log('Riot: no hay RIOT_API_KEY; se queda el catálogo y las imágenes que ya había.');
  process.exit(0);
}
const API = 'https://americas.api.riotgames.com/riftbound/content/v1/contents?locale=en';
// dirección de las imágenes (dada por Riot en su Discord de desarrolladores): {versión}/{ruta relativa de media}
const MEDIA = v => `https://map.rgpub.io/public/riftbound/${v}/`;
const ANCHO = 400, CALIDAD = 80;

const pub = new URL('../public/', import.meta.url);
const carpeta = new URL('cards/', pub);
const lista = new URL('card-images.json', pub);

/** "OGN-310*\/298" → "OGN-310*"; el mismo código que usa la app (y OpenRift), en mayúsculas */
const codigo = publicCode => (publicCode || '').replace(/\/.*/, '').trim().toUpperCase();
/** nombre de archivo seguro en cualquier sistema ("*" no se permite en Windows) */
const archivo = code => code.replace(/\*/g, 's') + '.webp';

console.log('Riot: pidiendo el catálogo…');
const res = await fetch(API, { headers: { 'X-Riot-Token': key } });
if (!res.ok) {
  // sin catálogo no se rompe la publicación: la app sigue con las imágenes de siempre
  console.warn(`Riot: la API respondió HTTP ${res.status}${res.status === 401 || res.status === 403 ? ' (¿la clave caducó?)' : ''}; se queda el catálogo y las imágenes que ya había.`);
  process.exit(0);
}
const data = (await res.json()).data;
const version = data.version;
const cartas = data.sets.flatMap(s => s.cards);

// las etiquetas de Riot vienen pegadas y en minúsculas ("mounttargon"); su nombre ("Mount Targon") sale de OpenRift
const nombres = new Map();
try {
  const or = JSON.parse(await readFile(new URL('openrift-catalog.json', pub), 'utf8'));
  for (const c of Object.values(or.cards || {})) for (const t of c.tags || []) nombres.set(t.toLowerCase().replace(/[^a-z0-9]/g, ''), t);
} catch { /* sin OpenRift: las etiquetas quedan como las manda Riot */ }
const app = riotCards(cartas, MEDIA(version), t => nombres.get(t) || t, norm);
await writeFile(new URL('riot-cards.json', pub), JSON.stringify({ v: version, cards: app }));
console.log(`Riot: versión ${version}, ${app.length} cartas en public/riot-cards.json`);

await mkdir(carpeta, { recursive: true });
let previa = {};
try { previa = JSON.parse(await readFile(lista, 'utf8')); } catch { /* primera vez */ }

const codes = {};
let nuevas = 0, reusadas = 0, fallas = 0;
const cola = cartas.map(c => ({ code: codigo(c.publicCode), url: c.media?.find(m => m.name === 'card_image_mockup')?.url }))
  .filter(x => x.code && x.url);

async function una({ code, url }) {
  const nombre = archivo(code), dest = new URL(nombre, carpeta);
  // ya convertida con esta misma imagen (la caché de Actions o una corrida anterior): no se baja otra vez
  if (existsSync(dest) && previa.src?.[code] === url) { codes[code] = nombre; reusadas++; return; }
  for (let intento = 1; intento <= 2; intento++) {
    try {
      const r = await fetch(MEDIA(version) + url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const img = sharp(Buffer.from(await r.arrayBuffer()));
      const { width = 0, height = 0 } = await img.metadata();
      // las horizontales (campos de batalla) también quedan de 400 px del lado corto que se ve en la app
      await img.resize(width > height ? { height: ANCHO } : { width: ANCHO }).webp({ quality: CALIDAD }).toFile(fileURLToPath(dest));
      codes[code] = nombre; nuevas++;
      return;
    } catch (e) {
      if (intento === 2) { fallas++; console.warn(`  ${code}: ${e.message}`); }
    }
  }
}
console.log(`Riot: imágenes de ${cola.length} cartas…`);
const trabajo = [...cola];
await Promise.all(Array.from({ length: 8 }, async () => { while (trabajo.length) await una(trabajo.shift()); }));

const src = Object.fromEntries(cola.filter(x => codes[x.code]).map(x => [x.code, x.url]));
await writeFile(lista, JSON.stringify({ v: version, codes, src }));
console.log(`Listo: ${Object.keys(codes).length} imágenes en public/cards (${nuevas} nuevas, ${reusadas} ya estaban${fallas ? `, ${fallas} fallaron` : ''}).`);
