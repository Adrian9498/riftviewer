import { describe, expect, it } from 'vitest';
import { riotCards, riotCode, riotRich, riotSymbols, type RiotCard } from '../src/data/riot';
import { norm } from '../src/data/text';
import { cardTextHTML } from '../src/data/symbols';

const card = (o: Partial<RiotCard>): RiotCard => ({ id: 'x', publicCode: 'OGN-001/298', name: 'X', cardTypeIds: ['spell'], superTypeIds: [], domainIds: [], tagIds: [], recordType: 'Base', ...o });
const tags: Record<string, string> = { diana: 'Diana', mounttargon: 'Mount Targon', leesin: 'Lee Sin' };
const conv = (cs: RiotCard[]) => riotCards(cs, 'https://map/', t => tags[t] || t, norm);

describe('catálogo de Riot', () => {
  it('el código es el de la app: sin el total y en mayúsculas', () => {
    expect(riotCode('OGN-199/298')).toBe('OGN-199');
    expect(riotCode('ogn-310*/298')).toBe('OGN-310*');
    expect(riotCode('UNL-149a/219')).toBe('UNL-149A');
  });

  it('los símbolos de Riot pasan a los códigos que dibuja la app', () => {
    // Moonfall, Xerath (Furia), Mister Root (Caos), Lotus Trap y la carta que lee el dominio de la runa
    expect(riotSymbols('give enemy units there -2 [S] this turn.')).toBe('give enemy units there -2 :rb_might: this turn.');
    expect(riotSymbols('[C], [T]: Deal 3 to a unit.', ['fury'])).toBe(':rb_rune_fury:, :rb_exhaust:: Deal 3 to a unit.');
    expect(riotSymbols('pay [1][C] as an additional cost', ['chaos'])).toBe('pay :rb_energy_1::rb_rune_chaos: as an additional cost');
    expect(riotSymbols('Hide now for [A] to react with later for [0].')).toBe('Hide now for :rb_rune_rainbow: to react with later for :rb_energy_0:.');
    expect(riotSymbols('[R] — Deal 2. [B] — Draw 1. [Y] — Stun. [G] [O] [P]')).toBe(':rb_rune_fury: — Deal 2. :rb_rune_mind: — Draw 1. :rb_rune_order: — Stun. :rb_rune_calm: :rb_rune_body: :rb_rune_chaos:');
    // con dos dominios, [C] es cualquier runa; [E] y [M] son las letras viejas de agotar y poder
    expect(riotSymbols('[E]: pay [C]. +1 [M]', ['body', 'order'])).toBe(':rb_exhaust:: pay :rb_rune_rainbow:. +1 :rb_might:');
    // las palabras clave quedan igual
    expect(riotSymbols('[Action] [Shield 2] [Deathknell][>]')).toBe('[Action] [Shield 2] [Deathknell][>]');
  });

  it('las líneas son párrafos y las de "*" una lista', () => {
    expect(riotRich('Do one:\n* [R] — Deal 2.\n* [B] — Draw 1.\nThen end.')).toBe('<p>Do one:</p><ul><li>[R] — Deal 2.</li><li>[B] — Draw 1.</li></ul><p>Then end.</p>');
    // y se dibuja seguro: el ">" de [Deathknell][>] se escapa
    expect(cardTextHTML(riotRich('[Deathknell][>] Draw 1.'))).toBe('<p>[Deathknell][&gt;] Draw 1.</p>');
  });

  it('nombres como los usa la app: campeones con su título, leyendas con su campeón', () => {
    const [unit, legend, sig, lee] = conv([
      card({ publicCode: 'UNL-079/219', name: 'Diana', subtitle: 'Lunari', cardTypeIds: ['unit'], superTypeIds: ['champion'], tagIds: ['diana', 'mounttargon'], domainIds: ['chaos'], stats: { energy: 3, might: 3, power: '' } }),
      card({ publicCode: 'UNL-197/219', name: 'Scorn of the Moon', cardTypeIds: ['legend'], tagIds: ['diana'], domainIds: ['mind', 'chaos'], rarityId: 'rare' }),
      // en los hechizos de firma el subtítulo es el campeón: no va en el nombre
      card({ publicCode: 'OGN-256/298', name: 'Fox-Fire', subtitle: 'Ahri', superTypeIds: ['signature'] }),
      card({ publicCode: 'OGN-151/298', name: 'Lee Sin', subtitle: 'Centered', cardTypeIds: ['unit'], superTypeIds: ['champion'], tagIds: ['leesin', 'ionia'] }),
    ]);
    expect(unit).toMatchObject({ name: 'Diana - Lunari', type: 'Unit', sup: 'Champion', dom: ['Chaos'], tags: ['diana', 'mount targon'], e: 3, m: 3, pw: null, code: 'UNL-079', set: 'UNL' });
    expect(legend).toMatchObject({ name: 'Diana - Scorn of the Moon', n: 'diana scorn of the moon', type: 'Legend', sup: null, rar: 'Rare', dom: ['Mind', 'Chaos'] });
    expect(sig).toMatchObject({ name: 'Fox-Fire', sup: 'Signature' });
    expect(lee).toMatchObject({ name: 'Lee Sin - Centered', tags: ['lee sin', 'ionia'] });
  });

  it('stats, versiones e imagen', () => {
    const [gear, spell, alt, token] = conv([
      card({ cardTypeIds: ['gear'], stats: { energy: 2, might: 4, power: 'C' }, media: [{ name: 'card_image_mockup', url: 'media/en/a.png' }] }),
      card({ stats: { energy: 5, power: 'CC ' }, domainIds: ['colorless'] }),
      card({ publicCode: 'OGN-310*/298', recordType: 'Overnumber', description: '[NO TEXT]' }),
      card({ name: 'Gold', cardTypeIds: ['gear'], superTypeIds: ['token'] }),
    ]);
    // el equipo trae lo que suma al equipar: la app solo muestra poder en unidades
    expect(gear).toMatchObject({ e: 2, m: null, pw: 1, img: 'https://map/media/en/a.png', alt: false });
    expect(spell).toMatchObject({ pw: 2, dom: [] });
    expect(alt).toMatchObject({ alt: true, code: 'OGN-310*', text: '', rich: '' });
    expect(token.sup).toBe('Token');
  });

  it('el efecto del equipo va después del texto', () => {
    const [c] = conv([card({ description: '[Equip] [G] ([G]: Attach this.)', effect: 'I have +2 [S].', domainIds: ['calm'] })]);
    expect(c.text).toBe('[Equip] :rb_rune_calm: (:rb_rune_calm:: Attach this.) I have +2 :rb_might:.');
    expect(c.rich).toBe('<p>[Equip] :rb_rune_calm: (:rb_rune_calm:: Attach this.)</p><p>I have +2 :rb_might:.</p>');
  });
});
