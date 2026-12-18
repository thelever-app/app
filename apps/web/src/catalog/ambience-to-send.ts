import type { AmbienceOrCustomDto } from '@thelever-app/protocol';

/**
 * The ambience a dilemma goes to a group with: one with no filters if it is compromising, the spicy
 * one if it is for adults, and otherwise the one the sender chooses.
 */
export function ambienceToSend(dilemma: {
  readonly minimumAge: number;
  readonly compromising: boolean;
}): AmbienceOrCustomDto {
  const forAdults = dilemma.minimumAge === 18;
  if (dilemma.compromising) return forAdults ? 'spicy-no-filter' : 'classic-no-filter';
  return forAdults ? 'spicy' : 'custom';
}
