import type { Dilemma } from '../domain/entities/dilemma.ts';
import { hasGap } from '../domain/vos/gap.ts';
import { DilemmaNotFoundError } from './errors/dilemma-not-found.error.ts';
import { DilemmaOnlyForAdultsError } from './errors/dilemma-only-for-adults.error.ts';
import type { DilemmaRepository } from './ports/dilemma-repository.port.ts';

/**
 * The dilemma a link of the public web leads to, by its public id: one a new room may start with
 * and anyone may vote alone, as the web shows them: public, in the general catalog, suitable from
 * 16 and not compromising. Any other is not found, as one that does not exist, so nobody reaches a
 * dilemma by guessing ids: DilemmaNotFoundError.
 */
export async function openByLink(
  dilemmaRepository: DilemmaRepository,
  publicId: string,
): Promise<Dilemma> {
  const dilemma = await dilemmaRepository.findByPublicId(publicId);
  const open =
    dilemma?.visibility === 'public' &&
    dilemma.status === 'in-catalog' &&
    dilemma.isSuitableForMinors() &&
    !dilemma.compromising;
  if (!open) throw new DilemmaNotFoundError(publicId);
  return dilemma;
}

/**
 * The dilemma a link leads to for a new room to start with, by its public id, as the QR of a
 * flyer opens it: public, in the general catalog and not compromising, also one for adults. Any
 * other is not found, as one that does not exist. Someone under 18 never gets one for adults:
 * DilemmaOnlyForAdultsError.
 */
export async function openToStartARoom(
  dilemmaRepository: DilemmaRepository,
  publicId: string,
  underEighteen: boolean,
): Promise<Dilemma> {
  const dilemma = await dilemmaRepository.findByPublicId(publicId);
  const open =
    dilemma?.visibility === 'public' && dilemma.status === 'in-catalog' && !dilemma.compromising;
  if (!open) throw new DilemmaNotFoundError(publicId);
  if (underEighteen && !dilemma.isSuitableForMinors()) {
    throw new DilemmaOnlyForAdultsError(publicId);
  }
  return dilemma;
}

/** Whether the catalog shows it: public, in the general catalog or in exploration. */
export function isInTheCatalog(dilemma: Dilemma): boolean {
  return (
    dilemma.visibility === 'public' &&
    (dilemma.status === 'in-catalog' || dilemma.status === 'in-exploration')
  );
}

/**
 * The dilemma the catalog leads to, by its public id: one it shows, compromising ones and those for
 * adults included. Any other is not found, as one that does not exist: DilemmaNotFoundError.
 * Someone under 18 never gets one for adults: DilemmaOnlyForAdultsError.
 */
export async function openFromCatalog(
  dilemmaRepository: DilemmaRepository,
  publicId: string,
  underEighteen: boolean,
): Promise<Dilemma> {
  const dilemma = await dilemmaRepository.findByPublicId(publicId);
  if (!dilemma || !isInTheCatalog(dilemma)) throw new DilemmaNotFoundError(publicId);
  if (underEighteen && !dilemma.isSuitableForMinors()) {
    throw new DilemmaOnlyForAdultsError(publicId);
  }
  return dilemma;
}

/**
 * The dilemma of the catalog a player votes alone, as `openFromCatalog` opens it, but one with the
 * gap "someone in the group", which needs a group, is not found.
 */
export async function openToVoteAloneFromCatalog(
  dilemmaRepository: DilemmaRepository,
  publicId: string,
  underEighteen: boolean,
): Promise<Dilemma> {
  const dilemma = await openFromCatalog(dilemmaRepository, publicId, underEighteen);
  if (hasGap([dilemma.text, ...dilemma.options.map(({ text }) => text)])) {
    throw new DilemmaNotFoundError(publicId);
  }
  return dilemma;
}
