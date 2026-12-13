// Catálogo oficial de Riot (riftbound-content-v1) convertido al formato de cartas de la app.
// Se arma al publicar (scripts/catalogo-riot.mjs → public/riot-cards.json): la clave de Riot es secreta y su API
// no deja que el navegador la llame, así que la app nunca le pide nada a Riot directamente.
// Puro (sin red ni DOM) para poder probarlo.

export interface RiotCard {
  id: string; publicCode: string; name: string; subtitle?: string; description?: string; effect?: string;
  cardTypeIds?: string[]; superTypeIds?: string[]; rarityId?: string; domainIds?: string[]; tagIds?: string[];
  recordType?: string; collectorNumber?: number; setId?: string;
  stats?: { energy?: number | null; might?: number | null; power?: string | null };
  media?: { name: string; url: string }[];
}

/** Una carta como la usa la app (el mismo formato que antes venía de riftcodex). */
export interface AppCard {
  name: string; n: string; type: string; sup: string | null; img: string; text: string; rich: string;
  e: number | null; m: number | null; pw: number | null; dom: string[]; rar: string; set: string;
  alt: boolean; tags: string[]; num: number | null; code: string; src: 'riot';
}

const cap = (s?: string | null) => s ? s[0].toUpperCase() + s.slice(1) : '';
const RUNE: Record<string, string> = { R: 'fury', G: 'calm', B: 'mind', O: 'body', P: 'chaos', Y: 'order' };

/** "OGN-310*\/298" → "OGN-310*": el código de la app (en mayúsculas, sin el total del set) */
export const riotCode = (publicCode: string) => (publicCode || '').replace(/\/.*/, '').trim().toUpperCase();

/**
 * Los símbolos de Riot a los códigos que dibuja cardTextHTML:
 * [S]/[M] poder, [T]/[E] agotar, [3] energía, [A] runa de cualquier dominio, [C] runa del dominio de la carta
 * (con dos dominios, cualquiera), [R][G][B][O][P][Y] runa de un dominio. Las palabras clave ([Action], [Shield 2]…) quedan igual.
 */
export function riotSymbols(text: string, domains: string[] = []): string {
  const own = domains.filter(d => d !== 'colorless');
  return text.replace(/\[([A-Z]|\d+)\]/g, (m, s: string) => {
    if (/^\d+$/.test(s)) return `:rb_energy_${s}:`;
    if (s === 'S' || s === 'M') return ':rb_might:';
    if (s === 'T' || s === 'E') return ':rb_exhaust:';
    if (s === 'A') return ':rb_rune_rainbow:';
    if (s === 'C') return `:rb_rune_${own.length === 1 ? own[0] : 'rainbow'}:`;
    return RUNE[s] ? `:rb_rune_${RUNE[s]}:` : m;
  });
}

/** El texto con párrafos (una línea de Riot = un párrafo) y las listas "* …" como <ul>. */
export function riotRich(text: string): string {
  let out = '', list = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const item = /^[*•]\s*(.*)$/.exec(line);
    if (item) { if (!list) { out += '<ul>'; list = true; } out += `<li>${item[1]}</li>`; continue; }
    if (list) { out += '</ul>'; list = false; }
    out += `<p>${line}</p>`;
  }
  return out + (list ? '</ul>' : '');
}

/**
 * Convierte el catálogo de Riot. tagName: de la etiqueta de Riot ("leesin", "mounttargon") a su nombre ("Lee Sin",
 * "Mount Targon"); sin él se usa la etiqueta tal cual. media: dirección base de las imágenes de Riot.
 */
export function riotCards(cards: RiotCard[], media = '', tagName: (t: string) => string = t => t, norm: (s: string) => string = s => s.toLowerCase()): AppCard[] {
  // el nombre de cada campeón sale de su unidad ("leesin" → "Lee Sin"): con él se nombran las leyendas
  const champ = new Map<string, string>();
  for (const c of cards) if (c.cardTypeIds?.includes('unit') && c.superTypeIds?.includes('champion') && c.tagIds?.length) {
    for (const t of c.tagIds) if (norm(c.name).replace(/[^a-z0-9]/g, '') === t) champ.set(t, c.name);
  }
  return cards.map(c => {
    const type = (c.cardTypeIds || [])[0] || '', sups = c.superTypeIds || [], dom = c.domainIds || [];
    const text = riotSymbols([c.description, c.effect].filter(Boolean).join('\n').replace(/\[NO TEXT\]/g, '').trim(), dom);
    // como en riftcodex: "Diana - Lunari" para campeones con título y "Diana - Scorn of the Moon" para leyendas
    let name = c.name.trim();
    if (type === 'legend') { const ch = (c.tagIds || []).map(t => champ.get(t) || '').find(Boolean); if (ch && !norm(name).startsWith(norm(ch))) name = `${ch} - ${name}`; }
    // solo las unidades llevan el título en el nombre: en los hechizos de firma el subtítulo es el campeón ("Fox-Fire", Ahri)
    else if (type === 'unit' && c.subtitle?.trim()) name = `${name} - ${c.subtitle.trim()}`;
    const sup = sups.includes('token') ? 'Token' : sups.includes('champion') ? 'Champion' : sups.includes('signature') ? 'Signature' : sups.includes('basic') ? 'Basic' : null;
    const s = c.stats || {}, pw = (s.power || '').replace(/\s/g, '');
    const img = c.media?.find(m => m.name === 'card_image_mockup')?.url;
    return {
      name, n: norm(name), type: cap(type), sup, img: img ? media + img : '',
      text: text.replace(/\s*\n\s*/g, ' '), rich: riotRich(text),
      e: s.energy ?? null,
      // el equipo trae lo que suma al equipar; la app (como riftcodex) solo muestra poder en unidades
      m: type === 'unit' ? s.might ?? null : null,
      pw: pw ? pw.length : null,
      dom: dom.filter(d => d !== 'colorless').map(cap), rar: cap(c.rarityId), set: (c.setId || riotCode(c.publicCode).split('-')[0]).toUpperCase(),
      alt: !!c.recordType && c.recordType !== 'Base',
      tags: (c.tagIds || []).map(t => norm(tagName(t))), num: c.collectorNumber ?? null,
      code: riotCode(c.publicCode), src: 'riot' as const,
    };
  });
}
