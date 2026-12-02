import type { SealProvider } from '../ports/seal-provider.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';
import type { Usage } from '../ports/usage.port.ts';
import { findSentGame } from './find-sent-game.ts';
import { recordUsage } from './record-usage.ts';

export interface ClaimNicknameInput {
  readonly identity: string;
  readonly sentGameId: string;
  readonly memberId: string;
}

/**
 * Who opens the link of a sent game claims a free nickname, which is theirs on that device from then
 * on; also once it has closed, to see its result. Nobody under 18 claims one in a game for adults.
 */
export class ClaimNicknameUseCase {
  readonly #repository: SentGameRepository;
  readonly #sealProvider: SealProvider;
  readonly #usage: Usage;

  constructor(repository: SentGameRepository, sealProvider: SealProvider, usage: Usage) {
    this.#repository = repository;
    this.#sealProvider = sealProvider;
    this.#usage = usage;
  }

  async execute({ identity, sentGameId, memberId }: ClaimNicknameInput): Promise<void> {
    const game = await findSentGame(this.#repository, sentGameId);
    const { underEighteen } = await this.#sealProvider.sealFor(identity);
    game.claim(memberId, identity, underEighteen);
    await this.#repository.save(game);
    await recordUsage(this.#usage, { kind: 'sent-game-claimed', identity, sentGameId });
  }
}
