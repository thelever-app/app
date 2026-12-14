import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar, avatarUri, faceLayerUri, hairLayerUri } from '../../src/avatar/avatar.tsx';
import { FACE_IDS, HAIR_IDS } from '../../src/avatar/faces.ts';

/** The SVG behind a data URI that DiceBear encodes. */
function svgOf(uri: string): string {
  return decodeURIComponent(uri.replace(/^data:image\/svg\+xml;(charset=)?utf-?8,/, ''));
}

describe('avatarUri', () => {
  it('should draw thirty faces and forty-eight hairs, each different', () => {
    // Act
    const faces = new Set(FACE_IDS.map(faceLayerUri));
    const hairs = new Set(HAIR_IDS.map((hair) => hairLayerUri(hair, 'turquoise')));

    // Assert
    expect(faces.size).toBe(30);
    expect(hairs.size).toBe(48);
  });

  it('should paint the avatar in the colour of the player and leave the background clear', () => {
    // Act
    const svg = svgOf(avatarUri({ face: 'face-01', hair: 'hair-01', color: 'coral' }));

    // Assert
    expect(svg).toContain('<svg');
    expect(svg).toContain('#ff7a59');
    expect(svg).not.toMatch(/<rect[^>]*fill="#ffffff"/);
  });
});

describe('Avatar', () => {
  it('should draw the avatar on the colour of the player, and dim it while disconnected', () => {
    // Act
    const { container } = render(
      <Avatar avatar={{ face: 'face-02', hair: 'hair-09', color: 'coral' }} dimmed />,
    );

    // Assert
    const avatar = container.firstElementChild as HTMLElement;
    expect(avatar.style.getPropertyValue('--avatar-color')).toBe('var(--color-player-coral)');
    expect(avatar.dataset.dimmed).toBe('true');
    expect(avatar.dataset.hair).toBe('hair-09');
    expect(avatar.querySelector('img')?.getAttribute('alt')).toBe('');
  });
});
