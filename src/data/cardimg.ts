// Imágenes de cartas propias: salen de la API oficial de Riot al publicar (scripts/imagenes-riot.mjs) y viven en
// riftviewer.com/cards/<CÓDIGO>.webp. Pesan ~35 KB y son del mismo sitio, así que el video y el escáner pueden leer sus píxeles.
// La lista (public/card-images.json) dice qué códigos tienen imagen propia; los demás (promos, versiones que Riot no trae)
// siguen con la imagen de OpenRift o riftcodex.

export interface HostedImages { v?: string; codes?: Record<string, string> }

let CODES: Record<string, string> = {};
let BASE = '../';

/** Carga la lista. base: de la página a la raíz del sitio ('../' en /app/ y /carpeta/, '/' en las guías). */
export function setHostedImages(list: HostedImages | null | undefined, base = BASE) {
  CODES = list?.codes || {};
  BASE = base;
}

/** ¿Cuántas cartas tienen imagen propia? */
export const hostedCount = () => Object.keys(CODES).length;

/** La imagen propia de un código ("OGN-199", "OGN-310*") o null si no hay. */
export function hostedImg(code?: string | null): string | null {
  const f = code ? CODES[code.toUpperCase()] : undefined;
  return f ? `${BASE}cards/${f}` : null;
}

/** La imagen de una impresión de OpenRift: la propia si existe, si no la de OpenRift. */
export const printingImg = (code: string | null | undefined, imageId: string) =>
  hostedImg(code) || `https://openrift.app/media/cards/${imageId}-400w.webp`;
