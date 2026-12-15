import type { AvatarDto } from '@thelever-app/protocol';
import type { IconName } from '../components/icon.tsx';
import type { CardBar, CardChip, CardContent, CardPerson, CardSection } from './card-content.ts';

// The card is designed at a quarter of its size, 270 × 480, and drawn four times larger. Every
// length here is in the units of the design.
export const DESIGN_WIDTH = 270;
export const DESIGN_HEIGHT = 480;
/** What a story covers with its own interface: nothing that matters goes above or below these. */
export const SAFE_TOP = 62;
export const SAFE_BOTTOM = 395;
export const LEFT = 20;
export const RIGHT = 250;
const WIDTH = RIGHT - LEFT;
const BOX_TOP = 66;
const BOX_BOTTOM = SAFE_BOTTOM;
const GAP_TO_CLOSING = 32;
const MASCOT = 38;
const SMALLEST_SCALE = 0.4;

export interface Font {
  readonly family: 'display' | 'text';
  /** Barlow has 500 and 600 in the app, and Barlow Condensed 600 and 700. */
  readonly weight: 500 | 600 | 700;
  readonly size: number;
  /** In ems, as CSS gives `letter-spacing`. */
  readonly spacing: number;
}

/** How wide a line is, in the units of the design. */
export type Measure = (text: string, font: Font) => number;

/** A colour of the design by its role, or the token of the colour of an option or of a player. */
export type Ink = 'ink' | 'muted' | 'primary' | 'surface' | 'border' | `--${string}`;

/** Something to draw, in the units of the design, from its top left corner. */
export type Paint =
  | {
      readonly kind: 'text';
      readonly text: string;
      readonly font: Font;
      readonly color: Ink;
      readonly x: number;
      readonly top: number;
      readonly lineHeight: number;
      readonly width: number;
      readonly align: 'left' | 'right';
    }
  | {
      readonly kind: 'box';
      readonly x: number;
      readonly top: number;
      readonly width: number;
      readonly height: number;
      readonly radius: number;
      readonly color: Ink;
    }
  | {
      readonly kind: 'bar';
      readonly x: number;
      readonly top: number;
      readonly width: number;
      readonly height: number;
      readonly percent: number;
      readonly color: Ink;
    }
  | {
      readonly kind: 'avatar';
      readonly avatar: AvatarDto;
      readonly x: number;
      readonly top: number;
      readonly size: number;
      readonly ring: number;
    }
  | {
      readonly kind: 'icon';
      readonly icon: IconName;
      readonly x: number;
      readonly top: number;
      readonly size: number;
      readonly color: Ink;
    }
  | { readonly kind: 'mascot'; readonly x: number; readonly top: number; readonly size: number };

export interface CardLayout {
  readonly paints: readonly Paint[];
  /** How much the content is scaled down to fit between the safe zones: 1 when it fits as it is. */
  readonly scale: number;
  /** The size of the question of the dilemma, before the scale; null if the card has none. */
  readonly question: number | null;
}

/** A part of the card, laid out from its own top left corner. */
interface Block {
  readonly height: number;
  readonly paints: readonly Paint[];
}

const EMPTY: Block = { height: 0, paints: [] };

const text = (weight: Font['weight'], size: number, spacing = 0): Font => ({
  family: 'text',
  weight,
  size,
  spacing,
});
const display = (weight: Font['weight'], size: number, spacing = 0): Font => ({
  family: 'display',
  weight,
  size,
  spacing,
});

/** Moves the paints of a block, and scales them from its corner. */
function placed(paints: readonly Paint[], x: number, top: number, scale = 1): Paint[] {
  return paints.map((paint): Paint => {
    switch (paint.kind) {
      case 'text':
        return {
          ...paint,
          font: { ...paint.font, size: paint.font.size * scale },
          x: x + paint.x * scale,
          top: top + paint.top * scale,
          lineHeight: paint.lineHeight * scale,
          width: paint.width * scale,
        };
      case 'box':
      case 'bar':
        return {
          ...paint,
          x: x + paint.x * scale,
          top: top + paint.top * scale,
          width: paint.width * scale,
          height: paint.height * scale,
          ...(paint.kind === 'box' && { radius: paint.radius * scale }),
        };
      case 'avatar':
        return {
          ...paint,
          x: x + paint.x * scale,
          top: top + paint.top * scale,
          size: paint.size * scale,
          ring: paint.ring * scale,
        };
      case 'icon':
      case 'mascot':
        return {
          ...paint,
          x: x + paint.x * scale,
          top: top + paint.top * scale,
          size: paint.size * scale,
        };
    }
  });
}

/** Blocks one under the other, each after its margin. */
function stacked(parts: readonly (readonly [margin: number, block: Block])[]): Block {
  const paints: Paint[] = [];
  let top = 0;
  for (const [margin, block] of parts) {
    if (block.height === 0 && block.paints.length === 0) continue;
    top += top === 0 && paints.length === 0 ? 0 : margin;
    paints.push(...placed(block.paints, 0, top));
    top += block.height;
  }
  return { height: top, paints };
}

/**
 * Breaks a text into the lines that fit the width, word by word, and a word longer than a line
 * letter by letter: nothing is cut. The first line can start further in, after a pill.
 */
export function linesOf(
  words: string,
  font: Font,
  width: number,
  measure: Measure,
  indent = 0,
): string[] {
  const lines: string[] = [];
  let line = '';
  const room = () => (lines.length === 0 ? width - indent : width);
  for (const word of words.split(/\s+/).filter(Boolean)) {
    const next = line === '' ? word : `${line} ${word}`;
    if (measure(next, font) <= room()) {
      line = next;
      continue;
    }
    if (line !== '') lines.push(line);
    let rest = word;
    while (measure(rest, font) > room() && rest.length > 1) {
      let cut = rest.length - 1;
      while (cut > 1 && measure(rest.slice(0, cut), font) > room()) cut -= 1;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  if (line !== '' || lines.length === 0) lines.push(line);
  return lines;
}

/** A text in the lines it needs, each its own paint. */
function paragraph(
  words: string,
  font: Font,
  lineHeight: number,
  width: number,
  color: Ink,
  measure: Measure,
  indent = 0,
): Block {
  const lines = linesOf(words, font, width, measure, indent);
  return {
    height: lines.length * lineHeight,
    paints: lines.map((line, index) => ({
      kind: 'text',
      text: line,
      font,
      color,
      x: index === 0 ? indent : 0,
      top: index * lineHeight,
      lineHeight,
      width: measure(line, font),
      align: 'left',
    })),
  };
}

/** The largest size that keeps the text within its lines, or the smallest in all the lines it needs. */
function sizeFor(
  words: string,
  sizes: readonly number[],
  fontOf: (size: number) => Font,
  width: number,
  maxLines: number,
  measure: Measure,
): number {
  return (
    sizes.find((size) => linesOf(words, fontOf(size), width, measure).length <= maxLines) ??
    sizes.at(-1)!
  );
}

/**
 * The sign on top, in capitals: in one line at 10 or 9, or at 9 broken at its separators, where
 * the «·» goes with the break.
 */
function eyebrow(parts: readonly string[], width: number, measure: Measure): Block {
  const upper = parts.filter(Boolean).map((part) => part.toUpperCase());
  if (upper.length === 0) return EMPTY;
  const fontOf = (size: number) => text(600, size, 0.08);
  const whole = upper.join(' · ');
  for (const size of [10, 9]) {
    if (measure(whole, fontOf(size)) <= width) {
      return paragraph(whole, fontOf(size), Math.round(size * 1.25), width, 'muted', measure);
    }
  }
  const font = fontOf(9);
  const groups: string[] = [];
  let group = '';
  for (const part of upper) {
    const joined = group === '' ? part : `${group} · ${part}`;
    if (group !== '' && measure(joined, font) > width) {
      groups.push(group);
      group = part;
    } else {
      group = joined;
    }
  }
  groups.push(group);
  return stacked(groups.map((line) => [0, paragraph(line, font, 11, width, 'muted', measure)]));
}

/** The sizes of the bars: wide and thick for two options, tighter for three or four. */
function barsStyleOf(count: number, compact: boolean) {
  const many = count >= 3;
  if (compact) {
    return many
      ? { label: 10, labelLine: 12, share: 13, shareLine: 14, bar: 4, gap: 2, between: 4 }
      : { label: 11, labelLine: 13, share: 18, shareLine: 20, bar: 8, gap: 2, between: 6 };
  }
  return many
    ? { label: 10, labelLine: 11, share: 16, shareLine: 18, bar: 6, gap: 2, between: 5 }
    : { label: 12, labelLine: 15, share: 24, shareLine: 26, bar: 12, gap: 3, between: 10 };
}

/** How the option a player voted is marked, before its text. */
const PILL = text(600, 8, 0.06);

/** Each option whole, its share at the end in its colour, and the bar of the share under it. */
function bars(
  options: readonly CardBar[],
  compact: boolean,
  width: number,
  myVote: string,
  measure: Measure,
): Block {
  const style = barsStyleOf(options.length, compact);
  const labelFont = text(600, style.label);
  const shareFont = display(700, style.share);
  const rows = options.map((option): Block => {
    const shareWidth = measure(option.shown, shareFont);
    const pillText = myVote.toUpperCase();
    const pillWidth = option.mine ? measure(pillText, PILL) + 10 : 0;
    const indent = option.mine ? pillWidth + 4 : 0;
    const label = paragraph(
      option.text,
      labelFont,
      style.labelLine,
      width - shareWidth - 8,
      'ink',
      measure,
      indent,
    );
    const row = Math.max(label.height, style.shareLine);
    const labelTop = row - label.height;
    const pill: Paint[] = option.mine
      ? [
          {
            kind: 'box',
            x: 0,
            top: labelTop + (style.labelLine - 13) / 2,
            width: pillWidth,
            height: 13,
            radius: 6.5,
            color: 'ink',
          },
          {
            kind: 'text',
            text: pillText,
            font: PILL,
            color: 'primary',
            x: 5,
            top: labelTop + (style.labelLine - 13) / 2,
            lineHeight: 13,
            width: pillWidth - 10,
            align: 'left',
          },
        ]
      : [];
    return {
      height: row + style.gap + style.bar,
      paints: [
        ...pill,
        ...placed(label.paints, 0, labelTop),
        {
          kind: 'text',
          text: option.shown,
          font: shareFont,
          color: colorOf(option.color),
          x: width,
          top: row - style.shareLine,
          lineHeight: style.shareLine,
          width: shareWidth,
          align: 'right',
        },
        {
          kind: 'bar',
          x: 0,
          top: row + style.gap,
          width,
          height: style.bar,
          percent: option.percent,
          color: colorOf(option.color),
        },
      ],
    };
  });
  return stacked(rows.map((row) => [style.between, row]));
}

/**
 * The name of the token of a colour, as a card section gives it: «--color-option-a» or the same as
 * a CSS value, «var(--color-option-a)».
 */
export function tokenOf(color: string): string {
  return /^var\(\s*(--[\w-]+)\s*\)$/.exec(color)?.[1] ?? color;
}

function colorOf(color: string): Ink {
  const token = tokenOf(color);
  return token.startsWith('--') ? (token as Ink) : '--color-option-a';
}

function question(
  words: string,
  size: number,
  lineFactor: number,
  width: number,
  measure: Measure,
) {
  return paragraph(words, display(600, size), Math.round(size * lineFactor), width, 'ink', measure);
}

/** A muted line under the bars: how many answered, how the player thought. */
function note(words: string, width: number, measure: Measure): Block {
  return paragraph(words, text(500, 10), 12, width, 'muted', measure);
}

/** The question, the invitation and the rest of a dilemma as each design draws them. */
interface Design {
  readonly question: { readonly pref: readonly number[]; readonly min: readonly number[] } | null;
  /** The content at a width, with the question at a size. */
  readonly build: (width: number, size: number) => Block;
}

const QUESTION = { pref: [28, 26, 24, 22, 20, 18], min: [17, 16, 15, 14, 13] };
const PLAYERS_QUESTION = { pref: [22, 20, 18, 17, 16], min: [15, 14, 13, 12] };

function dilemmaOf(content: CardContent): Extract<CardSection, { kind: 'dilemma' }> | undefined {
  return content.sections.find(
    (section): section is Extract<CardSection, { kind: 'dilemma' }> => section.kind === 'dilemma',
  );
}

function dailyDesign(content: CardContent, myVote: string, measure: Measure): Design {
  const dilemma = dilemmaOf(content);
  return {
    question: dilemma ? QUESTION : null,
    build: (width, size) =>
      stacked([
        [0, eyebrow(content.eyebrow, width, measure)],
        [8, dilemma ? question(dilemma.text, size, 1.08, width, measure) : EMPTY],
        [12, dilemma ? bars(dilemma.bars, false, width, myVote, measure) : EMPTY],
        [6, dilemma?.answers ? note(dilemma.answers, width, measure) : EMPTY],
        [2, content.subline ? note(content.subline, width, measure) : EMPTY],
      ]),
  };
}

function groupDesign(content: CardContent, measure: Measure): Design {
  const dilemma = dilemmaOf(content);
  return {
    question: dilemma ? QUESTION : null,
    build: (width, size) =>
      stacked([
        [0, eyebrow([...content.eyebrow, content.headline], width, measure)],
        [8, dilemma ? heading(dilemma.label, width, measure) : EMPTY],
        [6, dilemma ? question(dilemma.text, size, 1.08, width, measure) : EMPTY],
        [10, dilemma ? bars(dilemma.bars, false, width, '', measure) : EMPTY],
      ]),
  };
}

/** «Lo que más nos dividió», in the yellow of the brand on ink. */
function heading(words: string, width: number, measure: Measure): Block {
  const fontOf = (size: number) => display(600, size);
  const size = sizeFor(words, [20, 18, 16, 15, 14], fontOf, width - 16, 1, measure);
  const lines = paragraph(
    words,
    fontOf(size),
    Math.round(size * 1.15),
    width - 16,
    'primary',
    measure,
  );
  const widest = Math.max(
    ...lines.paints.map((paint) => (paint.kind === 'text' ? paint.width : 0)),
  );
  return {
    height: lines.height + 4,
    paints: [
      {
        kind: 'box',
        x: 0,
        top: 0,
        width: widest + 16,
        height: lines.height + 4,
        radius: 6,
        color: 'ink',
      },
      ...placed(lines.paints, 8, 2),
    ],
  };
}

function personalDesign(content: CardContent, measure: Measure): Design {
  const dilemma = dilemmaOf(content);
  const knowers = content.sections.find(
    (section): section is Extract<CardSection, { kind: 'people' }> => section.kind === 'people',
  );
  const chips = content.sections.flatMap((section) =>
    section.kind === 'chips' ? section.chips : [],
  );
  return {
    question: dilemma ? PLAYERS_QUESTION : null,
    build: (width, size) =>
      stacked([
        [0, hero(content.place, knowers, width, measure)],
        [6, titleChips(chips, width, measure)],
        [6, dilemma ? rule(width) : EMPTY],
        [4, dilemma ? label(dilemma.label, width, measure) : EMPTY],
        [4, dilemma ? question(dilemma.text, size, 1.1, width, measure) : EMPTY],
        [6, dilemma ? bars(dilemma.bars, true, width, '', measure) : EMPTY],
      ]),
  };
}

function rule(width: number): Block {
  return {
    height: 1.5,
    paints: [{ kind: 'box', x: 0, top: 0, width, height: 1.5, radius: 0, color: 'ink' }],
  };
}

/** A small sign in capitals over a part of the card. */
function label(words: string, width: number, measure: Measure): Block {
  return paragraph(words.toUpperCase(), text(600, 9, 0.08), 11, width, 'muted', measure);
}

/** The place of the player, large, and who knows them best, each with their avatar. */
function hero(
  place: CardContent['place'],
  knowers: Extract<CardSection, { kind: 'people' }> | undefined,
  width: number,
  measure: Measure,
): Block {
  if (!place && !knowers) return EMPTY;
  const positionFont = display(700, 44);
  const ofFont = text(600, 11);
  const placeWidth = place
    ? Math.max(measure(place.position, positionFont), measure(place.of, ofFont))
    : 0;
  const left: Block = place
    ? {
        height: 55,
        paints: [
          {
            kind: 'text',
            text: place.position,
            font: positionFont,
            color: 'ink',
            x: 0,
            top: 0,
            lineHeight: 42,
            width: measure(place.position, positionFont),
            align: 'left',
          },
          {
            kind: 'text',
            text: place.of,
            font: ofFont,
            color: 'muted',
            x: 0,
            top: 42,
            lineHeight: 13,
            width: measure(place.of, ofFont),
            align: 'left',
          },
        ],
      }
    : EMPTY;
  const columnX = place ? placeWidth + 12 : 0;
  const columnWidth = width - columnX;
  const right = knowers
    ? stacked([
        [
          0,
          paragraph(
            knowers.label.toUpperCase(),
            text(600, 8, 0.08),
            10,
            columnWidth,
            'muted',
            measure,
          ),
        ],
        ...knowers.people.map(
          (person) => [4, knower(person, knowers.someone, columnWidth, measure)] as const,
        ),
      ])
    : EMPTY;
  const height = Math.max(56, left.height, right.height);
  return {
    height,
    paints: [
      ...placed(left.paints, 0, (height - left.height) / 2),
      ...placed(right.paints, columnX, (height - right.height) / 2),
    ],
  };
}

/** An avatar with a ring and, beside it, the nickname, or «alguien del grupo» if it is hidden. */
function knower(person: CardPerson, someone: string, width: number, measure: Measure): Block {
  const nameWidth = width - 36;
  const name = person.name
    ? (() => {
        const fontOf = (size: number) => display(600, size);
        const size = sizeFor(person.name, [16, 15, 14, 13, 12], fontOf, nameWidth, 2, measure);
        return paragraph(
          person.name,
          fontOf(size),
          Math.round(size * 1.1),
          nameWidth,
          'ink',
          measure,
        );
      })()
    : paragraph(someone, text(600, 11), 13, nameWidth, 'muted', measure);
  const height = Math.max(30, name.height);
  return {
    height,
    paints: [
      { kind: 'avatar', avatar: person.avatar, x: 0, top: (height - 30) / 2, size: 30, ring: 2 },
      ...placed(name.paints, 36, (height - name.height) / 2),
    ],
  };
}

/** Every title of the player, each a yellow chip, in the rows it takes; a long one breaks inside. */
function titleChips(chips: readonly CardChip[], width: number, measure: Measure): Block {
  if (chips.length === 0) return EMPTY;
  const font = text(600, 10);
  const items = chips.map((chip) => {
    const faces = chip.people.length * 20;
    const room = width - 33 - faces;
    const words = paragraph(chip.shown, font, 12, room, 'ink', measure);
    const widest = Math.max(
      ...words.paints.map((paint) => (paint.kind === 'text' ? paint.width : 0)),
    );
    return {
      chip,
      words,
      faces,
      width: 33 + widest + faces,
      height: Math.max(22, words.height + 6),
    };
  });
  const rows: (typeof items)[] = [];
  let used = 0;
  for (const item of items) {
    const row = rows.at(-1);
    if (row && used + 6 + item.width <= width) {
      row.push(item);
      used += 6 + item.width;
    } else {
      rows.push([item]);
      used = item.width;
    }
  }
  return stacked(
    rows.map((row) => {
      const height = Math.max(...row.map((item) => item.height));
      const paints: Paint[] = [];
      let x = 0;
      for (const { chip, words, faces, width: chipWidth } of row) {
        paints.push(
          { kind: 'box', x, top: 0, width: chipWidth, height, radius: 11, color: 'primary' },
          {
            kind: 'box',
            x: x + 3,
            top: (height - 16) / 2,
            width: 16,
            height: 16,
            radius: 8,
            color: 'ink',
          },
          {
            kind: 'icon',
            icon: chip.icon,
            x: x + 5.5,
            top: (height - 11) / 2,
            size: 11,
            color: 'primary',
          },
          ...placed(words.paints, x + 24, (height - words.height) / 2),
          ...chip.people.map((person, index): Paint => ({
            kind: 'avatar',
            avatar: person.avatar,
            x: x + chipWidth - 9 - faces + 4 + index * 20,
            top: (height - 16) / 2,
            size: 16,
            ring: 0,
          })),
        );
        x += chipWidth + 6;
      }
      return [6, { height, paints }] as const;
    }),
  );
}

function leagueDesign(content: CardContent, measure: Measure): Design {
  const ranking = content.sections.find(
    (section): section is Extract<CardSection, { kind: 'ranking' }> => section.kind === 'ranking',
  );
  return {
    question: null,
    build: (width) =>
      stacked([
        [0, eyebrow(content.eyebrow, width, measure)],
        [8, mentalist(content, width, measure)],
        [10, ranking ? label(ranking.label, width, measure) : EMPTY],
        [6, ranking ? rankingRows(ranking.lines.slice(0, 5), width, measure) : EMPTY],
      ]),
  };
}

/** The Mentalist of the week: a large avatar, the title on ink and the nickname. */
function mentalist(content: CardContent, width: number, measure: Measure): Block {
  const columnWidth = width - 76;
  const pillFont = text(600, 9, 0.06);
  const pillWords = paragraph(
    (content.subline ?? '').toUpperCase(),
    pillFont,
    14,
    columnWidth - 26,
    'primary',
    measure,
  );
  const pillWidth =
    26 + Math.max(...pillWords.paints.map((paint) => (paint.kind === 'text' ? paint.width : 0)));
  const pill: Block = {
    height: pillWords.height + 2,
    paints: [
      {
        kind: 'box',
        x: 0,
        top: 0,
        width: pillWidth,
        height: pillWords.height + 2,
        radius: 8,
        color: 'ink',
      },
      { kind: 'icon', icon: 'psychology', x: 3, top: 2, size: 12, color: 'primary' },
      ...placed(pillWords.paints, 19, 1),
    ],
  };
  const fontOf = (size: number) => display(700, size);
  const size = sizeFor(content.headline, [30, 26, 22, 20, 18], fontOf, columnWidth, 2, measure);
  const name = paragraph(
    content.headline,
    fontOf(size),
    Math.round(size * 1.05),
    columnWidth,
    'ink',
    measure,
  );
  const column = stacked([
    [0, pill],
    [4, name],
  ]);
  const height = Math.max(64, column.height);
  return {
    height,
    paints: [
      ...(content.person
        ? [
            {
              kind: 'avatar' as const,
              avatar: content.person.avatar,
              x: 0,
              top: (height - 64) / 2,
              size: 64,
              ring: 2.5,
            },
          ]
        : []),
      ...placed(column.paints, 76, (height - column.height) / 2),
    ],
  };
}

type RankingLine = Extract<CardSection, { kind: 'ranking' }>['lines'][number];

/** Each line of the ranking: its place, the avatar, the whole nickname and the points; the first on a fill. */
function rankingRows(lines: readonly RankingLine[], width: number, measure: Measure): Block {
  const positionFont = text(600, 11);
  const pointsFont = text(600, 12);
  return stacked(
    lines.map((line, index) => {
      const nameFont = text(index === 0 ? 600 : 500, 12);
      const pointsWidth = measure(line.score, pointsFont);
      const nameX = 6 + 12 + 8 + 20 + 8;
      const name = paragraph(
        line.name,
        nameFont,
        14,
        width - nameX - 8 - pointsWidth - 8,
        'ink',
        measure,
      );
      const height = Math.max(24, name.height + 4);
      const position = String(line.position);
      return [
        4,
        {
          height,
          paints: [
            ...(index === 0
              ? [
                  {
                    kind: 'box' as const,
                    x: 0,
                    top: 0,
                    width,
                    height,
                    radius: 8,
                    color: 'surface' as const,
                  },
                ]
              : []),
            {
              kind: 'text',
              text: position,
              font: positionFont,
              color: 'muted',
              x: 18,
              top: (height - 14) / 2,
              lineHeight: 14,
              width: measure(position, positionFont),
              align: 'right',
            },
            {
              kind: 'avatar',
              avatar: line.avatar,
              x: 26,
              top: (height - 20) / 2,
              size: 20,
              ring: 0,
            },
            ...placed(name.paints, nameX, (height - name.height) / 2),
            {
              kind: 'text',
              text: line.score,
              font: pointsFont,
              color: 'ink',
              x: width - 8,
              top: (height - 14) / 2,
              lineHeight: 14,
              width: pointsWidth,
              align: 'right',
            },
          ],
        },
      ] as const;
    }),
  );
}

/** The foot of every card: the invitation, «thelever.app» underlined and La Palanca beside them. */
function closing(invitation: string, measure: Measure): Block {
  const words = paragraph(invitation, display(600, 13), 14, WIDTH - MASCOT - 8, 'ink', measure);
  const wordmarkFont = display(700, 20, 0.01);
  const wordmarkWidth = measure('thelever.app', wordmarkFont);
  const column = words.height + 2 + 22;
  const height = Math.max(MASCOT, column);
  const top = (height - column) / 2;
  const wordmarkTop = top + words.height + 2;
  return {
    height,
    paints: [
      ...placed(words.paints, 0, top),
      {
        kind: 'box',
        x: 0,
        top: wordmarkTop + 22 * 0.58,
        width: wordmarkWidth,
        height: 22 * 0.42,
        radius: 0,
        color: 'primary',
      },
      {
        kind: 'text',
        text: 'thelever.app',
        font: wordmarkFont,
        color: 'ink',
        x: 0,
        top: wordmarkTop,
        lineHeight: 22,
        width: wordmarkWidth,
        align: 'left',
      },
      { kind: 'mascot', x: WIDTH - MASCOT, top: (height - MASCOT) / 2, size: MASCOT },
    ],
  };
}

function designOf(content: CardContent, myVote: string, measure: Measure): Design {
  switch (content.design) {
    case 'daily':
      return dailyDesign(content, myVote, measure);
    case 'personal':
      return personalDesign(content, measure);
    case 'group':
      return groupDesign(content, measure);
    case 'league':
      return leagueDesign(content, measure);
  }
}

/**
 * Lays the card out between its safe zones. Nothing is cut: when it does not fit, the question
 * goes down to its smallest size and then the whole content is scaled down at once, wider by as
 * much, so its lines are longer. The foot is never scaled and always 32 under the content, and
 * what is left over goes equally above and below.
 */
export function layoutCard(content: CardContent, myVote: string, measure: Measure): CardLayout {
  const foot = closing(content.invitation, measure);
  const room = BOX_BOTTOM - BOX_TOP - GAP_TO_CLOSING - foot.height;
  const design = designOf(content, myVote, measure);
  const sizes = design.question ? [...design.question.pref, ...design.question.min] : [0];
  const smallest = sizes.at(-1)!;
  let scale = 1;
  let size = sizes.find((candidate) => design.build(WIDTH, candidate).height <= room);
  if (size === undefined) {
    size = smallest;
    scale = SMALLEST_SCALE;
    for (let hundredths = 99; hundredths >= SMALLEST_SCALE * 100; hundredths -= 1) {
      const candidate = hundredths / 100;
      if (design.build(WIDTH / candidate, size).height * candidate <= room) {
        scale = candidate;
        break;
      }
    }
  }
  const main = design.build(WIDTH / scale, size);
  const total = main.height * scale + GAP_TO_CLOSING + foot.height;
  const top = BOX_TOP + Math.max(0, (BOX_BOTTOM - BOX_TOP - total) / 2);
  return {
    paints: [
      ...placed(main.paints, LEFT, top, scale),
      ...placed(foot.paints, LEFT, top + main.height * scale + GAP_TO_CLOSING),
    ],
    scale,
    question: design.question ? size : null,
  };
}
