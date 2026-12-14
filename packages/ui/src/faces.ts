import { createAvatar, type Style } from '@dicebear/core';
import * as notionistsNeutral from '@dicebear/notionists-neutral';
import type { Options as NotionistsOptions } from '@dicebear/notionists-neutral';
import * as openPeeps from '@dicebear/open-peeps';
import type { Options } from '@dicebear/open-peeps';

type Variant<K extends keyof Options> =
  NonNullable<Options[K]> extends readonly (infer V)[] ? V : never;

type NotionistsVariant<K extends keyof NotionistsOptions> =
  NonNullable<NotionistsOptions[K]> extends readonly (infer V)[] ? V : never;

/** A face of Notionists, by its parts: the faces the avatars had before Open Peeps, and four more. */
interface NotionistsFace {
  readonly brows: NotionistsVariant<'brows'>;
  readonly eyes: NotionistsVariant<'eyes'>;
  readonly lips: NotionistsVariant<'lips'>;
  readonly nose: NotionistsVariant<'nose'>;
  readonly glasses?: NotionistsVariant<'glasses'>;
}

/**
 * The forty-six faces a player can choose, in the order the picker shows them: thirty expressions
 * of Open Peeps, then the twelve faces of Notionists the avatars had before and four more made of
 * the same parts, drawn on the head of Open Peeps.
 */
export const FACES = {
  'face-01': 'smile',
  'face-02': 'smileBig',
  'face-03': 'cheeky',
  'face-04': 'cute',
  'face-05': 'lovingGrin1',
  'face-06': 'lovingGrin2',
  'face-07': 'smileLOL',
  'face-08': 'smileTeethGap',
  'face-09': 'calm',
  'face-10': 'explaining',
  'face-11': 'eatingHappy',
  'face-12': 'awe',
  'face-13': 'driven',
  'face-14': 'serious',
  'face-15': 'solemn',
  'face-16': 'suspicious',
  'face-17': 'contempt',
  'face-18': 'concerned',
  'face-19': 'concernedFear',
  'face-20': 'fear',
  'face-21': 'tired',
  'face-22': 'eyesClosed',
  'face-23': 'blank',
  'face-24': 'hectic',
  'face-25': 'old',
  'face-26': 'angryWithFang',
  'face-27': 'rage',
  'face-28': 'veryAngry',
  'face-29': 'cyclops',
  'face-30': 'monster',
  'face-31': { brows: 'variant09', eyes: 'variant01', lips: 'variant21', nose: 'variant09' },
  'face-32': {
    brows: 'variant05',
    eyes: 'variant04',
    lips: 'variant05',
    nose: 'variant06',
    glasses: 'variant09',
  },
  'face-33': { brows: 'variant09', eyes: 'variant03', lips: 'variant14', nose: 'variant18' },
  'face-34': { brows: 'variant03', eyes: 'variant05', lips: 'variant18', nose: 'variant17' },
  'face-35': { brows: 'variant04', eyes: 'variant01', lips: 'variant21', nose: 'variant12' },
  'face-36': { brows: 'variant12', eyes: 'variant01', lips: 'variant24', nose: 'variant05' },
  'face-37': { brows: 'variant12', eyes: 'variant03', lips: 'variant21', nose: 'variant03' },
  'face-38': { brows: 'variant03', eyes: 'variant02', lips: 'variant11', nose: 'variant19' },
  'face-39': { brows: 'variant03', eyes: 'variant05', lips: 'variant21', nose: 'variant12' },
  'face-40': { brows: 'variant08', eyes: 'variant04', lips: 'variant24', nose: 'variant04' },
  'face-41': { brows: 'variant11', eyes: 'variant02', lips: 'variant20', nose: 'variant03' },
  'face-42': {
    brows: 'variant11',
    eyes: 'variant04',
    lips: 'variant06',
    nose: 'variant11',
    glasses: 'variant08',
  },
  'face-43': {
    brows: 'variant13',
    eyes: 'variant02',
    lips: 'variant12',
    nose: 'variant15',
    glasses: 'variant05',
  },
  'face-44': {
    brows: 'variant02',
    eyes: 'variant03',
    lips: 'variant30',
    nose: 'variant07',
    glasses: 'variant11',
  },
  'face-45': { brows: 'variant10', eyes: 'variant05', lips: 'variant29', nose: 'variant20' },
  'face-46': { brows: 'variant01', eyes: 'variant03', lips: 'variant25', nose: 'variant08' },
} as const satisfies Readonly<Record<string, Variant<'face'> | NotionistsFace>>;

/**
 * The sixty hairs (hats and scarves among them) a player can choose, in the order the picker shows
 * them: the last twelve repeat a short haircut with a beard or a moustache.
 */
export const HAIRS = {
  'hair-01': 'short1',
  'hair-02': 'short2',
  'hair-03': 'short3',
  'hair-04': 'short4',
  'hair-05': 'short5',
  'hair-06': 'pomp',
  'hair-07': 'flatTop',
  'hair-08': 'afro',
  'hair-09': 'medium1',
  'hair-10': 'bun',
  'hair-11': 'long',
  'hair-12': 'mediumBangs',
  'hair-13': 'bangs',
  'hair-14': 'bangs2',
  'hair-15': 'bantuKnots',
  'hair-16': 'bear',
  'hair-17': 'bun2',
  'hair-18': 'buns',
  'hair-19': 'cornrows',
  'hair-20': 'cornrows2',
  'hair-21': 'dreads1',
  'hair-22': 'dreads2',
  'hair-23': 'flatTopLong',
  'hair-24': 'grayBun',
  'hair-25': 'grayMedium',
  'hair-26': 'grayShort',
  'hair-27': 'hatBeanie',
  'hair-28': 'hatHip',
  'hair-29': 'hijab',
  'hair-30': 'longAfro',
  'hair-31': 'longBangs',
  'hair-32': 'longCurly',
  'hair-33': 'medium2',
  'hair-34': 'medium3',
  'hair-35': 'mediumBangs2',
  'hair-36': 'mediumBangs3',
  'hair-37': 'mediumStraight',
  'hair-38': 'mohawk',
  'hair-39': 'mohawk2',
  'hair-40': 'noHair1',
  'hair-41': 'noHair2',
  'hair-42': 'noHair3',
  'hair-43': 'shaved1',
  'hair-44': 'shaved2',
  'hair-45': 'shaved3',
  'hair-46': 'turban',
  'hair-47': 'twists',
  'hair-48': 'twists2',
  'hair-49': 'short1',
  'hair-50': 'short2',
  'hair-51': 'short3',
  'hair-52': 'short4',
  'hair-53': 'short5',
  'hair-54': 'pomp',
  'hair-55': 'flatTop',
  'hair-56': 'grayShort',
  'hair-57': 'noHair1',
  'hair-58': 'shaved1',
  'hair-59': 'afro',
  'hair-60': 'twists',
} as const satisfies Readonly<Record<string, Variant<'head'>>>;

/** The beard or the moustache that goes with a hair, drawn with it as one choice. */
export const BEARDS = {
  'hair-49': 'full',
  'hair-50': 'goatee1',
  'hair-51': 'moustache1',
  'hair-52': 'full2',
  'hair-53': 'chin',
  'hair-54': 'moustache3',
  'hair-55': 'goatee2',
  'hair-56': 'full3',
  'hair-57': 'full4',
  'hair-58': 'moustache6',
  'hair-59': 'full',
  'hair-60': 'moustache9',
} as const satisfies Readonly<Partial<Record<keyof typeof HAIRS, Variant<'facialHair'>>>>;

/** The colours of the players, as their tokens give them: the skin and the clothes of the avatar. */
export const PLAYER_COLOR_HEX = {
  turquoise: '#2ec4b6',
  cinnamon: '#c98a5a',
  lilac: '#9b7bff',
  sky: '#4fb3ff',
  coral: '#ff7a59',
  lime: '#8fd14f',
  mustard: '#ffc93c',
  pink: '#ff8fc7',
} as const;

export type Face = keyof typeof FACES;
export type Hair = keyof typeof HAIRS;
export type PlayerColor = keyof typeof PLAYER_COLOR_HEX;

export interface Avatar {
  readonly face: Face;
  readonly hair: Hair;
  readonly color: PlayerColor;
}

/** The dark of the hair and of the strokes, the same for everyone. */
const HAIR_COLOR = '2c1b18';

/**
 * The groups of an Open Peeps drawing after the body, in its order: the head with its hair, the
 * face, and the beard.
 */
const HEAD = 1;
const FACE = 2;
const BEARD = 3;

/** The top-level groups of an SVG body, each with what it nests. */
function groupsOf(body: string): string[] {
  const groups: string[] = [];
  let start = 0;
  while (start < body.length) {
    let depth = 0;
    let at = start;
    do {
      const opens = body.indexOf('<g', at);
      const closes = body.indexOf('</g>', at);
      if (opens !== -1 && opens < closes) {
        depth++;
        at = opens + 2;
      } else {
        depth--;
        at = closes + 4;
      }
    } while (depth > 0);
    groups.push(body.slice(start, at));
    start = at;
  }
  return groups;
}

/**
 * Where a face of Notionists goes on the head of Open Peeps: its drawing of 560 scaled into the
 * place of the faces of Open Peeps, in their drawing of 704, with an outline that gives its lines
 * their weight once scaled.
 */
const NOTIONISTS_ON_THE_HEAD = 'translate(286 205) scale(0.62)';
const NOTIONISTS_OUTLINE = 'stroke="#000" stroke-width="8" stroke-linejoin="round"';

/** The parts of a face of Notionists as Notionists places them, outlined, on the head. */
function notionistsFace({ glasses, ...parts }: NotionistsFace): string {
  let body = '';
  createAvatar(
    {
      ...notionistsNeutral,
      create: (input) => {
        const drawn = notionistsNeutral.create(input);
        body = drawn.body;
        return drawn;
      },
    },
    {
      backgroundColor: ['transparent'],
      brows: [parts.brows],
      eyes: [parts.eyes],
      lips: [parts.lips],
      nose: [parts.nose],
      ...(glasses ? { glasses: [glasses], glassesProbability: 100 } : { glassesProbability: 0 }),
    },
  );
  const outlined = body.replaceAll('fill="#000"', `fill="#000" ${NOTIONISTS_OUTLINE}`);
  return `<g transform="${NOTIONISTS_ON_THE_HEAD}">${outlined}</g>`;
}

/**
 * Open Peeps with the face chosen, one of Notionists in the place of its own if so, drawing only
 * the groups kept: the picker shows each layer on its own.
 */
function styleOf(face: Face, kept?: readonly number[]): Style<Options> {
  const chosen: Variant<'face'> | NotionistsFace = FACES[face];
  return {
    ...openPeeps,
    create: (input) => {
      const drawn = openPeeps.create(input);
      const groups = groupsOf(drawn.body);
      if (typeof chosen !== 'string') groups[FACE] = notionistsFace(chosen);
      drawn.body = groups.filter((_, index) => !kept || kept.includes(index)).join('');
      return drawn;
    },
  };
}

function drawn(face: Face, hair: Hair, color: PlayerColor, kept?: readonly number[]) {
  const hex = PLAYER_COLOR_HEX[color].slice(1);
  const beard = (BEARDS as Partial<Record<Hair, Variant<'facialHair'>>>)[hair];
  const chosen: Variant<'face'> | NotionistsFace = FACES[face];
  return createAvatar(styleOf(face, kept), {
    // The circle behind the avatar is painted by whoever shows it, in the colour of the player.
    backgroundColor: ['transparent'],
    // A face of Notionists takes the place of the one of Open Peeps, which is never drawn.
    face: [typeof chosen === 'string' ? chosen : 'smile'],
    head: [HAIRS[hair]],
    skinColor: [hex],
    clothingColor: [hex],
    headContrastColor: [HAIR_COLOR],
    accessoriesProbability: 0,
    ...(beard ? { facialHair: [beard], facialHairProbability: 100 } : { facialHairProbability: 0 }),
    maskProbability: 0,
  });
}

/** The avatar as an SVG file, for the public web: it draws the same as in the app. */
export function avatarSvg({ face, hair, color }: Avatar): string {
  return drawn(face, hair, color).toString();
}

/** The avatar as an address an image can show, for the app. */
export function avatarDataUri({ face, hair, color }: Avatar): string {
  return drawn(face, hair, color).toDataUri();
}

/** Only the face, for its tile in the picker: it has no colour of the player. */
export function faceLayerDataUri(face: Face): string {
  return drawn(face, 'hair-01', 'mustard', [FACE]).toDataUri();
}

/** Only the hair and its beard, on the head in the colour of the player, for its tile in the picker. */
export function hairLayerDataUri(hair: Hair, color: PlayerColor): string {
  return drawn('face-01', hair, color, [HEAD, BEARD]).toDataUri();
}
