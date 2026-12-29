/** What a link needs of a dilemma: its public id and the language it is read in. */
export interface LinkedDilemma {
  readonly publicId: string;
  readonly language: string;
}

function addressOf({ publicId, language }: LinkedDilemma, origin: string): string {
  return `${origin}/${language}/d/${encodeURIComponent(publicId)}`;
}

/**
 * The link of a dilemma, as a player shares it: the public web sends whoever opens it to the page
 * of the dilemma or, if it has none, to the app, to vote it alone or, one a link does not let vote
 * alone, to its detail in the catalog. It says a player shared it.
 */
export function dilemmaLink(dilemma: LinkedDilemma, origin: string): string {
  return `${addressOf(dilemma, origin)}?ref=dilemma`;
}

/** The card of a result that goes with the link of its dilemma: the daily one, or one voted alone. */
export type LinkedCard = 'daily' | 'dilemma';

/** The link of a dilemma that goes with the card of its result, saying it came from that card. */
export function dilemmaCardLink(dilemma: LinkedDilemma, card: LinkedCard, origin: string): string {
  const from = new URLSearchParams({ utm_source: 'card', utm_campaign: card });
  return `${addressOf(dilemma, origin)}?${from.toString()}`;
}
