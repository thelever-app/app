import type { Shared } from '../game/game-menu.tsx';

/**
 * Shares a text with the link of a sent game, with the share sheet of the device or, where there is
 * none, copying both: the group gets it in their chat, the only way it reaches them. The player may
 * close the share sheet, and the browser may refuse to copy: neither is an error.
 */
export async function shareWithLink(text: string, url: string): Promise<Shared> {
  if (navigator.share) {
    await navigator.share({ title: 'TheLever', text, url }).catch(() => {});
    return 'shared';
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return 'copied';
  } catch {
    return 'refused';
  }
}
