import type { AmbienceOrCustom } from '../../domain/vos/ambience.vo.ts';
import type { Clock } from '../../domain/ports/clock.port.ts';
import type { SentGameRepository } from '../ports/sent-game-repository.port.ts';

/**
 * What the preview of the link to a sent game tells whoever sees it in a chat, without opening it:
 * who sent it and what it plays, never who its members are nor its dilemmas.
 */
export interface SentGamePreview {
  /** The name its sender gave it, if any. */
  readonly name: string | null;
  readonly senderNickname: string;
  readonly senderAvatar: { readonly face: string; readonly hair: string; readonly color: string };
  readonly ambience: AmbienceOrCustom;
  readonly dilemmaCount: number;
  readonly adultsOnly: boolean;
  /**
   * When it closes, as the device of the sender said it in its message, «mañana a las 16:00»; null
   * once closed, when that is no longer so.
   */
  readonly deadlineText: string | null;
  /** The language of the device of the sender, which the game takes: the one the preview speaks. */
  readonly language: string;
}

/** The preview of the link to a sent game; none once it is gone, or for a link that never led to one. */
export class GetSentGamePreviewUseCase {
  readonly #repository: SentGameRepository;
  readonly #clock: Clock;

  constructor(repository: SentGameRepository, clock: Clock) {
    this.#repository = repository;
    this.#clock = clock;
  }

  async execute(sentGameId: string): Promise<SentGamePreview | null> {
    const game = await this.#repository.findById(sentGameId);
    if (!game) return null;
    const sender = game.members.find(({ id }) => id === game.senderId)!;
    const { ambience, play } = game.settings;
    return {
      name: game.settings.name,
      senderNickname: sender.nickname,
      senderAvatar: { ...sender.avatar },
      ambience,
      dilemmaCount: game.dilemmas.length,
      adultsOnly: play.adultsOnly,
      deadlineText: game.isClosedAt(this.#clock.now()) ? null : game.settings.deadlineText,
      language: play.dilemmaLanguage,
    };
  }
}
