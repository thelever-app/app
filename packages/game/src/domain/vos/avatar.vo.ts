import { InvalidAvatarError } from '../errors/invalid-avatar.error.ts';

/** The faces of the avatars: up to 30 name an Open Peeps expression, from 31 a face of Notionists the web draws on the head. */
export const AVATAR_FACES = [
  'face-01',
  'face-02',
  'face-03',
  'face-04',
  'face-05',
  'face-06',
  'face-07',
  'face-08',
  'face-09',
  'face-10',
  'face-11',
  'face-12',
  'face-13',
  'face-14',
  'face-15',
  'face-16',
  'face-17',
  'face-18',
  'face-19',
  'face-20',
  'face-21',
  'face-22',
  'face-23',
  'face-24',
  'face-25',
  'face-26',
  'face-27',
  'face-28',
  'face-29',
  'face-30',
  'face-31',
  'face-32',
  'face-33',
  'face-34',
  'face-35',
  'face-36',
  'face-37',
  'face-38',
  'face-39',
  'face-40',
  'face-41',
  'face-42',
  'face-43',
  'face-44',
  'face-45',
  'face-46',
] as const;

/** The hairs of the avatars, hats included: each one names an Open Peeps head the web draws. */
export const AVATAR_HAIRS = [
  'hair-01',
  'hair-02',
  'hair-03',
  'hair-04',
  'hair-05',
  'hair-06',
  'hair-07',
  'hair-08',
  'hair-09',
  'hair-10',
  'hair-11',
  'hair-12',
  'hair-13',
  'hair-14',
  'hair-15',
  'hair-16',
  'hair-17',
  'hair-18',
  'hair-19',
  'hair-20',
  'hair-21',
  'hair-22',
  'hair-23',
  'hair-24',
  'hair-25',
  'hair-26',
  'hair-27',
  'hair-28',
  'hair-29',
  'hair-30',
  'hair-31',
  'hair-32',
  'hair-33',
  'hair-34',
  'hair-35',
  'hair-36',
  'hair-37',
  'hair-38',
  'hair-39',
  'hair-40',
  'hair-41',
  'hair-42',
  'hair-43',
  'hair-44',
  'hair-45',
  'hair-46',
  'hair-47',
  'hair-48',
  'hair-49',
  'hair-50',
  'hair-51',
  'hair-52',
  'hair-53',
  'hair-54',
  'hair-55',
  'hair-56',
  'hair-57',
  'hair-58',
  'hair-59',
  'hair-60',
] as const;

/** The colours of the players in the design system. */
export const PLAYER_COLORS = [
  'mustard',
  'turquoise',
  'cinnamon',
  'lilac',
  'sky',
  'coral',
  'lime',
  'pink',
] as const;

export type AvatarFace = (typeof AVATAR_FACES)[number];
export type AvatarHair = (typeof AVATAR_HAIRS)[number];
export type PlayerColor = (typeof PLAYER_COLORS)[number];

/** A face, a hair and a colour, each chosen apart. */
export class AvatarVO {
  readonly face: AvatarFace;
  readonly hair: AvatarHair;
  readonly color: PlayerColor;

  constructor(face: string, hair: string, color: string) {
    if (!isFace(face) || !isHair(hair) || !isColor(color)) {
      throw new InvalidAvatarError(face, hair, color);
    }
    this.face = face;
    this.hair = hair;
    this.color = color;
  }

  static #all: readonly AvatarVO[] | undefined;

  /** Every avatar there is, face by face and hair by hair: built once, as none of them changes. */
  static all(): readonly AvatarVO[] {
    AvatarVO.#all ??= AVATAR_FACES.flatMap((face) =>
      AVATAR_HAIRS.flatMap((hair) => PLAYER_COLORS.map((color) => new AvatarVO(face, hair, color))),
    );
    return AvatarVO.#all;
  }

  equals(other: AvatarVO): boolean {
    return this.face === other.face && this.hair === other.hair && this.color === other.color;
  }
}

function isFace(face: string): face is AvatarFace {
  return (AVATAR_FACES as readonly string[]).includes(face);
}

function isHair(hair: string): hair is AvatarHair {
  return (AVATAR_HAIRS as readonly string[]).includes(hair);
}

function isColor(color: string): color is PlayerColor {
  return (PLAYER_COLORS as readonly string[]).includes(color);
}
