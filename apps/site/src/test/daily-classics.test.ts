import type { DailyClassicDilemmaOutput } from '@thelever-app/dilemmas';
import { DailyClassicDilemmaResponseDto } from '@thelever-app/protocol';
import { describe, expect, it } from 'vitest';
import { buildSite } from '../build-site.ts';
import { dailyClassicsOf, daysToPublishAt, withDailyClassics } from '../daily-classics.ts';
import { respond } from '../respond.ts';
import { LANGUAGES } from '../texts/index.ts';

const CONFIG = {
  origin: 'https://thelever.test',
  appBase: '',
  owner: { name: 'TestOwner', taxId: 'TestTaxId', address: 'TestAddress' },
  donationUrl: 'https://ko-fi.test/thelever',
};
const OPTIONS = { environment: 'prod', origin: CONFIG.origin, languages: ['es', 'en'] } as const;

const TROLLEY: DailyClassicDilemmaOutput = {
  language: 'es',
  text: 'TestText',
  options: [
    { optionId: 'TestOptionA', text: 'TestTextA' },
    { optionId: 'TestOptionB', text: 'TestTextB' },
  ],
};

/** The classic dilemma of that day in every language; none on any other day. */
function scheduledOn(day: string) {
  return async (query: { readonly day: string; readonly language: string }) =>
    query.day === day ? TROLLEY : null;
}

async function siteWith(day: string, days: readonly string[]) {
  const site = withDailyClassics(
    buildSite({ dilemmas: [], withdrawn: [] }, LANGUAGES, CONFIG),
    await dailyClassicsOf(scheduledOn(day), days, ['es', 'en']),
  );
  return { manifest: site.manifest, read: async (file: string) => site.files.get(file)?.body };
}

describe('the classic daily dilemma of the public web, which the widget of other websites reads', () => {
  it('should publish yesterday, today, tomorrow and the day after in UTC, so every time zone has its day until the next run', () => {
    // Act
    const days = daysToPublishAt(new Date('2026-12-31T04:00:00Z'));

    // Assert
    expect(days).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });

  it('should answer the dilemma of a day in a language as the widget reads it, kept a while in the CDN', async () => {
    // Arrange
    const site = await siteWith('2026-12-21', ['2026-12-21']);

    // Act
    const answer = await respond('/_site/daily/classic/2026-12-21/en.json', site, OPTIONS);

    // Assert
    expect(answer.status).toBe(200);
    expect(answer.headers['Content-Type']).toBe('application/json; charset=utf-8');
    expect(answer.headers['Cache-Control']).toContain('s-maxage');
    expect(DailyClassicDilemmaResponseDto.parse(JSON.parse(answer.body!))).toEqual({
      dilemma: TROLLEY,
    });
  });

  it('should answer no dilemma on a published day without a classic one', async () => {
    // Arrange
    const site = await siteWith('2026-12-21', ['2026-12-21', '2026-12-22']);

    // Act
    const answer = await respond('/_site/daily/classic/2026-12-22/es.json', site, OPTIONS);

    // Assert
    expect(answer.status).toBe(200);
    expect(JSON.parse(answer.body!)).toEqual({ dilemma: null });
  });

  it('should answer 404, kept only a minute, to a day it did not publish, a language of no page or an address of no day', async () => {
    // Arrange
    const site = await siteWith('2026-12-21', ['2026-12-21']);

    // Act
    const answers = await Promise.all(
      [
        '/_site/daily/classic/2026-12-25/es.json',
        '/_site/daily/classic/2026-12-21/xx.json',
        '/_site/daily/classic/manifest/es.json',
      ].map((path) => respond(path, site, OPTIONS)),
    );

    // Assert
    for (const answer of answers) {
      expect(answer.status).toBe(404);
      expect(answer.headers['Cache-Control']).not.toContain('s-maxage');
    }
  });
});
