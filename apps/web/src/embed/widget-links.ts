import { HOME_PATH } from '../home-path.ts';

/** Where the widget takes the visitor: always to a new tab of the app, saying where they came from. */
export interface WidgetLinks {
  /**
   * The classic daily dilemma with the option at that position chosen, from 1: the position is the
   * same in every translation, whichever the app opens in.
   */
  option(position: number, language: string): string;
  /** The home of the app, when there is no dilemma to show. */
  home(language: string): string;
}

const SOURCE = /^[A-Za-z0-9-]{1,64}$/;

/**
 * The links of the widget embedded with `search` (`?lang=es&source=eldiestro`): the `source` of the
 * website goes as `utm_source`, or `widget` if it gives none that is only letters, digits and hyphens.
 */
export function widgetLinks(origin: string, search: string): WidgetLinks {
  const given = new URLSearchParams(search).get('source') ?? '';
  const campaign = { utm_source: SOURCE.test(given) ? given : 'widget', utm_medium: 'widget' };
  const link = (path: string, params: Record<string, string>) =>
    `${origin}${path}?${new URLSearchParams({ ...params, ...campaign }).toString()}`;

  return {
    option: (position, language) =>
      link('/daily/classic', { option: String(position), lang: language }),
    home: (language) => link(HOME_PATH, { lang: language }),
  };
}
