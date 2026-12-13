import { afterEach, describe, expect, it } from 'vitest';
import { hostedCount, hostedImg, printingImg, setHostedImages } from '../src/data/cardimg';
import { binderImg } from '../src/collection/binder';

describe('imágenes propias (de la API de Riot)', () => {
  afterEach(() => setHostedImages(null, '../'));

  it('sin lista, todo sigue con la imagen de OpenRift', () => {
    setHostedImages(null);
    expect(hostedCount()).toBe(0);
    expect(hostedImg('OGN-199')).toBeNull();
    expect(printingImg('OGN-199', 'abc')).toBe('https://openrift.app/media/cards/abc-400w.webp');
    expect(binderImg('abc', 'OGN-199')).toBe('https://openrift.app/media/cards/abc-400w.webp');
  });

  it('con lista, la carta usa su imagen propia, sin importar mayúsculas', () => {
    setHostedImages({ v: '1.5.21', codes: { 'OGN-199': 'OGN-199.webp', 'OGN-310*': 'OGN-310s.webp' } }, '../');
    expect(hostedImg('ogn-199')).toBe('../cards/OGN-199.webp');
    expect(hostedImg('OGN-310*')).toBe('../cards/OGN-310s.webp');
    expect(printingImg('OGN-199', 'abc')).toBe('../cards/OGN-199.webp');
    expect(binderImg('abc', 'OGN-199')).toBe('../cards/OGN-199.webp');
  });

  it('las cartas que Riot no trae (promos) siguen con OpenRift', () => {
    setHostedImages({ codes: { 'OGN-199': 'OGN-199.webp' } }, 'https://riftviewer.com/');
    expect(printingImg('T1A-001', 'xyz')).toBe('https://openrift.app/media/cards/xyz-400w.webp');
    expect(hostedImg('OGN-199')).toBe('https://riftviewer.com/cards/OGN-199.webp');
    expect(binderImg('', 'T1A-001')).toBe('');
  });
});
