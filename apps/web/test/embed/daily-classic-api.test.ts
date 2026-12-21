import { describe, expect, it } from 'vitest';
import { httpDailyClassic } from '../../src/embed/daily-classic-api.ts';

const CLASSIC = {
  language: 'es',
  text: 'TestText',
  options: [
    { optionId: 'TestOptionA', text: 'TestTextA' },
    { optionId: 'TestOptionB', text: 'TestTextB' },
  ],
};

function answering(status: number, body: unknown) {
  const urls: string[] = [];
  const send = (async (url: RequestInfo | URL) => {
    urls.push(String(url));
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  return { send, urls };
}

describe('httpDailyClassic', () => {
  it('should read the classic daily dilemma of the day and language from the public web of its own domain', async () => {
    // Arrange
    const { send, urls } = answering(200, { dilemma: CLASSIC });

    // Act
    const dilemma = await httpDailyClassic(send)('2026-12-21', 'es');

    // Assert
    expect(urls).toEqual(['/_site/daily/classic/2026-12-21/es.json']);
    expect(dilemma).toEqual(CLASSIC);
  });

  it('should give none on a day without a classic dilemma', async () => {
    // Arrange
    const { send } = answering(200, { dilemma: null });

    // Act
    const dilemma = await httpDailyClassic(send)('2026-12-21', 'es');

    // Assert
    expect(dilemma).toBeNull();
  });

  it('should fail when the public web has no file for that day', async () => {
    // Arrange
    const { send } = answering(404, {});

    // Act
    const read = httpDailyClassic(send)('2026-12-21', 'es');

    // Assert
    await expect(read).rejects.toThrow('404');
  });
});
