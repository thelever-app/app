import { FACES, HAIRS } from '@thelever-app/ui';
import type { AvatarDto } from '@thelever-app/protocol';

type Face = AvatarDto['face'];
type Hair = AvatarDto['hair'];
type Color = AvatarDto['color'];

/** In the order the picker shows them. */
export const FACE_IDS = Object.keys(FACES) as Face[];

/** In the order the picker shows them. */
export const HAIR_IDS = Object.keys(HAIRS) as Hair[];

/** In the order the picker shows them. */
export const COLORS: readonly Color[] = [
  'mustard',
  'turquoise',
  'cinnamon',
  'lilac',
  'sky',
  'coral',
  'lime',
  'pink',
];
