import type { GetSentGamePreviewUseCase } from '@thelever-app/game';
import type { Request, Response } from 'express';
import type { HttpEndpoint } from '../http/http-endpoint.ts';
import type { AppPage } from './app-page.ts';
import { previewTextsIn } from './preview-texts.ts';

/** The fixed image of the preview, of the brand and without text to translate, as the web serves it. */
const PREVIEW_IMAGE_PATH = '/sent-game-preview.png';

/**
 * GET /sent/:sentGameId: the page of the app, as the hosting rewrites the link to a sent game here,
 * with what a chat shows of it before anyone opens it: who sent it and what it plays, in the
 * language of the sender. It needs no token: whoever has the link sees this much, and nothing of its
 * members nor its dilemmas.
 */
export class SentGamePageEndpoint implements HttpEndpoint {
  readonly method = 'get';
  readonly path = '/sent/:sentGameId';
  readonly authenticated = false;
  readonly #preview: GetSentGamePreviewUseCase;
  readonly #appPage: AppPage;
  readonly #webOrigin: string;

  constructor(preview: GetSentGamePreviewUseCase, appPage: AppPage, webOrigin: string) {
    this.#preview = preview;
    this.#appPage = appPage;
    this.#webOrigin = webOrigin;
  }

  async handle(req: Request<{ sentGameId: string }>, res: Response): Promise<void> {
    const { sentGameId } = req.params;
    // Without its preview the link still opens the app: a chat only shows less of it.
    const [preview, html] = await Promise.all([
      this.#preview.execute(sentGameId).catch(() => null),
      this.#appPage.html(),
    ]);
    const texts = previewTextsIn(preview?.language ?? 'es');
    // A game with a name goes by it, and says who sent it in its description.
    const gameOf = preview && texts.title(preview.senderNickname);
    const named = preview?.name ?? gameOf;
    const title = !preview
      ? 'TheLever.app'
      : preview.deadlineText === null
        ? named
        : `${named} · ${texts.closes(preview.deadlineText)}`;
    const description = preview
      ? `${preview.name ? `${gameOf} · ` : ''}${texts.description(
          texts.ambiences[preview.ambience],
          preview.dilemmaCount,
          preview.adultsOnly,
        )}`
      : texts.gone;
    const tags = [
      ['og:type', 'website'],
      ['og:site_name', 'TheLever.app'],
      ['og:title', title],
      ['og:description', description],
      ['og:url', `${this.#webOrigin}/sent/${encodeURIComponent(sentGameId)}`],
      ['og:image', `${this.#webOrigin}${PREVIEW_IMAGE_PATH}`],
      ['og:image:width', '1200'],
      ['og:image:height', '630'],
      ['og:image:alt', 'TheLever.app'],
    ]
      .map(([property, content]) => `<meta property="${property}" content="${escaped(content!)}">`)
      .concat('<meta name="twitter:card" content="summary_large_image">')
      .join('');
    res
      .status(200)
      .type('html')
      // The deadline and the ambience never change, but the page of the app does with each deploy.
      .set('Cache-Control', 'no-cache')
      // A function, so no `$` a nickname writes is read as a pattern of the replacement.
      .send(html.replace('</head>', () => `${tags}</head>`));
  }
}

/** The text with what HTML reads as markup escaped: a nickname is written by the sender. */
function escaped(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
