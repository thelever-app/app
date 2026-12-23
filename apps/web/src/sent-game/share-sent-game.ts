import type { TFunction } from 'i18next';
import type { Shared } from '../game/game-menu.tsx';
import { whenOf, type WhenParts } from './when.ts';

const HOUR_MS = 60 * 60 * 1000;

/**
 * When a game sent now closes, as the message to the group says it, on the clock of this device:
 * the server, which makes the preview of the link, has no clock of the sender to say it with.
 */
export function deadlineTextOf(deadlineHours: number, t: TFunction, language: string): string {
  const now = new Date();
  return whenOf(new Date(now.getTime() + deadlineHours * HOUR_MS), now, t, language);
}

/** The message to the group with the link of a sent game: who sends it and until when to vote. */
export function inviteOf(
  t: TFunction,
  {
    sender,
    name,
    adultsOnly = false,
  }: {
    readonly sender: string;
    /** The name its sender gave it, if any. */
    readonly name?: string | undefined;
    readonly adultsOnly?: boolean;
  },
  parts: WhenParts,
): string {
  const invite = name
    ? t(`sentGame.share.inviteNamed_${parts.kind}`, { sender, name, ...parts })
    : t(`sentGame.share.invite_${parts.kind}`, { sender, ...parts });
  return adultsOnly ? `${invite} · ${t('sentGame.share.adultsOnly')}` : invite;
}

/**
 * Shares a text with the link of a sent game, with the share sheet of the device or, where there is
 * none, copying both: the group gets it in their chat, the only way it reaches them. The player may
 * close the share sheet, and the browser may refuse to copy: neither is an error.
 */
export async function shareWithLink(text: string, url: string): Promise<Shared> {
  if (navigator.share) {
    return navigator.share({ title: 'TheLever', text, url }).then(
      () => 'shared',
      () => 'dismissed',
    );
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return 'copied';
  } catch {
    return 'refused';
  }
}

/** Whether the link went out, shared or copied: only then does the product analytics count it. */
export function wasShared(shared: Shared): boolean {
  return shared === 'shared' || shared === 'copied';
}
