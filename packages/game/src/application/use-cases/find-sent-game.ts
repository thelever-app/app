import type { SentGame, SentGameMember } from '../../domain/entities/sent-game.ts';
import { NotAMemberError } from '../../domain/errors/not-a-member.error.ts';
import { SentGameNotFoundError } from '../../domain/errors/sent-game-not-found.error.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';

export async function findSentGame(
  repository: SentGameRepository,
  sentGameId: string,
): Promise<SentGame> {
  const game = await repository.findById(sentGameId);
  if (!game) throw new SentGameNotFoundError(sentGameId);
  return game;
}

/** The sent game and the member the device claimed in it, which it must have claimed. */
export async function findSentGameOf(
  repository: SentGameRepository,
  sentGameId: string,
  identity: string,
): Promise<{ readonly game: SentGame; readonly member: SentGameMember }> {
  const game = await findSentGame(repository, sentGameId);
  const member = game.memberOf(identity);
  if (!member) throw new NotAMemberError(sentGameId);
  return { game, member };
}
