import { afterEach, describe, expect, it, vi } from 'vitest';
import { cardLink, shareImage } from '../../src/results/share-image.ts';

const IMAGE = new Blob(['png'], { type: 'image/png' });
const WORDS = {
  text: '¿Y tu grupo?',
  url: 'https://thelever.app/?utm_source=card&utm_campaign=group',
};

function phoneSharing(accepts: (data: ShareData) => boolean) {
  const shared: ShareData[] = [];
  vi.stubGlobal('navigator', {
    canShare: accepts,
    share: async (data: ShareData) => void shared.push(data),
  });
  return shared;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('cardLink', () => {
  it.each(['daily', 'personal', 'group', 'league'] as const)(
    'should say that whoever opens it came from the %s card',
    (design) => {
      // Act
      const link = cardLink(design, 'https://thelever.app');

      // Assert
      expect(link).toBe(`https://thelever.app/?utm_source=card&utm_campaign=${design}`);
    },
  );
});

describe('shareImage', () => {
  it('should share the image with the invitation and the link where the phone takes them', async () => {
    // Arrange
    const shared = phoneSharing(() => true);

    // Act
    const how = await shareImage(IMAGE, 'card.png', 'TheLever', WORDS);

    // Assert
    expect(how).toBe('shared');
    expect(shared).toHaveLength(1);
    expect(shared[0]).toMatchObject({ title: 'TheLever', text: WORDS.text, url: WORDS.url });
    expect(shared[0]?.files?.[0]?.name).toBe('card.png');
  });

  it('should share the image alone where the phone takes a file but not the words with it', async () => {
    // Arrange
    const shared = phoneSharing((data) => data.text === undefined && data.url === undefined);

    // Act
    const how = await shareImage(IMAGE, 'card.png', 'TheLever', WORDS);

    // Assert
    expect(how).toBe('shared');
    expect(shared[0]).not.toHaveProperty('text');
    expect(shared[0]).not.toHaveProperty('url');
    expect(shared[0]?.files).toHaveLength(1);
  });

  it('should download the image where there is no menu to share it, as before', async () => {
    // Arrange
    vi.stubGlobal('navigator', {});
    const createObjectURL = vi.fn(() => 'blob:card');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    // Act
    const how = await shareImage(IMAGE, 'card.png', 'TheLever', WORDS);

    // Assert
    expect(how).toBe('downloaded');
    expect(createObjectURL).toHaveBeenCalledWith(IMAGE);
    expect(click).toHaveBeenCalledOnce();
  });
});
