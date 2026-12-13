// Las pruebas describen sus cartas con la forma vieja de riftcodex (es corta de escribir);
// aquí se pasan a la forma de public/riot-cards.json, que es lo que la app carga ahora.
import { norm } from '../src/data/text';

export interface LegacyItem {
  name: string; riftbound_id: string;
  classification: { type: string; supertype: string | null; domain: string[]; rarity?: string };
  attributes: { energy: number | null; might: number | null; power: number | null };
  text: { plain: string; rich: string }; media: { image_url: string };
  metadata: { alternate_art?: boolean; signature?: boolean; overnumbered?: boolean };
  tags?: string[]; set?: { set_id: string }; collector_number?: number;
}

export const riotCardsJSON = (items: LegacyItem[]) => ({
  v: 'test',
  cards: items.map(x => ({
    name: x.name, n: norm(x.name), type: x.classification.type, sup: x.classification.supertype,
    img: x.media.image_url, text: x.text.plain || '', rich: x.text.rich || '',
    e: x.attributes.energy, m: x.attributes.might, pw: x.attributes.power,
    dom: (x.classification.domain || []).filter(d => d !== 'Colorless'), rar: x.classification.rarity || '', set: x.set?.set_id || '',
    alt: !!(x.metadata.alternate_art || x.metadata.overnumbered || (x.metadata.signature && x.classification.type === 'Legend')),
    tags: (x.tags || []).map(norm), num: x.collector_number ?? null,
    code: x.riftbound_id.split('-').slice(0, 2).join('-').toUpperCase(), src: 'riot',
  })),
});
