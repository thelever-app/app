import type { SentGame } from '../../domain/entities/sent-game.ts';
import type { Usage } from '../ports/usage.port.ts';
import { recordUsage } from './record-usage.ts';

/** Records that the sent game closed, if the command just closed it. */
export async function recordClosingIfJustClosed(
  usage: Usage,
  game: SentGame,
  wasClosed: boolean,
): Promise<void> {
  const { closing } = game;
  if (wasClosed || !closing) return;
  await recordUsage(usage, {
    kind: 'sent-game-closed',
    identities: game.members.flatMap(({ identity }) => (identity === null ? [] : [identity])),
    sentGameId: game.id,
    by: closing.by,
    members: game.members.length,
    msToClose: closing.at.getTime() - game.createdAt.getTime(),
  });
}
