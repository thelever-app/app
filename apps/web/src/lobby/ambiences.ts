import {
  type AmbienceDto,
  type AmbienceOrCustomDto,
  type RoomSettingsDto,
  VARIANT_OF_AMBIENCE,
} from '@thelever-app/protocol';
import type { IconName } from '../components/icon.tsx';

/** The ambiences in the order the screens offer them. */
export const AMBIENCES: readonly AmbienceDto[] = [
  'classic',
  'classic-no-filter',
  'spicy',
  'spicy-no-filter',
];

/** The tone of an ambience, one card each: suitable from 16, or only for adults. */
export type Tone = 'classic' | 'spicy';

/** The tones in the order the screens offer them. */
export const TONES: readonly Tone[] = ['classic', 'spicy'];

/** The tone of the ambience, whose card and symbol it takes. */
export function toneOf(ambience: AmbienceDto): Tone {
  return ambience === 'classic' || ambience === 'classic-no-filter' ? 'classic' : 'spicy';
}

/** Whether the ambience is the no filter one of its tone: anonymous, with compromising dilemmas. */
export function isNoFilter(ambience: AmbienceDto): boolean {
  return ambience === 'classic-no-filter' || ambience === 'spicy-no-filter';
}

/** The ambience of that tone, the no filter one or not. */
export function ambienceWith(tone: Tone, noFilter: boolean): AmbienceDto {
  if (tone === 'classic') return noFilter ? 'classic-no-filter' : 'classic';
  return noFilter ? 'spicy-no-filter' : 'spicy';
}

/** The symbol of each ambience, that of its tone, and of a configuration that is none. */
export const AMBIENCE_ICONS: Readonly<Record<AmbienceOrCustomDto, IconName>> = {
  classic: 'diversity',
  'classic-no-filter': 'diversity',
  spicy: 'localFireDepartment',
  'spicy-no-filter': 'localFireDepartment',
  custom: 'tune',
};

/** Whether the ambience is only for people 18 or over: the spicy ones. */
export function isForAdults(ambience: AmbienceDto): boolean {
  return toneOf(ambience) === 'spicy';
}

/** The variant the ambience sets, which its badges follow. */
export function variantOf(ambience: AmbienceDto): RoomSettingsDto['variant'] {
  return VARIANT_OF_AMBIENCE[ambience];
}
