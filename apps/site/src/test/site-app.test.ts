import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { buildSite } from '../build-site.ts';
import { withDailyClassics } from '../daily-classics.ts';
import { InMemorySiteFiles } from '../files/in-memory-site-files.ts';
import { publishSite } from '../files/publish-site.ts';
import { assetPath } from '../serve/assets.ts';
import { cachedSite } from '../serve/cached-site.ts';
import { createSiteApp } from '../serve/site-app.ts';
import { LANGUAGES } from '../texts/index.ts';
import { onLoopback } from './support/loopback.ts';

async function appWithASite() {
  const files = new InMemorySiteFiles();
  await publishSite(
    buildSite({ dilemmas: [], withdrawn: [] }, LANGUAGES, {
      origin: 'https://thelever.test',
      appBase: '',
      donationUrl: 'https://ko-fi.test/thelever',
      owner: { name: 'TestOwner', taxId: 'TestTaxId', address: 'TestAddress' },
    }),
    files,
  );
  return onLoopback(
    createSiteApp({
      site: cachedSite(files, 60_000),
      environment: 'prod',
      languages: [...LANGUAGES.keys()],
      origin: 'https://thelever.test',
    }),
  );
}

describe('the service of the public web', () => {
  it('should answer with the pages of the site, as respond says', async () => {
    // Act
    const response = await request(await appWithASite()).get('/es/');

    // Assert
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/html');
    expect(response.headers['cache-control']).toContain('s-maxage');
    expect(response.text).toContain('Dilemas morales para jugar con tu gente');
  });

  it('should send the security headers with every answer, pages and assets alike', async () => {
    // Arrange
    const app = await appWithASite();

    // Act
    const answers = [await request(app).get('/es/'), await request(app).get('/es/no-existe')];

    // Assert
    for (const { headers } of answers) {
      expect(headers['x-content-type-options']).toBe('nosniff');
      expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
      expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
      expect(headers['permissions-policy']).toContain('camera=()');
    }
  });

  it('should serve the stylesheet, the fonts and the illustrations of the pages', async () => {
    // Arrange
    const app = await appWithASite();

    // Act
    const css = await request(app).get(assetPath('site.css'));
    const font = await request(app).get('/_site/fonts/barlow-400.woff2');
    const mascot = await request(app).get('/_site/mascot-waving.svg');
    const icon = await request(app).get('/_site/icon.svg');
    const scene = await request(app).get('/_site/waving-at-junction.svg');
    const face = await request(app).get(assetPath('avatars/face-01-hair-11-turquoise.svg'));

    // Assert
    expect(css.status).toBe(200);
    expect(face.headers['content-type']).toBe('image/svg+xml');
    expect(String(face.body)).toContain('<svg');
    expect(font.headers['content-type']).toBe('font/woff2');
    expect(mascot.headers['content-type']).toBe('image/svg+xml');
    expect(icon.headers['content-type']).toBe('image/svg+xml');
    expect(scene.headers['content-type']).toBe('image/svg+xml');
  });

  it('should keep where the visit came from when the root sends to the home in the language', async () => {
    // Act
    const response = await request(await appWithASite())
      .get('/?utm_source=card&utm_campaign=personal')
      .set('Accept-Language', 'en');

    // Assert
    expect(response.status).toBe(302);
    expect(response.headers.location).toBe('/en/?utm_source=card&utm_campaign=personal');
  });

  it('should answer 503 while no site has been generated', async () => {
    // Arrange
    const app = await onLoopback(
      createSiteApp({
        site: cachedSite(new InMemorySiteFiles(), 60_000),
        environment: 'prod',
        languages: [...LANGUAGES.keys()],
        origin: 'https://thelever.test',
      }),
    );

    // Act
    const response = await request(app).get('/es/');

    // Assert
    expect(response.status).toBe(503);
  });

  it('should answer 404 to an asset that does not exist, whatever its name', async () => {
    // Act
    const response = await request(await appWithASite()).get('/_site/__proto__');

    // Assert
    expect(response.status).toBe(404);
    expect(response.text).toBe('');
  });

  it('should answer under /_site/ the classic daily dilemma the widget of other websites reads, next to the assets', async () => {
    // Arrange
    const files = new InMemorySiteFiles();
    const dilemma = {
      language: 'es',
      text: 'TestText',
      options: [
        { optionId: 'TestOptionA', text: 'TestTextA' },
        { optionId: 'TestOptionB', text: 'TestTextB' },
      ],
    };
    await publishSite(
      withDailyClassics(
        buildSite({ dilemmas: [], withdrawn: [] }, LANGUAGES, {
          origin: 'https://thelever.test',
          appBase: '',
          donationUrl: 'https://ko-fi.test/thelever',
          owner: { name: 'TestOwner', taxId: 'TestTaxId', address: 'TestAddress' },
        }),
        [{ day: '2026-12-21', language: 'es', dilemma }],
      ),
      files,
    );
    const app = await onLoopback(
      createSiteApp({
        site: cachedSite(files, 60_000),
        environment: 'prod',
        languages: [...LANGUAGES.keys()],
        origin: 'https://thelever.test',
      }),
    );

    // Act
    const response = await request(app).get('/_site/daily/classic/2026-12-21/es.json');

    // Assert
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('application/json');
    expect(response.body).toEqual({ dilemma });
  });

  it('should read the site again before answering that an address does not exist', async () => {
    // Arrange: the instance read the site before the dilemma was published.
    const files = new InMemorySiteFiles();
    const config = {
      origin: 'https://thelever.test',
      appBase: '',
      donationUrl: 'https://ko-fi.test/thelever',
      owner: { name: 'TestOwner', taxId: 'TestTaxId', address: 'TestAddress' },
    };
    await publishSite(buildSite({ dilemmas: [], withdrawn: [] }, LANGUAGES, config), files);
    let now = 0;
    const app = await onLoopback(
      createSiteApp({
        site: cachedSite(files, 300_000, () => now),
        environment: 'prod',
        languages: [...LANGUAGES.keys()],
        origin: config.origin,
      }),
    );
    await request(app).get('/es/');
    await publishSite(
      buildSite(
        {
          dilemmas: [
            {
              number: 7,
              dilemmaId: 'dlm-7',
              publicId: 'TestPublicId',
              language: 'es',
              name: 'El tranvía',
              text: 'TestText',
              options: [
                { optionId: 'a', text: 'TestA' },
                { optionId: 'b', text: 'TestB' },
              ],
              category: 'life-and-death',
              arguments: {
                options: [
                  { optionId: 'a', for: 'TestForA', against: 'TestAgainstA' },
                  { optionId: 'b', for: 'TestForB', against: 'TestAgainstB' },
                ],
              },
            },
          ],
          withdrawn: [],
        },
        LANGUAGES,
        config,
      ),
      files,
    );

    // Act
    now = 60_000;
    const response = await request(app).get('/es/vida-y-muerte/el-tranvia-7');

    // Assert
    expect(response.status).toBe(200);
  });
});
