import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  BEARDS,
  FACES,
  HAIRS,
  PLAYER_COLOR_HEX,
  avatarDataUri,
  avatarSvg,
  faceLayerDataUri,
  hairLayerDataUri,
} from '../faces.ts';
import type { DesignTokens } from '../tokens-css.ts';

const tokens = JSON.parse(
  readFileSync(new URL('../tokens.json', import.meta.url), 'utf8'),
) as DesignTokens;

/** The SVG behind a data URI. */
function svgOf(uri: string): string {
  return decodeURIComponent(uri.replace(/^data:image\/svg\+xml;(charset=)?utf-?8,/, ''));
}

describe('faces', () => {
  it('should have forty-six faces and sixty hairs, the last twelve with a beard or a moustache', () => {
    // Assert
    expect(Object.keys(FACES)).toHaveLength(46);
    expect(Object.keys(FACES)[45]).toBe('face-46');
    expect(new Set(Object.values(FACES).map((face) => JSON.stringify(face))).size).toBe(46);
    expect(Object.keys(HAIRS)).toHaveLength(60);
    expect(Object.keys(HAIRS)[59]).toBe('hair-60');
    expect(Object.keys(BEARDS)).toEqual(Object.keys(HAIRS).slice(48));
  });

  it('should paint each player colour with the hex of its token', () => {
    // Act
    const fromTokens = Object.fromEntries(
      tokens.color.tokens
        .filter(({ name }) => name.startsWith('player-'))
        .map(({ name, value }) => [name.replace('player-', ''), value.light.toLowerCase()]),
    );

    // Assert
    expect(PLAYER_COLOR_HEX).toEqual(fromTokens);
  });
});

describe('avatarSvg', () => {
  it('should paint the skin and the clothes with the colour of the player, on a clear background', () => {
    // Act
    const svg = avatarSvg({ face: 'face-03', hair: 'hair-08', color: 'coral' });

    // Assert
    expect(svg).toContain('<svg');
    expect(svg).toContain('#ff7a59');
    expect(svg).not.toMatch(/<rect[^>]*fill="#ffffff"/);
  });

  it('should draw a different avatar for another hair with the same face and colour', () => {
    // Act
    const one = avatarSvg({ face: 'face-01', hair: 'hair-01', color: 'turquoise' });
    const other = avatarSvg({ face: 'face-01', hair: 'hair-02', color: 'turquoise' });

    // Assert
    expect(one).not.toBe(other);
  });

  it('should draw a face of Notionists on the head, in the place and with the stroke of Open Peeps', () => {
    // Act
    const notionists = avatarSvg({ face: 'face-31', hair: 'hair-49', color: 'coral' });
    const openPeeps = avatarSvg({ face: 'face-01', hair: 'hair-49', color: 'coral' });

    // Assert
    expect(notionists).toContain('<g transform="translate(286 205) scale(0.62)">');
    expect(notionists).toContain('stroke-width="8"');
    expect(notionists).toContain('#ff7a59');
    expect(openPeeps).not.toContain('scale(0.62)');
  });

  it('should give the same drawing as a data URI', () => {
    // Act
    const avatar = { face: 'face-05', hair: 'hair-12', color: 'lime' } as const;

    // Assert
    expect(svgOf(avatarDataUri(avatar))).toBe(avatarSvg(avatar));
  });
});

describe('the layers of the picker', () => {
  it('should draw forty-six different faces without the colour of the player', () => {
    // Act
    const faces = Object.keys(FACES).map((face) =>
      svgOf(faceLayerDataUri(face as keyof typeof FACES)),
    );

    // Assert
    expect(new Set(faces).size).toBe(46);
    expect(faces.every((svg) => svg.startsWith('<svg'))).toBe(true);
    expect(faces[30]).toContain('scale(0.62)');
    expect(faces[30]).not.toContain('#ffc93c');
  });

  it('should draw sixty different hairs on the skin of the colour of the player', () => {
    // Act
    const hairs = Object.keys(HAIRS).map((hair) =>
      svgOf(hairLayerDataUri(hair as keyof typeof HAIRS, 'sky')),
    );

    // Assert
    expect(new Set(hairs).size).toBe(60);
    expect(hairs[0]).toContain('#4fb3ff');
  });

  it('should draw the beard with the hair, in the tile of the hair and on the avatar', () => {
    // Act
    const shaven = svgOf(hairLayerDataUri('hair-01', 'sky'));
    const bearded = svgOf(hairLayerDataUri('hair-49', 'sky'));
    const whole = avatarSvg({ face: 'face-01', hair: 'hair-01', color: 'sky' });
    const wholeBearded = avatarSvg({ face: 'face-01', hair: 'hair-49', color: 'sky' });

    // Assert
    expect(bearded.length).toBeGreaterThan(shaven.length);
    expect(wholeBearded.length).toBeGreaterThan(whole.length);
  });

  it('should leave the face out of the hair and the hair out of the face', () => {
    // Act
    const face = svgOf(faceLayerDataUri('face-01'));
    const hair = svgOf(hairLayerDataUri('hair-01', 'sky'));
    const whole = avatarSvg({ face: 'face-01', hair: 'hair-01', color: 'sky' });

    // Assert
    expect(face.length).toBeLessThan(whole.length);
    expect(hair.length).toBeLessThan(whole.length);
    expect(face).not.toContain('#4fb3ff');
  });
});
