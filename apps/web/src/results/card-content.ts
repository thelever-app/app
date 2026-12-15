import { GAP_MARKER, type AvatarDto } from '@thelever-app/protocol';
import type { PlayState } from '../game/play-state.ts';
import type { TFunction } from 'i18next';
import { percentOf } from '../i18n/format.ts';
import type { IconName } from '../components/icon.tsx';
import { TITLE_ICONS, soulmatesOf, titlesOf } from './titles.ts';

/** A person on a card: their avatar, and their nickname only if the player shows it. */
export interface CardPerson {
  readonly avatar: AvatarDto;
  readonly name: string | null;
}

/** A title on a card, with whoever won it with the player: the partner of Almas gemelas. */
export interface CardChip {
  readonly icon: IconName;
  /** The name of the title. */
  readonly text: string;
  /** What the chip says: with the nickname of the partner only if the player shows it. */
  readonly shown: string;
  readonly people: readonly CardPerson[];
}

/** An option of a dilemma on a card: its text, its share and its colour. */
export interface CardBar {
  readonly text: string;
  readonly percent: number;
  /** The share as the language writes it: «67 %», «67%». */
  readonly shown: string;
  /** The token of its colour as on the dilemma: its name, or its `var()`. */
  readonly color: string;
  /** Only when the player shows what they voted: the option they voted. */
  readonly mine?: true;
}

/** A part of a card under its label: people, chips of titles, a text or the bars of a distribution. */
export type CardSection =
  | {
      readonly kind: 'people';
      readonly label: string;
      /** Next to the avatar of whoever the player does not name. */
      readonly someone: string;
      readonly people: readonly CardPerson[];
    }
  | { readonly kind: 'chips'; readonly label: string; readonly chips: readonly CardChip[] }
  | {
      readonly kind: 'dilemma';
      readonly label: string;
      readonly text: string;
      readonly bars: readonly CardBar[];
      /** How many answered, under the bars, where the card says it. */
      readonly answers?: string;
    }
  | {
      readonly kind: 'ranking';
      readonly label: string;
      /** Each line, from the first: its place, the nickname and what it says of the points. */
      readonly lines: readonly {
        readonly position: number;
        readonly name: string;
        readonly points: string;
        /** The points as the card draws them, the number alone. */
        readonly score: string;
        readonly avatar: AvatarDto;
      }[];
    };

/** Each card has its own design: the daily dilemma, the player's, the group's and the week of a league. */
export type CardDesign = 'daily' | 'personal' | 'group' | 'league';

/** What a card says, the same for the image and for who cannot see it. */
export interface CardContent {
  readonly design: CardDesign;
  /** The sign on top, in parts the card writes with «·» between them, or breaks at them. */
  readonly eyebrow: readonly string[];
  readonly headline: string;
  readonly subline: string | null;
  /** On the card of the player, their place in two parts: «3.º» and «de 9 · 6 dilemas». */
  readonly place?: { readonly position: string; readonly of: string };
  /** Who the headline names, with their avatar: the Mentalist of the week. */
  readonly person?: CardPerson;
  readonly sections: readonly CardSection[];
  /** The question at the foot of the card, which also goes with it when it is shared. */
  readonly invitation: string;
}

/** Who answered a dilemma before a card shows how they split: fewer could be told apart. */
export const FEWEST_VOTES_ON_THE_PLAYERS_CARD = 5;

type Translate = TFunction;

/**
 * The card of a player of a nominal room: their place, who knows them best and their titles, with
 * the partner of Almas gemelas. The nicknames of the others only if the player shows them.
 */
export function personalCardOf(
  game: PlayState,
  t: Translate,
  showNames: boolean,
  language: string,
): CardContent {
  const playerOf = (playerId: string) =>
    game.players.find((player) => player.playerId === playerId);
  const personOf = (playerId: string): CardPerson[] => {
    const player = playerOf(playerId);
    return player ? [{ avatar: player.avatar, name: showNames ? player.nickname : null }] : [];
  };
  const mine = game.ranking?.find(({ playerId }) => playerId === game.playerId);
  const knowers = (game.results?.knownBestBy?.playerIds ?? []).flatMap(personOf);
  const partners = soulmatesOf(game.results, game.playerId).flatMap(personOf);
  const chips = titlesOf(game.results, game.playerId).map(({ title }): CardChip => {
    const text = t(`results.titles.${title}`);
    const people = title === 'almas-gemelas' ? partners : [];
    const names = people.flatMap(({ name }) => (name ? [name] : []));
    return {
      icon: TITLE_ICONS[title],
      text,
      shown:
        names.length > 0 ? t('card.withPartner', { title: text, name: names.join(', ') }) : text,
      people,
    };
  });
  const dilemmas = t('card.dilemmas', { count: game.dilemmas.length });
  const players = game.ranking?.length ?? 0;
  const divisive = divisiveSectionOf(game, t, language, FEWEST_VOTES_ON_THE_PLAYERS_CARD);
  return {
    design: 'personal',
    eyebrow: [],
    headline: mine ? t('card.place', { position: mine.position, players }) : dilemmas,
    subline: mine ? dilemmas : null,
    ...(mine && {
      place: {
        position: t('card.position', { position: mine.position }),
        of: `${t('card.ofPlayers', { players })} · ${dilemmas}`,
      },
    }),
    sections: [
      ...(knowers.length > 0
        ? [
            {
              kind: 'people' as const,
              label: t('card.knowsMe'),
              someone: t('card.someone'),
              people: knowers,
            },
          ]
        : []),
      ...(chips.length > 0 ? [{ kind: 'chips' as const, label: t('card.myTitles'), chips }] : []),
      ...(divisive ? [divisive] : []),
    ],
    invitation: t('card.invitation'),
  };
}

/**
 * The card of the group of an anonymous room: how many dilemmas it played and the one that divided
 * it the most, with how it split; nothing of any player, the gap written as «alguien del grupo».
 */
export function groupCardOf(game: PlayState, t: Translate, language: string): CardContent {
  const divisive = divisiveSectionOf(game, t, language, 1);
  return {
    design: 'group',
    eyebrow: [t('card.ourGame')],
    headline: t('card.dilemmas', { count: game.dilemmas.length }),
    subline: null,
    sections: divisive ? [divisive] : [],
    invitation: t('card.invitation'),
  };
}

/**
 * The dilemma that divided the group the most, with how it split, once at least `fewest` voted it;
 * the gap written as «alguien del grupo», whoever it was.
 */
function divisiveSectionOf(
  game: PlayState,
  t: Translate,
  language: string,
  fewest: number,
): CardSection | undefined {
  const divisive = game.results?.mostDivisiveDilemma;
  const dilemma = game.dilemmas.find(({ dilemmaId }) => dilemmaId === divisive?.dilemmaId);
  const total = divisive?.distribution.reduce((sum, { count }) => sum + count, 0) ?? 0;
  if (!divisive || !dilemma || total < fewest) return undefined;
  const someone = t('pickDilemmas.someone');
  const plain = (text: string) => text.replaceAll(GAP_MARKER, someone);
  return {
    kind: 'dilemma',
    label: t('card.mostDivisive'),
    text: plain(dilemma.text),
    bars: divisive.distribution.map(({ optionId, count }) => {
      const index = dilemma.options.findIndex((option) => option.optionId === optionId);
      const percent = Math.round((count / total) * 100);
      return {
        text: plain(dilemma.options[index]?.text ?? ''),
        percent,
        shown: percentOf(percent, language),
        color: optionColor(dilemma.options.length, index),
      };
    }),
  };
}

/** The token of the colour of an option by its position, as on the dilemma: a and b for two, 1 to 4 for more. */
function optionColor(count: number, index: number): string {
  return count === 2 ? `--color-option-${'ab'[index]}` : `--color-option-${index + 1}`;
}

/** Everyone whose avatar is on the card, in the order it draws them. */
export function peopleOn(content: CardContent): CardPerson[] {
  return [
    ...(content.person ? [content.person] : []),
    ...content.sections.flatMap((section) =>
      section.kind === 'people'
        ? section.people
        : section.kind === 'chips'
          ? section.chips.flatMap(({ people }) => people)
          : section.kind === 'ranking'
            ? section.lines.map(({ avatar, name }) => ({ avatar, name }))
            : [],
    ),
  ];
}

/** The card in words, for who cannot see the image: the same lines, in the same order. */
export function describeCard(content: CardContent, t: Translate): string {
  const lines = [content.eyebrow.join(' · '), content.headline, content.subline ?? ''];
  for (const section of content.sections) {
    lines.push(section.label);
    if (section.kind === 'people') {
      lines.push(...section.people.map(({ name }) => name ?? t('card.someone')));
    } else if (section.kind === 'chips') {
      lines.push(
        ...section.chips.map(({ text, people }) =>
          people.length === 0
            ? text
            : t('card.withPartner', {
                title: text,
                name: people.map(({ name }) => name ?? t('card.someone')).join(', '),
              }),
        ),
      );
    } else if (section.kind === 'ranking') {
      lines.push(
        ...section.lines.map(({ position, name, points }) => `${position}. ${name}, ${points}`),
      );
    } else {
      lines.push(
        section.text,
        ...section.bars.map(
          ({ text, shown, mine }) =>
            `${mine ? t('daily.card.yourVote', { option: text }) : text}, ${shown}`,
        ),
        section.answers ?? '',
      );
    }
  }
  return lines.filter((line) => line !== '').join('. ');
}
